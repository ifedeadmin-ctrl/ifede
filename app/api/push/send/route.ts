import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/**
 * POST /api/push/send
 * Internal endpoint to send a push notification to a specific user.
 * Can be called from other API routes (match, message, coins, referral, etc.)
 *
 * Body: { user_id: string, title: string, body: string, url?: string }
 */
export async function POST(request: NextRequest) {
  try {
    // Authenticate the caller
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { user_id, title, body: notifBody, url } = body;

    if (!user_id || !title || !notifBody) {
      return NextResponse.json(
        { error: 'user_id, title, and body are required.' },
        { status: 400 }
      );
    }

    const result = await sendPushNotification(user_id, title, notifBody, url || '/');

    return NextResponse.json({
      success: true,
      sent: result.sent,
      failed: result.failed,
    });
  } catch (error: any) {
    console.error('Push send error:', error);
    return NextResponse.json(
      { error: error.message || 'Unexpected error sending push notification.' },
      { status: 500 }
    );
  }
}
