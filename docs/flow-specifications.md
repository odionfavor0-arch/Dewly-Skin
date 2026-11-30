# Flow specifications

Generated from `src/flows.js` and `src/data/summary.json` by `node analytics/build_flow_docs.mjs`. Numbers are from the simulated dataset (as of 2026-10-31).

Priority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.

## Welcome

**Job:** Turn a pop-up subscriber into a first order, then hand them to post-purchase for the second.

**Trigger:** Joins the email list through the website pop-up.

**Who enters:** Has given marketing consent and has never placed an order.

**Flow logic**

| Component | How this flow handles it |
|---|---|
| Trigger | Joins the email list through the website pop-up. |
| Entry filters | Has given marketing consent, and has never placed an order. This flow is for new subscribers only; anyone who opts in at checkout goes straight to post-purchase. |
| Flow filters | Checked before every email: has not ordered since entering, and is still subscribed. Before each series email, one more check: added to cart since the last email? If yes, the Path B emails go first. |
| Frequency | Two emails on day 0 (the offer and one behavior-based follow-up), then no more than one a day. No more than four marketing emails a week, campaigns included. No campaigns during the 10 days. |
| Timing | Offer straight away. Behavioral decision after 1 hour. Browsers get product education 1 hour after their last product view; cart adders get their cart email 1 hour after the cart; people taking no action get brand education 5 hours after joining. Later emails go at 10am in the subscriber's timezone, never between 9pm and 8am. The code expires at the end of day 10. |
| Priority | Welcome owns a subscriber's first 10 days. Browse, cart and checkout recovery do not send to anyone in welcome, and campaigns are paused, so the subscriber hears one consistent story. Cart intent is handled inside this flow by the Path B emails. |
| Exit conditions | Places an order: leaves at once (post-purchase picks them up from there). Unsubscribes: leaves. Day 10 without an order: split by engagement into hidden buyers, campaigns, or low frequency. |

**Structure:** W1 offer straight away → wait 1 hour → behavioral decision. Path A, browses (viewed a product, no cart): WPE product education 1 hour after browsing → 10am next day → added to cart? yes = move to the Path B emails / no = WPO objections, reviews and a cross-sell. Path B, adds to cart (or starts checkout): WCB1 your code works on your cart, 1 hour after the cart → 10am next day → WCB2 questions before you buy. Path A browsers who add to cart move to WCB1. Path C, no further action: WBE brand education the same day → 10am next day → clicked? yes = WOH objection handling / no = WNA a new angle. Anyone still without an order → nurture series: S2 problem to solution (day 2), S3 positioning (day 4), S4 relationship (day 5), S5 proof (day 7), S6 offer reminder (day 9). Day 10: code expires → split by engagement. Before each series email: added to cart since the last email? Yes = the Path B emails go first. An order at any step exits the flow. Browse, cart and checkout recovery do not send to anyone in welcome.

**Exits and hand-offs**
- Places an order: post-purchase.

**Rules**


| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Straight away | all | The offer | Give them the offer they signed up for, so they can keep shopping now. | Your 10% off is here, {first_name\|there} | 26,525 | 11.78% | 3.06% | $37,589 |
| 2 | 1 hour after browsing | A | Product education | Teach the product they are looking at right now: what it does, who it is for, how to use it. | What the {last_viewed_product} actually does | 5,006 | 10.75% | 2.50% | $4,039 |
| 3 | Next day, 10am | A | Objections, reviews and a cross-sell | Answer the doubts about that product, show people who used it, and suggest what goes with it. | Will the {last_viewed_product} work on your skin? | 4,595 | 9.58% | 2.46% | $3,681 |
| 4 | 1 hour after the cart | B | Your code works on your cart | Remind them their 10% applies to the exact items in their cart, and make finishing one tap. | Your 10% is ready for your cart | 4,596 | 17.91% | 7.57% | $14,487 |
| 5 | Next day, 10am | B | Questions before you buy? | Remove the doubts that stop people at the cart: shipping, returns, and whether it suits their skin. | A few answers before you decide | 4,235 | 10.18% | 3.68% | $6,541 |
| 6 | Same day, 5 hours in | brand | Brand education: a myth | Introduce the brand by correcting a myth, so Dewly becomes the one that tells the truth. | The skincare myth we hear every week | 19,319 | 6.01% | 0.84% | $7,374 |
| 7 | Next day, 10am | brand | Objection handling: what's stopping you? | Ask what is holding them back, and answer it. Their tap tells us how engaged they are and why. | Can we ask what's stopping you? | 994 | 13.08% | 1.41% | $659 |
| 8 | Next day, 10am | brand | A new angle: shop by concern | Try a different way in for people who ignored the brand email. | Start with what bothers your skin | 18,110 | 4.86% | 0.80% | $6,410 |
| 9 | Day 2 | series | Problem to solution | Name the pain point at the very top, then show the product as the answer. | Skin tight by noon, shiny by 3? | 23,593 | 4.26% | 0.70% | $7,473 |
| 10 | Day 4 | series | Positioning | Back the product fully and compare it honestly with the alternatives. | Why 3 steps beats 10 | 23,924 | 4.05% | 0.76% | $9,220 |
| 11 | Day 5 | series | Relationship: the brand story | Tell why Dewly exists, tied to the same pain point, not copied from the About page. | I made Dewly because my own skin gave up | 23,645 | 3.25% | 0.46% | $5,156 |
| 12 | Day 7 | series | Proof: one strong review | Let one detailed review do the selling, with the product details underneath. | "I stopped wearing foundation" | 23,362 | 4.32% | 0.95% | $9,687 |
| 13 | Day 9 | series | Offer reminder | Remind them the code ends tomorrow. Same style as email 1. | Your 10% ends tomorrow | 22,941 | 5.95% | 1.73% | $17,765 |

**Email blueprints**

*W1, The offer.* Preview text: "WELCOME10 is ready. Here's where to start." Watch: Clicks on the code block and the main button, and orders in the first hour.

1. Preheader — Your 10% is inside. Start with your skin concern.
1. Logo — links home
1. Hero image or GIF — texture shot of the bestseller
1. Welcome copy with the code — two lines: who Dewly is, then WELCOME10, good for 10 days
1. Shop with my 10% — goes to the bestsellers landing page
1. Shop by concern — four tiles: breakouts, dryness, dullness, sensitivity
1. Bestseller: Barrier Repair Serum / Starter: Dew Routine Trio — product discovery
1. Socials with loyalty — follow us and earn 50 points
1. Footer — address, unsubscribe

*WPE, Product education.* Preview text: "Who it's for, how to use it, and what's inside." Watch: Clicks, adds to cart, and orders of that exact product.

1. Preheader
1. Logo
1. The product they viewed — dynamic, from the Viewed Product event
1. What it does / Who it's for / How to use it — one line each
1. Ingredient spotlight — the one ingredient that does the work
1. Shop it with 10% off
1. Code strip — WELCOME10
1. Footer

*WPO, Objections, reviews and a cross-sell.* Preview text: "Honest answers, real reviews, and what to pair it with." Watch: Orders per send, and how many orders include the cross-sell.

1. Preheader
1. Logo
1. The product they viewed
1. Will it break me out? — purging vs reaction, in plain words
1. How long until I see results? — 2, 4 and 8 weeks
1. Two reviews of this product — with skin type
1. Pairs with: Cloud Gel Cleanser / Pairs with: Clear Day SPF — the cross-sell
1. Get it with 10% off
1. Footer

*WCB1, Your code works on your cart.* Preview text: "Everything you picked is saved, with WELCOME10 applied." Watch: Orders per send. This should be the strongest email in the flow.

1. Preheader
1. Logo
1. Welcome copy with the code — WELCOME10 is already applied to your cart
1. Their cart — product images, names, prices, total after 10% off
1. Finish my order — rebuilds the cart with the code applied
1. Free shipping over $50 — only if true for this cart
1. Footer

*WCB2, Questions before you buy?.* Preview text: "Shipping times, 30-day returns, and reviews of what's in your cart." Watch: Orders per send and replies.

