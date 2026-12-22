const C = "roasted-v23";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", "./index.html", "./manifest.json", "./icon-192.png"].map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(async k => {
  // versions before v20 can't refresh themselves, so refresh them from here, once
  const stuck = k.some(x => /^roasted-v1?\d$/.test(x));
  await Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)));
  await self.clients.claim();
  if (stuck) for (const w of await self.clients.matchAll({ type: "window" })) { try { w.navigate(w.url).catch(() => {}); } catch (_) {} }
})); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // always ask the site if there is something newer, never trust the phone's 10 minute copy
  e.respondWith(fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (_) { d = { title: "ROASTED", body: e.data ? e.data.text() : "Get moving." }; }
  e.waitUntil(self.registration.showNotification(d.title || "ROASTED", { body: d.body, tag: d.tag || "roasted", renotify: true, icon: "icon-192.png", badge: "icon-192.png", data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { for (const w of ws) { if ("focus" in w) { try { w.postMessage({ type: "open", url }); } catch (_) {} return w.focus(); } } return clients.openWindow(url); }));
});
