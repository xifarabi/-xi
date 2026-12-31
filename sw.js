/* Shows the notification when a push arrives. It caches nothing. */
self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data.json().data || {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Galaxy', {
    body: d.body || 'New message', icon: '/icon-192.png', tag: 'gx-chat', renotify: true, data: { url: d.url || '/' }
  }));
});

/* tap: show the site and open the sender's chat */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    if (!list.length) return self.clients.openWindow(url);
    list[0].postMessage({ gxOpen: url });
    return list[0].focus();
  }));
});

self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
