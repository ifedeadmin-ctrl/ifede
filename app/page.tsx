'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Heart, Users, MessageCircle, Crown, CheckCircle2, ArrowRight } from 'lucide-react';


// X (Twitter) logo as inline SVG (lucide-react v1 doesn't export Twitter)
function XLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.402 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────
const LAUNCH_GOAL = 1000;
const FOUNDING_MEMBER_CAP = 500;

const AGE_RANGES = ['18–22', '23–27', '28–32', '33–38', '39–45', '45+'];
const LAGOS_AREAS = [
  'Lekki',
  'Yaba',
  'Ikeja',
  'Surulere',
  'Victoria Island',
  'Ajah',
  'Ikorodu',
  'Other',
];

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
type FormData = {
  name: string;
  gender: 'Man' | 'Woman' | '';
  age_range: string;
  area: string;
  whatsapp: string;
  email: string;
};

type SubmissionResult = {
  waitlistPosition: number;
  isFoundingMember: boolean;
  name: string;
  gender: string;
};

// ─────────────────────────────────────────────────────────────
// Share copy
// ─────────────────────────────────────────────────────────────
const getShareText = (name: string) =>
  `Hey! I just joined the Ifede waitlist — Nigeria's relationship app where love has arrived in Lagos. Join me and get early access: https://ifede.com.ng 💞`;

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

function GlowOrb({ className }: { className: string }) {
  return (
    <div
      className={`absolute rounded-full blur-3xl pointer-events-none ${className}`}
    />
  );
}

