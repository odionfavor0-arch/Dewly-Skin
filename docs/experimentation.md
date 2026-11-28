# Testing plan

Every test is written down before it starts, with one main number, one guardrail and a sample size worked out from the current rate. The site's Tests tab calculates the sample size and run time live from the data.

## How sample size is set

Two-sided test, 95% confidence, 80% power, half the audience in each version, aiming to detect a 20% relative lift:

n per version = (1.96 + 0.84)² × [p₁(1 − p₁) + p₂(1 − p₂)] / (p₂ − p₁)²

where p₁ is the current rate and p₂ = 1.2 × p₁.

At Dewly's size this gives an uncomfortable answer: a single email gets a few hundred to about 1,300 sends a month, so proving a 20% lift takes from about 1 to 4 years. The site's Tests tab turns the question around and shows the smallest lift each test can detect in 8 weeks. The plan follows from that:

- Test bold changes (a new offer, a different email order, a new timing) rather than subject-line tweaks.
- Where possible, test at flow level (for example the whole welcome order) so more people are in the test.
- Hold small tweaks until the list is bigger.

## Planned tests

| Test | Email | Hypothesis | Main number | Guardrail |
|---|---|---|---|---|
| Last-call deadline | Welcome 5 | "Ends in 24 hours" on day 8 beats "48 hours" on day 7 | Orders per send | Unsubscribe rate rises by no more than 0.1 points |
| Cart timing | Cart 1 | 4 hours loses no orders compared with 60 minutes and feels less pushy | Orders per send | Recovered revenue per cart |
| Quiz in the email | Welcome 3 | One-tap skin-type buttons get more answers than a link to a quiz page | Clicks per send | Orders from email 3 |
| Replenishment timing | Replenishment 1 | 7 days before run-out beats 3 days, because delivery takes 2 to 4 days | Orders per send | Orders per customer over 90 days |

## Rules

- One test per flow at a time.
- Fix the 8-week stopping date in advance and don't stop early on a good day.
- Report the result as a range, not just "won" or "lost".
- Keep a 10% holdout on welcome and win-back all the time to measure what the flows add overall.
