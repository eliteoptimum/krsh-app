// KRSH · Service worker: solo recibe notificaciones (no guarda nada en caché)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "KRSH", {
    body: d.texto || "",
    icon: "img/icono-192.png",
    badge: "img/icono-192.png",
    tag: d.tag || undefined,
    data: { url: d.url || "app.html" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "app.html", self.registration.scope).href;
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abiertas) {
      if (c.url.split("?")[0] === url.split("?")[0] && "focus" in c) return c.focus();
    }
    return self.clients.openWindow(url);
  })());
});
