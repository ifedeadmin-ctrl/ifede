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

    const adminSupabase = createAdminClient();

    // 2. Check if this user was referred by someone
    const { data: referral, error: refError } = await adminSupabase
      .from('referrals')
      .select('id, referrer_id, sub_coins_paid')
      .eq('referred_id', user.id)
      .maybeSingle();

    if (refError) {
      throw refError;
    }

    // If no referral record exists, or if sub coins were already credited, exit early
    if (!referral) {
      return NextResponse.json({
        success: true,
        message: 'No referral associated with this account.',
      });
    }

    if (referral.sub_coins_paid) {
      return NextResponse.json({
        success: true,
        message: 'Referral credit already processed.',
      });
    }

    // 3. Mark the referral sub coins as paid (idempotency check)
    const { error: updateRefError } = await adminSupabase
      .from('referrals')
      .update({ sub_coins_paid: true })
      .eq('id', referral.id);

    if (updateRefError) {
      throw updateRefError;
    }

    // 4. Credit 100 coins to the referrer
    await creditCoins(
      referral.referrer_id,
      100,
      'referral_bonus',
      user.id // Reference the referred user's ID
    );

    return NextResponse.json({
      success: true,
      message: 'Referrer credited 100 coins successfully.',
    });
  } catch (error: any) {
    console.error('Referral crediting route error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred while crediting referral coins.' },
      { status: 500 }
    );
  }
}
