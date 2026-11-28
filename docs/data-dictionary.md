# Data dictionary

All timestamps are ISO 8601 in UTC. Money is US dollars. Data runs from 2024-11-01 to 2026-10-31. Everything is simulated.

## profiles.csv (26,525 rows, one per subscriber)

| Column | Meaning |
|---|---|
| customer_id | C00001 onward, in sign-up order |
| email | Placeholder address on the reserved `example.test` domain |
| state, country, timezone | US state, always `US`, IANA timezone used for 10am sends |
| acquisition_channel | Where the sign-up visit came from |
| signed_up_at | Pop-up sign-up time |
| email_consent | False once the person unsubscribes |
| unsubscribed_at | Empty if still subscribed |
| sms_consent | Stored separately from email consent |
| skin_type | Set only if they tapped a skin type in welcome email 3 |
| first_order_at, last_order_at, delivered_orders, lifetime_revenue_usd | From delivered orders only |
| days_since_last_order | Days from last delivered order to 2026-10-31 |
| rolling_12m_revenue_usd | Delivered revenue in the 365 days to 2026-10-31 |
| lifecycle_stage | See rules below |
| vip_tier | Member under $100, Insider $100 to $199.99, VIP $200 or more of 12-month revenue. Empty for non-customers |

### Lifecycle stage rules

| Stage | Rule |
|---|---|
| New customer | One delivered order, placed in the last 30 days |
| Active | Last delivered order 0 to 60 days ago |
| At risk | 61 to 90 days |
| Lapsed | 91 to 365 days (win-back territory) |
| Inactive | More than 365 days |
| Subscriber, no order | Never ordered, still subscribed |
| Unsubscribed, no order | Never ordered, unsubscribed |

## orders.csv

| Column | Meaning |
|---|---|
| order_id | O000001 onward, in time order |
| ordered_at, delivered_at | delivered_at is empty for cancelled orders |
| order_number | 1 for the first non-cancelled order, then 2, 3… Empty for cancelled orders |
| source | `welcome`, `browse`, `cart`, `checkout`, `post_purchase`, `replenish`, `winback`, `campaign`, `direct` |
| email_id | The flow email credited (last click before the order), if any |
| discount_code | WELCOME10, BACK15 or empty |
| subtotal_usd, discount_usd, revenue_usd | revenue = subtotal − discount |
| cogs_usd, gross_profit_usd | gross profit = revenue − product cost |
| status | delivered, refunded or cancelled. First orders are always delivered |

## order_items.csv
order_id, product_id, unit_price_usd. One row per product in the order.

## events.csv
event_id, customer_id, ts, event_type, product_id, detail. Event types: `viewed_product`, `subscribed`, `answered_quiz`, `added_to_cart`, `started_checkout`, `placed_order`, `order_delivered`, `submitted_review`, `shared_referral`, `unsubscribed`. For order events, `detail` holds the order ID; for abandoned checkouts it says `abandoned`.

## flow_email_performance.csv
month, flow, email_id, email_name, sent, opened, clicked, orders, revenue_usd. Monthly totals per flow email.

## monthly_traffic.csv
month, channel, visitors, new_subscribers, first_orders_within_30d. Visitors are worked out from sign-ups and each channel's pop-up rate.

## rfm_snapshot.csv
One row per customer. R_score 1 to 5 in five equal groups by days since last order (5 = most recent). F_score by order count: 1, 2, 3, 4–5, 6+. M_score in five equal groups by lifetime revenue.

## products.csv
product_id, product_name, category, price_usd, unit_cost_usd, days_supply.
