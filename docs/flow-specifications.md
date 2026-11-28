# Flow specifications

Generated from `src/flows.js` and `src/data/summary.json` by `node analytics/build_flow_docs.mjs`. Numbers are from the simulated dataset (as of 2026-10-31).

Priority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.

## Welcome

**Job:** Turn a new subscriber into a first order, and teach the ones who aren't ready yet.

**Trigger:** Joins the list from any of five sources: website pop-up, skin quiz, Meta or TikTok lead ad, giveaway, or the live skin class (webinar). The source is saved on the profile as signup_source.

**Who enters:** Trigger filters: has never placed an order (people who opt in at checkout go straight to post-purchase), and did not come from a CRM import (old lists go through a re-permission flow first).

**Flow filter:** Checked before every email: placed order zero times since starting this flow, and still subscribed.

**Structure:** email 1 for everyone → wait until 10am next day → split: viewed a product since joining? Yes → product path (WP1 product education day 1, WP2 objections day 3, WP3 reviews day 5). No → brand path (WB1 routine day 1 → split: viewed a product since? Yes → WP2, WP3. No → WB2 myths day 3, WB3 proof day 5). Both → W5 last call day 7 → code expires day 9 → split by engagement: 3+ visits = hidden buyer; clicked or browsed = education track N1–N4 weekly from day 14; nothing = low-frequency campaigns.

**Exits and hand-offs**
- Places an order, at any step: leaves at once and enters post-purchase.
- Starts checkout or adds to cart, then stops for 60 minutes: checkout or cart recovery takes over and welcome pauses 24 hours.
- Unsubscribes: leaves at once.

**Rules**
- Email 1 waits 2 minutes so the profile and its source finish saving. Every later email sends at 10am in the subscriber's own timezone.
- No more than one flow email per person per day, and no more than four marketing emails a week, campaigns included.
- No campaigns during the first 3 days, so the welcome story is not interrupted.
- Quiet hours: nothing sends between 9pm and 8am local time.
- Browse recovery is switched off while someone is in welcome. The product path already does that job.
- Priority when flows compete: checkout recovery, then cart recovery, then welcome, then browse recovery.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 2 min | all | Your code and where to start | Get the first order while they are still on the site, and show them where to start. | Your 10% off is inside, {first_name\|there} | 26,525 | 11.87% | 3.14% | $38,265 |
| 2 | Day 1 | product | Meet the product you looked at | Teach what the product they browsed does, who it is for and how to use it. | What the {last_viewed_product} actually does | 7,223 | 9.40% | 2.40% | $6,050 |
| 3 | Day 3 | product | Will it work on my skin? | Answer the doubts that stop people buying skincare. | Will the {last_viewed_product} work on your skin? | 9,732 | 7.73% | 2.13% | $6,633 |
| 4 | Day 5 | product | Reviews from skin like yours | Show proof from people with the same concern. | What people with {skin_concern\|your skin} say | 9,439 | 7.45% | 2.29% | $7,050 |
| 5 | Day 1 | brand | Your routine starts here | Find out their skin concern, or use the one the quiz already gave us. | Start with one question: what's bugging your skin? | 18,303 | 5.58% | 0.91% | $7,888 |
| 6 | Day 3 | brand | Five skincare myths | Teach before selling, so the brand becomes the one they trust. | Five skincare myths we hear every week | 15,227 | 3.66% | 0.47% | $3,060 |
| 7 | Day 5 | brand | Real results, real timelines | Set honest expectations and show proof. | What 8 weeks of Dewly looks like | 15,046 | 3.09% | 0.56% | $3,434 |
| 8 | Day 7 | all | Last call | Turn the people still deciding into buyers before the code expires. | Your 10% ends in 48 hours | 24,004 | 6.51% | 2.05% | $20,156 |
| 9 | Day 14 | nurture | Routine basics | Keep teaching the people who engaged but did not buy. | The order you apply skincare matters | 13,031 | 3.48% | 0.37% | $2,400 |
| 10 | Day 21 | nurture | Ingredients 101 | Explain the four ingredients Dewly uses and why. | Ceramides, niacinamide, squalane, zinc | 12,701 | 2.86% | 0.33% | $2,341 |
| 11 | Day 28 | nurture | SPF, every day? | Answer a common question and introduce SPF. | Do you need SPF indoors? | 12,392 | 3.10% | 0.31% | $2,076 |
| 12 | Day 35 | nurture | Your questions, answered | Invite replies, then hand over to regular campaigns. | Ask us anything about your skin | 12,091 | 3.03% | 0.37% | $2,100 |

