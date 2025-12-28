# Usage notes & extension points

- Role-based access: modify `profiles.role` values and RLS policies in `db/schema.sql`. Admins can moderate plans.
- Webhooks: Stripe webhook syncs subscription state to `subscriptions` table. Use those to gate paid features in app routes.
- Gating paid features: check `subscriptions` table for active subscription in server routes and return 402/403 if not allowed.
- Alerts & reminders: schedule Cron/Edge functions to send reminders based on plan tasks using Expo push tokens.
- Improve AI prompt: store user's learning history and preferences to produce personalized plans.