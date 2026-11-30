# Klaviyo build plan

This is a build specification. No live Klaviyo account is connected.

## Events (from the Shopify integration unless noted)

| Klaviyo metric | Used by | Notes |
|---|---|---|
| Subscribed to List (pop-up form) | Welcome | Form adds `signup_source = popup` |
| Viewed Product | Browse recovery | Needs the Klaviyo onsite tracking snippet |
| Added to Cart | Cart recovery | Shopify onsite event |
| Started Checkout | Checkout recovery | Shopify |
| Placed Order | Exits for every flow | Shopify |
| Fulfilled Order / Delivered Shipment | Post-purchase | Use the carrier's delivered event, not "Fulfilled", so emails don't arrive before the box |
| Submitted Review | Post-purchase reporting | From the review app |

## Profile properties

`skin_type` (set by the email 3 quiz link), `first_order_date`, `last_order_date`, `days_supply_next` (shortest days of supply in the last order), `vip_tier`, `winback_reason` (set by the email X2 buttons), `signup_source`.

## Flow settings

| Flow | Trigger | Trigger filter | Flow filter (checked before every email) | Smart Sending |
|---|---|---|---|---|
| Welcome | Added to list via the pop-up form | Placed Order zero times over all time; `signup_source` is not `crm_import` | Placed Order zero times since starting this flow; can receive email marketing | Off for email 1, on for the rest |
| Browse recovery | Viewed Product | — | Added to Cart zero times since starting; Placed Order zero times since starting | On, 16 hours |
| Cart recovery | Added to Cart | — | Started Checkout zero times since starting; Placed Order zero times since starting | On |
| Checkout recovery | Started Checkout | — | Placed Order zero times since starting | Off |
| Post-purchase | Delivered Shipment | Order number = 1 for the full branch | Placed Order zero times since starting (a new order restarts) | On |
| Replenishment | Placed Order | Conditional split per product on days of supply | Placed Order zero times since starting | On |
| Win-back | Placed Order, wait 90 days | — | Placed Order zero times since starting | On |
| VIP | Segment: `vip_tier = VIP` | Has not been in the flow before | — | On |

All waits for emails 2 onward in welcome, post-purchase and replenishment use "Wait until 10:00 in the recipient's timezone".

## Welcome flow build, step by step

Flow name: Dewly Skin, pop-up sign-up to first purchase and second order.

1. Trigger: Added to List, with the list's pop-up form as the source. Trigger filters: can receive email marketing; Placed Order zero times over all time.
2. W1, no delay. If `skin_concern` is set, the discovery block shows that concern; otherwise bestsellers and "shop by concern" tiles.
3. Time delay: 1 hour.
4. The behavioral decision is two conditional splits in a row:
   - Split 1: Started Checkout or Added to Cart at least once in the last 1 hour? Yes = **Path B**. End the welcome branch here; the abandoned cart and checkout flows (higher priority) send the cart reminder, the reassurance email and the last reminder. Then go to step 6.
   - Split 2: Viewed Product at least once in the last 1 hour? Yes = **Path A**. No = **Path C**.
5. Path A: delay until 1 hour after the last Viewed Product → WPE (dynamic product block from the last Viewed Product event) → delay until 10:00 next day → split: Added to Cart since starting this flow? Yes → end the branch (cart flow takes over), then step 6. No → WPO (objections, reviews of that product, cross-sell).
   Path C: delay until 5 hours after joining (smart send time inside 08:00 to 21:00) → WBE → delay until 10:00 next day → split: Clicked WBE? Yes → WOH (answer buttons set the profile property `hesitation`). No → WNA (concern buttons set `skin_concern`).
6. All paths: S2 (day 2), S3 (day 4), S4 (day 5), S5 (day 7), S6 (day 9). Delays use "until 10:00 in the recipient's timezone".
7. Day 10: split on Active on Site count since starting: 3 or more → "Hidden buyers" list; clicked or visited → `engagement = engaged`; neither → `engagement = low`.

Welcome waits while a recovery flow runs: add to the welcome flow filter "Started Checkout zero times in the last 2 days" and "Added to Cart zero times in the last 3 days". Klaviyo skips an email when a flow filter fails, so the series emails use short waits that re-check before sending.

## Coupons

- WELCOME10: Shopify unique codes, 10% off, one use, first order only, expires 9 days after creation.
- BACK15: unique codes, 15% off, one use, 7-day expiry.

## QA before launch

1. Send every email to test profiles with and without `first_name`, and check the fallback "there".
2. Trigger each flow with a test profile and confirm the flow filter removes it after a test order.
3. Confirm recovery flows show the right product image, price and a working cart rebuild link.
4. Check links, UTM tags (`utm_source=klaviyo&utm_medium=email&utm_campaign={flow}_{email_id}`), alt text and the unsubscribe link.
5. Turn on a 10% holdout in welcome and win-back to measure what the flows add, not only what they're credited with.
