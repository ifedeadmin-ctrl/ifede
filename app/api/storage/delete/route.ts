import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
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

    // 2. Parse request body
    const body = await request.json();
    const { url, bucket } = body;

    if (!url || !bucket || !['photos', 'selfies'].includes(bucket)) {
      return NextResponse.json({ error: 'URL and valid bucket name are required.' }, { status: 400 });
    }

    // 3. Extract relative path from URL
    let filePath = url;
    if (url.startsWith('http')) {
      const bucketSearch = `/object/public/${bucket}/`;
      const index = url.indexOf(bucketSearch);
      if (index !== -1) {
        filePath = url.substring(index + bucketSearch.length);
      } else {
        const altSearch = `/${bucket}/`;
        const altIndex = url.indexOf(altSearch);
        if (altIndex !== -1) {
          filePath = url.substring(altIndex + altSearch.length);
        }
      }
    }

    // 4. Security Check: Ensure the user is only deleting their own files
    if (!filePath.startsWith(`${user.id}/`)) {
      return NextResponse.json({ error: 'Unauthorized delete operation.' }, { status: 403 });
    }

    // 5. Delete file using admin client (bypasses RLS)
    const adminSupabase = createAdminClient();
    const { error: deleteError } = await adminSupabase.storage
      .from(bucket)
      .remove([filePath]);

    if (deleteError) {
      throw deleteError;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('File deletion route error:', error);
    return NextResponse.json(
      { error: error.message || 'Storage deletion failed.' },
      { status: 500 }
    );
  }
}