function Pill({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wide border ${className}`}
    >
      {children}
    </span>
  );
}

function SelectButton({
  selected,
  onClick,
  children,
  id,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      className={`
        px-4 py-2.5 rounded-xl text-sm font-semibold font-body border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#f0a0b0]/50
        ${
          selected
            ? 'bg-[#f0a0b0] text-[#08010f] border-[#f0a0b0] shadow-lg shadow-[#f0a0b0]/25'
            : 'bg-white/5 text-gray-300 border-white/10 hover:border-[#f0a0b0]/40 hover:bg-white/8'
        }
      `}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────
export default function WaitlistPage() {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState<SubmissionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormData>({
    name: '',
    gender: '',
    age_range: '',
    area: '',
    whatsapp: '',
    email: '',
  });

  // ── Live count ──────────────────────────────────────────────
  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await fetch('/api/waitlist/count');
        if (res.ok) {
          const data = await res.json();
          setCount(data.count ?? 0);
        }
      } catch {
        // silently ignore — count just stays at 0
      }
    };

    fetchCount();
    // Refresh every 30 seconds so counter feels "live"
    const interval = setInterval(fetchCount, 30_000);
    return () => clearInterval(interval);
  }, []);

  const spotsRemaining = Math.max(0, FOUNDING_MEMBER_CAP - (count ?? 0));
  const isFoundingMemberEligible = (count ?? 0) < FOUNDING_MEMBER_CAP;
  const progress = Math.min(100, ((count ?? 0) / LAUNCH_GOAL) * 100);

  // ── Submit ───────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.gender) return setError('Please select your gender.');
    if (!form.age_range) return setError('Please select your age range.');
    if (!form.area) return setError('Please select your Lagos area.');
    if (!form.whatsapp && !form.email)
      return setError('Please provide at least a WhatsApp number or email.');

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: insertError } = await supabase.from('waitlist').insert([
        {
          name: form.name.trim(),
          gender: form.gender,
          age_range: form.age_range,
          area: form.area,
          whatsapp: form.whatsapp.trim() || null,
          email: form.email.trim() || null,
        },
      ]);

      if (insertError) throw new Error(insertError.message);

      // Fetch updated count via server-side API (anon cannot SELECT waitlist)
      let position = (count ?? 0) + 1;
      try {
        const res = await fetch('/api/waitlist/count');
        if (res.ok) {
          const data = await res.json();
          position = data.count ?? position;
        }
      } catch { /* keep estimate */ }
      setCount(position);
      setSubmitted({
        waitlistPosition: position,
        isFoundingMember: position <= FOUNDING_MEMBER_CAP,
        name: form.name.trim(),
        gender: form.gender,
      });
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Share handlers ───────────────────────────────────────────
  const shareText = getShareText(form.name);

  const shareWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      '_blank'
    );
  };

  const shareX = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
      '_blank'
    );
  };

  // ────────────────────────────────────────────────────────────
  return (
    <div
      className="relative min-h-screen bg-[#08010f] text-white overflow-x-hidden"
      style={{ fontFamily: 'var(--font-body), sans-serif' }}
    >
      {/* ── Decorative glow orbs ── */}
      <GlowOrb className="top-[-10%] left-[20%] w-[600px] h-[600px] bg-[#f0a0b0] opacity-[0.06]" />
      <GlowOrb className="bottom-[10%] right-[-5%] w-[400px] h-[400px] bg-[#f59e0b] opacity-[0.04]" />
      <GlowOrb className="top-[40%] left-[-10%] w-[350px] h-[350px] bg-[#f0a0b0] opacity-[0.04]" />

      <div className="relative z-10 max-w-lg mx-auto px-5 py-10 pb-20">

        {/* ── Logo + Tagline ── */}
        <header className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/5 border border-white/10 mb-5 shadow-lg shadow-[#f0a0b0]/10">
            <Heart className="w-8 h-8 text-[#f0a0b0]" strokeWidth={1.5} />
          </div>
          <h1
            className="text-5xl font-bold tracking-wide mb-3 text-transparent bg-clip-text bg-gradient-to-br from-[#f0a0b0] via-pink-300 to-[#f0a0b0]"
            style={{ fontFamily: 'var(--font-display), serif' }}
          >
            Ifede
          </h1>
          <p className="text-gray-400 text-sm tracking-widest uppercase">
            Love has arrived in Lagos
          </p>
        </header>

        {/* ── Live Counter + Progress ── */}
        <div className="mb-6 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#4ade80] rounded-full animate-pulse" />
              <span className="text-xs text-gray-400 font-semibold tracking-wide uppercase">
                Lagos is joining
              </span>
            </div>
            <div className="flex items-center gap-1 text-sm font-bold text-white">
              <Users className="w-4 h-4 text-[#f0a0b0]" />
              {count === null ? (
                <span className="w-10 h-4 bg-white/10 rounded animate-pulse inline-block" />
              ) : (
                <span>{count.toLocaleString()}</span>
              )}
              <span className="text-gray-500 font-normal">/ {LAUNCH_GOAL.toLocaleString()}</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#f0a0b0] to-pink-400 transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="text-[11px] text-gray-500 mt-2 text-right">
            Launch target: {LAUNCH_GOAL.toLocaleString()} sign-ups
          </p>
        </div>

        {/* ── Founding Member Banner ── */}
        {isFoundingMemberEligible && !submitted && (
          <div className="mb-6 rounded-2xl border border-[#f59e0b]/30 bg-gradient-to-r from-[#f59e0b]/10 to-amber-600/5 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full bg-[#f59e0b]/20 flex items-center justify-center">
                <Crown className="w-4 h-4 text-[#f59e0b]" />
              </div>
              <div>
                <p className="text-[#f59e0b] font-bold text-sm">
                  👑 Founding Member spots — {spotsRemaining} remaining
                </p>
                <p className="text-gray-400 text-xs mt-0.5 leading-relaxed">
                  Join now and receive{' '}
                  <span className="text-[#f59e0b] font-semibold">500 bonus coins</span> on launch
                  day — 10× the standard amount. Permanent badge. Never expires.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ────────────────────────────────────────────────────────
            SUCCESS SCREEN
        ──────────────────────────────────────────────────────── */}
        {submitted ? (
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-3xl p-7 text-center">
            {/* Check icon */}
            <div className="w-16 h-16 rounded-full bg-[#f0a0b0]/10 border border-[#f0a0b0]/30 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-8 h-8 text-[#f0a0b0]" />
            </div>

            {submitted.isFoundingMember ? (
              <>
                {/* Founding Member success */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide border border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#f59e0b] mb-4">
                  <Crown className="w-3.5 h-3.5" />
                  Founding Member #{submitted.waitlistPosition}
                </div>
                <h2
                  className="text-3xl font-bold mb-2 text-white"
                  style={{ fontFamily: 'var(--font-display), serif' }}
                >
                  You made it, {submitted.name || 'love'}!
                </h2>
                <p className="text-gray-400 text-sm mb-5 leading-relaxed">
                  You're a <span className="text-[#f59e0b] font-semibold">Founding Member</span> of Ifede.
                  When we launch, you'll receive a permanent 👑 badge and{' '}
                  <span className="text-[#f59e0b] font-semibold">500 bonus coins</span> — 10× the
                  standard amount. We'll send you a WhatsApp message the moment Ifede goes live.
                </p>

                {/* Founding Member perks */}
                <div className="text-left space-y-2 mb-6 bg-[#f59e0b]/5 border border-[#f59e0b]/15 rounded-xl p-4">
                  {[
                    '👑 Permanent Founding Member badge on your profile',
                    '🪙 500 bonus coins on launch day (vs standard 50)',
                    '⚡ Priority access before public launch',
                    '💞 More visibility in discovery feed',
                  ].map((perk) => (
                    <div key={perk} className="flex items-start gap-2 text-xs text-gray-300">
                      <span>{perk}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* Regular success */}
                <h2
                  className="text-3xl font-bold mb-2 text-white"
                  style={{ fontFamily: 'var(--font-display), serif' }}
                >
                  You're on the list, {submitted.name || 'love'}!
                </h2>
                <p className="text-gray-400 text-sm mb-5 leading-relaxed">
                  Love is on its way. We'll send you a{' '}
                  <span className="text-[#f0a0b0]">WhatsApp message</span> the moment Ifede
                  launches in your area.
                </p>
              </>
            )}

            {/* What happens next */}
            <div className="text-left mb-6">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
                What happens next
              </p>
              <div className="space-y-2">
                {[
                  'We notify you via WhatsApp on launch day',
                  'You sign up and complete your profile',
                  'Browse, match, and start connecting',
                ].map((step, i) => (
                  <div key={step} className="flex items-start gap-3">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-[#f0a0b0]/20 text-[#f0a0b0] text-xs font-bold flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-gray-300 text-xs">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Share buttons */}
            <div className="space-y-3">
              <p className="text-xs text-gray-500 mb-3">
                🎁 Know someone looking for love in Lagos? Share Ifede — help them
                get their Founding Member spot before it's gone.
              </p>
              <button
                id="share-whatsapp"
                type="button"
                onClick={shareWhatsApp}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-[#25D366] hover:bg-[#20b759] text-white transition-all duration-200 shadow-lg shadow-[#25D366]/20"
              >
                <MessageCircle className="w-4 h-4" />
                Share on WhatsApp
              </button>
              <button
                id="share-x"
                type="button"
                onClick={shareX}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-black border border-white/15 hover:bg-white/5 text-white transition-all duration-200"
              >
                <XLogo className="w-4 h-4" />
                Share on X (Twitter)
              </button>
            </div>
          </div>
        ) : (
          /* ────────────────────────────────────────────────────────
              WAITLIST FORM
          ──────────────────────────────────────────────────────── */
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-3xl p-6">
            <h2
              className="text-2xl font-bold text-white mb-1"
              style={{ fontFamily: 'var(--font-display), serif' }}
            >
              Join the waitlist
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              Be the first to know when Ifede launches in Lagos.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* First Name */}
              <div className="space-y-2">
                <label htmlFor="waitlist-name" className="text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  First Name *
                </label>
                <input
                  id="waitlist-name"
                  type="text"
                  required
                  placeholder="What do they call you?"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 placeholder:text-gray-600"
                />
              </div>

              {/* Gender */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  I am a *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <SelectButton
                    id="gender-man"
                    selected={form.gender === 'Man'}
                    onClick={() => setForm({ ...form, gender: 'Man' })}
                  >
                    👨 Man
                  </SelectButton>
                  <SelectButton
                    id="gender-woman"
                    selected={form.gender === 'Woman'}
                    onClick={() => setForm({ ...form, gender: 'Woman' })}
                  >
                    👩 Woman
                  </SelectButton>
                </div>
              </div>

              {/* Age Range */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  Age Range *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {AGE_RANGES.map((range) => (
                    <SelectButton
                      key={range}
                      id={`age-${range}`}
                      selected={form.age_range === range}
                      onClick={() => setForm({ ...form, age_range: range })}
                    >
                      {range}
                    </SelectButton>
                  ))}
                </div>
              </div>

              {/* Lagos Area */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  Lagos Area *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {LAGOS_AREAS.map((area) => (
                    <SelectButton
                      key={area}
                      id={`area-${area.toLowerCase().replace(/\s+/g, '-')}`}
                      selected={form.area === area}
                      onClick={() => setForm({ ...form, area })}
                    >
                      {area}
                    </SelectButton>
                  ))}
                </div>
              </div>

              {/* WhatsApp */}
              <div className="space-y-2">
                <label htmlFor="waitlist-whatsapp" className="flex items-center gap-2 text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  WhatsApp Number
                  <span className="text-[10px] normal-case font-semibold text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/20 px-2 py-0.5 rounded-full">
                    Recommended
                  </span>
                </label>
                <input
                  id="waitlist-whatsapp"
                  type="tel"
                  placeholder="08012345678"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 placeholder:text-gray-600"
                />
                <p className="text-[11px] text-gray-600">
                  We'll send your launch notification here — push notifications won't work until you sign up.
                </p>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="waitlist-email" className="flex items-center gap-2 text-xs font-semibold text-gray-300 tracking-widest uppercase">
                  Email Address
                  <span className="text-[10px] normal-case font-semibold text-gray-500 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                    Optional
                  </span>
                </label>
                <input
                  id="waitlist-email"
                  type="email"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#f0a0b0] focus:ring-1 focus:ring-[#f0a0b0] transition duration-200 placeholder:text-gray-600"
                />
              </div>

              {/* Error */}
              {error && (
                <div className="p-3 text-sm text-red-300 bg-red-950/30 border border-red-900/40 rounded-xl">
                  ⚠️ {error}
                </div>
              )}

              {/* Submit */}
              <button
                id="waitlist-submit"
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold rounded-xl py-3.5 text-sm transition-all duration-200 shadow-lg shadow-[#f0a0b0]/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-[#08010f]/50 border-t-[#08010f] rounded-full animate-spin" />
                    Joining…
                  </span>
                ) : (
                  <>
                    <Heart className="w-4 h-4" />
                    Join the Waitlist
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-gray-600 leading-relaxed">
                No spam, ever. We only notify you when Ifede is live in Lagos.
                <br />
                <span className="text-gray-500">
                  Already signed up?{' '}
                  <a href="/login" className="text-[#f0a0b0] hover:underline">
                    Log in here
                  </a>
                </span>
              </p>
            </form>
          </div>
        )}

        {/* ── Footer ── */}
        <footer className="mt-10 text-center">
          <p
            className="text-[#f0a0b0]/50 text-lg font-semibold tracking-wide mb-1"
            style={{ fontFamily: 'var(--font-display), serif' }}
          >
            Ifede
          </p>
          <p className="text-gray-700 text-xs">
            © {new Date().getFullYear()} Ifede · Lagos, Nigeria
          </p>
        </footer>
      </div>
    </div>
  );
}
