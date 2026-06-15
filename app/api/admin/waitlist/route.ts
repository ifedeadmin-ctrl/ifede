import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/** GET /api/admin/waitlist — view waitlist signups with gender ratio and area breakdown */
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

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = 50;
  const offset = (page - 1) * pageSize;

  // Fetch paginated waitlist
  const { data: waitlist, count, error: listError } = await adminSupabase
    .from('waitlist')
    .select('id, name, gender, age_range, area, whatsapp, email, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (listError) {
    return NextResponse.json({ error: listError.message }, { status: 500 });
  }

  // Gender breakdown
  const { data: allWaitlist } = await adminSupabase
    .from('waitlist')
    .select('gender, area');

  const genderBreakdown: Record<'Man' | 'Woman', number> = { Man: 0, Woman: 0 };
  const areaBreakdown: Record<string, number> = {};

  (allWaitlist || []).forEach((entry) => {
    const gender = entry.gender as string;
    if (gender === 'Man' || gender === 'Woman') {
      genderBreakdown[gender as 'Man' | 'Woman']++;
    }
    if (entry.area) {
      areaBreakdown[entry.area] = (areaBreakdown[entry.area] || 0) + 1;
    }
  });

  return NextResponse.json({
    waitlist: waitlist || [],
    total: count || 0,
    gender_breakdown: genderBreakdown,
    area_breakdown: areaBreakdown,
  });
}
