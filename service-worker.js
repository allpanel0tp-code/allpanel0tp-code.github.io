self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  const url = d.url || (d.data && d.data.url) || "./";
  const opts = {
    body: d.body || "",
    icon: d.icon, badge: d.badge, image: d.image, tag: d.tag,
    actions: (d.actions || []).slice(0, 2),
    data: { ...(d.data || {}), url }
  };
  e.waitUntil(
    self.registration.showNotification(d.title || "P Notify", opts)
      .catch(() => self.registration.showNotification(d.title || "P Notify", { body: opts.body, data: opts.data }))
  );
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  let target;
  try { target = new URL(e.notification.data.url, self.registration.scope); } catch { return; }
  if (!/^https?:$/.test(target.protocol)) return;
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) if ("focus" in c) { c.navigate && c.navigate(target.href); return c.focus(); }
      return clients.openWindow(target.href);
    })
  );
});
