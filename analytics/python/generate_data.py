"""Generate the Dewly Skin synthetic dataset.

Dewly Skin is a fictional US skincare brand. Every record this script writes
is simulated. The simulation follows each subscriber through time, so the
orders, site events and flow emails agree with each other:

  pop-up sign-up -> welcome flow (5 emails) -> browse / cart / checkout
  recovery -> first order -> post-purchase -> replenishment -> win-back -> VIP

Run:  python analytics/python/generate_data.py
Then: python analytics/python/validate.py
"""
from __future__ import annotations

import json
import math
import sqlite3
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
SITE = ROOT / "src" / "data"
SEED = 20261128
TARGET_CUSTOMERS = 5000
START = datetime(2024, 11, 1, tzinfo=timezone.utc)
AS_OF = datetime(2026, 10, 31, 23, 59, tzinfo=timezone.utc)
MONTHS = pd.period_range("2024-11", "2026-10", freq="M")

# ---------------------------------------------------------------- reference data
STATES = [  # state, weight, IANA timezone
    ("CA", 14, "America/Los_Angeles"), ("TX", 11, "America/Chicago"), ("FL", 8, "America/New_York"),
    ("NY", 7, "America/New_York"), ("IL", 4.5, "America/Chicago"), ("PA", 4, "America/New_York"),
    ("GA", 4, "America/New_York"), ("OH", 3.5, "America/New_York"), ("NC", 3.5, "America/New_York"),
    ("MI", 3, "America/Detroit"), ("NJ", 3, "America/New_York"), ("VA", 3, "America/New_York"),
    ("WA", 3, "America/Los_Angeles"), ("AZ", 2.5, "America/Phoenix"), ("MA", 2.5, "America/New_York"),
    ("CO", 2, "America/Denver"), ("TN", 2, "America/Chicago"), ("MD", 2, "America/New_York"),
    ("MN", 2, "America/Chicago"), ("OR", 1.5, "America/Los_Angeles"),
]
CHANNELS = [  # key, label, share of sign-ups, pop-up sign-up rate, later-purchase propensity
    ("social_organic", "TikTok and Instagram (organic)", 0.35, 0.034, 1.00),
    ("meta_ads", "Meta ads", 0.30, 0.046, 0.95),
    ("google_search", "Google search", 0.15, 0.052, 1.35),
    ("influencer", "Influencers", 0.12, 0.044, 1.10),
    ("direct", "Direct", 0.08, 0.030, 1.25),
]
PRODUCTS = [  # id, name, category, price, unit cost, days one unit lasts, first-order weight
    ("P01", "Cloud Gel Cleanser", "Cleanser", 22, 6.20, 60, 14),
    ("P02", "Barrier Repair Serum", "Serum", 38, 10.60, 45, 26),
    ("P03", "Daily Dew Moisturizer", "Moisturizer", 32, 9.00, 60, 18),
    ("P04", "Clear Day SPF 50", "Sunscreen", 28, 8.40, 45, 12),
    ("P05", "Night Renewal Oil", "Treatment", 42, 12.60, 75, 8),
    ("P06", "Soft Exfoliating Toner", "Toner", 26, 7.30, 90, 8),
    ("P07", "Dew Routine Trio", "Bundle", 79, 25.80, 60, 7),
]
SKIN_TYPES = (["dry", "oily", "combination", "sensitive"], [0.32, 0.26, 0.34, 0.08])

# Each flow email: id, name, delay rule, open rate, click rate (of recipients),
# share of clicks that order. Delays are applied by the simulation below.
FLOWS = {
    # Welcome reacts to behavior. W1 goes to everyone; the next touch depends on what
    # the person does: browsing now -> product branch, otherwise brand branch, then the
    # 6-step series for anyone who still has not acted. See welcome() below.
    "welcome": [
        ("W1", "Offer: your code", 0.58, 0.120, 0.25),
        ("WPE", "Product education: the product you're looking at", 0.55, 0.110, 0.24),
        ("WPO", "Objections, reviews and a cross-sell", 0.52, 0.090, 0.27),
        ("WCB1", "Your code works on your cart", 0.60, 0.180, 0.40),
        ("WCB2", "Questions before you buy?", 0.52, 0.100, 0.35),
        ("WBE", "Brand education: the myth we hear most", 0.46, 0.060, 0.14),
        ("WOH", "Objection handling: what's stopping you?", 0.50, 0.140, 0.15),
        ("WNA", "A different angle: shop by skin concern", 0.40, 0.050, 0.14),
        ("S2", "Problem to solution", 0.42, 0.045, 0.16),
        ("S3", "Positioning: why Dewly over the rest", 0.40, 0.040, 0.17),
        ("S4", "Relationship: the brand story", 0.38, 0.035, 0.14),
        ("S5", "Proof: one review that says it all", 0.39, 0.045, 0.20),
        ("S6", "Offer reminder: code ends tomorrow", 0.43, 0.065, 0.28),
    ],
    "browse": [("B1", "Still thinking about it?", 0.45, 0.060, 0.30), ("B2", "How it works on skin like yours", 0.40, 0.040, 0.28)],
    "cart": [("C1", "Your cart is saved", 0.52, 0.120, 0.45), ("C2", "Questions before you buy?", 0.46, 0.070, 0.45),
             ("C3", "Still here for 24 more hours", 0.42, 0.050, 0.45)],
    "checkout": [("K1", "Finish your order", 0.55, 0.160, 0.55), ("K2", "Shipping and returns, answered", 0.48, 0.090, 0.50),
                 ("K3", "Last reminder", 0.45, 0.070, 0.50)],
    "post_purchase": [("P1", "How to use it", 0.62, 0.140, 0.00), ("P2", "Your AM and PM routine", 0.50, 0.080, 0.00),
                      ("P3", "How is your skin?", 0.48, 0.100, 0.00), ("P4", "Pairs well with", 0.42, 0.050, 0.00),
                      ("P5", "Give $10, get $10", 0.40, 0.040, 0.00)],
    "replenish": [("R1", "Running low?", 0.50, 0.110, 0.00), ("R2", "Your refill, one tap away", 0.44, 0.070, 0.00)],
    "winback": [("X1", "We saved your routine", 0.36, 0.040, 0.00), ("X2", "What changed?", 0.33, 0.030, 0.00),
                ("X3", "15% to come back", 0.35, 0.050, 0.00)],
    "vip": [("V1", "You're a Dewly VIP", 0.68, 0.200, 0.00), ("V2", "Early access, before everyone", 0.60, 0.150, 0.00)],
}
# Orders for the last five flows are decided by the repeat-purchase model, then
# credited to the email that was sent just before them (so "0.00" above is not the
# real order rate; the export computes it from what actually happened).
FLOW_EMAIL = {e[0]: (flow, e) for flow, emails in FLOWS.items() for e in emails}

