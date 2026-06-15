import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { creditCoins } from '@/lib/coins';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-paystack-signature');

    if (!signature) {
      return NextResponse.json({ error: 'Signature missing' }, { status: 401 });
    }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      console.error('PAYSTACK_SECRET_KEY is not configured for webhook.');
      return NextResponse.json({ error: 'Configuration missing' }, { status: 500 });
    }

    // Verify HMAC-SHA512 signature from Paystack
    const hash = crypto
      .createHmac('sha512', paystackSecret)
      .update(rawBody)
      .digest('hex');

    if (hash !== signature) {
      console.warn('Paystack webhook signature verification failed.');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const eventData = JSON.parse(rawBody);
    const event = eventData.event;

    if (event === 'charge.success') {
      const data = eventData.data;
      const reference = data.reference;

      // Ensure this is a subscription payment reference (starts with 'sub-')
      if (reference && reference.startsWith('sub-')) {
        const parts = reference.split('-');
        if (parts.length >= 3) {
          const userId = parts[1];
          const plan = parts[2]; // 'daily' | 'weekly' | 'monthly'

          const adminSupabase = createAdminClient();

          // 1. Idempotency check: see if subscription reference is already processed
          const { data: existingSub } = await adminSupabase
            .from('subscriptions')
            .select('id')
            .eq('payment_ref', reference)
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
                currency: 'NGN',
                provider: 'paystack',
                payment_ref: reference,
                starts_at: startsAt.toISOString(),
                expires_at: expiresAt.toISOString(),
                is_active: true,
              });

            if (subError) {
              console.error('Failed to create subscription in webhook:', subError);
              throw subError;
            }

            // 5. Trigger referral credits if appropriate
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
              console.error('Failed to process referral credit in webhook:', err);
            }
          }
        }
      }
    }

    return NextResponse.json({ status: 'success' });
  } catch (error: any) {
    console.error('Paystack webhook error:', error);
    return NextResponse.json({ error: error.message || 'Webhook processing failed.' }, { status: 500 });
  }
}
