import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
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

    // 2. Fetch the current user's profile to get their gender
    const adminSupabase = createAdminClient();
    const { data: currentUserProfile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('gender, is_banned')
      .eq('id', user.id)
      .single();

    if (profileError || !currentUserProfile) {
      return NextResponse.json({ error: 'User profile not found.' }, { status: 404 });
    }

    // If the user is banned, middleware will redirect, but let's double check here
    if (currentUserProfile.is_banned) {
      return NextResponse.json({ error: 'Account suspended.' }, { status: 403 });
    }

    const currentGender = currentUserProfile.gender;
    if (!currentGender) {
      return NextResponse.json({ error: 'Gender not selected in profile.' }, { status: 400 });
    }

    // Determine opposite gender
    const oppositeGender = currentGender === 'male' ? 'female' : 'male';

    // 3. Get list of user IDs that the user has already liked
    const { data: liked } = await adminSupabase
      .from('likes')
      .select('to_user_id')
      .eq('from_user_id', user.id);

    const likedUserIds = liked ? liked.map((l) => l.to_user_id) : [];

    // Exclude self and already liked users
    const excludedIds = [user.id, ...likedUserIds];

    // 4. Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = 20;

    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;

    // 5. Query profiles
    let query = adminSupabase
      .from('profiles')
      .select('id, name, age, city, bio, interests, photo_urls, verification_status, is_founding_member, is_online, last_seen')
      .eq('gender', oppositeGender)
      .eq('is_banned', false)
      .not('id', 'in', `(${excludedIds.join(',')})`);

    if (verifiedOnly) {
      query = query.eq('verification_status', 'verified');
    }

    // Ranking logic:
    // 1. Verified first: verification_status descending (verified > unverified > pending)
    // 2. Online first: is_online descending
    // 3. By creation/last activity: last_seen descending
    query = query
      .order('verification_status', { ascending: false })
      .order('is_online', { ascending: false })
      .order('last_seen', { ascending: false, nullsFirst: false })
      .range(start, end);

    const { data: profiles, error: queryError } = await query;

    if (queryError) {
      throw queryError;
    }

    return NextResponse.json({
      success: true,
      profiles: profiles || [],
      page,
      hasMore: (profiles || []).length === pageSize,
    });
  } catch (error: any) {
    console.error('Discover API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch profiles.' },
      { status: 500 }
    );
  }
}
