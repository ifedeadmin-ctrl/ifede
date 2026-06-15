'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Coins, Loader2, Sparkles, AlertCircle, CreditCard, ArrowRight, ArrowUpRight, Gift, LogOut, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import SubscribePlans from '@/components/payments/SubscribePlans';
import { format } from 'date-fns';

interface CoinPack {
  id: 'starter' | 'popular' | 'value' | 'premium';
  name: string;
  coins: number;
  priceNGN: number;
  priceUSD: number;
  badge?: string;
  isPopular?: boolean;
}

const COIN_PACKS: CoinPack[] = [
  { id: 'starter', name: 'Starter Pack', coins: 100, priceNGN: 500, priceUSD: 0.5 },
  { id: 'popular', name: 'Popular Top Up', coins: 500, priceNGN: 2000, priceUSD: 2, badge: 'Best Seller', isPopular: true },
  { id: 'value', name: 'Super Value', coins: 2000, priceNGN: 5000, priceUSD: 5, badge: 'Best Value' },
  { id: 'premium', name: 'Premium King', coins: 5000, priceNGN: 10000, priceUSD: 10, badge: 'Elite' },
];

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  created_at: string;
}

interface RequestItem {
  id: string;
  amount: number;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  profile: {
    id: string;
    name: string;
    photo_urls: string[] | null;
  };
}

interface MatchedUser {
  match_id: string;
  profile: {
    id: string;
    name: string;
    photo_urls: string[] | null;
  };
}

