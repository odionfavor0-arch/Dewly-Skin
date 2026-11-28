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
| Welcome | Added to list (pop-up) | `signup_source = popup` | Placed Order zero times since starting this flow | Off for email 1, on for 2 to 5 |
| Browse recovery | Viewed Product | — | Added to Cart zero times since starting; Placed Order zero times since starting | On, 16 hours |
| Cart recovery | Added to Cart | — | Started Checkout zero times since starting; Placed Order zero times since starting | On |
| Checkout recovery | Started Checkout | — | Placed Order zero times since starting | Off |
| Post-purchase | Delivered Shipment | Order number = 1 for the full branch | Placed Order zero times since starting (a new order restarts) | On |
| Replenishment | Placed Order | Conditional split per product on days of supply | Placed Order zero times since starting | On |
| Win-back | Placed Order, wait 90 days | — | Placed Order zero times since starting | On |
| VIP | Segment: `vip_tier = VIP` | Has not been in the flow before | — | On |

All waits for emails 2 onward in welcome, post-purchase and replenishment use "Wait until 10:00 in the recipient's timezone".

## Coupons

- WELCOME10: Shopify unique codes, 10% off, one use, first order only, expires 9 days after creation.
- BACK15: unique codes, 15% off, one use, 7-day expiry.

## QA before launch

1. Send every email to test profiles with and without `first_name`, and check the fallback "there".
2. Trigger each flow with a test profile and confirm the flow filter removes it after a test order.
3. Confirm recovery flows show the right product image, price and a working cart rebuild link.
4. Check links, UTM tags (`utm_source=klaviyo&utm_medium=email&utm_campaign={flow}_{email_id}`), alt text and the unsubscribe link.
5. Turn on a 10% holdout in welcome and win-back to measure what the flows add, not only what they're credited with.
