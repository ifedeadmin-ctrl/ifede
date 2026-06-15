import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/subscription-expiry
 * Triggered hourly by Supabase cron or external scheduler.
 * 1. Marks expired subscriptions as inactive.
 * 2. Sends 24-hour expiry warnings to users expiring in the next 23–24 hours.
 * 3. Sends expiry notifications to users whose subscriptions just lapsed.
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
    const now = new Date();

    // ─── Step 1: Find subscriptions that just expired ───────────────────────
    const { data: expiredSubs, error: expiredError } = await adminSupabase
      .from('subscriptions')
      .select('id, user_id, expires_at')
      .eq('is_active', true)
      .lte('expires_at', now.toISOString());

    if (expiredError) {
      throw new Error(`Failed to query expired subscriptions: ${expiredError.message}`);
    }

    let expiredCount = 0;
    let warningCount = 0;

    if (expiredSubs && expiredSubs.length > 0) {
      const expiredIds = expiredSubs.map((s) => s.id);
      const expiredUserIds = Array.from(new Set(expiredSubs.map((s) => s.user_id)));

      // Mark them inactive
      await adminSupabase
        .from('subscriptions')
        .update({ is_active: false })
        .in('id', expiredIds);

      // Send expiry push to each affected user
      await Promise.all(
        expiredUserIds.map(async (userId) => {
          await sendPushNotification(
            userId,
            '🔒 Subscription ended',
            'Your subscription has ended. Renew to keep chatting on Ifede.',
            '/wallet'
          );
        })
      );

      expiredCount = expiredUserIds.length;
    }

    // ─── Step 2: Find subscriptions expiring in 23–24 hours ─────────────────
    const twentyThreeHoursFromNow = new Date(now.getTime() + 23 * 60 * 60 * 1000).toISOString();
    const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    const { data: warningSubs, error: warningError } = await adminSupabase
      .from('subscriptions')
      .select('user_id, expires_at')
      .eq('is_active', true)
      .gte('expires_at', twentyThreeHoursFromNow)
      .lte('expires_at', twentyFourHoursFromNow);

    if (warningError) {
      console.error('[subscription-expiry] Warning query error:', warningError.message);
    } else if (warningSubs && warningSubs.length > 0) {
      const warningUserIds = Array.from(new Set(warningSubs.map((s) => s.user_id)));

      await Promise.all(
        warningUserIds.map(async (userId) => {
          await sendPushNotification(
            userId,
            '⏰ Subscription expiring soon',
            'Your Ifede access expires tomorrow — renew now to keep chatting!',
            '/wallet'
          );
        })
      );

      warningCount = warningUserIds.length;
    }

    console.log(
      `[subscription-expiry] Expired: ${expiredCount} users notified | Warning: ${warningCount} users warned`
    );

    return NextResponse.json({
      success: true,
      expired_users_notified: expiredCount,
      warning_users_notified: warningCount,
    });
  } catch (error: any) {
    console.error('[subscription-expiry] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Unexpected error running subscription expiry cron.' },
      { status: 500 }
    );
  }
}
