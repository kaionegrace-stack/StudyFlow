# Security notes

- Keep SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, OPENAI_API_KEY only in server environment variables.
- Do not leak service role keys to client. Use serverSupabase only in server routes (API routes or server components).
- Validate Stripe webhook signatures with STRIPE_WEBHOOK_SECRET.
- Rate-limit and audit OpenAI calls as they incur cost.