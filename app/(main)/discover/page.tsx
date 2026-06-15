'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Coins, Heart, ShieldCheck, Flame, Loader2, RefreshCw, EyeOff, LogOut, CheckCircle2, Crown } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import ActivityBar from '@/components/discover/ActivityBar';
import OutOfCoinsModal from '@/components/chat/OutOfCoinsModal';

export default function DiscoverPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [referralCode, setReferralCode] = useState<string>('');
  
  // Discover Feed State
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);

  // Modal State
  const [outOfCoinsOpen, setOutOfCoinsOpen] = useState<boolean>(false);
  const [selectedProfileName, setSelectedProfileName] = useState<string>('');
  const [matchData, setMatchData] = useState<{ isOpen: boolean; name: string; photoUrl: string } | null>(null);

  // 1. Fetch current user info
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

  // 2. Fetch opposite-gender profiles
  const fetchProfiles = async (pageNum: number, verifiedFilter: boolean, append: boolean = false) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await fetch(`/api/discover?page=${pageNum}&verifiedOnly=${verifiedFilter}`);
      const data = await res.json();
      if (res.ok && data.success) {
        if (append) {
          setProfiles((prev) => [...prev, ...data.profiles]);
        } else {
          setProfiles(data.profiles);
        }
        setHasMore(data.hasMore);
        setPage(pageNum);
      }
    } catch (err) {
      console.error('Failed to load discovery profiles:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchProfiles(1, verifiedOnly);
    }
  }, [currentUser, verifiedOnly]);

  const handleVerifiedOnlyToggle = () => {
    setVerifiedOnly((prev) => !prev);
  };

  const handleLike = async (profileId: string, profileName: string) => {
    try {
      const res = await fetch('/api/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ to_user_id: profileId }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.outOfCoins) {
          setSelectedProfileName(profileName);
          setOutOfCoinsOpen(true);
          return;
        }
        alert(data.error || 'Failed to register like.');
        return;
      }

      if (data.success) {
        // If not subscribed, update local coin balance
        if (data.new_balance !== undefined) {
          setCoinBalance(data.new_balance);
        }

        // Check if mutual match
        if (data.match) {
          setMatchData({
            isOpen: true,
            name: profileName,
            photoUrl: data.target_profile.photo_urls?.[0] || '',
          });
        }

        // Slide out/remove the liked profile from discover list
        setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      }
    } catch (err) {
      console.error('Error during like handler:', err);
    }
  };

  const handleLoadMore = () => {
    fetchProfiles(page + 1, verifiedOnly, true);
  };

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
                className="px-3.5 py-1.5 rounded-lg bg-[#f0a0b0] text-[#08010f] transition duration-200"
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
                className="px-3.5 py-1.5 rounded-lg text-gray-400 hover:text-white transition duration-200"
              >
                Profile 👤
              </Link>
            </nav>

            {/* Coins indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-[#f59e0b] font-body">
              <Coins className="w-4 h-4 animate-spin-slow" />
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
        {/* Stats and Activity Bar */}
        <ActivityBar />

        {/* Discovery Filter Controls */}
        <div className="flex items-center justify-between bg-white/5 border border-white/5 p-4 rounded-2xl backdrop-blur-sm">
          <h2 className="text-lg font-serif font-bold tracking-wide">Lagos Discovery</h2>
          
          <button
            onClick={handleVerifiedOnlyToggle}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold font-body border transition duration-200 ${
              verifiedOnly
                ? 'bg-[#f0a0b0] text-[#08010f] border-[#f0a0b0]'
                : 'bg-white/5 text-gray-300 border-white/10 hover:border-[#f0a0b0]/40'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> Verified Only 🔍
          </button>
        </div>

        {/* Profiles Feed */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
            <p className="text-sm text-brand-muted font-body">Finding singles in Lagos...</p>
          </div>
        ) : profiles.length === 0 ? (
          <div className="text-center py-16 bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-2xl">
              📍
            </div>
            <h3 className="text-lg font-bold font-serif">No new singles around you</h3>
            <p className="text-xs text-brand-muted max-w-sm mx-auto font-body leading-relaxed">
              You've seen everyone currently online in your area! Invite your friends using your referral link to earn 50 free coins.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm flex flex-col shadow-xl transition-all duration-300 hover:border-[#f0a0b0]/30 hover:scale-[1.01]"
              >
                {/* Photo Strip (Blurred) */}
                <div className="relative aspect-[4/5] bg-neutral-900 overflow-hidden group">
                  {profile.photo_urls?.[0] ? (
                    <img
                      src={profile.photo_urls[0]}
                      alt="Blurred Profile"
                      className="w-full h-full object-cover blur-[12px] scale-105 select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-900 flex items-center justify-center text-4xl">
                      👤
                    </div>
                  )}

                  {/* Blur Overlay */}
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-6 text-center select-none">
                    <EyeOff className="w-8 h-8 text-[#f0a0b0] mb-3 opacity-80" />
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-black/60 text-[#f0a0b0] border border-[#f0a0b0]/40 font-body">
                      🔒 Blurred Profile
                    </span>
                    <p className="text-[10px] text-gray-300 mt-2 font-body max-w-[200px] leading-relaxed">
                      Photos are blurred until you mutually match to focus on real connection.
                    </p>
                  </div>

                  {/* Online Dot */}
                  {profile.is_online && (
                    <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[9px] font-semibold text-emerald-400 font-body">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      <span>Online</span>
                    </div>
                  )}

                  {/* Badges */}
                  <div className="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                    {profile.verification_status === 'verified' && (
                      <span className="flex items-center gap-1 bg-blue-500 text-white border border-blue-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-body">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                    {profile.is_founding_member && (
                      <span className="flex items-center gap-1 bg-[#f59e0b] text-[#08010f] border border-amber-400 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-body">
                        <Crown className="w-3 h-3" /> Founding
                      </span>
                    )}
                  </div>
                </div>

                {/* Profile Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    {/* Header Details (Name hidden, display Lagos Single) */}
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold font-serif tracking-wide text-gray-300">
                        Lagos Single
                      </span>
                      <span className="text-sm text-brand-muted font-body">
                        ({profile.age} yrs · {profile.city})
                      </span>
                    </div>

                    {profile.bio && (
                      <p className="text-xs text-gray-400 font-body leading-relaxed line-clamp-3 italic">
                        "{profile.bio}"
                      </p>
                    )}

                    {/* Interests chips */}
                    {profile.interests && profile.interests.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {profile.interests.slice(0, 3).map((interest: string) => (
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

                  {/* Action Buttons */}
                  <div className="pt-2 flex items-center justify-between gap-3 font-body">
                    <div className="text-[10px] text-brand-muted">
                      Cost: <span className="font-semibold text-white">2 coins</span>
                    </div>

                    <button
                      onClick={() => handleLike(profile.id, profile.name || 'Lagos Single')}
                      className="bg-gradient-to-r from-[#f0a0b0] to-pink-500 hover:from-[#eb8f9f] hover:to-pink-600 text-[#08010f] font-bold px-6 py-2.5 rounded-xl text-xs transition-all duration-200 flex items-center gap-1.5 shadow-md shadow-[#f0a0b0]/10"
                    >
                      <Heart className="w-3.5 h-3.5 fill-[#08010f]" /> Like
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More Pagination */}
        {hasMore && !loading && (
          <div className="flex justify-center pt-4 font-body">
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="flex items-center gap-2 border border-white/10 hover:bg-white/5 text-gray-300 hover:text-white px-6 py-3 rounded-xl text-xs transition duration-200 font-semibold disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" /> Load More Profiles
                </>
              )}
            </button>
          </div>
        )}
      </main>

      {/* Out of Coins Modal */}
      <OutOfCoinsModal
        isOpen={outOfCoinsOpen}
        onClose={() => setOutOfCoinsOpen(false)}
        profileName={selectedProfileName}
        trigger="like"
        referralCode={referralCode}
      />

      {/* Mutual Match Celebration Modal */}
      {matchData?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#0c0414] border-2 border-[#f0a0b0] rounded-3xl w-full max-w-sm p-6 text-center space-y-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="mx-auto w-20 h-20 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center animate-bounce">
              <Heart className="w-10 h-10 text-[#f0a0b0] fill-[#f0a0b0]" />
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#f0a0b0] to-pink-400">
                It's a Match!
              </h2>
              <p className="text-sm text-gray-300 font-body">
                💞 Love has arrived! You and <span className="text-[#f0a0b0] font-bold">{matchData.name}</span> liked each other.
              </p>
            </div>

            {/* Profile Pic preview */}
            <div className="mx-auto w-32 h-32 rounded-full overflow-hidden border-4 border-[#f0a0b0] shadow-xl relative group">
              <img
                src={matchData.photoUrl}
                alt={matchData.name}
                className="w-full h-full object-cover"
              />
              {/* Unblurred match check indicator */}
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 bg-black/60 rounded-full p-0.5" />
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-3 font-body">
              <button
                onClick={() => {
                  setMatchData(null);
                  router.push('/matches');
                }}
                className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3.5 text-xs transition duration-200"
              >
                Go to Matches
              </button>
              <button
                onClick={() => setMatchData(null)}
                className="w-full py-3 border border-white/10 hover:bg-white/5 rounded-xl text-xs font-semibold text-gray-400 hover:text-white transition duration-200"
              >
                Keep Browsing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
