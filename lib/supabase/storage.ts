/**
 * Supabase Storage is deprecated.
 * Profile photos and selfie verification uploads are now handled by Cloudinary via the /api/upload endpoint.
 * Refer to lib/cloudinary.ts for the server-side Cloudinary upload helper.
 */
export async function uploadPhoto() {
  throw new Error('Supabase Storage is deprecated. Use Cloudinary via /api/upload instead.');
}

export async function deletePhoto() {
  throw new Error('Supabase Storage is deprecated. Use Cloudinary via /api/upload instead.');
}
