import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/** GET /api/admin/users — list all users with search/filter */
export async function GET(request: NextRequest) {
  const supabase = createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adminSupabase = createAdminClient();

  // Verify caller is admin
  const { data: callerProfile } = await adminSupabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (!callerProfile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden — admin access required.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const gender = searchParams.get('gender') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 50;
  const offset = (page - 1) * pageSize;

  let query = adminSupabase
    .from('profiles')
    .select(
      'id, name, gender, age, city, coin_balance, is_founding_member, verification_status, strike_count, is_banned, is_admin, last_seen, created_at',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }
  if (gender) {
    query = query.eq('gender', gender);
  }

  const { data: users, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Get subscription status for each user
  const userIds = (users || []).map((u) => u.id);
  const { data: activeSubs } = await adminSupabase
    .from('subscriptions')
    .select('user_id, plan, expires_at')
    .in('user_id', userIds)
    .eq('is_active', true)
    .gte('expires_at', new Date().toISOString());

  const subMap: Record<string, { plan: string; expires_at: string }> = {};
  (activeSubs || []).forEach((s) => {
    subMap[s.user_id] = { plan: s.plan, expires_at: s.expires_at };
  });

  const usersWithSubs = (users || []).map((u) => ({
    ...u,
    subscription: subMap[u.id] || null,
  }));

  return NextResponse.json({ users: usersWithSubs, total: count || 0 });
}

/** PATCH /api/admin/users — ban or unban a user */
export async function PATCH(request: NextRequest) {
  const supabase = createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const adminSupabase = createAdminClient();

  // Verify caller is admin
  const { data: callerProfile } = await adminSupabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (!callerProfile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden — admin access required.' }, { status: 403 });
  }

  const body = await request.json();
  const { target_user_id, is_banned } = body;

  if (!target_user_id || typeof is_banned !== 'boolean') {
    return NextResponse.json(
      { error: 'target_user_id and is_banned (boolean) are required.' },
      { status: 400 }
    );
  }

  const { error: updateError } = await adminSupabase
    .from('profiles')
    .update({ is_banned })
    .eq('id', target_user_id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, is_banned });
}