SOURCES = [  # sign-up source, share, intent multiplier
    ("popup", 0.55, 1.0), ("quiz", 0.15, 1.3), ("social_lead_ad", 0.15, 0.8), ("giveaway", 0.10, 0.5), ("webinar", 0.05, 1.4),
]
CONCERNS = (["breakouts", "dryness", "dullness", "sensitivity"], [0.30, 0.30, 0.22, 0.18])
CONCERN_PRODUCT = {"breakouts": "P06", "dryness": "P03", "dullness": "P05", "sensitivity": "P02"}
VIP_TIERS = [(200, "VIP"), (100, "Insider"), (0, "Member")]
REFUND_RATE, CANCEL_RATE = 0.025, 0.012


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class Sim:
    def __init__(self, rng: np.random.Generator):
        self.rng = rng
        self.events: list[tuple] = []        # (customer_id, ts, type, product_id, detail)
        self.orders: list[dict] = []
        self.items: list[tuple] = []         # (order_id, product_id, unit_price)
        self.sends: list[tuple] = []         # (customer_id, flow, email_id, ts, opened, clicked, ordered, revenue)
        self.order_seq = 0
        self.prod = {p[0]: p for p in PRODUCTS}
        self.pids = [p[0] for p in PRODUCTS]
        w = np.array([p[6] for p in PRODUCTS], float)
        self.pw = w / w.sum()

    # ---------------------------------------------------------------- helpers
    def at_local(self, base: datetime, tz: ZoneInfo, day: int, hour: int = 10) -> datetime:
        local = base.astimezone(tz)
        d = (local + timedelta(days=day)).date()
        return datetime(d.year, d.month, d.day, hour, int(self.rng.integers(0, 30)), tzinfo=tz).astimezone(timezone.utc)

    def basket(self, first: bool) -> list[str]:
        r = self.rng.random()
        n = 1 if r < (0.64 if first else 0.55) else (2 if r < 0.93 else 3)
        picks = list(self.rng.choice(self.pids, size=n, replace=False, p=self.pw))
        return picks

    def browse(self, cid: str, t: datetime, depth: float = 1.6) -> tuple[datetime, list[str]]:
        n = 1 + self.rng.poisson(depth)
        viewed = list(self.rng.choice(self.pids, size=min(n, 7), replace=False, p=self.pw))
        for pid in viewed:
            t += timedelta(seconds=int(self.rng.integers(25, 240)))
            self.events.append((cid, t, "viewed_product", pid, ""))
        return t, viewed

    def place_order(self, c: dict, t: datetime, source: str, email_id: str = "", products=None) -> dict:
        self.order_seq += 1
        oid = f"O{self.order_seq:06d}"
        first = c["orders"] == 0
        products = products or self.basket(first)
        subtotal = sum(self.prod[p][3] for p in products)
        cogs = round(sum(self.prod[p][4] for p in products), 2)
        code = ""
        if first and t <= c["code_expires"] and (source.startswith("welcome") or source in ("cart", "checkout", "browse")):
            code = "WELCOME10"
        elif source == "winback" and email_id == "X3":
            code = "BACK15"
        disc = round(subtotal * (0.10 if code == "WELCOME10" else 0.15 if code == "BACK15" else 0), 2)
        revenue = round(subtotal - disc, 2)
        r = self.rng.random()
        status = "cancelled" if r < CANCEL_RATE else "refunded" if r < CANCEL_RATE + REFUND_RATE else "delivered"
        if first:
            status = "delivered"  # first orders are kept clean so every customer has one delivered order
        delivered_at = t + timedelta(days=float(self.rng.uniform(2.5, 6.0))) if status != "cancelled" else None
        o = dict(order_id=oid, customer_id=c["id"], ordered_at=t, order_number=c["orders"] + 1, source=source,
                 email_id=email_id, discount_code=code, subtotal_usd=float(subtotal), discount_usd=disc,
                 revenue_usd=revenue, cogs_usd=cogs, gross_profit_usd=round(revenue - cogs, 2), status=status,
                 delivered_at=delivered_at, products=products)
        self.orders.append(o)
        for p in products:
            self.items.append((oid, p, float(self.prod[p][3])))
        t_cart = t - timedelta(seconds=180 + int(self.rng.integers(0, 60)))
        for p in products:
            self.events.append((c["id"], t_cart, "added_to_cart", p, oid))
        self.events.append((c["id"], t - timedelta(seconds=60 + int(self.rng.integers(0, 50))), "started_checkout", products[0], oid))
        self.events.append((c["id"], t, "placed_order", products[0], oid))
        if delivered_at and delivered_at <= AS_OF:
            self.events.append((c["id"], delivered_at, "order_delivered", products[0], oid))
        if status != "cancelled":
            c["orders"] += 1
            c["last_order"] = t
            c.setdefault("olist", []).append(o)
        return o

    def send(self, c: dict, email_id: str, t: datetime, force_order: dict | None = None) -> tuple[bool, bool]:
        """Record one email send. Returns (opened, clicked)."""
        flow, (_, _, op, ctr, _) = FLOW_EMAIL[email_id]
        if force_order is not None:
            opened = clicked = True
        else:
            opened = self.rng.random() < op
            clicked = opened and self.rng.random() < ctr / op
        # emails only get credit for delivered orders, the same rule revenue uses everywhere else
        ordered = bool(force_order) and force_order["status"] == "delivered"
        rev = force_order["revenue_usd"] if ordered else 0.0
        self.sends.append((c["id"], flow, email_id, t, opened, clicked, ordered, rev))
        return opened, clicked

    def can_email(self, c: dict, t: datetime) -> bool:
        return t <= AS_OF and t < c["unsub_at"]

    # ---------------------------------------------------------------- recovery flows
    def recovery(self, c: dict, flow: str, t_trigger: datetime, products: list[str], allow_order: bool) -> dict | None:
        """Run browse / cart / checkout recovery. Returns the order it produced, if any."""
        delays = {"browse": [0, 48], "cart": [0, 24, 72], "checkout": [0, 24, 48]}[flow]
        for (eid, _, op, ctr, conv), h in zip(FLOWS[flow], delays):
            t = t_trigger + timedelta(hours=h)
            if not self.can_email(c, t):
                return None
            opened = self.rng.random() < op
            clicked = opened and self.rng.random() < ctr / op
            if clicked and allow_order and self.rng.random() < conv:
                tt = t + timedelta(minutes=int(self.rng.integers(4, 95)))
                if tt > AS_OF:
                    return None
                basket = products if flow != "browse" else products[:1]
                o = self.place_order(c, tt, flow, eid, basket)
                ok = o["status"] == "delivered"
                self.sends.append((c["id"], flow, eid, t, True, True, ok, o["revenue_usd"] if ok else 0.0))
                return o
            self.sends.append((c["id"], flow, eid, t, opened, clicked, False, 0.0))
        return None

    def session_with_intent(self, c: dict, t: datetime, p_cart: float, p_checkout: float) -> tuple[datetime, str | None, list[str]]:
        """Browse; maybe cart; maybe checkout. Returns end time, highest intent reached, products."""
        t, viewed = self.browse(c["id"], t)
        intent = "browse"
        prods = viewed
        if self.rng.random() < p_cart:
            t += timedelta(minutes=int(self.rng.integers(1, 6)))
            cart = viewed[: max(1, min(len(viewed), 1 + int(self.rng.random() < 0.35)))]
            for p in cart:
                self.events.append((c["id"], t, "added_to_cart", p, ""))
            intent, prods = "cart", cart
            if self.rng.random() < p_checkout:
                t += timedelta(minutes=int(self.rng.integers(1, 8)))
                self.events.append((c["id"], t, "started_checkout", cart[0], "abandoned"))
                intent = "checkout"
        return t, intent, prods

    def abandon(self, c: dict, t_end: datetime, intent: str, prods: list[str], allow_order: bool,
                last_email: datetime | None) -> tuple[dict | None, datetime | None]:
        """Highest intent wins. Browse is skipped if an email went out in the last 16 hours."""
        trigger = t_end + timedelta(minutes=60)
        if intent == "browse" and last_email is not None and trigger - last_email < timedelta(hours=16):
            return None, None
        return self.recovery(c, intent, trigger, prods, allow_order), trigger

    # ---------------------------------------------------------------- welcome
    def welcome(self, c: dict) -> dict | None:
        """Welcome flow that reacts to behavior.

        W1 offer at 2 min, code at the top.
        +1 hour: is the person browsing right now (viewed a product in the last hour)?
          yes -> WPE product education, 1 hour after their last product view
                 -> 10am next day: added to cart? yes = cart recovery takes over / no = WPO objections + reviews + cross-sell
          no  -> WBE brand education (myth angle), same day, 5 hours after joining (quiet hours 9pm-8am move it to 9am)
                 -> 10am next day: clicked WBE? yes = WOH objection handling with a tap-to-answer poll / no = WNA a different angle
        Then everyone still without an order gets the series: S2 problem-solution (day 2), S3 positioning (day 4),
        S4 relationship (day 5), S5 proof (day 7), S6 offer reminder (day 9). Code expires end of day 10.
        At any point: an order exits; a cart or checkout hands off to recovery; browsing after day 0 hands off to
        browse recovery. Welcome pauses while a recovery flow runs. After day 0, at most one email a day.
        Day 10: 3+ site visits = hidden buyer; clicked or visited = engaged campaigns; nothing = low frequency.
        """
        tz, t0, rng = c["tz"], c["signed_up_at"], self.rng
        wf = c["wf"]
        wf.update(path="", outcome="", bought_email="", visits=0, clicks=0, handoffs=0, branch2="", moved_to_cart=False)
        first_view = c["concern"] and CONCERN_PRODUCT[c["concern"]] or str(rng.choice(self.pids, p=self.pw))
        self.events.append((c["id"], t0 - timedelta(minutes=int(rng.integers(1, 6))), "viewed_product", first_view, "signup session"))
        self.events.append((c["id"], t0, "subscribed", "", c["source"]))
        if c["concern"]:
            self.events.append((c["id"], t0, "answered_quiz", "", c["concern"]))
        st = {"pause": None, "last": None, "order": None, "viewed": [], "clicked": set(), "cart_at": None, "cart_items": [], "cart_done": False}
        mult = c["intent"]

        def local_ok(t):
            """Quiet hours: nothing between 9pm and 8am local; move to 9am."""
            lt = t.astimezone(tz)
            if lt.hour >= 21:
                return self.at_local(t, tz, 1, 9)
            if lt.hour < 8:
                return self.at_local(t, tz, 0, 9)
            return t

        def visit(t, p_cart):
            """A site visit. Returns True if it ended in an order through a recovery flow."""
            t_end, intent, prods = self.session_with_intent(c, t, p_cart, 0.5)
            wf["visits"] += 1
            st["viewed"] += [(t, p) for p in prods]
            # Welcome owns the first 10 days: no browse, cart or checkout recovery flow sends.
            # Cart intent is handled inside welcome by the Path B emails.
            if intent in ("cart", "checkout"):
                st["cart_at"], st["cart_items"] = t_end, prods
                if not wf["path"]:
                    wf["path"] = "cart"        # Path B: added to cart before the 1-hour decision
                elif not st["cart_done"]:
                    wf["moved_to_cart"] = True  # added to cart later: gets the Path B emails next
            return False

        def organic(t_from, t_to, p):
            if t_to > t_from and rng.random() < p * mult:
                return visit(t_from + (t_to - t_from) * float(rng.uniform(0.1, 0.9)), 0.15)
            return False

        def email(eid, t):
            """Send one welcome email. Returns True when the flow should stop."""
            if st["pause"] and t < st["pause"]:
                t = local_ok(st["pause"])
            if st["last"] and eid not in ("WPE", "WBE", "WCB1") and t - st["last"] < timedelta(hours=20):
                t = st["last"] + timedelta(hours=20)
            if eid != "W1":
                t = local_ok(t)
            if t > t0 + timedelta(days=11):
                return False
            if not self.can_email(c, t):
                wf["outcome"] = "unsubscribed"
                return True
            _, (_, _, op, ctr, conv) = FLOW_EMAIL[eid]
            opened = rng.random() < op
            clicked = opened and rng.random() < min(0.95, ctr * min(mult, 1.4)) / op
            st["last"] = t
            if not clicked:
                self.sends.append((c["id"], "welcome", eid, t, opened, False, False, 0.0))
                return False
            wf["clicks"] += 1
            st["clicked"].add(eid)
            if eid in ("WOH", "WNA") and not c["concern"]:
                c["concern"] = str(rng.choice(CONCERNS[0], p=CONCERNS[1]))
                self.events.append((c["id"], t + timedelta(minutes=1), "answered_quiz", "", c["concern"]))
            ts = t + timedelta(minutes=int(rng.integers(1, 20)))
            if rng.random() < min(0.9, conv * min(mult, 1.4)):
                basket = (st["cart_items"] or None) if eid in ("WCB1", "WCB2") else [st["viewed"][-1][1]] if eid in ("WPE", "WPO") and st["viewed"] else None
                ts, v = self.browse(c["id"], ts, 0.8)
                wf["visits"] += 1
                o = self.place_order(c, ts + timedelta(minutes=int(rng.integers(2, 25))), "welcome", eid, basket)
                ok = o["status"] == "delivered"
                self.sends.append((c["id"], "welcome", eid, t, True, True, ok, o["revenue_usd"] if ok else 0.0))
                if ok:
                    st["order"], wf["bought_email"], wf["outcome"] = o, eid, "bought"
                    return True
                return False
            self.sends.append((c["id"], "welcome", eid, t, True, True, False, 0.0))
            return visit(ts, 0.30)

        d = lambda day, hour=10: self.at_local(t0, tz, day, hour)
        # W1: the offer, straight away
        if email("W1", t0 + timedelta(minutes=2)):
            return st["order"]
        # browsing on their own in the first hour
        if organic(t0 + timedelta(minutes=5), t0 + timedelta(minutes=55), 0.18):
            return st["order"]
        recent = [t for t, _ in st["viewed"] if t >= t0]
        def cart_emails(t_first):
            """Path B, inside welcome: the code on their cart, then reassurance next morning."""
            st["cart_done"] = True
            if email("WCB1", local_ok(t_first)):
                return True
            if organic(st["last"], st["last"] + timedelta(hours=20), 0.10):
                return True
            return email("WCB2", self.at_local(st["last"], tz, 1))

        if wf["path"] == "cart":
            if cart_emails(st["cart_at"] + timedelta(hours=1)):
                return st["order"]
        elif recent:
            wf["path"] = "product"
            if email("WPE", local_ok(max(recent) + timedelta(hours=1))):
                return st["order"]
            if organic(st["last"], d(1), 0.15):
                return st["order"]
            if st["cart_at"]:  # added to cart: moves to the Path B emails, still inside welcome
                wf["branch2"] = "cart"
                if cart_emails(d(1)):
                    return st["order"]
            else:
                wf["branch2"] = "objections"
                if email("WPO", d(1)):
                    return st["order"]
        else:
            wf["path"] = "brand"
            if email("WBE", local_ok(t0 + timedelta(hours=5))):
                return st["order"]
            if organic(st["last"], d(1), 0.10):
                return st["order"]
            engaged = "WBE" in st["clicked"]
            wf["branch2"] = "objection_handling" if engaged else "new_angle"
            if email("WOH" if engaged else "WNA", d(1)):
                return st["order"]
        # the series, for anyone who has not ordered yet
        series = [("S2", 2), ("S3", 4), ("S4", 5), ("S5", 7), ("S6", 9)]
        for k, (eid, day) in enumerate(series):
            if organic(st["last"] or t0, d(day), 0.08):
                return st["order"]
            # split before each series email: added to cart since the last email? -> Path B emails first
            if st["cart_at"] and not st["cart_done"]:
                if cart_emails(d(day)):
                    return st["order"]
                continue
            if email(eid, d(day)):
                return st["order"]
        organic(st["last"], d(10, 20), 0.05)
        if st["order"]:
            return st["order"]
        if wf["visits"] >= 3:
            wf["outcome"] = "hidden_buyer"
        elif wf["clicks"] or wf["visits"]:
            wf["outcome"] = "engaged"
        else:
            wf["outcome"] = "unengaged"
        return None

    # ---------------------------------------------------------------- after the first order
    def post_purchase(self, c: dict, o: dict, full: bool) -> dict[str, datetime]:
        """Send post-purchase emails. Returns their send times for later attribution."""
        if not o["delivered_at"]:
            return {}
        sched = [("P1", 1), ("P2", 4), ("P3", 14), ("P4", 21), ("P5", 30)] if full else [("P1", 1), ("P3", 14)]
        times = {}
        for eid, d in sched:
            t = self.at_local(o["delivered_at"], c["tz"], d)
            if c["last_order"] > o["ordered_at"] and t > c["last_order"]:
                break  # a newer order restarts the journey
            if not self.can_email(c, t):
                break
            times[eid] = t
        return times

    def lifecycle(self, c: dict, first: dict):
        o = first
        while True:
            pp = self.post_purchase(c, o, full=(o["order_number"] == 1))
            repl_days = min(self.prod[p][5] for p in o["products"])
            n = c["orders"]
            p_next = 0.36 if n <= 1 else 0.52 if n == 2 else 0.62
            nxt_gap = None
            if self.rng.random() < p_next:
                nxt_gap = float(self.rng.lognormal(math.log(repl_days * 1.05), 0.45))
            base = o["ordered_at"]
            # scheduled marketing emails after this order
            r1 = self.at_local(base, c["tz"], repl_days - 7)
            r2 = self.at_local(base, c["tz"], repl_days + 5)
            w = [self.at_local(base, c["tz"], d) for d in (90, 97, 111)]
            # decide which email (if any) gets credit for the next order
            src, eid, t_next = "direct", "", None
            if nxt_gap is not None:
                t_next = base + timedelta(days=nxt_gap, minutes=int(self.rng.integers(0, 600)))
                gap = nxt_gap
                if gap < 30 and "P4" in pp and pp["P4"] < t_next and self.rng.random() < 0.35:
                    src, eid, t_next = "post_purchase", "P4", pp["P4"] + timedelta(minutes=int(self.rng.integers(5, 160)))
                elif repl_days - 7 <= gap <= repl_days + 12 and self.rng.random() < 0.55 and self.can_email(c, r1):
                    pick = "R1" if gap < repl_days + 5 or not self.can_email(c, r2) else "R2"
                    src, eid = "replenish", pick
                    t_next = (r1 if pick == "R1" else r2) + timedelta(minutes=int(self.rng.integers(5, 240)))
                elif gap > 90 and self.rng.random() < 0.5 and self.can_email(c, w[0]):
                    k = int(self.rng.choice([0, 1, 2], p=[0.45, 0.2, 0.35]))
                    if self.can_email(c, w[k]):
                        src, eid = "winback", ["X1", "X2", "X3"][k]
                        t_next = w[k] + timedelta(minutes=int(self.rng.integers(5, 300)))
                else:
                    src = "campaign" if self.rng.random() < 0.55 else "direct"
                if t_next > AS_OF:
                    t_next, src, eid = None, "direct", ""
            # emit the emails that went out before the next order (or until AS_OF)
            stop = t_next or AS_OF
            for k_, tt in pp.items():
                if tt < stop and k_ != eid:
                    fo = None
                    self.send(c, k_, tt)
                    if k_ == "P3" and self.sends[-1][5] and self.rng.random() < 0.55:
                        self.events.append((c["id"], tt + timedelta(minutes=int(self.rng.integers(3, 600))),
                                            "submitted_review", o["products"][0], f"{int(self.rng.choice([5,5,5,4,4,3,2], 1)[0])} stars"))
                    if k_ == "P5" and self.sends[-1][5] and self.rng.random() < 0.3:
                        self.events.append((c["id"], tt + timedelta(minutes=12), "shared_referral", "", ""))
            for k_, tt in (("R1", r1), ("R2", r2)):
                if tt < stop and self.can_email(c, tt) and not (eid == k_):
                    self.send(c, k_, tt)
            for k_, tt in zip(("X1", "X2", "X3"), w):
                if tt < stop and self.can_email(c, tt) and not (eid == k_):
                    self.send(c, k_, tt)
            if t_next is None:
                return
            if src != "direct" and src != "campaign":
                pass
            t_end, _ = self.browse(c["id"], t_next - timedelta(minutes=int(self.rng.integers(4, 20))), 0.6)
            o_new = self.place_order(c, t_next, src, eid)
            if eid:
                send_t = {"P4": pp.get("P4"), "R1": r1, "R2": r2, "X1": w[0], "X2": w[1], "X3": w[2]}[eid]
                self.send(c, eid, send_t, force_order=o_new)
            self.vip_check(c)
            if o_new["status"] == "cancelled":
                # treat as no repeat; journey continues from the previous order
                o_new = o
                c["vip_done"] = c.get("vip_done", False)
                return
            o = o_new

    def vip_check(self, c: dict):
        if c.get("vip_done"):
            return
        t = c["last_order"]
        spend = sum(x["revenue_usd"] for x in c.get("olist", [])
                    if x["status"] == "delivered" and t - x["ordered_at"] <= timedelta(days=365))
        if spend >= VIP_TIERS[0][0]:
            c["vip_done"] = True
            t1 = self.at_local(t, c["tz"], 1)
            t2 = self.at_local(t, c["tz"], 8)
            if self.can_email(c, t1):
                self.send(c, "V1", t1)
            if self.can_email(c, t2):
                self.send(c, "V2", t2)
                if self.sends[-1][5] and self.rng.random() < 0.3:
                    self.events.append((c["id"], t2 + timedelta(minutes=30), "shared_referral", "", ""))


