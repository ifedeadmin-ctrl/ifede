import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// In-memory stats cache
interface CachedStats {
  onlineCount: number;
  joinedToday: number;
  matchesToday: number;
  cachedAt: number;
}

let cache: CachedStats | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in ms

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

    const now = Date.now();

    // 2. Check if cache is still valid
    if (cache && now - cache.cachedAt < CACHE_DURATION) {
      return NextResponse.json({
        success: true,
        stats: {
          onlineCount: cache.onlineCount,
          joinedToday: cache.joinedToday,
          matchesToday: cache.matchesToday,
        },
        cached: true,
      });
    }

    // 3. Fetch fresh stats using the admin client in parallel
    const adminSupabase = createAdminClient();
    const fifteenMinsAgo = new Date(now - 15 * 60 * 1000).toISOString();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayIso = startOfToday.toISOString();

    const [onlineRes, joinedRes, matchesRes] = await Promise.all([
      adminSupabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gt('last_seen', fifteenMinsAgo)
        .eq('is_banned', false),
      adminSupabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gt('created_at', startOfTodayIso)
        .eq('is_banned', false),
      adminSupabase
        .from('matches')
        .select('*', { count: 'exact', head: true })
        .gt('matched_at', startOfTodayIso),
    ]);

    if (onlineRes.error) throw onlineRes.error;
    if (joinedRes.error) throw joinedRes.error;
    if (matchesRes.error) throw matchesRes.error;

    const onlineCount = onlineRes.count;
    const joinedToday = joinedRes.count;
    const matchesToday = matchesRes.count;

    // 4. Update Cache
    cache = {
      onlineCount: onlineCount ?? 0,
      joinedToday: joinedToday ?? 0,
      matchesToday: matchesToday ?? 0,
      cachedAt: now,
    };

    return NextResponse.json({
      success: true,
      stats: {
        onlineCount: cache.onlineCount,
        joinedToday: cache.joinedToday,
        matchesToday: cache.matchesToday,
      },
      cached: false,
    });
  } catch (error: any) {
    console.error('Stats API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch discovery stats.' },
      { status: 500 }
    );
  }
}
