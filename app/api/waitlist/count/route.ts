import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const revalidate = 30; // Next.js cache — revalidate every 30s

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { count, error } = await supabase
      .from('waitlist')
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.error('[waitlist/count] Supabase error:', error.message);
      return NextResponse.json({ count: 0 }, { status: 200 });
    }

    return NextResponse.json({ count: count ?? 0 }, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  } catch (err) {
    console.error('[waitlist/count] Unexpected error:', err);
    return NextResponse.json({ count: 0 }, { status: 200 });
  }
}
