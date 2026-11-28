// Mehr Panel — Web Push service worker (no Firebase).
// Served at site root: /mehr-panel-sw-push.js
// Do not intercept page fetches — keep this SW push-only.

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => !cacheName.startsWith("mehr-panel-"))
            .map((cacheName) => caches.delete(cacheName)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const parsePushPayload = (event) => {
  if (!event.data) {
    return {};
  }

  try {
    return event.data.json();
  } catch {
    try {
      return { body: event.data.text() };
    } catch {
      return {};
    }
  }
};

self.addEventListener("push", (event) => {
  const payload = parsePushPayload(event);
  const title = payload.title || payload.data?.title || "Notification";
  const body = payload.body || payload.data?.body || "";
  const image = payload.image || payload.data?.image || "/icon.png";
  const link = payload.link || payload.url || payload.data?.link || "/";
  const tag = payload.tag || payload.data?.tag || undefined;
  const type = payload.type || payload.data?.type || "";

  const notificationData = {
    title,
    body,
    image,
    link,
    url: link,
    tag,
    type,
    ...(payload.data || {}),
  };

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      let deliveredToFocusedClient = false;
      for (const client of clientList) {
        client.postMessage({
          type: "webpush",
          payload: {
            data: notificationData,
            notification: { title, body, image },
          },
        });
        if (client.focused) {
          deliveredToFocusedClient = true;
        }
      }

      if (!deliveredToFocusedClient) {
        await self.registration.showNotification(title, {
          body,
          icon: image,
          data: notificationData,
          tag: tag || undefined,
          renotify: Boolean(tag),
        });
      }
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const data = event.notification && event.notification.data;
  const requestedUrl = (data && (data.url || data.link)) || "/";

  let urlToOpen;
  try {
    urlToOpen = new URL(requestedUrl, self.location.origin);
  } catch {
    return;
  }

  if (urlToOpen.origin !== self.location.origin) {
    return;
  }

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === urlToOpen.href && "focus" in client) {
            return client.focus();
          }
        }

        if (clients.openWindow) {
          return clients.openWindow(urlToOpen.href);
        }
      }),
  );
});