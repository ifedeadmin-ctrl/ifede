'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';

function JoinRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      localStorage.setItem('referred_by', ref);
    }
    // Redirect to register page
    router.push('/register');
  }, [router, searchParams]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#08010f] text-white p-4">
      <div className="relative flex flex-col items-center max-w-sm text-center">
        {/* Glow effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-[#f0a0b0] opacity-10 rounded-full blur-3xl" />
        
        <Sparkles className="w-12 h-12 text-[#f0a0b0] animate-pulse mb-6" />
        
        <h1 className="text-3xl font-bold font-serif mb-2 tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#f0a0b0] to-pink-400">
          Ifede
        </h1>
        <p className="text-sm text-gray-400 mb-8 font-sans">
          Love has arrived in Lagos.
        </p>
        
        {/* Loading Spinner */}
        <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-gray-500 font-sans">
          Applying referral invitation...
        </p>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-[#08010f] text-white">
        <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <JoinRedirect />
    </Suspense>
  );
}
