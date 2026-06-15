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

    const { searchParams } = request.nextUrl;
    const transactionId = searchParams.get('transaction_id');
    const plan = searchParams.get('plan');

    if (!transactionId || !plan || !['daily', 'weekly', 'monthly'].includes(plan)) {
      return NextResponse.json({ error: 'Transaction ID and valid plan are required parameters.' }, { status: 400 });
    }

    const flutterwaveSecret = process.env.FLUTTERWAVE_SECRET_KEY;
    if (!flutterwaveSecret) {
      console.error('FLUTTERWAVE_SECRET_KEY is not configured.');
      return NextResponse.json({ error: 'Payment gateway configuration is missing.' }, { status: 500 });
    }

    // 2. Call Flutterwave API to verify transaction ID
    const verifyRes = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${flutterwaveSecret}`,
        'Content-Type': 'application/json',
      },
    });

    const verifyData = await verifyRes.json();

    if (!verifyRes.ok || verifyData.status !== 'success' || verifyData.data.status !== 'successful') {
      return NextResponse.json(
        { error: verifyData.message || 'Transaction verification failed on Flutterwave.' },
        { status: 400 }
      );
    }

    // Double check that transaction details match
    // Daily Pass: $1
    // Weekly Pass: $5
    // Monthly Pass: $15
    const amount = verifyData.data.amount;
    const currency = verifyData.data.currency;
    const expectedAmount = plan === 'daily' ? 1 : plan === 'weekly' ? 5 : 15;

    if (currency !== 'USD' || amount < expectedAmount) {
      return NextResponse.json({ error: 'Transaction currency or amount mismatch.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 3. Verify if transaction was already processed (idempotency check)
    const { data: existingSub } = await adminSupabase
      .from('subscriptions')
      .select('id')
      .eq('payment_ref', transactionId)
      .maybeSingle();

    if (existingSub) {
      return NextResponse.json({
        success: true,
        message: 'Subscription was already activated.',
      });
    }

    // 4. Calculate subscription dates
    const startsAt = new Date();
    const expiresAt = new Date();

    if (plan === 'daily') {
      expiresAt.setDate(startsAt.getDate() + 1);
    } else if (plan === 'weekly') {
      expiresAt.setDate(startsAt.getDate() + 7);
    } else if (plan === 'monthly') {
      expiresAt.setDate(startsAt.getDate() + 30);
    }

    // 5. Deactivate previous active subscriptions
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
        currency: 'USD',
        provider: 'flutterwave',
        payment_ref: transactionId,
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
    console.error('Flutterwave verification error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred while verifying the subscription.' },
      { status: 500 }
    );
  }
}
