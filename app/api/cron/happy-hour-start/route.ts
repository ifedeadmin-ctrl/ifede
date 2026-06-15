import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { broadcastPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/happy-hour-start
 * Triggered daily at 8PM WAT (19:00 UTC) by Supabase cron or an external scheduler.
 * Broadcasts Happy Hour push to all subscribed users.
 *
 * Secure with Authorization: Bearer <CRON_SECRET> header.
 */
export async function GET(request: NextRequest) {
  // Security check — require cron secret
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const adminSupabase = createAdminClient();

    // Count users online in the last 30 minutes
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { count: onlineCount } = await adminSupabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', thirtyMinutesAgo)
      .eq('is_banned', false);

    const activeCount = onlineCount ?? 0;

    const title = 'Love has arrived 🔥';
    const body =
      activeCount >= 10
        ? `🔥 Love has arrived — ${activeCount} singles are online right now on Ifede!`
        : '🔥 Ifede Happy Hour starts now — come connect! Love has arrived.';

    const result = await broadcastPushNotification(title, body, '/discover');

    console.log(
      `[happy-hour-start] Broadcast complete. Sent: ${result.sent} | Failed: ${result.failed} | Online users: ${activeCount}`
    );

    return NextResponse.json({
      success: true,
      online_count: activeCount,
      notifications_sent: result.sent,
      notifications_failed: result.failed,
    });
  } catch (error: any) {
    console.error('[happy-hour-start] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Unexpected error running happy hour start cron.' },
      { status: 500 }
    );
  }
}
