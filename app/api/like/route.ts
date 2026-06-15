import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSubscribed, deductCoins } from '@/lib/coins';
import { sendPushNotification } from '@/lib/push';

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

    const body = await request.json();
    const { to_user_id } = body;

    if (!to_user_id) {
      return NextResponse.json({ error: 'Target user ID (to_user_id) is required.' }, { status: 400 });
    }

    if (user.id === to_user_id) {
      return NextResponse.json({ error: 'You cannot like yourself.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Check if target profile exists and is active
    const { data: targetProfile, error: targetProfileError } = await adminSupabase
      .from('profiles')
      .select('id, name, photo_urls')
      .eq('id', to_user_id)
      .eq('is_banned', false)
      .maybeSingle();

    if (targetProfileError || !targetProfile) {
      return NextResponse.json({ error: 'Target profile not found or suspended.' }, { status: 404 });
    }

    // 2. Check if a like already exists (idempotency check)
    const { data: existingLike } = await adminSupabase
      .from('likes')
      .select('id')
      .eq('from_user_id', user.id)
      .eq('to_user_id', to_user_id)
      .maybeSingle();

    if (existingLike) {
      return NextResponse.json({
        success: true,
        message: 'You already liked this user.',
        match: false,
        deducted: 0,
      });
    }

    // 3. Check subscription status
    const subscribed = await isSubscribed(user.id);

    let newBalance: number | undefined = undefined;
    let coinsDeducted = 0;

    if (!subscribed) {
      // Deduct 2 coins for liking a profile
      const result = await deductCoins(user.id, 2, 'spent_like', to_user_id);

      if (!result.success) {
        return NextResponse.json({
          success: false,
          outOfCoins: true,
          message: 'Insufficient coins. You need at least 2 coins to like a profile.',
        });
      }

      coinsDeducted = 2;
      newBalance = result.newBalance;
    }

    // Insert into likes table
    const { error: insertLikeError } = await adminSupabase
      .from('likes')
      .insert({
        from_user_id: user.id,
        to_user_id: to_user_id,
      });

    if (insertLikeError) {
      throw new Error(`Failed to record like: ${insertLikeError.message}`);
    }

    // 5. Mutual match detection: Check if the opposite user has already liked the current user
    const { data: reverseLike } = await adminSupabase
      .from('likes')
      .select('id')
      .eq('from_user_id', to_user_id)
      .eq('to_user_id', user.id)
      .maybeSingle();

    let isMatch = false;

    if (reverseLike) {
      isMatch = true;

      // Order user IDs alphabetically to avoid duplicates in matches table
      const user_a_id = user.id < to_user_id ? user.id : to_user_id;
      const user_b_id = user.id < to_user_id ? to_user_id : user.id;

      const { error: matchError } = await adminSupabase
        .from('matches')
        .insert({
          user_a_id,
          user_b_id,
        });

      if (matchError) {
        console.error('Failed to create match record:', matchError.message);
        // Don't throw since the like was successfully recorded, match will resolve on retry/re-check
      } else {
        // Send push notification to both users (fire and forget)
        const { data: likerProfile } = await adminSupabase
          .from('profiles')
          .select('name')
          .eq('id', user.id)
          .maybeSingle();

        if (likerProfile?.name) {
          // Notify the liked user that they have a match
          sendPushNotification(
            to_user_id,
            '💞 Love has arrived!',
            `You matched with ${likerProfile.name} on Ifede! Say hello.`,
            '/matches'
          ).catch((err) => console.error('[like] Push to liked user failed:', err));
        }

        // Notify the current user (liker) if they don't know about the match yet
        sendPushNotification(
          user.id,
          '💞 It\'s a match!',
          `Love has arrived — you matched with ${targetProfile.name}! Say hello.`,
          '/matches'
        ).catch((err) => console.error('[like] Push to liker failed:', err));
      }
    }

    return NextResponse.json({
      success: true,
      message: isMatch ? 'Mutual match found!' : 'Like registered.',
      match: isMatch,
      deducted: coinsDeducted,
      new_balance: subscribed ? undefined : newBalance,
      target_profile: targetProfile,
    });
  } catch (error: any) {
    console.error('Like API error:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred during the like action.' },
      { status: 500 }
    );
  }
}
