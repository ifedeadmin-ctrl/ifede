'use client';

import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallBanner() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Don't show if already dismissed
    if (localStorage.getItem('ifede_install_dismissed')) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
      // Show after 3s delay
      setTimeout(() => setVisible(true), 3000);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const result = await promptEvent.userChoice;
    if (result.outcome === 'accepted') {
      setVisible(false);
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    localStorage.setItem('ifede_install_dismissed', '1');
  };

  if (!visible || !promptEvent) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-sm mx-auto animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-[#0c0414] border border-[#f0a0b0]/30 rounded-2xl p-4 shadow-2xl shadow-[#f0a0b0]/10 flex items-center gap-4">
        {/* Icon */}
        <div className="shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br from-[#f0a0b0] to-pink-600 flex items-center justify-center shadow-lg">
          <span className="text-[#08010f] font-serif font-bold text-xl">I</span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white font-body">Install Ifede</p>
          <p className="text-xs text-gray-400 font-body mt-0.5">
            Add to your home screen for the best experience
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            id="pwa-install-btn"
            onClick={handleInstall}
            className="bg-[#f0a0b0] hover:bg-[#eb8f9f] text-[#08010f] font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1 transition-all duration-200"
          >
            <Download className="w-3 h-3" />
            Install
          </button>
          <button
            id="pwa-dismiss-btn"
            onClick={handleDismiss}
            className="p-1.5 text-gray-500 hover:text-white transition-colors duration-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
