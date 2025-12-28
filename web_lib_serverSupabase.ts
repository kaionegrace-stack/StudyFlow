// Functions that run on the server and require service key.
// Use only inside server-only API routes or server-side code.
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const serverSupabase = createClient(url, service, {
  auth: { persistSession: false }
});