'use client';

import { useState, useEffect } from 'react';
import { Share2, MessageCircle, Copy, Check, Users, Sparkles, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface ReferralDashboardProps {
  userId: string;
  referralCode: string;
}

interface ReferralStats {
  totalFriends: number;
  signupCoins: number;
  subCoins: number;
  totalEarned: number;
}

export default function ReferralDashboard({ userId, referralCode }: ReferralDashboardProps) {
  const [stats, setStats] = useState<ReferralStats>({
    totalFriends: 0,
    signupCoins: 0,
    subCoins: 0,
    totalEarned: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const shareLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://ifede.com.ng'}/join?ref=${referralCode}`;
  const shareText = `Hey! Join me on Ifede — Nigeria's relationship app where love has arrived. No number sharing until you're ready. We both get 50 free coins: ${shareLink}`;

  const fetchReferralStats = async () => {
    try {
      const supabase = createClient();
      const { data: refs, error } = await supabase
        .from('referrals')
        .select('signup_coins_paid, sub_coins_paid')
        .eq('referrer_id', userId);

      if (error) throw error;

      const totalFriends = refs?.length || 0;
      const signupPaidCount = refs?.filter((r) => r.signup_coins_paid).length || 0;
      const subPaidCount = refs?.filter((r) => r.sub_coins_paid).length || 0;

      const signupCoins = signupPaidCount * 50;
      const subCoins = subPaidCount * 100;

      setStats({
        totalFriends,
        signupCoins,
        subCoins,
        totalEarned: signupCoins + subCoins,
      });
    } catch (err) {
      console.error('Error fetching referral stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchReferralStats();
    }
  }, [userId]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
  };

  const handleShareX = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`, '_blank');
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6 font-body">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#f59e0b]/15 border border-[#f59e0b]/20 flex items-center justify-center">
          <Award className="w-5 h-5 text-[#f59e0b]" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white font-serif">Refer & Earn</h3>
          <p className="text-[11px] text-gray-400">Share the love. Get coins when friends join.</p>
        </div>
      </div>

      {/* Referral Link Copy module */}
      <div className="space-y-2.5">
        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
          Your Personal Invitation Link
        </label>
        <div className="flex gap-2">
          <div className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-xs text-gray-300 truncate select-all">
            {shareLink}
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-4 rounded-xl flex items-center justify-center transition duration-200"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Share Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="bg-[#25D366] hover:bg-[#20b759] text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition duration-200 shadow-md shadow-[#25D366]/10"
        >
          <MessageCircle className="w-4 h-4" /> WhatsApp
        </button>
        <button
          type="button"
          onClick={handleShareX}
          className="bg-black hover:bg-white/5 text-white border border-white/15 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition duration-200"
        >
          <Share2 className="w-4 h-4" /> Share on X
        </button>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
        <div className="bg-black/20 p-4 rounded-2xl border border-white/5 space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            Referred Friends
          </span>
          {loading ? (
            <div className="h-6 w-10 bg-white/5 rounded animate-pulse" />
          ) : (
            <div className="text-xl font-serif font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#f0a0b0]" />
              {stats.totalFriends}
            </div>
          )}
        </div>

        <div className="bg-black/20 p-4 rounded-2xl border border-white/5 space-y-1">
          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            Referral Coins Earned
          </span>
          {loading ? (
            <div className="h-6 w-10 bg-white/5 rounded animate-pulse" />
          ) : (
            <div className="text-xl font-serif font-bold text-[#f59e0b] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
              {stats.totalEarned}
            </div>
          )}
        </div>
      </div>

      {/* Breakdown descriptions */}
      {!loading && stats.totalFriends > 0 && (
        <div className="text-[10px] text-gray-500 space-y-1.5 bg-black/10 p-3.5 rounded-xl border border-white/5">
          <p className="flex justify-between">
            <span>🎁 From signups (+50 coins each):</span>
            <span className="font-semibold text-gray-300">+{stats.signupCoins} coins</span>
          </p>
          <p className="flex justify-between">
            <span>👑 From subscriptions (+100 coins each):</span>
            <span className="font-semibold text-gray-300">+{stats.subCoins} coins</span>
          </p>
        </div>
      )}
    </div>
  );
}