1. Preheader
1. Logo
1. Ships in 2-4 days / 30-day returns, even opened / Made for sensitive skin — the three common doubts
1. Reviews of their cart items — two, with skin type
1. Their cart, small
1. Use my 10%
1. Footer

*WBE, Brand education: a myth.* Preview text: "Oily skin still needs moisturizer. Here's why." Watch: Clicks. A click decides the next email.

1. Preheader
1. Logo
1. Myth headline — "Oily skin doesn't need moisturizer"
1. The fact, in three lines
1. How Dewly is made because of it — one short paragraph
1. Breakouts / Dryness / Dullness / Sensitivity — bestseller for each concern
1. Find what my skin needs
1. Code strip — WELCOME10
1. Footer

*WOH, Objection handling: what's stopping you?.* Preview text: "One tap. We'll answer it straight." Watch: Taps on the answers, then orders.

1. Preheader
1. Logo
1. One question — What's stopping you?
1. Not sure it suits me / Price / Too many products / Just looking — each tap saves a reason and opens a page that answers it
1. Short note from the founder
1. Footer

*WNA, A new angle: shop by concern.* Preview text: "Tap one. We'll show you where to start." Watch: Concern taps (they save skin_concern) and orders.

1. Preheader
1. Logo
1. Headline: what's bugging your skin?
1. Breakouts / Dryness / Dullness / Sensitivity — each tap saves skin_concern
1. Bestseller / Starter trio
1. Use my 10%
1. Footer

*S2, Problem to solution.* Preview text: "That's a barrier problem, not an oil problem." Watch: Clicks and orders.

1. Preheader
1. Logo
1. The pain point, in their words — first thing they read
1. Why it happens — two lines
1. The product that fixes it — Barrier Repair Serum, with the one ingredient
1. Fix my barrier
1. Footer

*S3, Positioning.* Preview text: "Dewly next to the usual routine, side by side." Watch: Clicks and orders.

1. Preheader
1. Logo
1. Comparison table — Dewly vs a 10-step routine vs drugstore
1. What we leave out, and why
1. See the 3-step routine
1. Footer

*S4, Relationship: the brand story.* Preview text: "The routine I couldn't find in a store." Watch: Replies and clicks.

1. Preheader
1. Logo
1. Founder photo — a real person
1. The problem she had — the same pain point as email 2
1. What she built
1. Meet the routine
1. Footer

*S5, Proof: one strong review.* Preview text: "One review, eight weeks in." Watch: Orders per send.

1. Preheader
1. Logo
1. One review, large — name, skin type, weeks used
1. Before / After — with written consent
1. Product details — price, size, what's in it
1. Try it with 10% off
1. Footer

*S6, Offer reminder.* Preview text: "WELCOME10 expires at midnight." Watch: Orders. This should be the best earner of the series.

1. Preheader — states the deadline
1. Logo
1. Deadline headline — a real date, no fake countdown
1. Code copy with WELCOME10 — expiry date under it
1. Use my 10%
1. Picks for their concern — or bestsellers
1. Footer

Ends: Day 10, code expires, engagement split. 

## Browse recovery

**Job:** Bring back someone who looked at a product and left without adding it to cart.

**Trigger:** Viewed a product, then 60 minutes with no add to cart.

**Who enters:** Subscribed, and not in the welcome flow. Lowest priority of the three recovery flows.

**Exits and hand-offs**
- Adds to cart: cart recovery takes over.
- Orders anything: leaves.
- Any email in the last 16 hours: skipped completely.

**Rules**
- Lowest priority of the three recovery flows.
- Shows the product they looked at, not a generic bestseller grid.
- No discount. Browsing is low intent, and a code here trains people to window-shop for codes.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | all | Still thinking about it? | Remind them of the exact product while they still remember it. | Still thinking about the {product_name}? | 19,634 | 6.64% | 0.65% | $4,505 |
| 2 | Day 2 | all | How it works on skin like yours | Answer the question that stopped them: is it right for my skin? | Is the {product_name} right for your skin? | 19,374 | 4.51% | 0.25% | $1,847 |

**Email blueprints**