def build_profiles(rng):
    months = []
    for i, m in enumerate(MONTHS):
        n = round((600 + 1000 * i / 23) * rng.normal(1, 0.04))
        months.append((m, n))
    st_w = np.array([s[1] for s in STATES], float); st_w /= st_w.sum()
    ch_w = np.array([c[2] for c in CHANNELS], float)
    profiles = []
    pid = 0
    for m, n in months:
        start = datetime(m.year, m.month, 1, tzinfo=timezone.utc)
        days = m.days_in_month
        for _ in range(n):
            pid += 1
            s = STATES[rng.choice(len(STATES), p=st_w)]
            ch = CHANNELS[rng.choice(len(CHANNELS), p=ch_w)]
            tz = ZoneInfo(s[2])
            day = int(rng.integers(0, days))
            hour = int(rng.choice(range(24), p=_hour_weights()))
            local = datetime(m.year, m.month, day + 1, hour, int(rng.integers(0, 60)), int(rng.integers(0, 60)), tzinfo=tz)
            t0 = local.astimezone(timezone.utc)
            if t0 > AS_OF - timedelta(hours=1):
                t0 = AS_OF - timedelta(hours=int(rng.integers(2, 48)))
            unsub = t0 + timedelta(days=float(rng.exponential(30 * 40)))
            code_exp = datetime.combine((t0.astimezone(tz) + timedelta(days=9)).date(),
                                        datetime.max.time().replace(microsecond=0), tzinfo=tz).astimezone(timezone.utc)
            src = SOURCES[rng.choice(len(SOURCES), p=[x[1] for x in SOURCES])]
            concern = str(rng.choice(CONCERNS[0], p=CONCERNS[1])) if src[0] == "quiz" else ""
            profiles.append(dict(id=f"C{pid:05d}", signed_up_at=t0, state=s[0], tz=tz, tz_name=s[2], channel=ch[0],
                                 source=src[0], intent=src[2], concern=concern, wf={},
                                 propensity=ch[4], unsub_at=unsub, code_expires=code_exp, orders=0,
                                 last_order=t0, skin_type="", sms=bool(rng.random() < 0.31)))
    return profiles