**Email blueprints**

*W1, Your code and where to start.* Preview text: "WELCOME10 works on your first order for 9 days. Here's where to start." Watch: Click rate on the code block and the main button.

1. Preheader — Your 10% is inside. Start with your skin concern.
1. Logo — links home
1. Hero image or GIF — texture shot of the bestseller
1. Welcome copy with the code — two lines: who Dewly is, then WELCOME10, good for 9 days
1. Shop with my 10% — goes to the bestsellers landing page
1. Shop by concern — four tiles: breakouts, dryness, dullness, sensitivity
1. Bestseller: Barrier Repair Serum / Starter: Dew Routine Trio — product discovery
1. Socials with loyalty — follow us and earn 50 points
1. Footer — address, unsubscribe

*WP1, Meet the product you looked at.* Preview text: "Who it's for, how to use it, and what's inside." Watch: Click rate, and orders of that exact product.

1. Preheader
1. Logo
1. The product they viewed — dynamic, from the Viewed Product event
1. What it does / Who it's for / How to use it — one line each
1. Ingredient spotlight — the one ingredient that does the work
1. Shop it with 10% off
1. Code strip — WELCOME10, ends day 9
1. Footer

*WP2, Will it work on my skin?.* Preview text: "Purging, sensitive skin, and how long results take." Watch: Orders per send. This is where hesitant browsers decide.

1. Preheader
1. Logo
1. Headline: your questions, answered
1. Will it break me out? — purging vs reaction, in plain words
1. I have sensitive skin — patch test, fragrance-free
1. When will I see results? — 2 weeks, 4 weeks, 8 weeks
1. 30-day returns, even opened — removes the risk
1. Try it with 10% off
1. Footer

*WP3, Reviews from skin like yours.* Preview text: "Real reviews, filtered by skin concern." Watch: Orders per send.

1. Preheader
1. Logo
1. Star rating for the viewed product
1. Review cards filtered by concern — three, each with skin type
1. Before / After — only with written consent
1. Read more reviews
1. Footer

*WB1, Your routine starts here.* Preview text: "Tap one. We'll build your routine around it." Watch: Concern taps. Each tap saves skin_concern for every later email.

1. Preheader
1. Logo
1. Headline: what's bugging your skin? — quiz people see their own routine instead
1. Breakouts / Dryness / Dullness / Sensitivity — each tap saves skin_concern
1. Three steps is enough — cleanse, treat, protect
1. Build my routine
1. Footer

*WB2, Five skincare myths.* Preview text: "Oily skin still needs moisturizer. Here's why." Watch: Click rate, and whether readers start browsing.

1. Preheader
1. Logo
1. Headline: myth vs fact
1. Myth: oily skin needs no moisturizer — fact in one line
1. Myth: SPF only on sunny days
1. Myth: tingling means it's working
1. Two more myths
1. Build a simple routine
1. Footer

*WB3, Real results, real timelines.* Preview text: "Week 1, week 4, week 8. Real reviews." Watch: Orders per send.

1. Preheader
1. Logo
1. Results timeline — week 1, 4, 8
1. Two reviews — different concerns
1. 30-day returns
1. Find my routine
1. Footer

*W5, Last call.* Preview text: "WELCOME10 expires Thursday night." Watch: Orders. Product-path people should convert at a higher rate here.

1. Preheader — states the deadline
1. Logo
1. Deadline headline — a real date, no fake countdown
1. Big code box · WELCOME10 — expiry date under it
1. Dynamic block — product path: the product they viewed. Brand path: picks for their concern
1. Use my 10%
1. Footer

Ends: Day 9, code expires, engagement split. 

## Browse recovery

**Job:** Bring back someone who looked at a product and left without adding it to cart.

**Trigger:** Viewed a product, then 60 minutes with no add to cart.

