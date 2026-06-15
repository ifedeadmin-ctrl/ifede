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

    const adminSupabase = createAdminClient();

    // 2. Fetch matches for current user
    const { data: matches, error: matchesError } = await adminSupabase
      .from('matches')
      .select('id, user_a_id, user_b_id, matched_at')
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`);

    if (matchesError) {
      throw matchesError;
    }

    if (!matches || matches.length === 0) {
      return NextResponse.json({ success: true, matches: [] });
    }

    // 3. Extract the target profile IDs
    const matchedUserIds = matches.map((m) =>
      m.user_a_id === user.id ? m.user_b_id : m.user_a_id
    );

    // 4. Fetch profile details for matched users
    const { data: profiles, error: profilesError } = await adminSupabase
      .from('profiles')
      .select('id, name, age, city, bio, interests, photo_urls, verification_status, is_founding_member, is_online')
      .in('id', matchedUserIds)
      .eq('is_banned', false);

    if (profilesError) {
      throw profilesError;
    }

    // Map profiles by ID for fast lookup
    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    // 5. Combine match details with user profiles
    const formattedMatches = matches
      .map((m) => {
        const otherId = m.user_a_id === user.id ? m.user_b_id : m.user_a_id;
        const profile = profileMap.get(otherId);
        
        if (!profile) return null; // Skip if profile is missing or banned

        return {
          match_id: m.id,
          matched_at: m.matched_at,
          profile,
        };
      })
      .filter((m) => m !== null);

    return NextResponse.json({
      success: true,
      matches: formattedMatches,
    });
  } catch (error: any) {
    console.error('Fetch matches API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch matches.' },
      { status: 500 }
    );
  }
}
