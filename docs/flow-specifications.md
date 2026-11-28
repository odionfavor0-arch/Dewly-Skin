# Flow specifications

Generated from `src/flows.js` and `src/data/summary.json` by `node analytics/build_flow_docs.mjs`. Numbers are from the simulated dataset (as of 2026-10-31).

Priority when flows compete: checkout recovery > cart recovery > welcome > browse recovery. Browse recovery is skipped if any email went out in the last 16 hours.

## Welcome

**Job:** Turn a pop-up sign-up into a first order within 9 days.

**Trigger:** Joins the list through the website pop-up and gets WELCOME10.

**Who enters:** Everyone who signs up. One entry per person, ever.

**Exits and hand-offs**
- Places an order: leaves at once and enters post-purchase.
- Starts checkout and stops for 60 minutes: checkout recovery takes over and welcome pauses 24 hours.
- Adds to cart and stops for 60 minutes: cart recovery takes over and welcome pauses 24 hours.
- Unsubscribes: leaves at once.

**Rules**
- Email 1 waits 2 minutes so the profile and sign-up source finish saving.
- Emails 2 to 5 send at 10am in the subscriber's own timezone.
- Every email after the first checks one thing first: have they ordered yet?
- WELCOME10 is single-use, tied to the email address, and expires at midnight on day 9.

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 2 min | Your code | Get the first order while they are still on the site. | Your 10% off is inside, {first_name\|there} | 26,525 | 12.09% | 3.14% | $37,137 |
| 2 | Day 1 | Why Dewly | Build trust, so the discount is not the only reason to buy. | The 3-step routine we couldn't find, so we made it | 25,550 | 4.04% | 0.84% | $9,548 |
| 3 | Day 3 | Skin quiz | Send each person to the right product, and learn their skin type. | Dry, oily or somewhere in between? | 25,147 | 5.13% | 0.82% | $9,696 |
| 4 | Day 5 | Proof | Answer the doubt: will this work on my skin? | What reviewers say about the Barrier Repair Serum | 24,751 | 3.44% | 0.64% | $6,672 |
| 5 | Day 7 | Last call | Turn the people still deciding into buyers before the code expires. | Your 10% ends in 48 hours | 24,438 | 6.10% | 1.69% | $18,715 |

**Email blueprints**

*Email 1, Your code.* Preview text: "Use WELCOME10 on your first order. Good for 9 days." Watch: Click rate on the code box and the main button.

1. Preheader — matches the preview text
1. Logo — 120px, links home
1. Hero image 600 × 400 — headline: Welcome to Dewly
1. Code box · WELCOME10 — visible without scrolling
1. Body, 2 lines — who we are, how to use the code
1. Shop bestsellers — one main button
1. Barrier Repair Serum / Daily Dew Moisturizer — the two most-bought first products
1. One review — star count and one line
1. Footer — address, unsubscribe, socials

*Email 2, Why Dewly.* Preview text: "Why we started Dewly, and what we left out of every bottle." Watch: Click rate. Replies are a bonus signal.

1. Preheader — teases the story
1. Logo
1. Founder photo — a real person, not a stock model
1. Story, 3 short paragraphs — the skin problem, the search, the fix
1. Ceramides / Niacinamide / Squalane — what is inside, one line each
1. See the routine
1. Small code reminder — WELCOME10 in one line
1. Footer

*Email 3, Skin quiz.* Preview text: "Tap your skin type. We'll show you where to start." Watch: Quiz clicks. Each one saves skin_type to the profile for later emails.

1. Preheader
1. Logo
1. Headline block — Which one sounds like your skin?
1. Dry / Oily / Combination — each button saves skin_type
1. What each type needs — one line each, plus a sensitive-skin link
1. Find my routine — opens a filtered collection
1. Footer

*Email 4, Proof.* Preview text: "Real reviews, sorted by skin type." Watch: Click rate. Compare with email 2 to see whether proof beats story.

1. Preheader
1. Logo
1. Star rating block — average and number of reviews
1. Review card — verified buyer, skin type, one line
1. Review card — a different skin type
1. Review card — a different concern
1. Before / After — only with written consent
1. Read the reviews
1. Footer

*Email 5, Last call.* Preview text: "WELCOME10 expires Thursday night. Here's what people buy first." Watch: Orders. This should be the second-best earner after email 1.

