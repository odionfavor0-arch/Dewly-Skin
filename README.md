# Dewly Skin: lifecycle marketing portfolio

A complete email lifecycle system for **Dewly Skin**, a fictional US direct-to-consumer skincare brand. It has eight flows, a blueprint for every email, and a simulated 24-month dataset of 26,525 subscribers and 5,000 customers. Every number on the site is calculated from that dataset.

> All data is simulated for portfolio purposes. Dewly Skin is not a real company, and nothing here is a client result.

## What's inside

| Part | Where | What it shows |
|---|---|---|
| Website | `src/` (React + Vite) | Overview, an animated welcome-flow map where dots are subscribers, all eight flows with an email blueprint per email, customer segments, a profile explorer, revenue by source, a welcome-flow calculator and sized A/B tests |
| Flow specs | `docs/flow-specifications.md` | Trigger, entry, exits, rules, timing, goal, subject, preview text and wireframe for all 32 emails, with their results in the data. Generated from `src/flows.js`, so it always matches the site |
| Data generator | `analytics/python/generate_data.py` | Simulates each subscriber through time: pop-up visit, welcome emails, abandoned carts, first order, delivery, review, reorder, win-back, VIP |
| Validation | `analytics/python/validate.py` | 35 checks the data must pass, for example no order before sign-up and gross profit = revenue − product cost |
| SQL | `analytics/sql/core_queries.sql` | Revenue by source, email funnels, 9-day conversion by sign-up month, repeat rate by cohort, RFM segments, cart-to-order timing |
| Data | `data/` | Eight CSV tables plus `dewly_skin.sqlite` |
| Media | `docs/media/` | GIFs and a video of the welcome flow animation, for posts and presentations |
| Docs | `docs/` | Strategy, Klaviyo build plan, data dictionary, testing plan, governance, deployment, case study (PDF) |

## The eight flows

| Flow | Trigger | Emails | Job |
|---|---|---|---|
| Welcome | Joins through the pop-up | Offer at once, then a 1-hour behavioral decision, all inside welcome: Path A browses → product education, objections, reviews; Path B adds to cart → code on their cart, then reassurance; Path C no action → brand education. Anyone without an order → nurture series inside 10 days | First order |
| Browse recovery | Product view, no cart for 60 min | 2 | Bring back browsers, with no discount |
| Cart recovery | Cart, no checkout for 60 min | 3 | Recover the cart |
| Checkout recovery | Checkout, no order for 60 min | 3 | Remove the last doubt about shipping or returns |
| Post-purchase | Order delivered | 5 over 30 days | Make the product work, get a review, start referrals |
| Replenishment | Days of supply for the product | 2 | Reorder before they run out |
| Win-back | 90 days with no order | 3 | Bring back lapsed customers; only the last email carries an offer |
| VIP | 12-month spend reaches $200 | 2 | Recognition, early access, referral |

## Headline numbers (simulated)

- 5,000 customers from 26,525 pop-up sign-ups over 24 months
- 4.0% sign-up rate, 41,946 visitors in October 2026
- $393,633 delivered revenue at a 70% gross margin after product cost
- Flows bring in 48% of revenue; the welcome flow brings in $130,080
- 32% of customers ordered more than once

## Run it

```bash
npm install
npm run data      # rebuild the dataset and run all 35 checks (needs Python 3.11+, pandas, numpy)
node analytics/build_flow_docs.mjs   # regenerate docs/flow-specifications.md
npm run dev       # local site
npm run build     # production build in dist/
```

The generator uses a fixed seed, so every run gives the same data.

## Deploy to GitHub Pages

Push to `main`. The workflow in `.github/workflows/ci.yml` rebuilds the data, runs the checks, builds the site and publishes it to GitHub Pages. In the repository settings, set Pages → Source to "GitHub Actions". Details are in `docs/deployment.md`.

## What the data is, and is not

- Rates are assumptions at plausible levels for a small DTC brand. They are not benchmarks.
- Campaign emails are not simulated one by one. Campaign revenue is the orders not credited to a flow.
- Ad spend is not modelled, so there is no ROAS or CAC. Made-up costs would make the money numbers look more certain than they are.
- An order is credited to the last flow email the person clicked before ordering. That shows which email was closest to the sale, not how much the email caused. Measuring that needs a holdout group.
- No live Klaviyo account is connected. `docs/klaviyo-implementation.md` is the build plan.

Built by Favour Osereme Odion, lifecycle and email marketing.
