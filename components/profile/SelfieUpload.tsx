'use client';

import { useState, useEffect } from 'react';
import { Camera, X, Loader2, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface SelfieUploadProps {
  selfieUrl: string | null;
  onSelfieChange: (url: string | null) => void;
  onSkip: () => void;
}

export default function SelfieUpload({
  selfieUrl,
  onSelfieChange,
  onSkip,
}: SelfieUploadProps) {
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

  const uploadSelfieToCloudinary = async (
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `/api/upload`;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'selfies');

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
      const publicUrl = await uploadSelfieToCloudinary(file, (p) => {
        setProgress(p);
      });

      onSelfieChange(publicUrl);
    } catch (err: any) {
      setError(err.message || 'Selfie upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = async () => {
    if (!selfieUrl) return;
    setError(null);
    try {
      const urlToRemove = selfieUrl;
      // Optimistically remove from UI
      onSelfieChange(null);

      // Note: Supabase deletion is deprecated, deletion is managed via Cloudinary server tasks.
      console.log('Removed selfie:', urlToRemove);
    } catch (err: any) {
      console.error('Failed to delete selfie from state:', err);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="text-sm text-red-400 bg-red-950/30 border border-red-900/50 p-3 rounded-xl font-body">
          {error}
        </div>
      )}

      <div className="flex flex-col items-center justify-center">
        {selfieUrl ? (
          <div className="relative w-64 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[#f0a0b0] bg-white/5 shadow-2xl">
            <img
              src={selfieUrl}
              alt="Selfie verification"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent p-4 text-center">
              <span className="inline-flex items-center gap-1 text-xs text-[#f0a0b0] font-semibold font-body">
                <Award className="w-4 h-4" /> Selfie Loaded
              </span>
            </div>
          </div>
        ) : (
          <label className="relative w-64 aspect-[3/4] rounded-2xl border-2 border-dashed border-white/15 hover:border-[#f0a0b0]/50 bg-white/5 hover:bg-white/10 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 group">
            {uploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
                <span className="text-sm text-gray-400">{progress}%</span>
              </div>
            ) : (
              <>
                <Camera className="w-12 h-12 text-gray-500 group-hover:text-[#f0a0b0] transition-colors mb-3" />
                <span className="text-sm text-gray-300 font-semibold font-body">Take or Upload Selfie</span>
                <span className="text-xs text-gray-500 mt-1 font-body">Camera will open on mobile</span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="user"
              onChange={handleFileChange}
              disabled={uploading || !userId}
              className="hidden"
            />
          </label>
        )}
      </div>

      <div className="flex flex-col gap-3 max-w-xs mx-auto">
        <button
          type="button"
          onClick={onSkip}
          disabled={uploading}
          className="w-full py-3 rounded-xl border border-white/10 hover:bg-white/5 text-gray-400 hover:text-white transition duration-200 text-sm font-semibold font-body disabled:opacity-50"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
