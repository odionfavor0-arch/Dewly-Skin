-- Dewly Skin: core lifecycle queries (SQLite, data/dewly_skin.sqlite)
-- Run: sqlite3 -header -column data/dewly_skin.sqlite < analytics/sql/core_queries.sql
-- Timestamps are ISO 8601 UTC text. Revenue uses delivered orders only.

-- 1. Revenue by source: how much each flow, campaigns and direct brought in
SELECT source,
       COUNT(*)                          AS orders,
       ROUND(SUM(revenue_usd), 2)        AS revenue_usd,
       ROUND(AVG(revenue_usd), 2)        AS aov_usd,
       ROUND(100.0 * SUM(revenue_usd) / (SELECT SUM(revenue_usd) FROM orders WHERE status = 'delivered'), 1) AS share_pct
FROM orders
WHERE status = 'delivered'
GROUP BY source
ORDER BY revenue_usd DESC;

-- 2. Flow email funnel: open, click and order rate per email
SELECT flow, email_id, email_name,
       SUM(sent)                                        AS sent,
       ROUND(100.0 * SUM(opened)  / SUM(sent), 1)       AS open_pct,
       ROUND(100.0 * SUM(clicked) / SUM(sent), 2)       AS click_pct,
       ROUND(100.0 * SUM(orders)  / SUM(sent), 2)       AS orders_per_send_pct,
       ROUND(SUM(revenue_usd), 0)                       AS revenue_usd,
       ROUND(SUM(revenue_usd) / SUM(sent), 3)           AS revenue_per_send
FROM flow_email_performance
GROUP BY flow, email_id, email_name
ORDER BY flow, email_id;

-- 3. Welcome flow: share of each month's sign-ups who bought within 9 days, from any source
SELECT substr(p.signed_up_at, 1, 7)                    AS signup_month,
       COUNT(*)                                        AS signups,
       SUM(CASE WHEN f.first_at IS NOT NULL
                 AND julianday(f.first_at) - julianday(p.signed_up_at) <= 9 THEN 1 ELSE 0 END) AS bought_within_9d,
       ROUND(100.0 * SUM(CASE WHEN f.first_at IS NOT NULL
                 AND julianday(f.first_at) - julianday(p.signed_up_at) <= 9 THEN 1 ELSE 0 END) / COUNT(*), 2) AS pct
FROM profiles p
LEFT JOIN (SELECT customer_id, MIN(ordered_at) AS first_at FROM orders WHERE status <> 'cancelled' GROUP BY customer_id) f
       ON f.customer_id = p.customer_id
GROUP BY signup_month
ORDER BY signup_month;

-- 4. Lifecycle stages (the rules are in docs/data-dictionary.md)
SELECT lifecycle_stage, COUNT(*) AS profiles
FROM profiles
GROUP BY lifecycle_stage
ORDER BY profiles DESC;

-- 5. Repeat rate by first-order month: share who ordered again within 90 days
WITH d AS (
  SELECT customer_id, ordered_at,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at) AS n
  FROM orders WHERE status = 'delivered'
), firsts AS (SELECT customer_id, ordered_at AS first_at FROM d WHERE n = 1),
seconds AS (SELECT customer_id, ordered_at AS second_at FROM d WHERE n = 2)
SELECT substr(f.first_at, 1, 7) AS first_order_month,
       COUNT(*)                 AS customers,
       ROUND(100.0 * SUM(CASE WHEN julianday(s.second_at) - julianday(f.first_at) <= 90 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_90d_pct
FROM firsts f LEFT JOIN seconds s USING (customer_id)
WHERE f.first_at <= '2026-08-02'          -- needs a full 90 days of history
GROUP BY first_order_month
ORDER BY first_order_month;

-- 6. RFM segments a marketer would act on
SELECT CASE
         WHEN R_score >= 4 AND F_score >= 3 THEN 'Champions: early access, referral'
         WHEN R_score >= 4 AND F_score <= 2 THEN 'Promising: post-purchase, replenishment'
         WHEN R_score <= 2 AND F_score >= 3 THEN 'Cannot lose: personal win-back'
         WHEN R_score <= 2                  THEN 'Lapsed one-timers: win-back, then sunset'
         ELSE 'Middle: campaigns'
       END AS segment,
       COUNT(*)                           AS customers,
       ROUND(AVG(lifetime_revenue_usd),2) AS avg_lifetime_revenue_usd
FROM rfm_snapshot
GROUP BY segment
ORDER BY customers DESC;

-- 7. Time from cart to order: how long people who buy take (supports the 60-minute trigger)
WITH carts AS (
  SELECT customer_id, ts AS cart_at FROM events WHERE event_type = 'added_to_cart'
), next_order AS (
  SELECT c.customer_id, c.cart_at,
         (SELECT MIN(o.ordered_at) FROM orders o
           WHERE o.customer_id = c.customer_id AND o.ordered_at >= c.cart_at) AS order_at
  FROM carts c
)
SELECT CASE
         WHEN order_at IS NULL                                        THEN 'no order'
         WHEN (julianday(order_at) - julianday(cart_at)) * 24 * 60 <= 60 THEN 'within 60 min'
         WHEN (julianday(order_at) - julianday(cart_at)) <= 3          THEN '1 hour to 3 days'
         ELSE 'later'
       END AS bucket,
       COUNT(*) AS carts
FROM next_order
GROUP BY bucket
ORDER BY carts DESC;
