import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSubscribed, deductCoins } from '@/lib/coins';
import { hasContactDetails } from '@/lib/contact-filter';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

// GET: Fetch message history for a match
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const matchId = searchParams.get('match_id');

    if (!matchId) {
      return NextResponse.json({ error: 'match_id is required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Verify user is part of the match
    const { data: match, error: matchError } = await adminSupabase
      .from('matches')
      .select('user_a_id, user_b_id')
      .eq('id', matchId)
      .maybeSingle();

    if (matchError || !match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }

    if (match.user_a_id !== user.id && match.user_b_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch messages
    const { data: messages, error: messagesError } = await adminSupabase
      .from('messages')
      .select('id, sender_id, content, created_at, is_blocked')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true });

    if (messagesError) {
      throw messagesError;
    }

    return NextResponse.json({
      success: true,
      messages: messages || [],
    });
  } catch (error: any) {
    console.error('Fetch messages API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch messages.' },
      { status: 500 }
    );
  }
}

// POST: Send a message in a match
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { match_id, content } = await request.json();

    if (!match_id || !content || content.trim() === '') {
      return NextResponse.json({ error: 'Match ID and message content are required.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // Verify user is part of the match
    const { data: match, error: matchError } = await adminSupabase
      .from('matches')
      .select('user_a_id, user_b_id')
      .eq('id', match_id)
      .maybeSingle();

    if (matchError || !match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }

    if (match.user_a_id !== user.id && match.user_b_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Check if sender profile is banned
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('is_banned, strike_count, coin_balance')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });
    }

    if (profile.is_banned) {
      return NextResponse.json({ error: 'Account suspended.' }, { status: 403 });
    }

    // 2. Check contact sharing bypass filters
    const containsContactDetails = hasContactDetails(content);
    if (containsContactDetails) {
      const newStrikes = (profile.strike_count ?? 0) + 1;
      const isBanned = newStrikes >= 3;

      // Update strikes and ban user if necessary
      await adminSupabase
        .from('profiles')
        .update({
          strike_count: newStrikes,
          is_banned: isBanned,
        })
        .eq('id', user.id);

      return NextResponse.json({
        success: false,
        contactBlocked: true,
        isBanned,
        strike_count: newStrikes,
        message: 'Sharing contact details is not allowed. Sharing links, social profiles, or phone numbers violates our terms.',
      });
    }

    // 3. Subscription & coin gating check
    const subscribed = await isSubscribed(user.id);
    let newBalance: number | undefined = undefined;

    if (!subscribed) {
      // Message costs 5 coins
      const result = await deductCoins(user.id, 5, 'spent_message', match_id);
      
      if (!result.success) {
        return NextResponse.json({
          success: false,
          outOfCoins: true,
          message: 'Insufficient coins. Messages cost 5 coins or subscribe to chat for free.',
        });
      }

      newBalance = result.newBalance;
    }

    // 4. Insert message
    const { data: message, error: insertError } = await adminSupabase
      .from('messages')
      .insert({
        match_id,
        sender_id: user.id,
        content: content.trim(),
        is_blocked: false,
      })
      .select('id, sender_id, content, created_at, is_blocked')
      .single();

    if (insertError) {
      throw insertError;
    }

    // 5. Send push notification to the recipient (fire and forget)
    const recipientId = match.user_a_id === user.id ? match.user_b_id : match.user_a_id;
    const { data: senderProfile } = await adminSupabase
      .from('profiles')
      .select('name')
      .eq('id', user.id)
      .maybeSingle();

    if (recipientId && senderProfile?.name) {
      sendPushNotification(
        recipientId,
        `💬 ${senderProfile.name} sent you a message`,
        'Love has arrived — open Ifede to reply.',
        `/chat/${match_id}`
      ).catch((err) => console.error('[messages] Push notification failed:', err));
    }

    return NextResponse.json({
      success: true,
      message,
      new_balance: subscribed ? undefined : newBalance,
    });
  } catch (error: any) {
    console.error('Send message API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send message.' },
      { status: 500 }
    );
  }
}
