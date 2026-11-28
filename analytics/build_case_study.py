"""Build docs/case-study.html (and a PDF with headless Chrome, if available) from the data summary."""
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
S = json.loads((ROOT / "src" / "data" / "summary.json").read_text())
T = S["totals"]
F = {e["email_id"]: e for es in S["flows"].values() for e in es}
fmt = lambda n: f"{round(n):,}"
usd = lambda n: f"${round(n):,}"
pct = lambda a, d=1: f"{a*100:.{d}f}%"
seg = {s["stage"]: s["count"] for s in S["segments"]}
flow_rev = sum(r["revenue"] for r in S["revenue_by_source"] if r["source"] not in ("Campaigns", "Direct and organic"))
lapsed = (seg.get("Lapsed", 0) + seg.get("Inactive", 0)) / T["customers"]

flows = [("Welcome", "Pop-up sign-up", "W", 5), ("Browse recovery", "Viewed, no cart, 60 min", "B", 2),
         ("Cart recovery", "Cart, no checkout, 60 min", "C", 3), ("Checkout recovery", "Checkout, no order, 60 min", "K", 3),
         ("Post-purchase", "Order delivered", "P", 5), ("Replenishment", "Days of supply", "R", 2),
         ("Win-back", "90 days, no order", "X", 3), ("VIP", "$200 in 12 months", "V", 2)]
rows = ""
for name, trig, pre, n in flows:
    es = [F[f"{pre}{i}"] for i in range(1, n + 1)]
    sent = sum(e["sent"] for e in es); orders = sum(e["orders"] for e in es); rev = sum(e["revenue"] for e in es)
    rows += f"<tr><td>{name}</td><td>{trig}</td><td class=n>{n}</td><td class=n>{fmt(sent)}</td><td class=n>{fmt(orders)}</td><td class=n>{usd(rev)}</td><td class=n>${rev/sent:.2f}</td></tr>"
src = "".join(f"<tr><td>{r['source']}</td><td class=n>{fmt(r['orders'])}</td><td class=n>{usd(r['revenue'])}</td><td class=n>{pct(r['revenue']/T['revenue_usd'])}</td></tr>" for r in S["revenue_by_source"])
w1, r1 = F["W1"], F["R1"]

html = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Dewly Skin case study</title>
<style>
@page {{ size: Letter; margin: 0.6in 0.65in; }}
body {{ font: 10.5pt/1.45 Figtree, 'Helvetica Neue', Arial, sans-serif; color: #221a1e; margin: 0; }}
h1 {{ font-size: 24pt; line-height: 1.1; margin: 0 0 6pt; }} h2 {{ font-size: 13pt; margin: 16pt 0 5pt; color: #0e5a55; }}
p {{ margin: 0 0 7pt; }} .muted {{ color: #6e5f66; font-size: 9pt; }}
.band {{ background: #f3dcd3; padding: 12pt 14pt; border-radius: 8pt; margin-bottom: 10pt; }}
.kpis {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8pt; margin: 10pt 0 0; }}
.kpis div {{ background: #fff; border-radius: 6pt; padding: 7pt 9pt; }} .kpis b {{ display: block; font-size: 15pt; }}
.kpis span {{ font-size: 8.5pt; color: #6e5f66; }}
table {{ width: 100%; border-collapse: collapse; font-size: 9.5pt; margin: 4pt 0 6pt; }}
th, td {{ text-align: left; padding: 4pt 6pt; border-bottom: 0.6pt solid #e6d8d2; }} th {{ color: #6e5f66; font-weight: 600; }}
.n {{ text-align: right; white-space: nowrap; }} ul {{ margin: 0 0 6pt; padding-left: 14pt; }} li {{ margin: 2pt 0; }}
.cols {{ display: grid; grid-template-columns: 1.15fr 1fr; gap: 16pt; }} .pb {{ break-before: page; }}
</style></head><body>
<div class="band">
<p class="muted">Lifecycle marketing case study · Favour Osereme Odion · simulated data, as of {S['as_of']}</p>
<h1>Dewly Skin: turning a pop-up sign-up into a second order</h1>
<p>Dewly Skin is a fictional US skincare brand selling seven products at $22 to $79. I designed its email lifecycle (eight flows, 25 emails, each with one job) and built a 24-month simulated dataset to test the system end to end.</p>
<div class="kpis">
<div><b>{fmt(T['customers'])}</b><span>customers from {fmt(T['profiles'])} sign-ups</span></div>
<div><b>{usd(T['revenue_usd'])}</b><span>delivered revenue, {pct(T['gross_margin'],0)} gross margin</span></div>
<div><b>{pct(flow_rev/T['revenue_usd'],0)}</b><span>of revenue from flows</span></div>
<div><b>{pct(T['repeat_rate'],0)}</b><span>of customers ordered again</span></div>
</div></div>

<h2>The problem</h2>
<p>About {pct(T['signup_rate_last_month'])} of visitors join through a 10%-off pop-up. Most come from TikTok, Instagram and Meta ads and arrive curious, not ready to buy. The average first order is ${T['first_order_aov_usd']:.2f}, so the business depends on a second order. That depends on the first product working, and on the customer reordering before it runs out.</p>

<h2>What I built</h2>
<table><thead><tr><th>Flow</th><th>Trigger</th><th class=n>Emails</th><th class=n>Sent</th><th class=n>Orders</th><th class=n>Revenue</th><th class=n>Per send</th></tr></thead><tbody>{rows}</tbody></table>
<ul>
<li><b>One job per email.</b> Each email has a goal, subject line, preview text, a block-by-block wireframe and one number to watch.</li>
<li><b>Timed from behavior.</b> Post-purchase counts from delivery, replenishment from each product's days of supply, and welcome emails 2 to 5 send at 10am in the subscriber's own timezone.</li>
<li><b>Higher intent wins.</b> Checkout recovery outranks cart, cart outranks welcome, and welcome outranks browse. Browse recovery is skipped if any email went out in the last 16 hours.</li>
<li><b>Two discounts only.</b> WELCOME10 for the first order, BACK15 in the last win-back email. Recovery emails answer questions instead.</li>
</ul>

<div class="pb"></div>
<h2>Results in the simulation</h2>
<div class="cols"><div>
<table><thead><tr><th>Source</th><th class=n>Orders</th><th class=n>Revenue</th><th class=n>Share</th></tr></thead><tbody>{src}</tbody></table>
<p class="muted">An order is credited to the last flow email clicked before it. Campaigns are not simulated email by email.</p>
</div><div>
<ul>
<li>Welcome email 1 reaches everyone and earns {usd(w1['revenue'])}, {pct(w1['orders']/w1['sent'],2)} orders per send.</li>
<li>Welcome emails 2 to 4 each earn under 1% orders per send. The skin quiz (email 3) is worth keeping because it records skin type for {fmt(sum(S['quiz_answers'].values()))} people.</li>
<li>Replenishment email 1 earns ${r1['revenue']/r1['sent']:.2f} per send, the highest of any email.</li>
<li>{pct(lapsed,0)} of customers have gone more than 90 days without an order.</li>
</ul></div></div>

<h2>What I would do next</h2>
<ul>
<li>Move effort to retention: replenishment by skin type, and a second win-back path for customers with two or more orders.</li>
<li>Test the skin quiz as welcome email 2, so every later email can use skin type sooner.</li>
<li>Test a 4-hour cart reminder against 60 minutes before adding more cart emails.</li>
<li>Keep a 10% holdout on welcome and win-back to measure what the flows add, not just what they are credited with.</li>
</ul>

<h2>How the data was built</h2>
<p>A Python script follows each subscriber through time: the pop-up visit, welcome emails, abandoned carts, first order, delivery, review, reorder and win-back. Because it simulates people instead of filling columns at random, the tables agree with each other. 32 automated checks confirm it: no order before sign-up, gross profit equals revenue minus product cost on every order, every lifecycle stage follows its rule, and every number on the site matches the CSV files.</p>
<p class="muted">All data is simulated. Rates are assumptions, not observed results or benchmarks. Ad spend is not modelled, so no ROAS or CAC is reported. No live Klaviyo account is connected; the repository includes a Klaviyo build plan.</p>
</body></html>"""

out = ROOT / "docs" / "case-study.html"
out.write_text(html)
chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
if chrome:
    subprocess.run([chrome, "--headless", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={ROOT / 'docs' / 'case-study.pdf'}", out.as_uri()], check=True, capture_output=True)
    print("wrote docs/case-study.html and docs/case-study.pdf")
else:
    print("wrote docs/case-study.html (no Chrome found for the PDF)")
