# Stripe Webhook Setup

**Local dev**: Webhook ke bina bhi kaam karega! Success page pe redirect hone par Stripe session verify karke deployment complete ho jayegi (fallback).

**Production**: Webhook zaroori hai – user browser band kar de to bhi deployment complete honi chahiye.

## Local development (Stripe CLI)

1. **Stripe CLI install karo** (agar nahi hai):
   - https://stripe.com/docs/stripe-cli

2. **Login**:
   ```bash
   stripe login
   ```

3. **Webhook forward karo** (ek alag terminal mein):
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

4. Output mein aisa kuch dikhega:
   ```
   Ready! Your webhook signing secret is whsec_xxxxxxxxxxxxx
   ```

5. **`.env.local` mein add karo**:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
   ```

6. Dev server restart karo.

Ab jab bhi Stripe pe payment complete hogi, webhook fire hoga aur deployment start ho jayegi.

## Production

1. Stripe Dashboard → Developers → Webhooks → Add endpoint
2. URL: `https://yourdomain.com/api/stripe/webhook`
3. Events: `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.deleted`
4. Signing secret copy karke `STRIPE_WEBHOOK_SECRET` env variable mein daalo
