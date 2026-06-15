import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { creditCoins } from '@/lib/coins';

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

    const { transaction_id, pack_id } = await request.json();

    if (!transaction_id || !pack_id || !['starter', 'popular', 'value', 'premium'].includes(pack_id)) {
      return NextResponse.json({ error: 'Transaction ID and valid pack ID are required.' }, { status: 400 });
    }

    const flutterwaveSecret = process.env.FLUTTERWAVE_SECRET_KEY;
    if (!flutterwaveSecret) {
      console.error('FLUTTERWAVE_SECRET_KEY is not configured.');
      return NextResponse.json({ error: 'Payment gateway configuration is missing.' }, { status: 500 });
    }

    // 2. Call Flutterwave API to verify transaction
    const verifyRes = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transaction_id)}/verify`, {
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

    const amount = verifyData.data.amount;
    const currency = verifyData.data.currency; // 'NGN' or 'USD'

    // Pricing details:
    // starter: 100 coins (₦500 / $0.50)
    // popular: 500 coins (₦2000 / $2.00)
    // value: 2000 coins (₦5000 / $5.00)
    // premium: 5000 coins (₦10000 / $10.00)
    let expectedAmount = 0;
    let coinAmount = 0;

    if (pack_id === 'starter') {
      expectedAmount = currency === 'NGN' ? 500 : 0.50;
      coinAmount = 100;
    } else if (pack_id === 'popular') {
      expectedAmount = currency === 'NGN' ? 2000 : 2.00;
      coinAmount = 500;
    } else if (pack_id === 'value') {
      expectedAmount = currency === 'NGN' ? 5000 : 5.00;
      coinAmount = 2000;
    } else if (pack_id === 'premium') {
      expectedAmount = currency === 'NGN' ? 10000 : 10.00;
      coinAmount = 5000;
    }

    if (amount < expectedAmount) {
      return NextResponse.json({ error: 'Transaction amount is less than expected for this pack.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 3. Idempotency Check: Verify if transaction was already credited
    const { data: existingLedger } = await adminSupabase
      .from('coin_ledger')
      .select('id')
      .eq('ref', transaction_id)
      .eq('type', 'purchase')
      .maybeSingle();

    if (existingLedger) {
      // Already processed, return user's current balance
      const { data: profile } = await adminSupabase
        .from('profiles')
        .select('coin_balance')
        .eq('id', user.id)
        .single();
      return NextResponse.json({
        success: true,
        message: 'Transaction already processed.',
        coin_balance: profile?.coin_balance ?? 0,
      });
    }

    // 4. Credit coins atomically
    const newBalance = await creditCoins(
      user.id,
      coinAmount,
      'purchase',
      transaction_id,
      'flutterwave'
    );

    return NextResponse.json({
      success: true,
      message: `${coinAmount} coins credited successfully.`,
      coin_balance: newBalance,
    });
  } catch (error: any) {
    console.error('Verify coin purchase API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify transaction.' },
      { status: 500 }
    );
  }
}
