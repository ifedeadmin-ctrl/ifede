import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushNotification } from '@/lib/push';

export const dynamic = 'force-dynamic';

/** GET /api/admin/verify — list all profiles with verification_status = 'pending' */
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

  const { data: pendingProfiles, error } = await adminSupabase
    .from('profiles')
    .select('id, name, age, city, gender, photo_urls, selfie_url, verification_status, created_at')
    .eq('verification_status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ pending: pendingProfiles || [] });
}

/**
 * POST /api/admin/verify — approve or reject a selfie verification
 * Body: { user_id: string, action: 'approve' | 'reject' }
 */
export async function POST(request: NextRequest) {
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
  const { user_id, action } = body;

  if (!user_id || !['approve', 'reject'].includes(action)) {
    return NextResponse.json(
      { error: "user_id and action ('approve' or 'reject') are required." },
      { status: 400 }
    );
  }

  if (action === 'approve') {
    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ verification_status: 'verified' })
      .eq('id', user_id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Send congratulatory push notification
    await sendPushNotification(
      user_id,
      '✅ Profile Verified!',
      'Your profile is now verified on Ifede. Your verified badge is live — get 2× more matches!',
      '/profile'
    );
  } else {
    // Reject: reset to unverified and clear selfie_url
    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ verification_status: 'unverified', selfie_url: null })
      .eq('id', user_id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, action });
}
