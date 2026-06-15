import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { nanoid } from 'nanoid';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate the user session
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse request body
    const body = await request.json();
    const { gender, name, age, city, photo_urls, selfie_url, referral_code_from_local_storage } = body;

    // Validation
    if (!gender || !['male', 'female'].includes(gender)) {
      return NextResponse.json({ error: 'Invalid gender selection.' }, { status: 400 });
    }
    if (!name || name.trim().length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
    }
    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 18) {
      return NextResponse.json({ error: 'You must be 18 or older to join.' }, { status: 400 });
    }
    if (!city || city.trim().length === 0) {
      return NextResponse.json({ error: 'City is required.' }, { status: 400 });
    }
    if (!photo_urls || !Array.isArray(photo_urls) || photo_urls.length === 0) {
      return NextResponse.json({ error: 'At least one profile photo is required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 3. Check Founding Member status
    // Query COUNT(*) from profiles
    const { count, error: countError } = await adminSupabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      throw new Error(`Failed to check profiles count: ${countError.message}`);
    }

    const currentProfilesCount = count ?? 0;
    const isFoundingMember = currentProfilesCount < 500;
    const coinAmount = isFoundingMember ? 500 : 50;

    // Check if profile already exists
    const { data: existingProfile } = await adminSupabase
      .from('profiles')
      .select('id, gender, name, is_founding_member, coin_balance, free_coins_claimed')
      .eq('id', user.id)
      .maybeSingle();

    const isComplete = existingProfile?.gender && existingProfile?.name;

    if (existingProfile && isComplete) {
      return NextResponse.json({
        success: true,
        is_founding_member: existingProfile.is_founding_member,
        coin_balance: existingProfile.coin_balance,
        profile_count: currentProfilesCount,
      });
    }

    const needsSignupBonus = !existingProfile?.free_coins_claimed;


    // 4. Generate unique 8-character referral code using nanoid
    let referralCode = '';
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      const candidateCode = nanoid(8);
      const { data: collision } = await adminSupabase
        .from('profiles')
        .select('id')
        .eq('referral_code', candidateCode)
        .maybeSingle();

      if (!collision) {
        referralCode = candidateCode;
        isUnique = true;
      }
      attempts++;
    }

    if (!referralCode) {
      throw new Error('Failed to generate a unique referral code.');
    }

    // 5. Check if referral code exists in localStorage (passed from client)
    let referredByUuid: string | null = null;
    if (referral_code_from_local_storage) {
      const { data: referrerProfile } = await adminSupabase
        .from('profiles')
        .select('id')
        .eq('referral_code', referral_code_from_local_storage.trim())
        .maybeSingle();

      if (referrerProfile) {
        referredByUuid = referrerProfile.id;
      }
    }

    // 6. Set verification status
    // women: 'pending' if selfie was uploaded, 'unverified' if skipped
    // men: 'unverified' (no selfie step)
    const verificationStatus =
      gender === 'female' && selfie_url ? 'pending' : 'unverified';

    if (existingProfile) {
      // 7. Update profile record using Service Role client
      const { error: updateProfileError } = await adminSupabase
        .from('profiles')
        .update({
          gender,
          name: name.trim(),
          age: ageNum,
          city: city.trim(),
          photo_urls,
          selfie_url: selfie_url || null,
          referral_code: referralCode,
          referred_by: referredByUuid,
          is_founding_member: isFoundingMember,
          coin_balance: needsSignupBonus ? coinAmount : existingProfile.coin_balance,
          free_coins_claimed: true,
          verification_status: verificationStatus,
        })
        .eq('id', user.id);

      if (updateProfileError) {
        throw new Error(`Profile update failed: ${updateProfileError.message}`);
      }
    } else {
      // 7. Insert profile record using Service Role client
      const { error: insertProfileError } = await adminSupabase
        .from('profiles')
        .insert({
          id: user.id,
          gender,
          name: name.trim(),
          age: ageNum,
          city: city.trim(),
          photo_urls,
          selfie_url: selfie_url || null,
          referral_code: referralCode,
          referred_by: referredByUuid,
          is_founding_member: isFoundingMember,
          verification_status: verificationStatus,
          coin_balance: coinAmount,
          free_coins_claimed: true,
        });

      if (insertProfileError) {
        throw new Error(`Profile insert failed: ${insertProfileError.message}`);
      }
    }

    // 8. Create coin_ledger entry
    if (needsSignupBonus || !existingProfile) {
      const { error: insertLedgerError } = await adminSupabase
        .from('coin_ledger')
        .insert({
          user_id: user.id,
          type: 'signup_bonus',
          amount: coinAmount,
          balance_after: coinAmount,
          ref: 'signup',
        });

      if (insertLedgerError) {
        throw new Error(`Coin ledger insert failed: ${insertLedgerError.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      is_founding_member: isFoundingMember,
      coin_balance: coinAmount,
      profile_count: currentProfilesCount + 1,
    });
  } catch (error: any) {
    console.error('Profile creation error:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred during profile creation.' },
      { status: 500 }
    );
  }
}
