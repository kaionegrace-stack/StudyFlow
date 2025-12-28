import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { serverSupabase } from '../../../../lib/serverSupabase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2022-11-15' });

export async function POST(req: NextRequest) {
  const { priceId } = await req.json();
  const session = await serverSupabase.auth.getUser();
  const user = session?.data?.user;
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  // Create Stripe customer if not exists
  const profileRes = await serverSupabase.from('profiles').select('stripe_customer_id').eq('id', user.id).single();
  let customerId = profileRes.data?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email || undefined, metadata: { supabase_user_id: user.id } });
    customerId = customer.id;
    await serverSupabase.from('profiles').upsert({ id: user.id, stripe_customer_id: customerId }, { onConflict: 'id' });
  }

  const sessionObj = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    customer: customerId,
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/?checkout=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/?checkout=cancel`
  });

  return NextResponse.json({ url: sessionObj.url });
}