/* Voyager service worker — handles browser push reminders only.
 * No asset caching is performed so the Vite dev server and production builds
 * never serve stale application code.
 */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = { title: 'Voyager', body: event.data ? event.data.text() : 'You have a new reminder.' };
  }

  const title = payload.title || 'Voyager reminder';
  const options = {
    body: payload.body || 'Open Voyager to see your latest travel reminder.',
    icon: '/images/spa-treatment.jpg',
    badge: '/images/spa-treatment.jpg',
    tag: payload.tag || undefined,
    data: {
      url: payload.url || '/notifications',
      notificationId: payload.notificationId || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/notifications', self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === targetUrl && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
      return undefined;
    })
  );
});
