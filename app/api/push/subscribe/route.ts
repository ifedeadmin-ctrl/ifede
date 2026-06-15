import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse subscription object from browser
    const body = await request.json();
    const { endpoint, keys } = body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json(
        { error: 'Invalid subscription object. endpoint, keys.p256dh, and keys.auth are required.' },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminClient();

    // 3. Upsert: if this endpoint already exists for this user, update. Otherwise insert.
    const { error: upsertError } = await adminSupabase
      .from('push_subscriptions')
      .upsert(
        {
          user_id: user.id,
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
        },
        {
          onConflict: 'endpoint',
          ignoreDuplicates: false,
        }
      );

    if (upsertError) {
      // If upsert fails (e.g. no unique constraint on endpoint), do insert instead
      const { error: insertError } = await adminSupabase.from('push_subscriptions').insert({
        user_id: user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      });

      if (insertError) {
        console.error('Failed to save push subscription:', insertError.message);
        return NextResponse.json(
          { error: 'Failed to save push subscription.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Push subscribe error:', error);
    return NextResponse.json(
      { error: error.message || 'Unexpected error saving push subscription.' },
      { status: 500 }
    );
  }
}
