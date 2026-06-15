'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Heart, Mail, Lock, AlertCircle, Award } from 'lucide-react';

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const urlRef = searchParams.get('ref');
    if (urlRef) {
      setReferralCode(urlRef);
    } else {
      const localRef = localStorage.getItem('referred_by');
      if (localRef) setReferralCode(localRef);
    }
  }, [searchParams]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Create client lazily inside handler — only runs in browser
    const supabase = createClient();

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            referred_by: referralCode || null,
          },
        },
      });

      if (authError) throw authError;

      if (data.user) {
        // Store referral code in localStorage for use during onboarding
        if (referralCode) {
          localStorage.setItem('referred_by', referralCode);
        }
        router.push('/setup');
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign up. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col justify-center min-h-screen bg-[#08010f] text-white p-6 relative">
      {/* Pink Glow Background */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-[#f0a0b0] opacity-5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md mx-auto space-y-8 z-10">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/5 border border-white/10 mb-4">
            <Heart className="w-8 h-8 text-[#f0a0b0] animate-pulse" />
          </div>
          <h1 className="text-3xl font-bold font-serif tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-[#f0a0b0] to-pink-400">
            Ifede
          </h1>
          <p className="text-sm text-gray-400 mt-2">Love has arrived in Lagos. Join the family.</p>
        </div>

        {/* Form Card */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
          {referralCode && (
            <div className="flex items-center gap-3 p-3 text-xs text-[#f59e0b] bg-amber-500/10 border border-amber-500/20 rounded-xl mb-4 font-semibold">
              <Award className="w-4 h-4 shrink-0" />
              <span>Invitation active — you both get +50 coins on signup!</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 text-sm text-red-300 bg-red-950/30 border border-red-900/50 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-500" />
                <input
                  id="register-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-300 tracking-wide uppercase">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-500" />
                <input
                  id="register-password"
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200"
                />
              </div>
            </div>

            <button
              id="register-submit"
              type="submit"
              disabled={loading}
              className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3 text-sm transition-all duration-200 shadow-lg shadow-[#f0a0b0]/20 disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Sign Up to Connect'}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="text-[#f0a0b0] hover:underline font-semibold">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-[#08010f] text-white">
          <div className="w-8 h-8 border-2 border-[#f0a0b0] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