def _hour_weights():
    w = np.array([2, 1, 1, 1, 1, 1, 2, 3, 4, 5, 5, 6, 7, 7, 6, 6, 6, 7, 8, 9, 10, 10, 7, 4], float)
    return w / w.sum()


def run():
    rng = np.random.default_rng(SEED)
    profiles = build_profiles(rng)
    sim = Sim(rng)
    for c in profiles:
        c["welcome_order"] = sim.welcome(c)
    welcome_buyers = sum(1 for c in profiles if c["orders"] > 0)

    # Later first purchases (campaigns, direct, recovery outside the welcome window).
    # Each non-buyer gets a fixed uniform draw and a fixed delay, so the number of
    # buyers rises smoothly with k and k can be solved to hit exactly 5,000.
    cand = [c for c in profiles if c["orders"] == 0]
    u = rng.random(len(cand))
    delay = rng.exponential(75, len(cand)) + 36
    t_first = [c["signed_up_at"] + timedelta(days=float(d)) for c, d in zip(cand, delay)]
    eligible = [t < AS_OF and t < c["unsub_at"] + timedelta(days=60) for c, t in zip(cand, t_first)]
    prop = np.array([c["propensity"] for c in cand]) * 0.14
    need = TARGET_CUSTOMERS - welcome_buyers
    lo, hi = 0.0, 5.0
    elig = np.array(eligible)
    for _ in range(80):
        k = (lo + hi) / 2
        n = int(((u < prop * k) & elig).sum())
        if n < need:
            lo = k
        else:
            hi = k
    k = hi
    later = (u < prop * k) & elig
    # sorted so exactly `need` are chosen even if ties exist
    idx = [i for i in np.argsort(u / prop) if later[i]][:need]
    chosen = set(idx)

    for i, c in enumerate(cand):
        t_last_email = None
        # a few non-buying visits (they trigger recovery emails that do not convert)
        visits = rng.poisson(2.2)
        horizon = t_first[i] if i in chosen else AS_OF
        for _ in range(visits):
            tv = c["signed_up_at"] + timedelta(days=float(rng.uniform(11, 400)))
            if tv >= horizon:
                continue
            t_end, intent, prods = sim.session_with_intent(c, tv, 0.26, 0.45)
            sim.abandon(c, t_end, intent, prods, False, t_last_email)
        if i in chosen:
            t = t_first[i]
            r = rng.random()
            src = "campaign" if r < 0.45 else "direct" if r < 0.73 else "cart" if r < 0.86 else "browse" if r < 0.94 else "checkout"
            if src in ("cart", "browse", "checkout"):
                # visit an hour or more before the recovery email that converts
                t_visit = t - timedelta(hours=1, minutes=int(rng.integers(5, 40)))
                t_end, viewed = sim.browse(c["id"], t_visit)
                prods = viewed[:1]
                if src in ("cart", "checkout"):
                    sim.events.append((c["id"], t_end + timedelta(minutes=2), "added_to_cart", prods[0], ""))
                if src == "checkout":
                    sim.events.append((c["id"], t_end + timedelta(minutes=5), "started_checkout", prods[0], "abandoned"))
                trig = t_end + timedelta(minutes=60)
                delays = {"browse": [0, 48], "cart": [0, 24, 72], "checkout": [0, 24, 48]}[src]
                share = {"browse": [0.75, 0.25], "cart": [0.70, 0.18, 0.12], "checkout": [0.70, 0.17, 0.13]}[src]
                j = int(rng.choice(len(share), p=share))
                ids = [e[0] for e in FLOWS[src]]
                for jj in range(j):
                    sim.send(c, ids[jj], trig + timedelta(hours=delays[jj]))
                ts = trig + timedelta(hours=delays[j])
                to = ts + timedelta(minutes=int(rng.integers(5, 90)))
                if to > AS_OF:
                    ts, to = AS_OF - timedelta(hours=2), AS_OF - timedelta(minutes=30)
                o = sim.place_order(c, to, src, ids[j], prods)
                sim.send(c, ids[j], ts, force_order=o)
            else:
                sim.browse(c["id"], t - timedelta(minutes=int(rng.integers(5, 30))))
                o = sim.place_order(c, t, src)
            c["first_order"] = o
    for c in profiles:
        if c["orders"] > 0:
            first = c["olist"][0]
            sim.vip_check(c)
            sim.lifecycle(c, first)
        if c["unsub_at"] <= AS_OF:
            sim.events.append((c["id"], c["unsub_at"], "unsubscribed", "", ""))
    return profiles, sim


