import webpush from 'web-push';
import { createAdminClient } from '@/lib/supabase/admin';

// Configure VAPID details for web push
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidEmail = process.env.VAPID_EMAIL || 'mailto:hello@ifede.com.ng';

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidEmail, vapidPublicKey, vapidPrivateKey);
}

/**
 * Send a push notification to a user by their user ID.
 * Fetches all active push subscriptions for the user and sends to each.
 * Automatically cleans up expired/invalid subscriptions (410, 404 status).
 */
export async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  url: string = '/'
): Promise<{ sent: number; failed: number }> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn(
      '[push.ts] VAPID keys not configured — push notification skipped for user:',
      userId,
      '| Message:',
      title
    );
    return { sent: 0, failed: 0 };
  }

  const adminSupabase = createAdminClient();

  // Fetch all push subscriptions for this user
  const { data: subscriptions, error } = await adminSupabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', userId);

  if (error) {
    console.error('[push.ts] Failed to fetch push subscriptions:', error.message);
    return { sent: 0, failed: 0 };
  }

  if (!subscriptions || subscriptions.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const payload = JSON.stringify({ title, body, url });
  let sent = 0;
  let failed = 0;
  const toDelete: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload
        );
        sent++;
      } catch (err: any) {
        // 410 Gone or 404 Not Found = subscription expired — clean up
        if (err.statusCode === 410 || err.statusCode === 404) {
          toDelete.push(sub.id);
        } else {
          console.error('[push.ts] Failed to send notification to endpoint:', err.message);
        }
        failed++;
      }
    })
  );

  // Clean up expired subscriptions
  if (toDelete.length > 0) {
    await adminSupabase.from('push_subscriptions').delete().in('id', toDelete);
  }

  return { sent, failed };
}

/**
 * Send a push notification to ALL users with active push subscriptions.
 * Used for broadcasts like Happy Hour.
 */
export async function broadcastPushNotification(
  title: string,
  body: string,
  url: string = '/'
): Promise<{ sent: number; failed: number }> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn('[push.ts] VAPID keys not configured — broadcast skipped | Message:', title);
    return { sent: 0, failed: 0 };
  }

  const adminSupabase = createAdminClient();

  const { data: subscriptions, error } = await adminSupabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth');

  if (error || !subscriptions) {
    console.error('[push.ts] Failed to fetch push subscriptions for broadcast:', error?.message);
    return { sent: 0, failed: 0 };
  }

  const payload = JSON.stringify({ title, body, url });
  let sent = 0;
  let failed = 0;
  const toDelete: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload
        );
        sent++;
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          toDelete.push(sub.id);
        }
        failed++;
      }
    })
  );

  if (toDelete.length > 0) {
    await adminSupabase.from('push_subscriptions').delete().in('id', toDelete);
  }

  return { sent, failed };
}
