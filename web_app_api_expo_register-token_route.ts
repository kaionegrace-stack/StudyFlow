import { NextRequest, NextResponse } from 'next/server';
import { serverSupabase } from '../../../lib/serverSupabase';

export async function POST(req: NextRequest) {
  const { token } = await req.json();
  const session = await serverSupabase.auth.getUser();
  const user = session?.data?.user;
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const res = await serverSupabase.from('expo_push_tokens').upsert({
    user_id: user.id,
    token,
    platform: 'expo'
  }, { onConflict: 'token' });

  if (res.error) return NextResponse.json({ error: res.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}