import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/happy-hour-reminder
 * Triggered daily at 9PM WAT (20:00 UTC) by Supabase cron or an external scheduler.
 * Sends a reminder only to users who have NOT opened the app since 8PM (1 hour ago).
 *
 * Secure with Authorization: Bearer <CRON_SECRET> header.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const adminSupabase = createAdminClient();

    // Get 1 hour ago timestamp (since Happy Hour started at 8PM)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    // Count users currently online (last 30 min) for the body message
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { count: onlineCount } = await adminSupabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', thirtyMinutesAgo)
      .eq('is_banned', false);

    const activeCount = onlineCount ?? 0;

    // Get all users with push subscriptions who haven't been active since 8PM
    // i.e., last_seen is older than 1 hour ago OR last_seen is null
    const { data: nonOpeners, error: nonOpenersError } = await adminSupabase
      .from('push_subscriptions')
      .select('user_id, profiles!inner(last_seen, is_banned)')
      .or(`last_seen.lt.${oneHourAgo},last_seen.is.null`, { foreignTable: 'profiles' })
      .eq('profiles.is_banned', false);

    if (nonOpenersError) {
      console.error('[happy-hour-reminder] Error fetching non-openers:', nonOpenersError.message);
      throw new Error(nonOpenersError.message);
    }

    if (!nonOpeners || nonOpeners.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All users were active during Happy Hour — no reminder sent.',
        notifications_sent: 0,
      });
    }

    // Deduplicate user IDs
    const userIds = Array.from(new Set(nonOpeners.map((r) => r.user_id)));

    const title = '⏰ Happy Hour reminder';
    const body =
      activeCount >= 5
        ? `⏰ 1 hour left of Happy Hour — ${activeCount} people are connecting right now. Open Ifede!`
        : '⏰ 1 hour left of Happy Hour — singles are connecting right now. Don\'t miss out!';

    let sent = 0;
    let failed = 0;

    // Send reminder to each non-opener
    await Promise.all(
      userIds.map(async (userId) => {
        const result = await sendPushNotification(userId, title, body, '/discover');
        sent += result.sent;
        failed += result.failed;
      })
    );

    console.log(
      `[happy-hour-reminder] Sent to ${userIds.length} non-openers. Sent: ${sent} | Failed: ${failed}`
    );

    return NextResponse.json({
      success: true,
      non_openers: userIds.length,
      notifications_sent: sent,
      notifications_failed: failed,
    });
  } catch (error: any) {
    console.error('[happy-hour-reminder] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Unexpected error running happy hour reminder cron.' },
      { status: 500 }
    );
  }
}
