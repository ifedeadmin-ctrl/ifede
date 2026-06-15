'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import CurrencyToggle from './CurrencyToggle';

interface SubscribePlansProps {
  userId: string;
  userEmail: string;
  userName?: string;
  onSuccess?: () => void;
}

interface Plan {
  id: 'daily' | 'weekly' | 'monthly';
  name: string;
  priceNGN: number;
  priceUSD: number;
  saving?: string;
  isPopular?: boolean;
}

const PLANS: Plan[] = [
  {
    id: 'daily',
    name: 'Daily Pass',
    priceNGN: 970,
    priceUSD: 1,
  },
  {
    id: 'weekly',
    name: 'Weekly Premium',
    priceNGN: 4500,
    priceUSD: 5,
    saving: 'Save 30%',
    isPopular: true,
  },
  {
    id: 'monthly',
    name: 'Monthly Unlimited',
    priceNGN: 14000,
    priceUSD: 15,
    saving: 'Save 50%',
  },
];

declare global {
  interface Window {
    PaystackPop?: any;
    FlutterwaveCheckout?: any;
  }
}

export default function SubscribePlans({
  userId,
  userEmail,
  userName = 'Valued User',
  onSuccess,
}: SubscribePlansProps) {
  const router = useRouter();
  const [currency, setCurrency] = useState<'NGN' | 'USD'>('NGN');
  const [payingPlan, setPayingPlan] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load Paystack and Flutterwave scripts dynamically
  useEffect(() => {
    const paystackScript = document.createElement('script');
    paystackScript.src = 'https://js.paystack.co/v1/inline.js';
    paystackScript.async = true;
    document.body.appendChild(paystackScript);

    const flutterwaveScript = document.createElement('script');
    flutterwaveScript.src = 'https://checkout.flutterwave.com/v3.js';
    flutterwaveScript.async = true;
    document.body.appendChild(flutterwaveScript);

    return () => {
      document.body.removeChild(paystackScript);
      document.body.removeChild(flutterwaveScript);
    };
  }, []);

  const handleSubscribe = async (plan: Plan) => {
    setError(null);
    setPayingPlan(plan.id);

    const amount = currency === 'NGN' ? plan.priceNGN : plan.priceUSD;
    const txRef = `sub-${userId}-${plan.id}-${Date.now()}`;

    if (currency === 'NGN') {
      // 1. Paystack Checkout (NGN)
      if (!window.PaystackPop) {
        setError('Payment gateway is loading. Please try again.');
        setPayingPlan(null);
        return;
      }

      try {
        const paystack = new window.PaystackPop();
        paystack.newTransaction({
          key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '',
          email: userEmail,
          amount: amount * 100, // Paystack expects kobo
          currency: 'NGN',
          ref: txRef,
          onSuccess: function (response: any) {
            setVerifying(true);
            verifySubscription(response.reference, 'paystack', plan.id);
          },
          onCancel: function () {
            setPayingPlan(null);
          },
        });
      } catch (err) {
        // Fallback to old PaystackPop.setup API
        try {
          const handler = window.PaystackPop.setup({
            key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '',
            email: userEmail,
            amount: amount * 100, // Paystack expects kobo
            currency: 'NGN',
            ref: txRef,
            callback: function (response: any) {
              setVerifying(true);
              verifySubscription(response.reference, 'paystack', plan.id);
            },
            onClose: function () {
              setPayingPlan(null);
            },
          });
          handler.openIframe();
        } catch (setupErr: any) {
          setError(setupErr.message || 'Paystack payment initialization failed.');
          setPayingPlan(null);
        }
      }
    } else {
      // 2. Flutterwave Checkout (USD)
      if (!window.FlutterwaveCheckout) {
        setError('Payment gateway is loading. Please try again.');
        setPayingPlan(null);
        return;
      }

      try {
        window.FlutterwaveCheckout({
          public_key: process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY || '',
          tx_ref: txRef,
          amount: amount,
          currency: 'USD',
          payment_options: 'card,ussd',
          customer: {
            email: userEmail,
            name: userName,
          },
          callback: async (data: any) => {
            setVerifying(true);
            // Flutterwave returns transaction_id or tx_ref
            await verifySubscription(data.transaction_id || txRef, 'flutterwave', plan.id);
          },
          onclose: () => {
            setPayingPlan(null);
          },
          customizations: {
            title: 'Ifede Premium Access',
            description: `Payment for ${plan.name}`,
            logo: 'https://ifede.com.ng/icons/icon-192.png',
          },
        });
      } catch (err: any) {
        setError(err.message || 'Flutterwave payment initialization failed.');
        setPayingPlan(null);
      }
    }
  };

  const verifySubscription = async (
    reference: string,
    provider: 'paystack' | 'flutterwave',
    planId: 'daily' | 'weekly' | 'monthly'
  ) => {
    setError(null);
    try {
      const endpoint =
        provider === 'paystack'
          ? '/api/paystack/subscribe'
          : `/api/flutterwave/verify?transaction_id=${reference}&plan=${planId}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: provider === 'paystack' ? JSON.stringify({ reference, plan: planId }) : undefined,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to verify payment with server.');
      }

      if (data.success) {
        // Trigger referral credit if applicable
        try {
          await fetch('/api/referral/credit', { method: 'POST' });
        } catch (err) {
          console.error('Failed to trigger referral crediting:', err);
        }

        if (onSuccess) onSuccess();
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || 'Subscription verification failed. Please contact support.');
    } finally {
      setPayingPlan(null);
      setVerifying(false);
    }
  };

  return (
    <div className="w-full space-y-6 font-body">
      {error && (
        <div className="flex items-center gap-2 p-4 text-sm text-red-300 bg-red-950/30 border border-red-900/50 rounded-2xl">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {verifying ? (
        <div className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-3xl text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#f0a0b0] animate-spin" />
          <h3 className="text-lg font-bold font-serif">Verifying Payment...</h3>
          <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
            Please do not reload the page. We are securely validating your payment details.
          </p>
        </div>
      ) : (
        <>
          {/* Currency Toggle Component */}
          <CurrencyToggle currency={currency} onChange={setCurrency} />

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PLANS.map((plan) => {
              const isPaying = payingPlan === plan.id;
              const formattedPrice =
                currency === 'NGN'
                  ? `₦${plan.priceNGN.toLocaleString()}`
                  : `$${plan.priceUSD}`;

              return (
                <div
                  key={plan.id}
                  className={`relative bg-white/5 border rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 ${
                    plan.isPopular
                      ? 'border-[#f0a0b0] shadow-lg shadow-[#f0a0b0]/5 ring-1 ring-[#f0a0b0]/40'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  {/* Popular Badge */}
                  {plan.isPopular && (
                    <div className="absolute top-0 right-6 -translate-y-1/2 bg-[#f0a0b0] text-[#08010f] text-[9px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1 shadow-md shadow-[#f0a0b0]/20">
                      <Sparkles className="w-3 h-3 fill-[#08010f]" /> Popular
                    </div>
                  )}

                  {/* Plan Details */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-400 tracking-wider uppercase">
                        {plan.name}
                      </span>
                      {plan.saving && (
                        <span className="text-[10px] font-extrabold text-[#4ade80] bg-[#4ade80]/15 px-2 py-0.5 rounded-md border border-[#4ade80]/20">
                          {plan.saving}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold font-serif text-white">
                        {formattedPrice}
                      </span>
                      <span className="text-xs text-gray-500">
                        /{plan.id === 'daily' ? 'day' : plan.id === 'weekly' ? 'week' : 'month'}
                      </span>
                    </div>

                    {/* Features list */}
                    <div className="pt-2 space-y-2">
                      {[
                        '💬 Unlimited Texting & Messages',
                        '❤️ Send free profile likes',
                        '🎁 Request coin gifts from matches',
                        '👑 Verified priority ranking',
                      ].map((feature) => (
                        <div key={feature} className="flex items-center gap-2 text-xs text-gray-300">
                          <Check className="w-3.5 h-3.5 text-[#f0a0b0] shrink-0" />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Payment CTA */}
                  <div className="pt-6">
                    <button
                      type="button"
                      disabled={payingPlan !== null}
                      onClick={() => handleSubscribe(plan)}
                      className={`w-full font-bold py-3.5 rounded-xl text-xs transition-all duration-200 flex items-center justify-center gap-1.5 ${
                        plan.isPopular
                          ? 'bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] shadow-md shadow-[#f0a0b0]/10'
                          : 'bg-white/5 border border-white/10 text-white hover:bg-white/10'
                      } disabled:opacity-50`}
                    >
                      {isPaying ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Opening Checkout...
                        </>
                      ) : (
                        `Subscribe ${formattedPrice}`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-[10px] text-gray-600 max-w-sm mx-auto leading-relaxed">
            Recurring subscriptions. You can cancel at any time. Secure checkout provided by Paystack (NGN) and Flutterwave (USD).
          </p>
        </>
      )}
    </div>
  );
}
