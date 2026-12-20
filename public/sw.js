const APP_SHELL_CACHE = "islamic-webapp-shell-v1";
const OFFLINE_AUDIO_CACHE = "islamic-webapp-offline-audio-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (cacheNames) => {
      await Promise.all(cacheNames
        .filter((name) => name.startsWith("islamic-webapp-shell-") && name !== APP_SHELL_CACHE)
        .map((name) => caches.delete(name)));
      await self.clients.claim();
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.destination === "audio") {
    event.respondWith(caches.open(OFFLINE_AUDIO_CACHE).then(async (cache) =>
      (await cache.match(request, { ignoreVary: true })) ?? fetch(request),
    ).catch((error) => {
      console.error("Could not read cached recitation audio.", error);
      return fetch(request);
    }));
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(async (response) => {
      if (response.ok && response.type === "basic") {
        try {
          const cache = await caches.open(APP_SHELL_CACHE);
          await cache.put(request, response.clone());
        } catch (error) {
          console.error("Could not cache the visited app page.", error);
        }
      }
      return response;
    }).catch(async (error) => {
      console.error("App page request failed; checking the offline shell.", error);
      const cache = await caches.open(APP_SHELL_CACHE);
      return (await cache.match(request, { ignoreVary: true })) ?? Response.error();
    }));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.open(APP_SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        try {
          await cache.put(request, response.clone());
        } catch (error) {
          console.error("Could not cache a static app asset.", error);
        }
      }
      return response;
    }));
  }
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    return;
  }

  const url = typeof data.url === "string" && data.url.startsWith("/") && !data.url.startsWith("//")
    ? data.url
    : "/prayer-times";

  const notificationOptions = {
    body: typeof data.body === "string" ? data.body : "",
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    tag: typeof data.tag === "string" ? data.tag : "prayer-alert",
    data: { url },
  };

  event.waitUntil(
    self.registration.showNotification(
      typeof data.title === "string" ? data.title : "Prayer time",
      notificationOptions,
    ),
  );
});


self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/prayer-times",
    self.location.origin,
  ).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === target && "focus" in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
