'use client';

import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';

interface PushPermissionPromptProps {
  matchName?: string;
  onPermissionGranted?: () => void;
  onClose?: () => void;
}



export default function PushPermissionPrompt({
  matchName,
  onPermissionGranted,
  onClose,
}: PushPermissionPromptProps) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        setVisible(true);
      }
    }
  }, []);

  const handleRequestPermission = async () => {
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();

      if (permission === 'granted') {
        // Register service worker push subscription
        if ('serviceWorker' in navigator && 'PushManager' in window) {
          const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

          if (vapidPublicKey) {
            try {
              const registration = await navigator.serviceWorker.ready;
              // PushManager accepts URL-safe base64 strings directly as applicationServerKey
              const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: vapidPublicKey,
              });

              // Save subscription to our backend
              await fetch('/api/push/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  endpoint: subscription.endpoint,
                  keys: {
                    p256dh: btoa(
                      String.fromCharCode(
                        ...Array.from(new Uint8Array(subscription.getKey('p256dh') as ArrayBuffer))
                      )
                    ),
                    auth: btoa(
                      String.fromCharCode(
                        ...Array.from(new Uint8Array(subscription.getKey('auth') as ArrayBuffer))
                      )
                    ),
                  },
                }),
              });
            } catch (swErr) {
              console.error('Service worker push subscription failed:', swErr);
            }
          } else {
            console.warn('VAPID public key not configured — push subscription skipped.');
          }
        }

        if (onPermissionGranted) onPermissionGranted();
      }
    } catch (error) {
      console.error('Failed to request notification permission:', error);
    } finally {
      setLoading(false);
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="bg-[#0c0414] border border-[#f59e0b]/30 rounded-2xl p-5 relative overflow-hidden bg-gradient-to-r from-[#f59e0b]/10 to-amber-600/5 animate-in fade-in duration-300">
      {/* Decorative Orbs */}
      <div className="absolute -top-10 -right-10 w-24 h-24 bg-[#f59e0b] opacity-10 rounded-full blur-2xl pointer-events-none" />

      {onClose && (
        <button
          onClick={() => setVisible(false)}
          className="absolute top-4 right-4 text-gray-500 hover:text-white transition duration-200"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="flex items-start gap-4">
        <div className="shrink-0 w-10 h-10 rounded-full bg-[#f59e0b]/20 flex items-center justify-center border border-[#f59e0b]/40">
          <Bell className="w-5 h-5 text-[#f59e0b]" />
        </div>

        <div className="space-y-3 font-body">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-serif">
              🔔 Enable Push Notifications
            </h4>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed max-w-sm">
              Don't miss a reply! Turn on notifications so you know the instant{' '}
              <span className="text-[#f0a0b0] font-semibold">{matchName || 'your match'}</span> sends you a message.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="push-allow-btn"
              onClick={handleRequestPermission}
              disabled={loading}
              className="bg-[#f59e0b] hover:bg-amber-600 text-[#08010f] font-bold px-4 py-2 rounded-xl text-xs transition duration-200 shadow-md shadow-[#f59e0b]/10 disabled:opacity-50 flex items-center gap-1.5"
            >
              {loading ? 'Enabling...' : 'Allow Notifications'}
            </button>
            <button
              id="push-dismiss-btn"
              onClick={() => {
                setVisible(false);
                if (onClose) onClose();
              }}
              className="text-xs text-gray-500 hover:text-gray-300 transition duration-200"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