**Who enters:** Subscribed. Lowest priority of the three recovery flows.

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
| 1 | 60 min | all | Still thinking about it? | Remind them of the exact product while they still remember it. | Still thinking about the {product_name}? | 19,947 | 6.57% | 0.71% | $5,075 |
| 2 | Day 2 | all | How it works on skin like yours | Answer the question that stopped them: is it right for my skin? | Is the {product_name} right for your skin? | 19,652 | 4.21% | 0.17% | $1,208 |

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

**Who enters:** Subscribed. Higher priority than browse, lower than checkout.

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
| 1 | 60 min | all | Your cart is saved | Get them back to the cart while the decision is fresh. | You left something in your cart | 5,297 | 16.12% | 4.98% | $9,770 |
| 2 | Day 1 | all | Questions before you buy? | Remove the doubt that is stopping the order. | A few answers before you decide | 5,006 | 8.01% | 1.92% | $3,503 |
| 3 | Day 3 | all | Still here | A last, polite nudge before the flow lets go. | Your cart is still here | 4,881 | 6.11% | 1.31% | $2,566 |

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

**Who enters:** Subscribed. Highest priority of all recovery flows.

**Exits and hand-offs**
- Orders: leaves.
- Payment failed twice: hands off to customer support instead.

**Rules**
- Never shows payment details or a partial card number.
- Email 2 answers shipping and returns, the two most common reasons for stopping here.
- Pauses the welcome flow for 24 hours.

| # | When | Path | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | all | Finish your order | Get them back into checkout with one tap. | Your order is almost done | 4,560 | 18.25% | 4.91% | $8,785 |
| 2 | Day 1 | all | Shipping and returns, answered | Answer the questions people stop on. | Shipping, returns and everything in between | 4,325 | 9.99% | 1.85% | $2,982 |
| 3 | Day 2 | all | Last reminder | One final reminder before the checkout expires. | Last reminder about your order | 4,234 | 7.01% | 1.46% | $2,410 |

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
| 1 | Day 1 | all | How to use it | Help them use the product correctly from day one. | How to get the most from your {product_name} | 7,340 | 14.21% | 0.00% | $0 |
| 2 | Day 4 | all | Your AM and PM routine | Place their product inside a full routine. | Where your {product_name} fits in your routine | 4,755 | 7.87% | 0.00% | $0 |
| 3 | Day 14 | all | How is your skin? | Collect a review while the result is fresh. | Two weeks in. How's your skin? | 6,988 | 9.86% | 0.00% | $0 |
| 4 | Day 21 | all | Pairs well with | Suggest the one product that completes their routine. | The step that goes with your {product_name} | 4,421 | 5.23% | 0.66% | $1,725 |
| 5 | Day 30 | all | Give $10, get $10 | Turn a happy customer into a referral. | Give a friend $10 off Dewly | 4,123 | 3.90% | 0.00% | $0 |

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
| 1 | Supply − 7 days | all | Running low? | Get the reorder before they run out. | Running low on {product_name}? | 5,456 | 15.69% | 5.33% | $15,926 |
| 2 | Supply + 5 days | all | Your refill, one tap away | Catch the people who ran out and did not reorder. | Your {product_name} refill is ready | 4,683 | 9.44% | 2.61% | $6,428 |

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
| 1 | Day 90 | all | We saved your routine | Remind them what worked for them. | Your Dewly routine is saved | 3,597 | 6.51% | 2.28% | $4,910 |
| 2 | Day 97 | all | What changed? | Learn why they stopped, and keep the relationship. | Can we ask you something? | 3,362 | 3.90% | 1.04% | $2,043 |
| 3 | Day 111 | all | 15% to come back | Use the one offer in the flow on the people still undecided. | 15% off your next order, just for you | 3,124 | 7.33% | 2.05% | $2,859 |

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
| 1 | Day 1 | all | You're a Dewly VIP | Make them feel noticed. | You're officially a Dewly VIP | 258 | 23.64% | 0.00% | $0 |
| 2 | Day 8 | all | Early access | Deliver the first benefit and ask for a referral. | You get it first: our new launch | 255 | 12.55% | 0.00% | $0 |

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
