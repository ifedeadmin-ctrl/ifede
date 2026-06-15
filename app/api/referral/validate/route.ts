import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, new_user_id } = body;

    if (!code || !new_user_id) {
      return NextResponse.json({ error: 'Code and new_user_id are required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 1. Find the referrer profile
    const { data: referrer, error: referrerError } = await adminSupabase
      .from('profiles')
      .select('id, coin_balance, name')
      .eq('referral_code', code.trim())
      .maybeSingle();

    if (referrerError || !referrer) {
      return NextResponse.json({ error: 'Referral code not found.' }, { status: 404 });
    }

    // 2. Check if this new user has already been referred (idempotency check)
    const { data: existingReferral } = await adminSupabase
      .from('referrals')
      .select('id')
      .eq('referred_id', new_user_id)
      .maybeSingle();

    if (existingReferral) {
      return NextResponse.json({ error: 'Referral already exists for this user.' }, { status: 409 });
    }

    // 3. Find the new user's profile to get current coin balance
    const { data: newUser, error: newUserError } = await adminSupabase
      .from('profiles')
      .select('id, coin_balance, name')
      .eq('id', new_user_id)
      .maybeSingle();

    if (newUserError || !newUser) {
      return NextResponse.json({ error: 'New user profile not found.' }, { status: 404 });
    }

    // 4. Create record in referrals table
    const { error: insertRefError } = await adminSupabase
      .from('referrals')
      .insert({
        referrer_id: referrer.id,
        referred_id: new_user_id,
        signup_coins_paid: true,
      });

    if (insertRefError) {
      throw new Error(`Referral record insert failed: ${insertRefError.message}`);
    }

    // 5. Credit 50 coins to referrer
    const referrerNewBalance = (referrer.coin_balance || 0) + 50;

    // Insert to coin_ledger
    const { error: ledgerReferrerError } = await adminSupabase
      .from('coin_ledger')
      .insert({
        user_id: referrer.id,
        type: 'referral_bonus',
        amount: 50,
        balance_after: referrerNewBalance,
        ref: `referred:${new_user_id}`,
      });

    if (ledgerReferrerError) {
      throw new Error(`Referrer coin ledger update failed: ${ledgerReferrerError.message}`);
    }

    // Update profiles for referrer
    const { error: updateReferrerError } = await adminSupabase
      .from('profiles')
      .update({ coin_balance: referrerNewBalance })
      .eq('id', referrer.id);

    if (updateReferrerError) {
      throw new Error(`Referrer profile balance update failed: ${updateReferrerError.message}`);
    }

    // 6. Credit 50 coins to new user
    const newUserNewBalance = (newUser.coin_balance || 0) + 50;

    // Insert to coin_ledger
    const { error: ledgerNewUserError } = await adminSupabase
      .from('coin_ledger')
      .insert({
        user_id: new_user_id,
        type: 'referral_bonus',
        amount: 50,
        balance_after: newUserNewBalance,
        ref: `referred_by:${referrer.id}`,
      });

    if (ledgerNewUserError) {
      throw new Error(`New user coin ledger update failed: ${ledgerNewUserError.message}`);
    }

    // Update profiles for new user
    const { error: updateNewUserError } = await adminSupabase
      .from('profiles')
      .update({ coin_balance: newUserNewBalance })
      .eq('id', new_user_id);

    if (updateNewUserError) {
      throw new Error(`New user profile balance update failed: ${updateNewUserError.message}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Referral validated and bonus coins credited successfully.',
      referrer_name: referrer.name,
      new_user_name: newUser.name,
    });
  } catch (error: any) {
    console.error('Referral validation error:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred during referral validation.' },
      { status: 500 }
    );
  }
}
