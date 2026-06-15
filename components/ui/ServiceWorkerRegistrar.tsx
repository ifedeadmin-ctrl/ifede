'use client';

import { useEffect } from 'react';

/**
 * ServiceWorkerRegistrar — registers the custom Ifede service worker.
 * Renders nothing; side-effect only. Include in the root layout.
 */
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      // Register the custom service worker on first load
      navigator.serviceWorker
        .register('/sw-custom.js', { scope: '/' })
        .then((registration) => {
          console.log('[SW] Registered successfully. Scope:', registration.scope);
        })
        .catch((err) => {
          console.error('[SW] Registration failed:', err);
        });
    }
  }, []);

  return null;
}
