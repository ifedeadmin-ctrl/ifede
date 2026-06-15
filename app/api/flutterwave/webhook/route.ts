import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { creditCoins } from '@/lib/coins';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('verif-hash');

    if (!signature) {
      return NextResponse.json({ error: 'Signature hash missing' }, { status: 401 });
    }

    const flutterwaveSecret = process.env.FLUTTERWAVE_WEBHOOK_SECRET;
    if (!flutterwaveSecret) {
      console.error('FLUTTERWAVE_WEBHOOK_SECRET is not configured for webhook.');
      return NextResponse.json({ error: 'Configuration missing' }, { status: 500 });
    }

    // Compare verification hash
    if (signature !== flutterwaveSecret) {
      console.warn('Flutterwave webhook signature verification failed.');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const eventData = JSON.parse(rawBody);
    const event = eventData.event;

    // Flutterwave charge completed event
    if (event === 'charge.completed') {
      const data = eventData.data;
      const txRef = data.tx_ref;

      // Ensure this is a subscription payment reference
      if (txRef && txRef.startsWith('sub-')) {
        const parts = txRef.split('-');
        if (parts.length >= 3) {
          const userId = parts[1];
          const plan = parts[2]; // 'daily' | 'weekly' | 'monthly'

          const adminSupabase = createAdminClient();

          // 1. Idempotency check: see if subscription reference is already processed
          const { data: existingSub } = await adminSupabase
            .from('subscriptions')
            .select('id')
            .eq('payment_ref', txRef)
            .maybeSingle();

          if (!existingSub) {
            // 2. Calculate dates
            const startsAt = new Date();
            const expiresAt = new Date();

            if (plan === 'daily') {
              expiresAt.setDate(startsAt.getDate() + 1);
            } else if (plan === 'weekly') {
              expiresAt.setDate(startsAt.getDate() + 7);
            } else if (plan === 'monthly') {
              expiresAt.setDate(startsAt.getDate() + 30);
            }

            // 3. Deactivate old subscriptions
            await adminSupabase
              .from('subscriptions')
              .update({ is_active: false })
              .eq('user_id', userId)
              .eq('is_active', true);

            // 4. Create new active subscription
            const { error: subError } = await adminSupabase
              .from('subscriptions')
              .insert({
                user_id: userId,
                plan,
                currency: 'USD',
                provider: 'flutterwave',
                payment_ref: txRef,
                starts_at: startsAt.toISOString(),
                expires_at: expiresAt.toISOString(),
                is_active: true,
              });

            if (subError) {
              console.error('Failed to create subscription in Flutterwave webhook:', subError);
              throw subError;
            }

            // 5. Trigger referral credits if applicable
            try {
              const { data: referral } = await adminSupabase
                .from('referrals')
                .select('id, referrer_id, sub_coins_paid')
                .eq('referred_id', userId)
                .maybeSingle();

              if (referral && !referral.sub_coins_paid) {
                // Set sub_coins_paid = true
                await adminSupabase
                  .from('referrals')
                  .update({ sub_coins_paid: true })
                  .eq('id', referral.id);

                await creditCoins(referral.referrer_id, 100, 'referral_bonus', userId);
              }
            } catch (err) {
              console.error('Failed to process referral credit in Flutterwave webhook:', err);
            }
          }
        }
      }
    }

    return NextResponse.json({ status: 'success' });
  } catch (error: any) {
    console.error('Flutterwave webhook error:', error);
    return NextResponse.json({ error: error.message || 'Webhook processing failed.' }, { status: 500 });
  }
}
