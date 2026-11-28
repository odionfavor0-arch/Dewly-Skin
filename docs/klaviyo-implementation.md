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
| Welcome | Added to list (any of the 5 sign-up forms) | Placed Order zero times over all time; `signup_source` is not `crm_import` | Placed Order zero times since starting this flow; can receive email marketing | Off for email 1, on for the rest |
| Browse recovery | Viewed Product | — | Added to Cart zero times since starting; Placed Order zero times since starting | On, 16 hours |
| Cart recovery | Added to Cart | — | Started Checkout zero times since starting; Placed Order zero times since starting | On |
| Checkout recovery | Started Checkout | — | Placed Order zero times since starting | Off |
| Post-purchase | Delivered Shipment | Order number = 1 for the full branch | Placed Order zero times since starting (a new order restarts) | On |
| Replenishment | Placed Order | Conditional split per product on days of supply | Placed Order zero times since starting | On |
| Win-back | Placed Order, wait 90 days | — | Placed Order zero times since starting | On |
| VIP | Segment: `vip_tier = VIP` | Has not been in the flow before | — | On |

All waits for emails 2 onward in welcome, post-purchase and replenishment use "Wait until 10:00 in the recipient's timezone".

## Welcome flow build, step by step

1. Trigger: Added to List. Trigger filters as above.
2. Email W1, no delay. Dynamic block: if `skin_concern` is set (quiz), show the discovery block for that concern; otherwise show "shop by concern" tiles and bestsellers.
3. Time delay: 1 day, at 10:00 in the recipient's timezone.
4. Conditional split: Viewed Product at least once since starting this flow.
   - Yes → WP1 (dynamic product block from the last Viewed Product event) → delay 2 days → WP2 → delay 2 days → WP3.
   - No → WB1 → delay 2 days → conditional split: Viewed Product at least once since starting this flow.
     - Yes → WP2 → delay 2 days → WP3.
     - No → WB2 → delay 2 days → WB3.
5. All branches → delay to day 7 → W5 (dynamic block: last viewed product if any, else picks for `skin_concern`).
6. Delay to day 9, then conditional split on Active on Site count since starting this flow:
   - 3 or more → add to the "Hidden buyers" list (for the hidden-buyer flow; until it exists, continue to step 7).
   - Clicked Email or Viewed Product at least once → step 7.
   - Neither → update profile property `engagement = low` and end. Campaigns use that property to send to them at most once a week.
7. Education track N1–N4, weekly from day 14, same flow filter.

WB1's concern buttons are links with `?concern=breakouts` (and so on). A small site script or a Klaviyo form updates `skin_concern` on click.

## Coupons

- WELCOME10: Shopify unique codes, 10% off, one use, first order only, expires 9 days after creation.
- BACK15: unique codes, 15% off, one use, 7-day expiry.

## QA before launch

1. Send every email to test profiles with and without `first_name`, and check the fallback "there".
2. Trigger each flow with a test profile and confirm the flow filter removes it after a test order.
3. Confirm recovery flows show the right product image, price and a working cart rebuild link.
4. Check links, UTM tags (`utm_source=klaviyo&utm_medium=email&utm_campaign={flow}_{email_id}`), alt text and the unsubscribe link.
5. Turn on a 10% holdout in welcome and win-back to measure what the flows add, not only what they're credited with.
