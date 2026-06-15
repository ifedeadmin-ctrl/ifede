import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { deductCoins, creditCoins } from '@/lib/coins';

export const dynamic = 'force-dynamic';

// GET: Fetch incoming and outgoing coin requests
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

    const adminSupabase = createAdminClient();

    // Fetch incoming requests (others asking current user for coins)
    const { data: incoming, error: incomingError } = await adminSupabase
      .from('coin_requests')
      .select('id, from_user_id, amount, status, created_at')
      .eq('to_user_id', user.id)
      .eq('status', 'pending');

    if (incomingError) throw incomingError;

    // Fetch outgoing requests (current user asking others for coins)
    const { data: outgoing, error: outgoingError } = await adminSupabase
      .from('coin_requests')
      .select('id, to_user_id, amount, status, created_at')
      .eq('from_user_id', user.id);

    if (outgoingError) throw outgoingError;

    // Collect profile details of associated users
    const associatedUserIds = [
      ...(incoming || []).map((r) => r.from_user_id),
      ...(outgoing || []).map((r) => r.to_user_id),
    ];

    let profileMap = new Map();
    if (associatedUserIds.length > 0) {
      const { data: profiles } = await adminSupabase
        .from('profiles')
        .select('id, name, photo_urls')
        .in('id', associatedUserIds);

      profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    }

    const formattedIncoming = (incoming || []).map((r) => ({
      id: r.id,
      amount: r.amount,
      status: r.status,
      created_at: r.created_at,
      profile: profileMap.get(r.from_user_id) || { name: 'Lagos Single' },
    }));

    const formattedOutgoing = (outgoing || []).map((r) => ({
      id: r.id,
      amount: r.amount,
      status: r.status,
      created_at: r.created_at,
      profile: profileMap.get(r.to_user_id) || { name: 'Lagos Single' },
    }));

    return NextResponse.json({
      success: true,
      incoming: formattedIncoming,
      outgoing: formattedOutgoing,
    });
  } catch (error: any) {
    console.error('Fetch coin requests error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch coin requests.' }, { status: 500 });
  }
}

// POST: Create a coin request or respond to one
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

    const body = await request.json();
    const { action } = body; // 'create', 'accept', or 'decline'

    const adminSupabase = createAdminClient();

    if (action === 'create') {
      const { to_user_id, amount } = body;
      if (!to_user_id || !amount || amount <= 0) {
        return NextResponse.json({ error: 'Target user ID and valid amount are required.' }, { status: 400 });
      }

      // Verify users are mutually matched
      const user_a_id = user.id < to_user_id ? user.id : to_user_id;
      const user_b_id = user.id < to_user_id ? to_user_id : user.id;

      const { data: match } = await adminSupabase
        .from('matches')
        .select('id')
        .eq('user_a_id', user_a_id)
        .eq('user_b_id', user_b_id)
        .maybeSingle();

      if (!match) {
        return NextResponse.json({ error: 'You must match with this user to request coins.' }, { status: 400 });
      }

      // Write request
      const { data: coinReq, error: reqError } = await adminSupabase
        .from('coin_requests')
        .insert({
          from_user_id: user.id,
          to_user_id,
          amount,
          status: 'pending',
        })
        .select()
        .single();

      if (reqError) throw reqError;

      return NextResponse.json({
        success: true,
        message: 'Coin request sent successfully.',
        request: coinReq,
      });
    }

    if (action === 'accept' || action === 'decline') {
      const { request_id } = body;
      if (!request_id) {
        return NextResponse.json({ error: 'Request ID is required.' }, { status: 400 });
      }

      // Fetch the request
      const { data: coinReq, error: fetchError } = await adminSupabase
        .from('coin_requests')
        .select('*')
        .eq('id', request_id)
        .maybeSingle();

      if (fetchError || !coinReq) {
        return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
      }

      if (coinReq.to_user_id !== user.id) {
        return NextResponse.json({ error: 'Unauthorized response.' }, { status: 401 });
      }

      if (coinReq.status !== 'pending') {
        return NextResponse.json({ error: 'This request has already been resolved.' }, { status: 400 });
      }

      if (action === 'decline') {
        const { error: updateError } = await adminSupabase
          .from('coin_requests')
          .update({ status: 'declined' })
          .eq('id', request_id);

        if (updateError) throw updateError;

        return NextResponse.json({
          success: true,
          message: 'Request declined.',
        });
      }

      if (action === 'accept') {
        // Fetch responder coin balance
        const { data: profile } = await adminSupabase
          .from('profiles')
          .select('coin_balance')
          .eq('id', user.id)
          .single();

        const balance = profile?.coin_balance ?? 0;
        if (balance < coinReq.amount) {
          return NextResponse.json({ error: 'Insufficient coin balance to gift.' }, { status: 400 });
        }

        // Deduct from responder (type: 'gift_sent')
        const deductResult = await deductCoins(user.id, coinReq.amount, 'gift_sent', coinReq.from_user_id);
        if (!deductResult.success) {
          return NextResponse.json({ error: 'Failed to deduct coins.' }, { status: 400 });
        }

        // Credit to requester (type: 'gift_received')
        await creditCoins(coinReq.from_user_id, coinReq.amount, 'gift_received', user.id);

        // Update request status
        const { error: updateError } = await adminSupabase
          .from('coin_requests')
          .update({ status: 'accepted' })
          .eq('id', request_id);

        if (updateError) throw updateError;

        return NextResponse.json({
          success: true,
          message: 'Gifting accepted. Coins successfully transferred.',
          coin_balance: deductResult.newBalance,
        });
      }
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error: any) {
    console.error('Respond to coin request error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process request.' }, { status: 500 });
  }
}
