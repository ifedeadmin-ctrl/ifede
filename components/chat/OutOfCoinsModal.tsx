'use client';

import { useState, useEffect } from 'react';
import { X, Award, Share2, Sparkles, CreditCard, Coins, Check } from 'lucide-react';
import Link from 'next/link';

interface OutOfCoinsModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchName?: string;
  profileName?: string;
  trigger: 'message' | 'like' | 'coin_request';
  referralCode: string;
  pendingReferrals?: number;
}

export default function OutOfCoinsModal({
  isOpen,
  onClose,
  matchName,
  profileName,
  trigger,
  referralCode,
  pendingReferrals = 0,
}: OutOfCoinsModalProps) {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  // Title configuration
  let title = 'Out of Coins';
  let subtitle = 'Purchase coins or refer friends to get back to connecting.';

  if (trigger === 'like') {
    title = `❤️ Like ${profileName || 'them'} — you're out of coins`;
    subtitle = `Dating in Lagos moves fast! Don't miss your chance to connect with ${profileName || 'them'}.`;
  } else if (trigger === 'message') {
    title = `💬 ${matchName || 'They are'} waiting for your reply`;
    subtitle = `Keep the conversation flowing and build a real connection.`;
  } else if (trigger === 'coin_request') {
    title = `🎁 Request Coins`;
    subtitle = `You're out of coins to request gifts. Top up now to interact.`;
  }

  // Referral copy
  const shareLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://ifede.com.ng'}/join?ref=${referralCode}`;
  const shareText = `Hey! Join me on Ifede — Nigeria's relationship app where love has arrived. No number sharing until you're ready. We both get 50 free coins: ${shareLink}`;

  const handleReferralShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Ifede',
          text: shareText,
          url: shareLink,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback: Clipboard
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      } catch (err) {
        console.error('Failed to copy text:', err);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all duration-300">
      {/* Background click to dismiss */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="bg-[#0c0414] border border-white/10 rounded-3xl w-full max-w-md p-6 relative z-10 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand/Icons */}
        <div className="flex justify-center -mt-12">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#f0a0b0] to-pink-500 flex items-center justify-center border-4 border-[#0c0414] shadow-lg shadow-[#f0a0b0]/20">
            <Coins className="w-8 h-8 text-[#08010f]" />
          </div>
        </div>

        {/* Heading */}
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold font-serif tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300">
            {title}
          </h3>
          <p className="text-xs text-brand-muted leading-relaxed px-2 font-body">
            {subtitle}
          </p>
        </div>

        {/* 3 Paths */}
        <div className="space-y-3 font-body">
          {/* Path 1: Subscribe */}
          <Link
            href="/wallet?plan=weekly"
            onClick={onClose}
            className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 transition-all duration-200 shadow-lg shadow-[#f0a0b0]/15"
          >
            <CreditCard className="w-4 h-4" />
            <span className="text-sm">💳 Subscribe — Unlimited messages from ₦970</span>
          </Link>

          {/* Path 2: Refer a Friend */}
          <button
            onClick={handleReferralShare}
            className="w-full bg-white/5 hover:bg-white/10 text-white font-semibold border border-white/10 rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 transition-all duration-200"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-emerald-400">Referral Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#f59e0b]" />
                <span className="text-sm text-[#f59e0b]">🎁 Refer a Friend — Get 50 free coins</span>
              </>
            )}
          </button>
          {copied && (
            <p className="text-[10px] text-center text-emerald-400 animate-pulse">
              🎉 Link copied! Share it on WhatsApp or X.
            </p>
          )}

          {pendingReferrals > 0 && (
            <div className="flex items-center gap-2 p-2.5 text-[10px] text-[#f59e0b] bg-amber-500/10 border border-amber-500/20 rounded-lg justify-center font-semibold">
              <Award className="w-3.5 h-3.5" />
              <span>⏳ {pendingReferrals} friend{pendingReferrals > 1 ? 's' : ''} clicked but hasn't joined. Nudge them!</span>
            </div>
          )}

          {/* Path 3: Buy Coins */}
          <div className="text-center pt-2">
            <Link
              href="/wallet"
              onClick={onClose}
              className="text-xs text-brand-muted hover:text-[#f0a0b0] underline transition duration-200"
            >
              🪙 Or top up — 100 coins for ₦500
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