1. Preheader — states the deadline
1. Logo
1. Deadline headline — a real date, no fake countdown
1. Big code box · WELCOME10 — expiry date under it
1. Serum / Moisturizer / Routine Trio — the most-bought first orders
1. Use my 10%
1. P.S. line — one sentence from the founder
1. Footer

Ends: Day 9, code expires, flow ends. Non-buyers stay on the newsletter list.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | Still thinking about it? | Remind them of the exact product while they still remember it. | Still thinking about the {product_name}? | 19,855 | 6.88% | 0.94% | $6,677 |
| 2 | Day 2 | How it works on skin like yours | Answer the question that stopped them: is it right for my skin? | Is the {product_name} right for your skin? | 19,534 | 4.13% | 0.30% | $2,143 |

**Email blueprints**

*Email 1, Still thinking about it?.* Preview text: "Here's what it does, in 20 seconds." Watch: Click rate. Orders are a bonus at this stage.

1. Preheader
1. Logo
1. Product they viewed — dynamic image and name
1. 3 benefits — short, skin-first wording
1. Take another look — goes to that product page
1. Similar product / Similar product — same category
1. Footer

*Email 2, How it works on skin like yours.* Preview text: "A 30-second guide by skin type." Watch: Click rate, and whether it beats B1 on orders per send.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | Your cart is saved | Get them back to the cart while the decision is fresh. | You left something in your cart | 4,981 | 16.38% | 5.66% | $10,966 |
| 2 | Day 1 | Questions before you buy? | Remove the doubt that is stopping the order. | A few answers before you decide | 4,683 | 8.76% | 2.22% | $3,900 |
| 3 | Day 3 | Still here | A last, polite nudge before the flow lets go. | Your cart is still here | 4,544 | 6.07% | 1.61% | $2,721 |

**Email blueprints**

*Email 1, Your cart is saved.* Preview text: "Your {product_name} is saved. Pick up where you left off." Watch: Placed order rate per send.

1. Preheader
1. Logo
1. Cart block — product image, name, price, quantity
1. Return to my cart — rebuilds the cart
1. Free shipping over $50 — only if true for the cart
1. Help line — reply to this email with questions
1. Footer

*Email 2, Questions before you buy?.* Preview text: "Ingredients, routine order and our 30-day return promise." Watch: Orders per send, and replies.

1. Preheader
1. Logo
1. FAQ headline
1. 3 questions answered — sensitive skin, routine order, returns
1. Cart reminder — small row with the product
1. Finish my order
1. Footer

*Email 3, Still here.* Preview text: "We'll stop reminding you after this one." Watch: Orders per send and unsubscribe rate.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | 60 min | Finish your order | Get them back into checkout with one tap. | Your order is almost done | 4,167 | 17.95% | 4.46% | $7,258 |
| 2 | Day 1 | Shipping and returns, answered | Answer the questions people stop on. | Shipping, returns and everything in between | 3,967 | 9.23% | 1.54% | $2,424 |
| 3 | Day 2 | Last reminder | One final reminder before the checkout expires. | Last reminder about your order | 3,891 | 8.94% | 1.41% | $2,226 |

**Email blueprints**

*Email 1, Finish your order.* Preview text: "Everything is saved. It takes 30 seconds to finish." Watch: Placed order rate per send.

1. Preheader
1. Logo
1. Order summary — items, subtotal, code applied
1. Finish checkout — reopens the saved checkout
1. Shipping times — by region
1. Footer

*Email 2, Shipping and returns, answered.* Preview text: "Free returns for 30 days, even if it's opened." Watch: Orders per send.

1. Preheader
1. Logo
1. Promise block — shipping, returns, support
1. Order summary — small
1. Finish checkout
1. Footer

*Email 3, Last reminder.* Preview text: "Your saved checkout closes soon." Watch: Orders per send and unsubscribes.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 1 | How to use it | Help them use the product correctly from day one. | How to get the most from your {product_name} | 7,403 | 13.81% | 0.00% | $0 |
| 2 | Day 4 | Your AM and PM routine | Place their product inside a full routine. | Where your {product_name} fits in your routine | 4,766 | 8.10% | 0.00% | $0 |
| 3 | Day 14 | How is your skin? | Collect a review while the result is fresh. | Two weeks in. How's your skin? | 7,080 | 9.76% | 0.00% | $0 |
| 4 | Day 21 | Pairs well with | Suggest the one product that completes their routine. | The step that goes with your {product_name} | 4,468 | 5.48% | 0.76% | $1,660 |
| 5 | Day 30 | Give $10, get $10 | Turn a happy customer into a referral. | Give a friend $10 off Dewly | 4,156 | 4.36% | 0.00% | $0 |