export default function WalletPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [userEmail, setUserEmail] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  
  // Subscription stats
  const [subscription, setSubscription] = useState<{ active: boolean; plan?: string; expiresAt?: string } | null>(null);
  
  // Coin checkout
  const [packCurrency, setPackCurrency] = useState<'NGN' | 'USD'>('NGN');
  const [payingPack, setPayingPack] = useState<string | null>(null);
  const [verifyingPack, setVerifyingPack] = useState<boolean>(false);
  
  // lists
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [matches, setMatches] = useState<MatchedUser[]>([]);
  const [incomingReqs, setIncomingReqs] = useState<RequestItem[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<RequestItem[]>([]);
  
  // Coin Request State
  const [requestTarget, setRequestTarget] = useState<string>('');
  const [requestAmount, setRequestAmount] = useState<number>(100);
  const [requesting, setRequesting] = useState<boolean>(false);

  // UI status
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Load Flutterwave script dynamically
  useEffect(() => {
    const flutterwaveScript = document.createElement('script');
    flutterwaveScript.src = 'https://checkout.flutterwave.com/v3.js';
    flutterwaveScript.async = true;
    document.body.appendChild(flutterwaveScript);
    return () => {
      document.body.removeChild(flutterwaveScript);
    };
  }, []);

  const fetchWalletDetails = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setCurrentUser(user);
      setUserEmail(user.email || '');

      // 1. Fetch user profile coin balance
      const resProfile = await fetch('/api/profile/me');
      const dataProfile = await resProfile.json();
      if (resProfile.ok && dataProfile.success && dataProfile.profile) {
        setCoinBalance(dataProfile.profile.coin_balance ?? 0);
        setUserName(dataProfile.profile.name ?? 'Valued User');
        setReferralCode(dataProfile.profile.referral_code ?? '');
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

      // 3. Fetch coin ledger logs
      const { data: ledgerLogs } = await supabase
        .from('coin_ledger')
        .select('id, type, amount, balance_after, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      setLedger(ledgerLogs || []);

      // 4. Fetch mutual matches (for coin requesting)
      const resMatches = await fetch('/api/matches');
      const dataMatches = await resMatches.json();
      if (resMatches.ok && dataMatches.success) {
        setMatches(dataMatches.matches || []);
      }

      // 5. Fetch incoming & outgoing coin requests
      await fetchCoinRequests();

    } catch (err) {
      console.error('Failed to load wallet dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCoinRequests = async () => {
    try {
      const res = await fetch('/api/wallet/requests');
      const data = await res.json();
      if (res.ok && data.success) {
        setIncomingReqs(data.incoming || []);
        setOutgoingReqs(data.outgoing || []);
      }
    } catch (err) {
      console.error('Failed to fetch coin requests:', err);
    }
  };

  const [referralCode, setReferralCode] = useState<string>('');

  useEffect(() => {
    fetchWalletDetails();
  }, []);

  const handleBuyPack = (pack: CoinPack) => {
    setError(null);
    setSuccessMsg(null);

    if (!window.FlutterwaveCheckout) {
      setError('Payment gateway is loading. Please try again.');
      return;
    }

    setPayingPack(pack.id);
    const amount = packCurrency === 'NGN' ? pack.priceNGN : pack.priceUSD;
    const txRef = `coin-${currentUser.id}-${pack.id}-${Date.now()}`;

    try {
      window.FlutterwaveCheckout({
        public_key: process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY || '',
        tx_ref: txRef,
        amount: amount,
        currency: packCurrency,
        payment_options: 'card,ussd,opay',
        customer: {
          email: userEmail,
          name: userName,
        },
        callback: async (data: any) => {
          setVerifyingPack(true);
          await verifyCoinPurchase(data.transaction_id, pack.id);
        },
        onclose: () => {
          setPayingPack(null);
        },
        customizations: {
          title: 'Purchase Coins',
          description: `Top up ${pack.coins} coins for messaging and likes`,
          logo: 'https://ifede.com.ng/icons/icon-192.png',
        },
      });
    } catch (err: any) {
      setError(err.message || 'Payment initialization failed.');
      setPayingPack(null);
    }
  };

  const verifyCoinPurchase = async (transactionId: string, packId: string) => {
    try {
      const res = await fetch('/api/wallet/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id: transactionId, pack_id: packId }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to verify transaction.');

      if (data.success) {
        setCoinBalance(data.coin_balance);
        setSuccessMsg(`🎉 Success! ${COIN_PACKS.find(p => p.id === packId)?.coins} coins credited to your wallet.`);
        // Reload ledger
        const supabase = createClient();
        const { data: ledgerLogs } = await supabase
          .from('coin_ledger')
          .select('id, type, amount, balance_after, created_at')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false })
          .limit(10);
        setLedger(ledgerLogs || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to credit coins. Please contact support.');
    } finally {
      setPayingPack(null);
      setVerifyingPack(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!requestTarget || requestAmount <= 0) return;

    setRequesting(true);
    try {
      const res = await fetch('/api/wallet/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          to_user_id: requestTarget,
          amount: requestAmount,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send coin request.');

      if (data.success) {
        setSuccessMsg('🎁 Coin request sent successfully to your match!');
        setRequestTarget('');
        await fetchCoinRequests();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to request coins.');
    } finally {
      setRequesting(false);
    }
  };

  const handleRequestResponse = async (requestId: string, action: 'accept' | 'decline') => {
    setError(null);
    setSuccessMsg(null);
    setActionLoading(requestId);

    try {
      const res = await fetch('/api/wallet/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          request_id: requestId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resolve coin request.');

      if (data.success) {
        setSuccessMsg(action === 'accept' ? '🪙 Coins sent successfully! Thank you.' : 'Request declined.');
        if (action === 'accept' && data.coin_balance !== undefined) {
          setCoinBalance(data.coin_balance);
        }
        await fetchWalletDetails();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resolve request.');
    } finally {
      setActionLoading(null);
    }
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

  const getLedgerLabel = (type: string) => {
    switch (type) {
      case 'signup_bonus': return 'Signup Welcome Bonus 🎁';
      case 'referral_bonus': return 'Referral Friend Signup 👥';
      case 'purchase': return 'Coins Pack Purchase 🪙';
      case 'gift_sent': return 'Gift Coins Sent 🎁';
      case 'gift_received': return 'Gift Coins Received 💖';
      case 'spent_like': return 'Spent Liking Profile ❤️';
      case 'spent_message': return 'Spent Messaging Match 💬';
      default: return type;
    }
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
                className="px-3.5 py-1.5 rounded-lg bg-[#f0a0b0] text-[#08010f] transition duration-200"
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

            <button
              onClick={handleLogout}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition duration-200"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Messages / Errors */}
        {error && (
          <div className="flex items-center gap-2 p-4 text-xs text-red-300 bg-red-950/30 border border-red-900/50 rounded-2xl">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 p-4 text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-900/50 rounded-2xl">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
            <p className="text-xs text-brand-muted">Loading your wallet details...</p>
          </div>
        ) : verifyingPack ? (
          <div className="flex flex-col items-center justify-center p-10 bg-white/5 border border-white/10 rounded-3xl text-center space-y-4">
            <Loader2 className="w-10 h-10 text-[#f59e0b] animate-spin" />
            <h3 className="text-lg font-serif font-bold text-[#f59e0b]">Verifying Coin Purchase...</h3>
            <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
              Please wait. We are securely crediting your coin balance. Do not close this screen.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Dashboard Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Coin Balance Card */}
              <div className="bg-gradient-to-br from-[#0c0414] to-[#12061f] border border-white/10 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-2xl">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#f59e0b] opacity-[0.03] rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 font-bold uppercase tracking-wider">
                    <Coins className="w-4 h-4 text-[#f59e0b]" /> Coin Balance
                  </div>
                  <div className="text-5xl font-bold font-serif text-[#f59e0b] tracking-tight">
                    {coinBalance.toLocaleString()}{' '}
                    <span className="text-sm font-normal text-gray-500 font-body">coins</span>
                  </div>
                </div>

                <div className="pt-6 text-[10px] text-gray-500 leading-relaxed border-t border-white/5 mt-4">
                  💬 Messages: <span className="text-gray-300 font-bold">5 coins</span> / msg · ❤️ Likes: <span className="text-gray-300 font-bold">2 coins</span> / like.
                  <br />
                  Coin balance updates automatically on purchase or rewards.
                </div>
              </div>

              {/* Subscription Status Card */}
              <div className="bg-gradient-to-br from-[#0c0414] to-[#12061f] border border-white/10 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-2xl">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#f0a0b0] opacity-[0.03] rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 font-bold uppercase tracking-wider">
                    <CreditCard className="w-4 h-4 text-[#f0a0b0]" /> Membership Status
                  </div>
                  {subscription?.active ? (
                    <div className="space-y-1">
                      <div className="text-2xl font-bold font-serif text-[#f0a0b0] capitalize flex items-center gap-1.5">
                        <Sparkles className="w-5 h-5 text-[#f0a0b0] fill-[#f0a0b0]" />
                        {subscription.plan} Member
                      </div>
                      <p className="text-[10px] text-gray-400 leading-relaxed font-body">
                        Renews / Expires: {format(new Date(subscription.expiresAt!), 'dd MMM yyyy (HH:mm)')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-xl font-bold font-serif text-white">Free Plan</div>
                      <p className="text-[10px] text-gray-500 leading-relaxed font-body">
                        Messaging and likes are coin-gated. Subscribe to chat and connect for free!
                      </p>
                    </div>
                  )}
                </div>

                {subscription?.active ? (
                  <div className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl mt-4 text-center font-bold">
                    ✓ Premium features are active (Free messaging & likes)
                  </div>
                ) : (
                  <a
                    href="#subscribe-plans"
                    className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold py-2.5 rounded-xl text-center text-xs transition duration-200 mt-4 block"
                  >
                    Go Premium
                  </a>
                )}
              </div>
            </div>

            {/* Buy Coins Section */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-serif font-bold text-white tracking-wide">Top Up Coins</h3>
                  <p className="text-xs text-gray-400 font-body">Add coins immediately for messaging and liking profiles.</p>
                </div>

                {/* Currency toggler for coins */}
                <div className="flex bg-black/40 border border-white/5 rounded-xl p-0.5 text-[10px] font-bold">
                  <button
                    onClick={() => setPackCurrency('NGN')}
                    className={`px-3 py-1.5 rounded-lg transition ${packCurrency === 'NGN' ? 'bg-[#f59e0b] text-[#08010f]' : 'text-gray-400'}`}
                  >
                    🇳🇬 NGN
                  </button>
                  <button
                    onClick={() => setPackCurrency('USD')}
                    className={`px-3 py-1.5 rounded-lg transition ${packCurrency === 'USD' ? 'bg-[#f59e0b] text-[#08010f]' : 'text-gray-400'}`}
                  >
                    🌍 USD
                  </button>
                </div>
              </div>

              {/* Coin Packs Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {COIN_PACKS.map((pack) => {
                  const isPaying = payingPack === pack.id;
                  const priceStr = packCurrency === 'NGN' ? `₦${pack.priceNGN}` : `$${pack.priceUSD}`;

                  return (
                    <div
                      key={pack.id}
                      className={`bg-white/5 border rounded-2xl p-4 flex flex-col justify-between relative transition-all duration-200 ${
                        pack.isPopular ? 'border-[#f59e0b] shadow-md shadow-[#f59e0b]/5' : 'border-white/5 hover:border-white/10'
                      }`}
                    >
                      {pack.badge && (
                        <span className="absolute top-0 right-4 -translate-y-1/2 bg-[#f59e0b] text-[#08010f] text-[7px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full">
                          {pack.badge}
                        </span>
                      )}

                      <div className="space-y-1">
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{pack.name}</p>
                        <p className="text-2xl font-serif font-bold text-[#f59e0b]">{pack.coins} <span className="text-xs font-normal text-gray-500 font-body">coins</span></p>
                      </div>

                      <button
                        type="button"
                        disabled={payingPack !== null}
                        onClick={() => handleBuyPack(pack)}
                        className="w-full bg-[#f59e0b] hover:bg-amber-600 disabled:bg-neutral-800 text-[#08010f] font-bold py-2 rounded-xl text-[10px] mt-4 transition duration-200"
                      >
                        {isPaying ? 'Processing...' : `Buy ${priceStr}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Coin Requests Center */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Incoming Requests */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-serif font-bold text-white flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-[#f0a0b0]" /> Incoming Coin Requests
                </h3>
                {incomingReqs.length === 0 ? (
                  <p className="text-xs text-gray-500 font-body py-4 text-center">No pending coin requests from matches.</p>
                ) : (
                  <div className="space-y-3">
                    {incomingReqs.map((req) => (
                      <div key={req.id} className="bg-black/20 p-3 rounded-xl border border-white/5 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-neutral-900 border border-white/5">
                            {req.profile.photo_urls?.[0] ? (
                              <img src={req.profile.photo_urls[0]} alt={req.profile.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs">👤</div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-white">{req.profile.name}</span>
                            <span className="text-[9px] text-[#f59e0b] mt-0.5">Requests {req.amount} coins</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleRequestResponse(req.id, 'accept')}
                            disabled={actionLoading !== null}
                            className="bg-[#f59e0b] hover:bg-amber-600 text-[#08010f] font-bold px-3 py-1.5 rounded-lg text-[10px] transition disabled:opacity-50"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRequestResponse(req.id, 'decline')}
                            disabled={actionLoading !== null}
                            className="bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white px-3 py-1.5 rounded-lg text-[10px] border border-white/10 transition disabled:opacity-50"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Request Coins Panel */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-serif font-bold text-white flex items-center gap-1.5">
                  📤 Request Coins from a Match
                </h3>
                {matches.length === 0 ? (
                  <p className="text-xs text-gray-500 font-body py-4 text-center">You need mutual matches in Lagos before you can request coins.</p>
                ) : (
                  <form onSubmit={handleCreateRequest} className="space-y-3 text-xs font-body">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-400 font-bold uppercase">Select Match</label>
                      <select
                        required
                        value={requestTarget}
                        onChange={(e) => setRequestTarget(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-[#f0a0b0] text-gray-300"
                      >
                        <option value="">-- Select matched profile --</option>
                        {matches.map((item) => (
                          <option key={item.profile.id} value={item.profile.id}>
                            {item.profile.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-400 font-bold uppercase">Amount (coins)</label>
                        <input
                          type="number"
                          required
                          min={10}
                          max={1000}
                          value={requestAmount}
                          onChange={(e) => setRequestAmount(Number(e.target.value))}
                          className="w-full bg-black/40 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-[#f0a0b0]"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          disabled={requesting || !requestTarget}
                          className="w-full bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold py-2.5 rounded-xl transition disabled:opacity-50"
                        >
                          {requesting ? 'Sending...' : 'Send Request'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Coin ledger logs & Outgoing Requests */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Coin Ledger Logs */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-serif font-bold text-white flex items-center gap-1.5">
                  📁 Coin Ledger History
                </h3>
                {ledger.length === 0 ? (
                  <p className="text-xs text-gray-500 font-body py-4 text-center">No transactions recorded in ledger history.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {ledger.map((log) => {
                      const isDebit = log.amount < 0;
                      return (
                        <div key={log.id} className="bg-black/10 p-3 rounded-xl border border-white/5 flex items-center justify-between gap-3 text-[11px] font-body">
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-200">{getLedgerLabel(log.type)}</span>
                            <span className="text-[9px] text-gray-500 mt-0.5">{format(new Date(log.created_at), 'dd MMM yyyy (HH:mm)')}</span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className={`font-bold ${isDebit ? 'text-red-400' : 'text-emerald-400'}`}>
                              {isDebit ? '' : '+'}{log.amount} coins
                            </span>
                            <span className="text-[9px] text-gray-500 mt-0.5">Bal: {log.balance_after}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Outgoing Requests list */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-serif font-bold text-white">
                  📋 Outgoing Requests Status
                </h3>
                {outgoingReqs.length === 0 ? (
                  <p className="text-xs text-gray-500 font-body py-4 text-center">You haven't requested coins from anyone.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {outgoingReqs.map((req) => (
                      <div key={req.id} className="bg-black/10 p-3 rounded-xl border border-white/5 flex items-center justify-between gap-3 text-[11px] font-body">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-200">Asked {req.profile.name}</span>
                          <span className="text-gray-500">({req.amount} coins)</span>
                        </div>
                        <div>
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold capitalize ${
                            req.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            req.status === 'declined' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                            'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Subscribe plans section */}
            <div id="subscribe-plans" className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
              <div>
                <h3 className="text-lg font-serif font-bold text-white tracking-wide">Premium Memberships</h3>
                <p className="text-xs text-gray-400 font-body">Unlock unlimited texting and free matches by subscribing.</p>
              </div>
              <SubscribePlans
                userId={currentUser.id}
                userEmail={userEmail}
                userName={userName}
                onSuccess={fetchWalletDetails}
              />
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
