'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Heart, Coins, ShieldCheck, Crown, Loader2, Sparkles, LogOut, Settings, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import ReferralDashboard from '@/components/referral/ReferralDashboard';
import { format } from 'date-fns';

interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: string;
  city: string;
  bio: string | null;
  interests: string[] | null;
  photo_urls: string[] | null;
  verification_status: 'unverified' | 'pending' | 'verified';
  is_founding_member: boolean;
  coin_balance: number;
  referral_code: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<{ active: boolean; plan?: string; expiresAt?: string } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfileDetails = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      // 1. Fetch user profile
      const res = await fetch('/api/profile/me');
      const data = await res.json();

      if (res.ok && data.success && data.profile) {
        setProfile({
          id: user.id,
          ...data.profile,
        });
      }

      // 2. Fetch active subscription status
      const now = new Date().toISOString();
      const { data: activeSub } = await supabase
        .from('subscriptions')
        .select('plan, expires_at')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .gt('expires_at', now)
        .maybeSingle();

      if (activeSub) {
        setSubscription({
          active: true,
          plan: activeSub.plan,
          expiresAt: activeSub.expires_at,
        });
      } else {
        setSubscription({ active: false });
      }

    } catch (err) {
      console.error('Failed to load profile details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileDetails();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Logout request failed:', err);
    }
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#08010f] text-white flex flex-col font-body">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#08010f]/80 backdrop-blur-md border-b border-white/5 py-4 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/discover" className="text-2xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#f0a0b0] to-pink-400 tracking-wide">
            Ifede
          </Link>

          <div className="flex items-center gap-4">
            {/* Navigation Switch */}
            <nav className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/5 text-xs font-semibold font-body">
              <Link
                href="/discover"
                className="px-3.5 py-1.5 rounded-lg text-gray-400 hover:text-white transition duration-200"
              >
                Discover 🔍
              </Link>
              <Link
                href="/matches"
                className="px-3.5 py-1.5 rounded-lg text-gray-400 hover:text-white transition duration-200"
              >
                Matches 💞
              </Link>
              <Link
                href="/wallet"
                className="px-3.5 py-1.5 rounded-lg text-gray-400 hover:text-white transition duration-200"
              >
                Wallet 🪙
              </Link>
              <Link
                href="/profile"
                className="px-3.5 py-1.5 rounded-lg bg-[#f0a0b0] text-[#08010f] transition duration-200"
              >
                Profile 👤
              </Link>
            </nav>

            <button
              onClick={handleLogout}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition duration-200"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
            <p className="text-xs text-brand-muted">Loading your profile info...</p>
          </div>
        ) : profile ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Left Column: Profile Card summary */}
            <div className="md:col-span-1 space-y-6">
              {/* Profile Card */}
              <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-sm flex flex-col shadow-xl">
                {/* Photo Strip */}
                <div className="relative aspect-[3/4] bg-neutral-900 overflow-hidden">
                  {profile.photo_urls?.[0] ? (
                    <img
                      src={profile.photo_urls[0]}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">👤</div>
                  )}

                  {/* Badges */}
                  <div className="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                    {profile.verification_status === 'verified' && (
                      <span className="flex items-center gap-1 bg-blue-500 text-white border border-blue-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                    {profile.is_founding_member && (
                      <span className="flex items-center gap-1 bg-[#f59e0b] text-[#08010f] border border-amber-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <Crown className="w-3 h-3" /> Founding
                      </span>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 space-y-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold font-serif text-white">{profile.name}</span>
                    <span className="text-xs text-brand-muted">({profile.age} yrs · {profile.city})</span>
                  </div>

                  {/* Active Premium badge details */}
                  {subscription?.active ? (
                    <div className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-[#f0a0b0] bg-[#f0a0b0]/10 border border-[#f0a0b0]/20 px-2 py-0.5 rounded-md">
                      <Sparkles className="w-2.5 h-2.5 fill-[#f0a0b0]" /> {subscription.plan} Subscriber
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-gray-500 bg-white/5 border border-white/10 px-2 py-0.5 rounded-md">
                      Free Member
                    </div>
                  )}

                  {profile.bio && (
                    <p className="text-xs text-gray-400 italic">"{profile.bio}"</p>
                  )}

                  {profile.interests && profile.interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {profile.interests.map((interest) => (
                        <span
                          key={interest}
                          className="text-[9px] px-2 py-0.5 bg-white/5 border border-white/5 rounded-md text-gray-400"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Wallet Summary Widget */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">My Wallet</span>
                  <Link href="/wallet" className="text-[10px] text-[#f0a0b0] hover:underline flex items-center gap-1 font-bold">
                    Manage Wallet <Coins className="w-3 h-3" />
                  </Link>
                </div>
                <div className="text-2xl font-bold font-serif text-[#f59e0b]">
                  {profile.coin_balance.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-gray-500 font-body">coins</span>
                </div>
              </div>
            </div>

            {/* Right Column: Referral stats & invitation dashboard */}
            <div className="md:col-span-2 space-y-6">
              {/* Referral Dashboard Widget */}
              <ReferralDashboard userId={profile.id} referralCode={profile.referral_code} />

              {/* Founding Member Details if applicable */}
              {profile.is_founding_member && (
                <div className="bg-gradient-to-r from-amber-600/15 to-amber-500/5 border border-amber-500/20 rounded-3xl p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Crown className="w-6 h-6 text-[#f59e0b]" />
                    <h4 className="text-sm font-bold text-[#f59e0b] font-serif">Founding Member Status</h4>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed font-body">
                    You joined Ifede as one of our first 500 early adopters in Lagos. You received 500 bonus coins on signup and have earned a permanent 👑 badge displayed on your profile card. Thank you for building the early community!
                  </p>
                </div>
              )}
            </div>

          </div>
        ) : null}
      </main>
    </div>
  );
}
