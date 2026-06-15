// Ifede Service Worker — Push Events + Notification Clicks
// This file is processed by next-pwa as a custom worker entry point.

// Push event: receives push data and shows a browser notification
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: 'Ifede',
      body: event.data.text() || 'Love has arrived!',
      url: '/',
    };
  }

  const { title = 'Ifede', body = 'Love has arrived!', url = '/' } = payload;

  const options = {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'ifede-notification',
    renotify: true,
    requireInteraction: false,
    data: { url },
    actions: [
      {
        action: 'open',
        title: 'Open Ifede',
      },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Notification click: open or focus the app at the target URL
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // If the app is already open, focus and navigate it
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.focus();
            client.navigate(targetUrl);
            return;
          }
        }
        // Otherwise open a new window
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
  );
});
