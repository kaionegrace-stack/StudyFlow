import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { serverSupabase } from '../../../../lib/serverSupabase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2022-11-15' });
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const buf = await req.arrayBuffer();
  const rawBody = Buffer.from(buf).toString();
  const sig = req.headers.get('stripe-signature')!;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed.', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Handle subscription events
  if (event.type === 'invoice.payment_succeeded' || event.type === 'checkout.session.completed' || event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.created') {
    const sub = (event.data.object as any).subscription || (event.data.object as any);
    // Fetch customer -> supabase profile
    const stripeSub = event.data.object as any;
    try {
      // Retrieve subscription if needed
      const subscription = await stripe.subscriptions.retrieve(stripeSub.id || sub.id);
      // Find profile by stripe_customer_id
      const customerId = (subscription.customer as string) || stripeSub.customer;
      const { data: profiles } = await serverSupabase.from('profiles').select('id').eq('stripe_customer_id', customerId).limit(1);
      const profile = profiles?.[0];
      if (profile) {
        await serverSupabase.from('subscriptions').upsert({
          user_id: profile.id,
          stripe_subscription_id: subscription.id,
          stripe_price_id: subscription.items.data[0].price.id,
          status: subscription.status,
          current_period_end: new Date(subscription.current_period_end * 1000)
        }, { onConflict: 'stripe_subscription_id' });
      }
    } catch (e) {
      console.error('Failed to sync subscription', e);
    }
  }

  return NextResponse.json({ received: true });
}