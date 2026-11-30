"""Integrity checks for the Dewly Skin dataset.

Each check is a rule the data must follow. The script prints every result and
exits with an error if any rule fails, so CI stops a broken dataset.
Run: python analytics/python/validate.py
"""
import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
AS_OF = pd.Timestamp("2026-10-31 23:59", tz="UTC")


def load():
    t = lambda df, cols: df.assign(**{c: pd.to_datetime(df[c], utc=True) for c in cols})
    prof = t(pd.read_csv(DATA / "profiles.csv"), ["signed_up_at", "first_order_at", "last_order_at", "unsubscribed_at"])
    orders = t(pd.read_csv(DATA / "orders.csv"), ["ordered_at", "delivered_at"])
    items = pd.read_csv(DATA / "order_items.csv")
    events = t(pd.read_csv(DATA / "events.csv"), ["ts"])
    perf = pd.read_csv(DATA / "flow_email_performance.csv")
    products = pd.read_csv(DATA / "products.csv")
    rfm = pd.read_csv(DATA / "rfm_snapshot.csv")
    return prof, orders, items, events, perf, products, rfm


def main():
    prof, orders, items, events, perf, products, rfm = load()
    summary = json.loads((ROOT / "src" / "data" / "summary.json").read_text())
    good = orders[orders.status == "delivered"]
    p = prof.set_index("customer_id")
    results = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))

    # identity and relationships
    check("customer IDs are unique", prof.customer_id.is_unique)
    check("order IDs are unique", orders.order_id.is_unique)
    check("every order belongs to a known profile", orders.customer_id.isin(prof.customer_id).all())
    check("every event belongs to a known profile", events.customer_id.isin(prof.customer_id).all())
    check("every order has at least one item", orders.order_id.isin(items.order_id).all())
    check("every item points at a known product", items.product_id.isin(products.product_id).all())
    n_cust = int((prof.delivered_orders > 0).sum())
    check("exactly 5,000 customers (profiles with a delivered order)", n_cust == 5000, f"{n_cust:,}")

    # time order: nothing happens before the person signed up
    o_su = orders.customer_id.map(p.signed_up_at)
    check("no order is placed before sign-up", (orders.ordered_at >= o_su).all(), f"{int((orders.ordered_at < o_su).sum())} early")
    e_su = events.customer_id.map(p.signed_up_at)
    early = events.event_type.ne("viewed_product") & (events.ts < e_su)
    check("no event except the sign-up page view happens before sign-up", not early.any(), f"{int(early.sum())} early")
    pre = events[(events.ts < e_su)]
    check("pre-sign-up views are only the visit that showed the pop-up", (e_su[pre.index] - pre.ts).max() <= pd.Timedelta(minutes=10))
    check("no record is dated after the as-of date", (orders.ordered_at <= AS_OF).all() and (events.ts <= AS_OF).all())
    d = good.dropna(subset=["delivered_at"])
    check("delivery comes after the order", (d.delivered_at > d.ordered_at).all())
    hours = events.ts.dt.hour.nunique()
    check("event times are spread across the day, not stamped at midnight", hours == 24, f"{hours} distinct hours")

    # money
    diff = (orders.revenue_usd - orders.cogs_usd - orders.gross_profit_usd).abs()
    check("gross profit = revenue - product cost on every order", (diff < 0.011).all(), f"max gap ${diff.max():.2f}")
    sub = items.groupby("order_id").unit_price_usd.sum()
    gap = (orders.set_index("order_id").subtotal_usd - sub).abs()
    check("order subtotal = sum of its item prices", (gap < 0.011).all())
    disc = (orders.subtotal_usd - orders.discount_usd - orders.revenue_usd).abs()
    check("revenue = subtotal - discount", (disc < 0.011).all())
    w10 = orders[orders.discount_code == "WELCOME10"]
    check("WELCOME10 is only used on first orders", (w10.order_number == 1).all())
    exp = w10.customer_id.map(p.signed_up_at) + pd.Timedelta(days=10, hours=6)
    check("WELCOME10 is only used before it expires", (w10.ordered_at <= exp).all())
    aov = round(float(good.revenue_usd.mean()), 2)
    check("site AOV matches the orders table", abs(aov - summary["totals"]["aov_usd"]) < 0.01, f"${aov}")
    check("site revenue matches the orders table", abs(good.revenue_usd.sum() - summary["totals"]["revenue_usd"]) < 1)

    # events agree with orders
    placed = int((events.event_type == "placed_order").sum())
    check("one placed_order event per order", placed == len(orders), f"{placed:,} events, {len(orders):,} orders")
    check("profile delivered_orders matches the orders table",
          (good.groupby("customer_id").size().reindex(prof.customer_id, fill_value=0).values == prof.delivered_orders.values).all())

    # geography and currency
    check("every profile is in the US", (prof.country == "US").all())
    check("every state has a US timezone", prof.timezone.str.startswith("America/").all())

    # segments follow their definitions
    c = prof[prof.delivered_orders > 0]
    days = c.days_since_last_order
    rule = pd.Series("Inactive", index=c.index)
    rule[days <= 365] = "Lapsed"
    rule[days <= 90] = "At risk"
    rule[days <= 60] = "Active"
    new = (c.delivered_orders == 1) & ((AS_OF - c.first_order_at).dt.days <= 30)
    rule[new] = "New customer"
    check("lifecycle stage follows recency rules", (rule == c.lifecycle_stage).all(), f"{int((rule != c.lifecycle_stage).sum())} mismatches")
    check("no 'Active' customer is more than 60 days since last order", (c[c.lifecycle_stage == "Active"].days_since_last_order <= 60).all())
    tier = pd.cut(c.rolling_12m_revenue_usd, [-1, 99.999, 199.999, 1e9], labels=["Member", "Insider", "VIP"]).astype(str)
    check("VIP tier follows 12-month spend", (tier == c.vip_tier).all())
    check("RFM covers every customer", set(rfm.customer_id) == set(c.customer_id))

    # flow emails
    check("opens <= sends, clicks <= opens, orders <= clicks",
          ((perf.opened <= perf.sent) & (perf.clicked <= perf.opened) & (perf.orders <= perf.clicked)).all())
    flow_orders = orders[orders.email_id.notna() & (orders.status == "delivered")]
    by_email = flow_orders.groupby("email_id").size()
    perf_orders = perf.groupby("email_id").orders.sum()
    check("delivered orders credited to emails match the orders table",
          (by_email.reindex(perf_orders.index, fill_value=0) == perf_orders).all())
    src_rev = good[good.email_id.notna()].groupby("email_id").revenue_usd.sum()
    perf_rev = perf.groupby("email_id").revenue_usd.sum()
    check("revenue credited to emails matches the orders table",
          (src_rev.reindex(perf_rev.index, fill_value=0) - perf_rev).abs().max() < 1)
    # welcome flow structure
    w_ids = set(perf[perf.flow == "welcome"].email_id.unique())
    check("welcome uses only its own emails (W1, WPE, WPO, WCB1, WCB2, WBE, WOH, WNA, S2-S6)",
          w_ids == {"W1", "WPE", "WPO", "WCB1", "WCB2", "WBE", "WOH", "WNA", "S2", "S3", "S4", "S5", "S6"})
    check("every profile past email 1 took exactly one path (A browse, B cart, C no action)",
          set(prof.welcome_path.fillna("").unique()) <= {"", "product", "brand", "cart"})
    wsend = pd.read_csv(DATA / "flow_email_performance.csv")
    first_order = orders[orders.status != "cancelled"].groupby("customer_id").ordered_at.min()
    snd = pd.read_csv(DATA / "welcome_sends.csv", parse_dates=["sent_at"])
    after = snd.customer_id.map(first_order)
    check("no welcome email goes out after the person's first order", ~(snd.sent_at > after).any(),
          f"{int((snd.sent_at > after).sum())} late")
    ts = snd.sent_at.dt.tz_convert(None) if snd.sent_at.dt.tz is not None else snd.sent_at
    loc = pd.Series([t.tz_convert(z).hour for t, z in zip(snd.sent_at, snd.customer_id.map(p.timezone))])
    check("no welcome email after W1 sends in quiet hours (9pm to 8am local)", ((loc[snd.email_id.ne("W1").values] >= 8) & (loc[snd.email_id.ne("W1").values] < 21)).all())
    perf_recovery = pd.read_csv(DATA / "recovery_sends.csv", parse_dates=["sent_at"])
    okk = orders[orders.status != "cancelled"][["customer_id", "ordered_at"]].sort_values("ordered_at")
    rr = pd.merge_asof(perf_recovery[~perf_recovery.ordered].sort_values("sent_at"), okk, left_on="sent_at", right_on="ordered_at", by="customer_id")
    rsu = perf_recovery.customer_id.map(p.signed_up_at)
    check("no browse, cart or checkout recovery email during someone's 10-day welcome",
          not ((perf_recovery.sent_at - rsu) < pd.Timedelta(days=10, hours=12)).any(),
          f"{int(((perf_recovery.sent_at - rsu) < pd.Timedelta(days=10, hours=12)).sum())} inside")
    check("no recovery email goes out in the 4 days after the person ordered", not ((rr.sent_at - rr.ordered_at) < pd.Timedelta(days=4)).any())
    unsub = prof.dropna(subset=["unsubscribed_at"])
    check("unsubscribed profiles have email_consent = False", (~unsub.email_consent).all())

    width = max(len(r[0]) for r in results)
    failed = 0
    for name, ok, detail in results:
        failed += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {name.ljust(width)}  {detail}")
    print(f"\n{len(results) - failed} of {len(results)} checks passed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
