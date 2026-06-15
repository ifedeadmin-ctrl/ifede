'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Coins, Heart, MessageSquare, ShieldCheck, Crown, Loader2, ArrowRight, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import PushPermissionPrompt from '@/components/notifications/PushPermissionPrompt';

interface MatchedUser {
  id: string;
  name: string;
  age: number;
  city: string;
  bio: string | null;
  interests: string[] | null;
  photo_urls: string[] | null;
  verification_status: 'unverified' | 'pending' | 'verified';
  is_founding_member: boolean;
  is_online: boolean;
}

interface MatchItem {
  match_id: string;
  matched_at: string;
  profile: MatchedUser;
}

export default function MatchesPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [referralCode, setReferralCode] = useState<string>('');
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch current user and profile coins
  const fetchCurrentUser = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setCurrentUser(user);

    try {
      const res = await fetch('/api/profile/me');
      const data = await res.json();
      if (res.ok && data.success && data.profile) {
        setCoinBalance(data.profile.coin_balance ?? 0);
        setReferralCode(data.profile.referral_code ?? '');
      }
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    }
  };

  // Fetch matches
  const fetchMatches = async () => {
    try {
      const res = await fetch('/api/matches');
      const data = await res.json();
      if (res.ok && data.success) {
        setMatches(data.matches || []);
      }
    } catch (err) {
      console.error('Failed to fetch matches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchMatches();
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
    <div className="min-h-screen bg-[#08010f] text-white flex flex-col">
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
                className="px-3.5 py-1.5 rounded-lg bg-[#f0a0b0] text-[#08010f] transition duration-200"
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
                className="px-3.5 py-1.5 rounded-lg text-gray-400 hover:text-white transition duration-200"
              >
                Profile 👤
              </Link>
            </nav>

            {/* Coins indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-[#f59e0b] font-body">
              <Coins className="w-4 h-4" />
              <span>{coinBalance} coins</span>
            </div>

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
        {/* Push Notification permission request banner */}
        {matches.length > 0 && (
          <PushPermissionPrompt matchName={matches[0].profile.name} />
        )}

        <div className="flex items-center justify-between bg-white/5 border border-white/5 p-4 rounded-2xl backdrop-blur-sm">
          <h2 className="text-lg font-serif font-bold tracking-wide flex items-center gap-2">
            💞 My Matches
            {matches.length > 0 && (
              <span className="text-xs bg-[#f0a0b0]/20 text-[#f0a0b0] px-2.5 py-0.5 rounded-full font-body font-bold">
                {matches.length}
              </span>
            )}
          </h2>
        </div>

        {/* Matches Feed */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
            <p className="text-sm text-brand-muted font-body">Loading your connections...</p>
          </div>
        ) : matches.length === 0 ? (
          <div className="text-center py-20 bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm space-y-5">
            <div className="mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-3xl">
              💞
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold font-serif">No connections yet</h3>
              <p className="text-xs text-brand-muted max-w-xs mx-auto font-body leading-relaxed">
                When you mutually like another user, they will appear here. Keep exploring profiles in Lagos!
              </p>
            </div>
            <button
              onClick={() => router.push('/discover')}
              className="inline-flex items-center gap-2 bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold px-6 py-3 rounded-xl text-xs transition duration-200 shadow-md shadow-[#f0a0b0]/15 font-body"
            >
              Start Discovering <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {matches.map((item) => (
              <div
                key={item.match_id}
                className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm flex flex-col shadow-xl transition-all duration-300 hover:border-[#f0a0b0]/30 hover:scale-[1.01]"
              >
                {/* Photo Strip (Unblurred) */}
                <div className="relative aspect-[4/5] bg-neutral-900 overflow-hidden">
                  {item.profile.photo_urls?.[0] ? (
                    <img
                      src={item.profile.photo_urls[0]}
                      alt={item.profile.name}
                      className="w-full h-full object-cover transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-900 flex items-center justify-center text-4xl">
                      👤
                    </div>
                  )}

                  {/* Online Dot */}
                  {item.profile.is_online && (
                    <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[9px] font-semibold text-emerald-400 font-body">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      <span>Online</span>
                    </div>
                  )}

                  {/* Badges */}
                  <div className="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                    {item.profile.verification_status === 'verified' && (
                      <span className="flex items-center gap-1 bg-blue-500 text-white border border-blue-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-body">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                    {item.profile.is_founding_member && (
                      <span className="flex items-center gap-1 bg-[#f59e0b] text-[#08010f] border border-amber-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-body">
                        <Crown className="w-3 h-3" /> Founding
                      </span>
                    )}
                  </div>

                  {/* Matched overlay timestamp */}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex items-end">
                    <span className="text-[10px] text-gray-300 font-semibold font-body bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-lg border border-white/5">
                      Matched {formatDistanceToNow(new Date(item.matched_at))} ago
                    </span>
                  </div>
                </div>

                {/* Profile Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold font-serif tracking-wide text-white">
                        {item.profile.name}
                      </span>
                      <span className="text-xs text-brand-muted font-body">
                        ({item.profile.age} yrs · {item.profile.city})
                      </span>
                    </div>

                    {item.profile.bio && (
                      <p className="text-xs text-gray-400 font-body leading-relaxed line-clamp-3 italic">
                        "{item.profile.bio}"
                      </p>
                    )}

                    {/* Interests chips */}
                    {item.profile.interests && item.profile.interests.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.profile.interests.slice(0, 3).map((interest) => (
                          <span
                            key={interest}
                            className="text-[10px] px-2 py-0.5 bg-white/5 border border-white/5 rounded-md text-gray-400 font-body"
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Chat Action Button */}
                  <div className="pt-2">
                    <Link
                      href={`/chat/${item.match_id}`}
                      className="w-full bg-gradient-to-r from-[#f0a0b0] to-pink-500 hover:from-[#eb8f9f] hover:to-pink-600 text-[#08010f] font-bold py-3 rounded-xl text-xs transition-all duration-200 flex items-center justify-center gap-1.5 shadow-md shadow-[#f0a0b0]/10 font-body"
                    >
                      <MessageSquare className="w-3.5 h-3.5 fill-[#08010f]" /> Message {item.profile.name}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
