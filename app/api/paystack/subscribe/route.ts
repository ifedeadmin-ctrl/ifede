import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user session
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reference, plan } = await request.json();

    if (!reference || !plan || !['daily', 'weekly', 'monthly'].includes(plan)) {
      return NextResponse.json({ error: 'Reference and valid plan selection are required.' }, { status: 400 });
    }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      console.error('PAYSTACK_SECRET_KEY is not configured.');
      return NextResponse.json({ error: 'Payment gateway configuration is missing.' }, { status: 500 });
    }

    // 2. Call Paystack API to verify transaction reference
    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        'Content-Type': 'application/json',
      },
    });

    const verifyData = await verifyRes.json();

    if (!verifyRes.ok || !verifyData.status || verifyData.data.status !== 'success') {
      return NextResponse.json(
        { error: verifyData.message || 'Transaction verification failed on Paystack.' },
        { status: 400 }
      );
    }

    // Double check that transaction amount matches plan price structure
    // Daily Pass: ₦970 (97000 kobo)
    // Weekly Pass: ₦4500 (450000 kobo)
    // Monthly Pass: ₦14000 (1400000 kobo)
    const amountInKobo = verifyData.data.amount;
    const expectedKobo = plan === 'daily' ? 97000 : plan === 'weekly' ? 450000 : 1400000;

    if (amountInKobo < expectedKobo) {
      return NextResponse.json({ error: 'Transaction amount mismatch.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 3. Verify if transaction was already processed (idempotency check)
    const { data: existingSub } = await adminSupabase
      .from('subscriptions')
      .select('id')
      .eq('payment_ref', reference)
      .maybeSingle();

    if (existingSub) {
      return NextResponse.json({
        success: true,
        message: 'Subscription was already activated.',
      });
    }

    // 4. Calculate subscription start & expiry dates
    const startsAt = new Date();
    const expiresAt = new Date();

    if (plan === 'daily') {
      expiresAt.setDate(startsAt.getDate() + 1);
    } else if (plan === 'weekly') {
      expiresAt.setDate(startsAt.getDate() + 7);
    } else if (plan === 'monthly') {
      expiresAt.setDate(startsAt.getDate() + 30);
    }

    // 5. Deactivate previous active subscriptions for the user
    await adminSupabase
      .from('subscriptions')
      .update({ is_active: false })
      .eq('user_id', user.id)
      .eq('is_active', true);

    // 6. Write active subscription record
    const { error: subError } = await adminSupabase
      .from('subscriptions')
      .insert({
        user_id: user.id,
        plan,
        currency: 'NGN',
        provider: 'paystack',
        payment_ref: reference,
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        is_active: true,
      });

    if (subError) {
      throw subError;
    }

    return NextResponse.json({
      success: true,
      message: 'Subscription activated successfully.',
      expires_at: expiresAt.toISOString(),
    });
  } catch (error: any) {
    console.error('Paystack verification error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred while verifying the subscription.' },
      { status: 500 }
    );
  }
}
