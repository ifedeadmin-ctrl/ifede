import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { uploadToCloudinary } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user via Bearer token (more reliable than cookies for XHR/FormData)
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '').trim();

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createAdminClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse FormData
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const requestFolder = formData.get('folder') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    // 3. Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size exceeds the 5MB limit.' }, { status: 400 });
    }

    // 4. Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Only JPEG, PNG, and WEBP formats are allowed.' }, { status: 400 });
    }

    // 5. Determine target folder on Cloudinary
    const folder = requestFolder === 'selfies' ? 'ifede/selfies' : 'ifede/photos';

    // 6. Upload file to Cloudinary
    const secureUrl = await uploadToCloudinary(file, folder);

    return NextResponse.json({
      success: true,
      url: secureUrl,
    });
  } catch (error: any) {
    console.error('File upload route error:', error);
    return NextResponse.json(
      { error: error.message || 'Storage upload failed.' },
      { status: 500 }
    );
  }
}
