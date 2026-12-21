// Service worker for desktop push notifications. It caches nothing.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const getPortalWindows = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", (event) => {
  const payload = event.data?.json() ?? {};
  event.waitUntil(
    getPortalWindows().then((portalWindows) =>
      // Browsers require every push to show a notification. With the portal open it stays silent,
      // so only the person's chosen sound is heard.
      self.registration.showNotification(payload.title ?? "FFL Portal", {
        body: payload.body,
        tag: payload.tag,
        renotify: Boolean(payload.tag),
        silent: portalWindows.length > 0,
        data: { url: payload.url },
      }),
    ),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  // Only the portal's own pages are opened.
  const url = new URL(typeof path === "string" && path.startsWith("/") ? path : "/", self.location.origin);
  event.waitUntil(
    getPortalWindows().then(async ([portalWindow]) => {
      if (!portalWindow) {
        return self.clients.openWindow(url.href);
      }
      try {
        await portalWindow.focus();
        return await portalWindow.navigate(url.href);
      } catch {
        return self.clients.openWindow(url.href);
      }
    }),
  );
});
