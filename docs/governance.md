# Consent, deliverability and data handling

## Consent
- Email and SMS consent are stored separately. SMS needs its own opt-in.
- An unsubscribe stops every marketing flow at once. Order and shipping messages still go out.
- Every marketing email has a one-click unsubscribe link and the business's postal address (CAN-SPAM).

## Deliverability
- SPF, DKIM and DMARC are set up on a sending subdomain (for example `mail.dewlyskin.com`), as Gmail and Yahoo require for bulk senders.
- One-click unsubscribe headers are on, and spam complaints stay under 0.3%.
- People who haven't opened or clicked in 180 days move to a low-frequency segment, then a sunset email, then suppression.
- Browse recovery is skipped if any email went out in the last 16 hours, to keep frequency down.

## Data handling
- Marketing events never include card or payment details.
- The dataset in this repository is simulated. Emails use the reserved `example.test` domain and match no real person.
- Only the fields the flows use are stored: no date of birth, gender or exact address.
- Profile deletion requests remove the profile from the email platform and suppress the address so it isn't re-added by a sync.
