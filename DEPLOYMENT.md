# Deployment & Setup

1) Supabase
- Create a Supabase project.
- Copy SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
- Run the SQL in /db/schema.sql in the Supabase SQL editor.
- Create a Stripe webhook endpoint in your hosting (see below) and set STRIPE_WEBHOOK_SECRET in Supabase or Vercel env.

2) Stripe
- Create products/prices for plans (monthly/yearly).
- Note the price IDs.
- Create webhook with events: invoice.payment_succeeded, customer.subscription.created, customer.subscription.updated, checkout.session.completed. Point it to: https://your-host.com/api/stripe/webhook and save the secret.

3) OpenAI
- Create OpenAI key and set OPENAI_API_KEY.

4) Vercel (Next.js)
- Deploy the /web project to Vercel.
- Add environment variables in Vercel:
  - NEXT_PUBLIC_SUPABASE_URL
  - NEXT_PUBLIC_SUPABASE_ANON_KEY
  - SUPABASE_SERVICE_ROLE_KEY
  - OPENAI_API_KEY
  - STRIPE_SECRET_KEY
  - STRIPE_WEBHOOK_SECRET
  - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  - NEXT_PUBLIC_APP_URL (your Vercel URL)
  - NEXT_PUBLIC_EXPO_PUSH_ENDPOINT (https://exp.host/--/api/v2/push/send)
- Ensure the Stripe webhook endpoint configured in Stripe matches the Vercel URL.

5) Expo Mobile
- Build and publish via EAS or run the app locally.
- In production, set API_BASE to your Vercel URL.

6) Security
- Store service keys only in server envs (Vercel & Supabase secrets).
- Rotate keys periodically and follow provider best practices.

7) Optional: Use Supabase Functions instead of Next.js to host webhooks and OpenAI calls; same principle applies.