**Email blueprints**

*Email 1, How to use it.* Preview text: "How much to use, when, and what to pair it with." Watch: Click rate on the how-to video.

1. Preheader
1. Logo
1. Product they bought — dynamic
1. How much / When / With what — one line each
1. Watch the 30-second how-to
1. Footer

*Email 2, Your AM and PM routine.* Preview text: "Morning and night, in order." Watch: Click rate.

1. Preheader
1. Logo
1. Morning steps / Night steps — their product highlighted
1. Skin type note — uses skin_type if known
1. See the full routine
1. Footer

*Email 3, How is your skin?.* Preview text: "Tap a star. It takes 10 seconds." Watch: Reviews submitted per send.

1. Preheader
1. Logo
1. Star row — each star opens the review form
1. Why reviews matter — one line
1. Footer

*Email 4, Pairs well with.* Preview text: "Picked for the routine you started." Watch: Orders per send.

1. Preheader
1. Logo
1. One matching product — rule-based pairing
1. Why they pair — 2 lines
1. Add it to my routine
1. Footer

*Email 5, Give $10, get $10.* Preview text: "You get $10 too when they order." Watch: Referral links shared.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Supply − 7 days | Running low? | Get the reorder before they run out. | Running low on {product_name}? | 5,533 | 15.87% | 5.66% | $17,356 |
| 2 | Supply + 5 days | Your refill, one tap away | Catch the people who ran out and did not reorder. | Your {product_name} refill is ready | 4,749 | 9.98% | 3.05% | $7,653 |

**Email blueprints**

*Email 1, Running low?.* Preview text: "Reorder in one tap, delivered before you run out." Watch: Orders per send.

1. Preheader
1. Logo
1. Product they bought — with size and price
1. Reorder now — one-tap reorder link
1. Subscribe and save — optional, one line
1. Footer

*Email 2, Your refill, one tap away.* Preview text: "Same product, same price, in 2 to 4 days." Watch: Orders per send.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 90 | We saved your routine | Remind them what worked for them. | Your Dewly routine is saved | 3,591 | 6.43% | 2.17% | $4,220 |
| 2 | Day 97 | What changed? | Learn why they stopped, and keep the relationship. | Can we ask you something? | 3,402 | 3.44% | 0.76% | $1,259 |
| 3 | Day 111 | 15% to come back | Use the one offer in the flow on the people still undecided. | 15% off your next order, just for you | 3,155 | 6.78% | 2.00% | $2,869 |

**Email blueprints**

*Email 1, We saved your routine.* Preview text: "The products you used, ready to reorder." Watch: Orders per send.

1. Preheader
1. Logo
1. Their past products — dynamic
1. Reorder my routine
1. What's new — one new product, one line
1. Footer

*Email 2, What changed?.* Preview text: "One tap tells us what to send you, or not." Watch: Preference clicks and replies.

1. Preheader
1. Logo
1. One question — What changed?
1. Too pricey / Skin changed / Just busy — each saves a reason
1. Email less often link
1. Footer

*Email 3, 15% to come back.* Preview text: "BACK15 works once, for the next 7 days." Watch: Orders per send, and margin after the discount.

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

| # | When | Email | Goal | Subject | Sent | Click | Orders per send | Revenue |
|---|---|---|---|---|---:|---:|---:|---:|
| 1 | Day 1 | You're a Dewly VIP | Make them feel noticed. | You're officially a Dewly VIP | 277 | 19.86% | 0.00% | $0 |
| 2 | Day 8 | Early access | Deliver the first benefit and ask for a referral. | You get it first: our new launch | 273 | 17.95% | 0.00% | $0 |

**Email blueprints**

*Email 1, You're a Dewly VIP.* Preview text: "Here's what that means for you." Watch: Open rate and replies.

1. Preheader
1. Logo
1. VIP welcome — personal note from the founder
1. Early access / Free shipping / Birthday gift — the three benefits
1. See my benefits
1. Footer

*Email 2, Early access.* Preview text: "48 hours before anyone else." Watch: Click rate and referral links shared.

1. Preheader
1. Logo
1. New product
1. Shop early
1. Referral link — give $10, get $10
1. Footer

Ends: Day 8, joins the vip segment. Gets launch emails 48 hours early from now on.
