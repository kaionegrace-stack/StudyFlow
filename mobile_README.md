# Mobile (Expo) - StudyFlow

This is a simple Expo client that:
- Authenticates with Supabase (OAuth or email)
- Requests AI plan via Next.js API (`/api/openai/generate-plan`)
- Registers Expo push tokens
- Shows a simple list of plans

Set environment in `app.json` or via `expo env` using `.env` file.

Run:
- pnpm install
- expo start