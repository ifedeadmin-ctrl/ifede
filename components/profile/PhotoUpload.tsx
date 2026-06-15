'use client';

import { useState, useEffect } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface PhotoUploadProps {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  maxPhotos?: number;
}

export default function PhotoUpload({
  photos,
  onPhotosChange,
  maxPhotos = 3,
}: PhotoUploadProps) {
  const [userId, setUserId] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUserId(session.user.id);
        setAccessToken(session.access_token);
      }
    };
    fetchUser();
  }, []);

  const uploadPhotoToCloudinary = async (
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `/api/upload`;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'photos');

      xhr.open('POST', url, true);

      // Send Supabase JWT so the server can verify the user
      if (accessToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          onProgress(percentComplete);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            if (res.url) {
              resolve(res.url);
            } else {
              reject(new Error(res.error || 'Invalid upload response from server.'));
            }
          } catch {
            reject(new Error('Invalid upload response from server.'));
          }
        } else {
          try {
            const res = JSON.parse(xhr.responseText);
            reject(new Error(res.error || 'Upload failed.'));
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error during upload.'));
      };

      xhr.send(formData);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!userId) {
      setError('User not authenticated.');
      return;
    }

    const file = files[0];

    // File validation: Size <= 5MB
    if (file.size > 5 * 1024 * 1024) {
      setError('File is too large. Max size is 5MB.');
      return;
    }

    // File validation: Mimetype
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Only JPEG, PNG, and WEBP images are allowed.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      const publicUrl = await uploadPhotoToCloudinary(file, (p) => {
        setProgress(p);
      });

      onPhotosChange([...photos, publicUrl]);
    } catch (err: any) {
      setError(err.message || 'Photo upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = async (photoUrl: string) => {
    setError(null);
    try {
      // Optimistically remove from UI
      const updatedPhotos = photos.filter((p) => p !== photoUrl);
      onPhotosChange(updatedPhotos);

      // Note: Supabase deletion is deprecated, deletion is managed via Cloudinary server tasks.
      console.log('Removed photo:', photoUrl);
    } catch (err: any) {
      console.error('Failed to delete photo from state:', err);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="text-sm text-red-400 bg-red-950/30 border border-red-900/50 p-3 rounded-xl font-body">
          {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {/* Photo Previews */}
        {photos.map((url, index) => (
          <div
            key={url}
            className="relative aspect-[3/4] rounded-xl overflow-hidden border border-white/10 bg-white/5 group"
          >
            <img
              src={url}
              alt={`Profile photo ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(url)}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors border border-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}

        {/* Upload Button */}
        {photos.length < maxPhotos && (
          <label className="relative aspect-[3/4] rounded-xl border-2 border-dashed border-white/10 hover:border-[#f0a0b0]/50 bg-white/5 hover:bg-white/10 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 group">
            {uploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-8 h-8 text-[#f0a0b0] animate-spin" />
                <span className="text-xs text-gray-400">{progress}%</span>
              </div>
            ) : (
              <>
                <Camera className="w-8 h-8 text-gray-500 group-hover:text-[#f0a0b0] transition-colors mb-2" />
                <span className="text-xs text-gray-400 text-center px-2">Add Photo</span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading || !userId}
              className="hidden"
            />
          </label>
        )}
      </div>

      <div className="p-3 bg-white/5 border border-white/8 rounded-xl text-xs text-gray-400">
        💡 <span className="text-[#f0a0b0] font-semibold font-body">Tip:</span> Profiles with photos get 3× more matches
      </div>
    </div>
  );
}