*B1, Still thinking about it?.* Preview text: "Here's what it does, in 20 seconds." Watch: Click rate. Orders are a bonus at this stage.

1. Preheader
1. Logo
1. Product they viewed — dynamic image and name
1. 3 benefits — short, skin-first wording
1. Take another look — goes to that product page
1. Similar product / Similar product — same category
1. Footer

*B2, How it works on skin like yours.* Preview text: "A 30-second guide by skin type." Watch: Click rate, and whether it beats B1 on orders per send.

1. Preheader
1. Logo
1. Skin type table — dry, oily, combination, sensitive
1. How to use it — AM or PM, how much
1. One review — from someone with a matching skin type
1. Shop the {product_name}
1. Footer

Ends: Day 2, flow ends. No third email. Low intent does not earn more pressure.

## Cart recovery

**Job:** Recover carts left before checkout.

**Trigger:** Added to cart, then 60 minutes with no checkout started.

**Who enters:** Subscribed, and not in the welcome flow (welcome handles carts in a subscriber's first 10 days). Higher priority than browse, lower than checkout.

**Exits and hand-offs**
- Starts checkout: checkout recovery takes over.
- Orders: leaves.
- Cart emptied: leaves.

**Rules**
- The cart is shown exactly as they left it, with a link that rebuilds it.
- Within the welcome window, WELCOME10 still applies and is shown.
- No new discount after the welcome window. Email 2 answers questions instead.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | all | Your cart is saved | Get them back to the cart while the decision is fresh. | You left something in your cart | 3,941 | 15.20% | 4.59% | $6,574 |
| 2 | Day 1 | all | Questions before you buy? | Remove the doubt that is stopping the order. | A few answers before you decide | 3,748 | 8.11% | 1.07% | $1,568 |
| 3 | Day 3 | all | Still here | A last, polite nudge before the flow lets go. | Your cart is still here | 3,684 | 5.40% | 1.03% | $1,421 |

**Email blueprints**

*C1, Your cart is saved.* Preview text: "Your {product_name} is saved. Pick up where you left off." Watch: Placed order rate per send.

1. Preheader
1. Logo
1. Cart block — product image, name, price, quantity
1. Return to my cart — rebuilds the cart
1. Free shipping over $50 — only if true for the cart
1. Help line — reply to this email with questions
1. Footer

*C2, Questions before you buy?.* Preview text: "Ingredients, routine order and our 30-day return promise." Watch: Orders per send, and replies.

1. Preheader
1. Logo
1. FAQ headline
1. 3 questions answered — sensitive skin, routine order, returns
1. Cart reminder — small row with the product
1. Finish my order
1. Footer

*C3, Still here.* Preview text: "We'll stop reminding you after this one." Watch: Orders per send and unsubscribe rate.

1. Preheader
1. Logo
1. Cart block
1. One review of that product
1. Return to my cart
1. Footer

Ends: Day 3, flow ends. Cart stays saved for 30 days.

## Checkout recovery

**Job:** Recover checkouts that stopped at shipping or payment.

**Trigger:** Started checkout, then 60 minutes with no order.

**Who enters:** Subscribed, and not in the welcome flow. Highest priority of all recovery flows.

**Exits and hand-offs**
- Orders: leaves.
- Payment failed twice: hands off to customer support instead.

**Rules**
- Never shows payment details or a partial card number.
- Email 2 answers shipping and returns, the two most common reasons for stopping here.
- Pauses the welcome flow for 24 hours.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | all | Finish your order | Get them back into checkout with one tap. | Your order is almost done | 3,207 | 18.37% | 2.37% | $2,722 |
| 2 | Day 1 | all | Shipping and returns, answered | Answer the questions people stop on. | Shipping, returns and everything in between | 3,118 | 10.26% | 0.90% | $939 |
| 3 | Day 2 | all | Last reminder | One final reminder before the checkout expires. | Last reminder about your order | 3,079 | 7.76% | 0.55% | $564 |

**Email blueprints**

*K1, Finish your order.* Preview text: "Everything is saved. It takes 30 seconds to finish." Watch: Placed order rate per send.

1. Preheader
1. Logo
1. Order summary — items, subtotal, code applied
1. Finish checkout — reopens the saved checkout
1. Shipping times — by region
1. Footer

*K2, Shipping and returns, answered.* Preview text: "Free returns for 30 days, even if it's opened." Watch: Orders per send.

1. Preheader
1. Logo
1. Promise block — shipping, returns, support
1. Order summary — small
1. Finish checkout
1. Footer

*K3, Last reminder.* Preview text: "Your saved checkout closes soon." Watch: Orders per send and unsubscribes.

1. Preheader
1. Logo
1. Order summary
1. Finish checkout
1. Footer

Ends: Day 2, flow ends. Checkout link stays live for 7 days.

## Post-purchase

**Job:** Make the first product work, so the second order happens.

**Trigger:** Order delivered (from the shipping carrier event, not the order date).

**Who enters:** Full series after the first order. Repeat orders get emails 1 and 3 only.

**Exits and hand-offs**
- A new order restarts the series from that order.
- Refund requested: stops, support follows up.

**Rules**
- Timed from delivery, so nobody gets "how to use it" before the box arrives.
- Email 3 asks for a review 14 days after delivery, once the skin has had time to react.
- Email 5 introduces referral only after the customer has had a month with the product.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 1 | all | How to use it | Help them use the product correctly from day one. | How to get the most from your {product_name} | 7,613 | 14.75% | 0.00% | $0 |
| 2 | Day 4 | all | Your AM and PM routine | Place their product inside a full routine. | Where your {product_name} fits in your routine | 4,798 | 8.23% | 0.00% | $0 |
| 3 | Day 14 | all | How is your skin? | Collect a review while the result is fresh. | Two weeks in. How's your skin? | 7,274 | 9.72% | 0.00% | $0 |
| 4 | Day 21 | all | Pairs well with | Suggest the one product that completes their routine. | The step that goes with your {product_name} | 4,501 | 6.15% | 0.58% | $1,345 |
| 5 | Day 30 | all | Give $10, get $10 | Turn a happy customer into a referral. | Give a friend $10 off Dewly | 4,211 | 3.78% | 0.00% | $0 |

**Email blueprints**

*P1, How to use it.* Preview text: "How much to use, when, and what to pair it with." Watch: Click rate on the how-to video.

1. Preheader
1. Logo
1. Product they bought — dynamic
1. How much / When / With what — one line each
1. Watch the 30-second how-to
1. Footer

*P2, Your AM and PM routine.* Preview text: "Morning and night, in order." Watch: Click rate.

1. Preheader
1. Logo
1. Morning steps / Night steps — their product highlighted
1. Skin type note — uses skin_type if known
1. See the full routine
1. Footer

*P3, How is your skin?.* Preview text: "Tap a star. It takes 10 seconds." Watch: Reviews submitted per send.

1. Preheader
1. Logo
1. Star row — each star opens the review form
1. Why reviews matter — one line
1. Footer

*P4, Pairs well with.* Preview text: "Picked for the routine you started." Watch: Orders per send.

1. Preheader
1. Logo
1. One matching product — rule-based pairing
1. Why they pair — 2 lines
1. Add it to my routine
1. Footer

*P5, Give $10, get $10.* Preview text: "You get $10 too when they order." Watch: Referral links shared.

1. Preheader
1. Logo
1. Referral offer — $10 for them, $10 for you
1. Share my link
1. Terms — one line
1. Footer

Ends: Day 30, hands off to replenishment. Replenishment is already counting down.

## Replenishment

**Job:** Remind customers just before they run out.

**Trigger:** Days of supply for the product they bought (45 to 90 days, set per product).

**Who enters:** Uses the product in the order that runs out first.

**Exits and hand-offs**
- Orders again: the countdown restarts from the new order.
- Unsubscribes: leaves.

**Rules**
- Email 1 goes 7 days before the product should run out.
- Email 2 goes 5 days after the expected run-out date.
- No discount. Running out is reason enough.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Supply − 7 days | all | Running low? | Get the reorder before they run out. | Running low on {product_name}? | 5,726 | 16.01% | 5.80% | $17,623 |
| 2 | Supply + 5 days | all | Your refill, one tap away | Catch the people who ran out and did not reorder. | Your {product_name} refill is ready | 4,898 | 10.74% | 2.88% | $7,906 |

**Email blueprints**

*R1, Running low?.* Preview text: "Reorder in one tap, delivered before you run out." Watch: Orders per send.

1. Preheader
1. Logo
1. Product they bought — with size and price
1. Reorder now — one-tap reorder link
1. Subscribe and save — optional, one line
1. Footer

*R2, Your refill, one tap away.* Preview text: "Same product, same price, in 2 to 4 days." Watch: Orders per send.

1. Preheader
1. Logo
1. Product they bought
1. Reorder now
1. One review
1. Footer

Ends: Run-out + 5 days, flow ends. Win-back starts at day 90 if they still have not ordered.

## Win-back

**Job:** Bring back customers who have gone 90 days without an order.

**Trigger:** 90 days since the last delivered order.

**Who enters:** Customers only. Non-buyers are handled by newsletter sunset rules.

**Exits and hand-offs**
- Orders: leaves and enters post-purchase.
- No opens or clicks in all three: moved to a low-frequency segment.

**Rules**
- Email 1 leads with the routine they had, not a discount.
- Email 2 asks what changed and offers a preference update.
- Only email 3 carries an offer: BACK15, single-use.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 90 | all | We saved your routine | Remind them what worked for them. | Your Dewly routine is saved | 3,666 | 6.82% | 2.70% | $5,452 |
| 2 | Day 97 | all | What changed? | Learn why they stopped, and keep the relationship. | Can we ask you something? | 3,417 | 4.83% | 1.32% | $2,592 |
| 3 | Day 111 | all | 15% to come back | Use the one offer in the flow on the people still undecided. | 15% off your next order, just for you | 3,161 | 7.88% | 2.15% | $3,035 |

**Email blueprints**

*X1, We saved your routine.* Preview text: "The products you used, ready to reorder." Watch: Orders per send.

1. Preheader
1. Logo
1. Their past products — dynamic
1. Reorder my routine
1. What's new — one new product, one line
1. Footer

*X2, What changed?.* Preview text: "One tap tells us what to send you, or not." Watch: Preference clicks and replies.

1. Preheader
1. Logo
1. One question — What changed?
1. Too pricey / Skin changed / Just busy — each saves a reason
1. Email less often link
1. Footer

*X3, 15% to come back.* Preview text: "BACK15 works once, for the next 7 days." Watch: Orders per send, and margin after the discount.

1. Preheader
1. Logo
1. Code box · BACK15 — expiry date under it
1. Their product / New product
1. Use my 15%
1. Footer

Ends: Day 111, flow ends. Silent customers move to a low-frequency segment.

## VIP

**Job:** Recognize the best customers and turn them into advocates.

**Trigger:** 12-month spend reaches $200.

**Who enters:** Once per customer.

**Exits and hand-offs**
- Refund that drops spend below $200: tier reviewed at next calculation.

**Rules**
- Recognition first, no discount.
- Early access to launches, 48 hours before everyone else.
- Referral link shown again, since VIPs refer most.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 1 | all | You're a Dewly VIP | Make them feel noticed. | You're officially a Dewly VIP | 299 | 20.07% | 0.00% | $0 |
| 2 | Day 8 | all | Early access | Deliver the first benefit and ask for a referral. | You get it first: our new launch | 288 | 15.97% | 0.00% | $0 |

**Email blueprints**

*V1, You're a Dewly VIP.* Preview text: "Here's what that means for you." Watch: Open rate and replies.

1. Preheader
1. Logo
1. VIP welcome — personal note from the founder
1. Early access / Free shipping / Birthday gift — the three benefits
1. See my benefits
1. Footer

*V2, Early access.* Preview text: "48 hours before anyone else." Watch: Click rate and referral links shared.

1. Preheader
1. Logo
1. New product
1. Shop early
1. Referral link — give $10, get $10
1. Footer

Ends: Day 8, joins the vip segment. Gets launch emails 48 hours early from now on.
