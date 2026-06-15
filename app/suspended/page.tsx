'use client';

import { useRouter } from 'next/navigation';
import { ShieldAlert, LogOut, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function SuspendedPage() {
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#08010f] text-white p-6 relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-red-500 opacity-5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md text-center space-y-6 z-10 shadow-2xl">
        <div className="mx-auto w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <ShieldAlert className="w-10 h-10 text-red-400" />
        </div>

        <h1 className="text-3xl font-serif font-bold tracking-wide text-red-400">
          Account Suspended
        </h1>

        <div className="space-y-4 text-sm text-gray-300 font-body leading-relaxed">
          <p>
            Your Ifede account has been suspended for violating our **Community Guidelines**.
          </p>
          <p className="text-xs text-gray-400 p-3 bg-white/5 border border-white/5 rounded-xl">
            ⚠️ Attempting to share phone numbers, WhatsApp, social handles, or off-platform contact details before establishing a mutual match results in an automatic system strike.
          </p>
          <p className="text-xs text-gray-400">
            If you believe this suspension is an error, please reach out to our appeals team.
          </p>
        </div>

        <div className="pt-4 flex flex-col gap-3 font-body">
          <a
            href="mailto:appeals@ifede.com.ng"
            className="w-full bg-white/5 hover:bg-white/10 text-white font-semibold border border-white/10 rounded-xl py-3 flex items-center justify-center gap-2 transition duration-200"
          >
            <Mail className="w-4 h-4 text-brand-muted" /> Contact Support
          </a>
          <button
            onClick={handleLogout}
            className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold border border-red-500/30 rounded-xl py-3 flex items-center justify-center gap-2 transition duration-200"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