# ---------------------------------------------------------------- export
def export(profiles, sim):
    DATA.mkdir(exist_ok=True); SITE.mkdir(parents=True, exist_ok=True)
    orders = pd.DataFrame([{k: v for k, v in o.items() if k != "products"} for o in sim.orders])
    orders = orders.sort_values("ordered_at").reset_index(drop=True)
    # renumber orders chronologically, recompute order_number per customer on valid orders
    orders["order_id_new"] = [f"O{i+1:06d}" for i in range(len(orders))]
    remap = dict(zip(orders.order_id, orders.order_id_new))
    orders["order_id"] = orders.order_id_new; orders = orders.drop(columns="order_id_new")
    valid = orders.status != "cancelled"
    orders["order_number"] = None
    orders.loc[valid, "order_number"] = orders[valid].groupby("customer_id").cumcount() + 1
    items = pd.DataFrame(sim.items, columns=["order_id", "product_id", "unit_price_usd"])
    items["order_id"] = items.order_id.map(remap)
    items = items.sort_values(["order_id", "product_id"]).reset_index(drop=True)

    ev = pd.DataFrame(sim.events, columns=["customer_id", "ts", "event_type", "product_id", "detail"])
    ev["detail"] = ev.detail.map(lambda d: remap.get(d, d))
    ev = ev[ev.ts <= AS_OF].sort_values(["ts", "customer_id"]).reset_index(drop=True)
    ev.insert(0, "event_id", [f"E{i+1:07d}" for i in range(len(ev))])

    sends = pd.DataFrame(sim.sends, columns=["customer_id", "flow", "email_id", "sent_at", "opened", "clicked", "ordered", "revenue_usd"])
    sends = sends[sends.sent_at <= AS_OF]
    sends = apply_flow_exits(sends, orders)
    rs = sends[sends.flow.isin(["browse", "cart", "checkout"])][["customer_id", "flow", "email_id", "sent_at", "ordered"]].sort_values("sent_at")
    rs.assign(sent_at=rs.sent_at.map(iso)).to_csv(DATA / "recovery_sends.csv", index=False)
    ws = sends[sends.flow == "welcome"][["customer_id", "email_id", "sent_at", "opened", "clicked", "ordered"]].sort_values(["sent_at"])
    ws.assign(sent_at=ws.sent_at.map(iso)).to_csv(DATA / "welcome_sends.csv", index=False)

    # ---------------- profiles with segments at AS_OF
    good = orders[orders.status == "delivered"]
    g = good.groupby("customer_id").agg(first_order_at=("ordered_at", "min"), last_order_at=("ordered_at", "max"),
                                        delivered_orders=("order_id", "count"), lifetime_revenue_usd=("revenue_usd", "sum"))
    last12 = good[good.ordered_at > AS_OF - timedelta(days=365)].groupby("customer_id").revenue_usd.sum()
    rows = []
    for c in profiles:
        r = dict(customer_id=c["id"], email=f"{c['id'].lower()}@example.test", state=c["state"], country="US",
                 timezone=c["tz_name"], acquisition_channel=dict((x[0], x[1]) for x in CHANNELS)[c["channel"]],
                 signed_up_at=c["signed_up_at"], email_consent=bool(c["unsub_at"] > AS_OF),
                 unsubscribed_at=c["unsub_at"] if c["unsub_at"] <= AS_OF else pd.NaT,
                 sms_consent=c["sms"], signup_source=c["source"], skin_concern=c["concern"],
                 welcome_path=c["wf"].get("path", ""), welcome_branch=c["wf"].get("branch2", ""),
                 welcome_outcome=c["wf"].get("outcome", ""), welcome_moved_to_cart=bool(c["wf"].get("moved_to_cart", False)))
        if c["id"] in g.index:
            x = g.loc[c["id"]]
            days = (AS_OF - x.last_order_at).days
            r.update(first_order_at=x.first_order_at, last_order_at=x.last_order_at, delivered_orders=int(x.delivered_orders),
                     lifetime_revenue_usd=round(float(x.lifetime_revenue_usd), 2), days_since_last_order=days,
                     rolling_12m_revenue_usd=round(float(last12.get(c["id"], 0.0)), 2))
            if x.delivered_orders == 1 and (AS_OF - x.first_order_at).days <= 30:
                seg = "New customer"
            elif days <= 60:
                seg = "Active"
            elif days <= 90:
                seg = "At risk"
            elif days <= 365:
                seg = "Lapsed"
            else:
                seg = "Inactive"
            r["lifecycle_stage"] = seg
            r["vip_tier"] = next(name for lim, name in VIP_TIERS if r["rolling_12m_revenue_usd"] >= lim)
        else:
            r.update(first_order_at=pd.NaT, last_order_at=pd.NaT, delivered_orders=0, lifetime_revenue_usd=0.0,
                     days_since_last_order=None, rolling_12m_revenue_usd=0.0,
                     lifecycle_stage="Subscriber, no order" if r["email_consent"] else "Unsubscribed, no order", vip_tier="")
        rows.append(r)
    prof = pd.DataFrame(rows)

    # ---------------- RFM for delivered customers
    cust = prof[prof.delivered_orders > 0].copy()
    cust["R_score"] = pd.qcut(cust.days_since_last_order.rank(method="first", ascending=False), 5, labels=[1, 2, 3, 4, 5]).astype(int)
    cust["F_score"] = pd.cut(cust.delivered_orders, [0, 1, 2, 3, 5, 999], labels=[1, 2, 3, 4, 5]).astype(int)
    cust["M_score"] = pd.qcut(cust.lifetime_revenue_usd.rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
    rfm = cust[["customer_id", "days_since_last_order", "delivered_orders", "lifetime_revenue_usd", "R_score", "F_score", "M_score", "lifecycle_stage", "vip_tier"]]

    # ---------------- traffic by month and channel (visitors derived from sign-ups and pop-up rate)
    rng = np.random.default_rng(SEED + 1)
    prof["month"] = pd.to_datetime(prof.signed_up_at).dt.tz_convert(None).dt.to_period("M")
    fo = good.sort_values("ordered_at").groupby("customer_id").first()
    traffic = []
    rates = {x[1]: x[3] for x in CHANNELS}
    first_at = fo.ordered_at.to_dict()
    quick = {cid: (first_at[cid] - su).days <= 30 for cid, su in zip(prof.customer_id, prof.signed_up_at) if cid in first_at}
    for (m, ch), grp in prof.groupby(["month", "acquisition_channel"]):
        subs = len(grp)
        vis = int(round(subs / (rates[ch] * rng.normal(1, 0.05))))
        buyers = grp.customer_id.map(lambda x: quick.get(x, False))
        traffic.append(dict(month=str(m), channel=ch, visitors=vis, new_subscribers=subs, first_orders_within_30d=int(buyers.sum())))
    traffic = pd.DataFrame(traffic)

    # ---------------- flow email performance by month
    sends["month"] = pd.to_datetime(sends.sent_at).dt.tz_convert(None).dt.to_period("M").astype(str)
    names = {e[0]: e[1] for es in FLOWS.values() for e in es}
    perf = sends.groupby(["month", "flow", "email_id"]).agg(sent=("customer_id", "size"), opened=("opened", "sum"),
                                                            clicked=("clicked", "sum"), orders=("ordered", "sum"),
                                                            revenue_usd=("revenue_usd", "sum")).reset_index()
    perf["email_name"] = perf.email_id.map(names)
    perf["revenue_usd"] = perf.revenue_usd.round(2)

    prods = pd.DataFrame([dict(product_id=p[0], product_name=p[1], category=p[2], price_usd=p[3], unit_cost_usd=p[4],
                               days_supply=p[5]) for p in PRODUCTS])

    # ---------------- write CSV + SQLite
    def out(df, name):
        d = df.copy()
        for col in d.columns:
            if pd.api.types.is_datetime64_any_dtype(d[col]) or d[col].map(lambda v: isinstance(v, datetime)).any():
                d[col] = d[col].map(lambda v: iso(v) if isinstance(v, datetime) and not pd.isna(v) else "")
        d.to_csv(DATA / f"{name}.csv", index=False)
        return d
    prof_out = out(prof.drop(columns="month"), "profiles")
    ord_out = out(orders, "orders")
    out(items, "order_items")
    ev_out = out(ev, "events")
    perf_out = out(perf, "flow_email_performance")
    out(traffic, "monthly_traffic")
    out(rfm, "rfm_snapshot")
    out(prods, "products")
    db = DATA / "dewly_skin.sqlite"
    if db.exists():
        db.unlink()
    with sqlite3.connect(db) as con:
        for name in ["profiles", "orders", "order_items", "events", "flow_email_performance", "monthly_traffic", "rfm_snapshot", "products"]:
            pd.read_csv(DATA / f"{name}.csv").to_sql(name, con, index=False)

    site_summary(prof, orders, items, ev, sends, perf, traffic, rfm, prods)
    print(f"{len(prof):,} profiles, {int((prof.delivered_orders>0).sum()):,} customers, {len(orders):,} orders, "
          f"{len(ev):,} events, {len(sends):,} flow emails")


def apply_flow_exits(sends, orders):
    """Flow filters the simulation cannot apply in time order, applied afterwards.

    1. A recovery email (browse, cart, checkout) is not sent once the person has ordered:
       drop any un-credited recovery send within 4 days after an order.
    2. Checkout recovery outranks cart recovery: drop cart emails within 3 days after a
       checkout-recovery email to the same person.
    """
    sends = sends.copy()
    sends["sent_at"] = pd.to_datetime(sends.sent_at, utc=True)
    sends = sends.sort_values("sent_at").reset_index(drop=True)
    ok = orders[orders.status != "cancelled"][["customer_id", "ordered_at"]].copy()
    ok["ordered_at"] = pd.to_datetime(ok.ordered_at, utc=True)
    ok = ok.sort_values("ordered_at")
    rec = sends.flow.isin(["browse", "cart", "checkout"]) & ~sends.ordered
    x = pd.merge_asof(sends[rec].reset_index(), ok, left_on="sent_at", right_on="ordered_at", by="customer_id", direction="backward")
    late = x[(x.sent_at - x.ordered_at) < pd.Timedelta(days=4)]["index"]
    k = sends[sends.flow == "checkout"][["customer_id", "sent_at"]].rename(columns={"sent_at": "k_at"}).sort_values("k_at")
    y = pd.merge_asof(sends[(sends.flow == "cart") & ~sends.ordered].reset_index(), k, left_on="sent_at", right_on="k_at", by="customer_id", direction="backward")
    outranked = y[(y.sent_at - y.k_at) < pd.Timedelta(days=3)]["index"]
    return sends.drop(index=set(late) | set(outranked)).reset_index(drop=True)


def welcome_map(prof, orders, sends):
    """Counts for every box and arrow of the welcome flow diagram (pop-up subscribers)."""
    w = prof[prof.signup_source == "popup"].fillna({"welcome_path": "", "welcome_branch": "", "welcome_outcome": ""})
    ids = set(w.customer_id)
    s10 = sends.merge(w[["customer_id", "signed_up_at"]], on="customer_id")
    s10 = s10[(pd.to_datetime(s10.sent_at) - pd.to_datetime(s10.signed_up_at)) <= pd.Timedelta(days=10, hours=12)]
    em = s10.groupby("email_id").agg(sent=("customer_id", "size"), opened=("opened", "sum"), clicked=("clicked", "sum"),
                                       orders=("ordered", "sum"), revenue=("revenue_usd", "sum"))
    m = {"entered": int(len(w)), "all_sources": int(len(prof))}
    m["emails"] = {k: dict(sent=int(r.sent), opened=int(r.opened), clicked=int(r.clicked), orders=int(r.orders), revenue=round(float(r.revenue), 2))
                   for k, r in em.iterrows() if k in ("W1", "WPE", "WPO", "WCB1", "WCB2", "WBE", "WOH", "WNA", "S2", "S3", "S4", "S5", "S6")}
    bought = w.welcome_outcome == "bought"
    m["bought_first_hour"] = int(((w.welcome_path == "") & bought).sum())
    m["decided"] = int((w.welcome_path != "").sum())
    for path, key in (("product", "A"), ("cart", "B"), ("brand", "C")):
        g = w[w.welcome_path == path]
        m["path" + key] = int(len(g))
        m["path" + key + "_bought"] = int((g.welcome_outcome == "bought").sum())
    m["A_to_cart"] = int(((w.welcome_path == "product") & (w.welcome_branch == "cart")).sum())
    m["A_objections"] = int(((w.welcome_path == "product") & (w.welcome_branch == "objections")).sum())
    m["C_engaged"] = int((w.welcome_branch == "objection_handling").sum())
    m["C_new_angle"] = int((w.welcome_branch == "new_angle").sum())
    m["moved_to_cart"] = int(w.welcome_moved_to_cart.fillna(False).astype(bool).sum())
    m["series_entered"] = m["emails"].get("S2", {}).get("sent", 0)
    out = w.welcome_outcome.value_counts()
    m["outcomes"] = {k: int(out.get(k, 0)) for k in ["bought", "hidden_buyer", "engaged", "unengaged", "unsubscribed"]}
    # second orders: of the welcome buyers, how many have ordered again so far
    ok = orders[orders.status != "cancelled"]
    n_orders = ok[ok.customer_id.isin(set(w[bought].customer_id))].groupby("customer_id").size()
    m["second_order"] = int((n_orders >= 2).sum())
    by = ok[(ok.order_number == 1) & ok.customer_id.isin(set(w[bought].customer_id))].source.value_counts()
    m["first_order_by_source"] = {k: int(v) for k, v in by.items()}
    return m


def welcome_stories(prof, orders, ev, sends):
    """Pick three real profiles from the data to follow through welcome."""
    rng = np.random.default_rng(11)
    w = prof.fillna({"welcome_path": "", "welcome_branch": "", "welcome_outcome": ""})
    o1 = orders[(orders.order_number == 1) & (orders.status == "delivered")].set_index("customer_id")
    p = w.set_index("customer_id")
    mins = lambda cid: (pd.Timestamp(o1.loc[cid, "ordered_at"]) - pd.Timestamp(p.loc[cid, "signed_up_at"])).total_seconds() / 60
    pop = w[w.signup_source == "popup"]
    a = [c for c in pop[(pop.welcome_path == "product") & (pop.welcome_outcome == "bought")].customer_id
         if c in o1.index and o1.loc[c, "email_id"] in ("WPE", "WPO")]
    b = [c for c in pop[(pop.welcome_path == "cart") & (pop.welcome_outcome == "bought")].customer_id
         if c in o1.index and o1.loc[c, "email_id"] in ("WCB1", "WCB2")]
    c_ = [c for c in pop[(pop.welcome_path == "brand") & (pop.welcome_outcome == "bought")].customer_id
          if c in o1.index and o1.loc[c, "email_id"] in ("S5", "S6")]
    okd = orders[orders.status == "delivered"].sort_values("ordered_at")
    def second_order(cid, t0):
        x = okd[okd.customer_id == cid]
        return round((pd.Timestamp(x.iloc[1].ordered_at) - t0).total_seconds() / 86400, 1) if len(x) >= 2 else None
    out = []
    two = set(okd.groupby("customer_id").size().loc[lambda x: x >= 2].index)
    for name, pool in (("Maya", a), ("Jordan", b), ("Priya", c_)):  # Path A, Path B, Path C
        pool = [x for x in pool if x in two] or pool  # prefer people who went on to a second order
        cid = pool[int(rng.integers(0, len(pool)))]
        t0 = pd.Timestamp(p.loc[cid, "signed_up_at"])
        end = t0 + pd.Timedelta(days=12)
        e = ev[(ev.customer_id == cid) & (pd.to_datetime(ev.ts) <= end)]
        sn = sends[(sends.customer_id == cid) & (pd.to_datetime(sends.sent_at) <= end)]
        tl = [dict(h=round((pd.Timestamp(t) - t0).total_seconds() / 3600, 2), k=k, p=pp if pp == pp else "", d=str(dd) if dd == dd else "")
              for t, k, pp, dd in e[["ts", "event_type", "product_id", "detail"]].itertuples(index=False)]
        tl += [dict(h=round((pd.Timestamp(t) - t0).total_seconds() / 3600, 2), k="email", p=eid, f=fl,
                    d="ordered" if o_ else "clicked" if c2 else "opened" if op else "sent")
               for t, fl, eid, op, c2, o_ in sn[["sent_at", "flow", "email_id", "opened", "clicked", "ordered"]].itertuples(index=False)]
        tl.sort(key=lambda x: x["h"])
        out.append(dict(name=name, id=cid, source=p.loc[cid, "signup_source"], concern=p.loc[cid, "skin_concern"] if p.loc[cid, "skin_concern"] == p.loc[cid, "skin_concern"] else "",
                        path=p.loc[cid, "welcome_path"], branch=p.loc[cid, "welcome_branch"], outcome=p.loc[cid, "welcome_outcome"],
                        state=p.loc[cid, "state"], timeline=tl, second_order_days=second_order(cid, t0)))
    return out


def site_summary(prof, orders, items, ev, sends, perf, traffic, rfm, prods):
    good = orders[orders.status == "delivered"]
    first = good[good.order_number == 1]
    last_m = "2026-10"
    tm = traffic[traffic.month == last_m]
    s = {}
    s["as_of"] = "2026-10-31"
    s["totals"] = dict(
        profiles=int(len(prof)), customers=int((prof.delivered_orders > 0).sum()),
        subscribed_now=int(prof.email_consent.sum()), orders_all=int(len(orders)), orders_delivered=int(len(good)),
        refunded=int((orders.status == "refunded").sum()), cancelled=int((orders.status == "cancelled").sum()),
        revenue_usd=round(float(good.revenue_usd.sum()), 2), gross_profit_usd=round(float(good.gross_profit_usd.sum()), 2),
        aov_usd=round(float(good.revenue_usd.mean()), 2), first_order_aov_usd=round(float(first.revenue_usd.mean()), 2),
        repeat_customers=int((prof.delivered_orders >= 2).sum()), events=int(len(ev)), flow_emails=int(len(sends)),
        visitors_last_month=int(tm.visitors.sum()), signups_last_month=int(tm.new_subscribers.sum()),
        signup_rate_last_month=round(float(tm.new_subscribers.sum() / tm.visitors.sum()), 4),
    )
    s["totals"]["gross_margin"] = round(s["totals"]["gross_profit_usd"] / s["totals"]["revenue_usd"], 4)
    s["totals"]["repeat_rate"] = round(s["totals"]["repeat_customers"] / s["totals"]["customers"], 4)
    mix = traffic[traffic.month >= "2025-11"].groupby("channel")[["visitors", "new_subscribers"]].sum()
    s["channels"] = [dict(channel=ch, visitors=int(r.visitors), signups=int(r.new_subscribers),
                          signup_rate=round(r.new_subscribers / r.visitors, 4)) for ch, r in mix.sort_values("visitors", ascending=False).iterrows()]
    good = good.copy()
    good["month"] = pd.to_datetime(good.ordered_at).dt.tz_convert(None).dt.to_period("M").astype(str)
    src_label = {"welcome": "Welcome flow", "browse": "Browse recovery", "cart": "Cart recovery", "checkout": "Checkout recovery",
                 "post_purchase": "Post-purchase", "replenish": "Replenishment", "winback": "Win-back", "campaign": "Campaigns", "direct": "Direct and organic"}
    good["source_label"] = good.source.map(src_label)
    piv = good.pivot_table(index="month", columns="source_label", values="revenue_usd", aggfunc="sum", fill_value=0).round(0)
    s["monthly"] = [dict(month=m, **{k: int(v) for k, v in r.items()}) for m, r in piv.iterrows()]
    s["monthly_signups"] = [dict(month=m, signups=int(v)) for m, v in traffic.groupby("month").new_subscribers.sum().items()]
    by_src = good.groupby("source_label").agg(orders=("order_id", "count"), revenue=("revenue_usd", "sum"))
    s["revenue_by_source"] = [dict(source=k, orders=int(r.orders), revenue=round(float(r.revenue), 2)) for k, r in by_src.sort_values("revenue", ascending=False).iterrows()]
    # per email, all time and last 12 months
    names = {e[0]: e[1] for es in FLOWS.values() for e in es}
    flows = {}
    for (flow, eid), grp in perf.groupby(["flow", "email_id"]):
        t = grp[["sent", "opened", "clicked", "orders", "revenue_usd"]].sum()
        sent_12m = int(grp[grp.month >= "2025-11"].sent.sum())
        flows.setdefault(flow, []).append(dict(email_id=eid, name=names[eid], sent=int(t.sent), sent_12m=sent_12m, opened=int(t.opened),
                                               clicked=int(t.clicked), orders=int(t.orders), revenue=round(float(t.revenue_usd), 2)))
    for flow in flows:
        flows[flow].sort(key=lambda e: [x[0] for x in FLOWS[flow]].index(e["email_id"]))
    s["flows"] = flows
    # welcome flow cohort numbers: people who entered, who bought in welcome
    w = sends[sends.flow == "welcome"]
    s["welcome"] = dict(entered=int(w[w.email_id == "W1"].customer_id.nunique()),
                        buyers=int(orders[(orders.source == "welcome") & (orders.status != "cancelled")].customer_id.nunique()))
    rec = orders[orders.source.isin(["cart", "checkout", "browse"]) & (orders.status != "cancelled")]
    s["welcome"]["recovered_in_window"] = int(rec.merge(prof[["customer_id", "signed_up_at"]], on="customer_id")
                                              .pipe(lambda d: ((pd.to_datetime(d.ordered_at) - pd.to_datetime(d.signed_up_at)).dt.days <= 9).sum()))
    # reviews and referrals
    s["reviews"] = int((ev.event_type == "submitted_review").sum())
    s["referrals"] = int((ev.event_type == "shared_referral").sum())
    s["quiz_answers"] = {k: int(v) for k, v in prof[prof.skin_concern.fillna("") != ""].skin_concern.value_counts().items()}
    s["welcome_map"] = welcome_map(prof, orders, sends)
    s["welcome_stories"] = welcome_stories(prof, orders, ev, sends)
    s["segments"] = [dict(stage=k, count=int(v)) for k, v in prof.lifecycle_stage.value_counts().items()]
    s["vip"] = [dict(tier=k, count=int(v)) for k, v in prof[prof.vip_tier != ""].vip_tier.value_counts().items()]
    grid = rfm.groupby(["R_score", "F_score"]).size().reset_index(name="n")
    s["rfm_grid"] = [dict(r=int(a), f=int(b), n=int(n)) for a, b, n in grid.itertuples(index=False)]
    # cohort repeat rates by first-order quarter
    fo = good.sort_values("ordered_at").groupby("customer_id").ordered_at.apply(list)
    coh = defaultdict(lambda: [0, 0, 0, 0])
    for cid, ts in fo.items():
        f = pd.Timestamp(ts[0])
        if f > pd.Timestamp(AS_OF) - pd.Timedelta(days=180):
            continue
        q = f"{f.year} Q{(f.month-1)//3+1}"
        coh[q][0] += 1
        for j, d in enumerate([60, 90, 180]):
            if any(pd.Timestamp(t) - f <= pd.Timedelta(days=d) for t in ts[1:]):
                coh[q][j + 1] += 1
    s["cohorts"] = [dict(cohort=k, customers=v[0], repeat_60=round(v[1]/v[0], 4), repeat_90=round(v[2]/v[0], 4), repeat_180=round(v[3]/v[0], 4)) for k, v in sorted(coh.items())]
    pi = items.merge(orders[["order_id", "status", "order_number"]], on="order_id")
    pi = pi[pi.status == "delivered"]
    prod_rows = []
    for p in PRODUCTS:
        x = pi[pi.product_id == p[0]]
        prod_rows.append(dict(id=p[0], name=p[1], category=p[2], price=p[3], unit_cost=p[4], days_supply=p[5],
                              units=int(len(x)), first_order_units=int((x.order_number == 1).sum())))
    s["products"] = prod_rows
    (SITE / "summary.json").write_text(json.dumps(s, indent=1))

    # sample profiles for the profile explorer
    rng = np.random.default_rng(7)
    c_ids = prof[prof.delivered_orders > 0].customer_id.to_numpy()
    n_ids = prof[prof.delivered_orders == 0].customer_id.to_numpy()
    multi = prof[prof.delivered_orders >= 3].customer_id.to_numpy()
    pick = list(rng.choice(multi, 40, replace=False)) + list(rng.choice(c_ids, 80, replace=False)) + list(rng.choice(n_ids, 40, replace=False))
    pick = list(dict.fromkeys(pick))
    pset = set(pick)
    evs = ev[ev.customer_id.isin(pset)]
    snd = sends[sends.customer_id.isin(pset)]
    od = orders[orders.customer_id.isin(pset)]
    out = []
    pr = prof.set_index("customer_id")
    for cid in pick:
        r = pr.loc[cid]
        tl = [dict(t=iso(t), k=k, p=p or "", d=d or "") for t, k, p, d in evs[evs.customer_id == cid][["ts", "event_type", "product_id", "detail"]].itertuples(index=False)]
        tl += [dict(t=iso(t), k="email", p=e, d=("ordered" if o else "clicked" if c else "opened" if op else "sent"))
               for t, e, op, c, o in snd[snd.customer_id == cid][["sent_at", "email_id", "opened", "clicked", "ordered"]].itertuples(index=False)]
        tl.sort(key=lambda x: x["t"])
        oo = [dict(id=o.order_id, t=iso(o.ordered_at), rev=o.revenue_usd, src=o.source, st=o.status) for o in od[od.customer_id == cid].itertuples()]
        out.append(dict(id=cid, state=r.state, channel=r.acquisition_channel, signed_up=iso(r.signed_up_at), stage=r.lifecycle_stage,
                        tier=r.vip_tier, skin=r.skin_concern if r.skin_concern == r.skin_concern else "", source=r.signup_source, orders=int(r.delivered_orders), ltv=float(r.lifetime_revenue_usd),
                        subscribed=bool(r.email_consent), timeline=tl[:80], order_list=oo))
    (SITE / "profiles_sample.json").write_text(json.dumps(out, separators=(",", ":")))


if __name__ == "__main__":
    profiles, sim = run()
    export(profiles, sim)
