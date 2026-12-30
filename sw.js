/* Lets the app open without internet. It asks for the newest version first and falls back on the saved copy.
   It only handles files of this app, from this address, and never touches the training data. */
const BOX = 'pta-app-cd02184bd522', FILES = ['./', 'icon.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'no-cache'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pta-app-') && n != BOX).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.registration.scope);
  if (e.request.method != 'GET' || u.origin != root.origin || !u.pathname.startsWith(root.pathname)) return;
  const page = u.pathname == root.pathname || u.pathname == root.pathname + 'index.html', name = page ? './' : u.pathname.slice(root.pathname.length);
  if (!page && !FILES.includes(name)) return;
  const fresh = fetch(new Request(page ? './' : name, {cache: 'no-cache'})).then(async r => {
    if (!r.ok || r.redirected) throw Error('not usable');
    await (await caches.open(BOX)).put(name, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  const saved = () => caches.open(BOX).then(c => c.match(name));
  // no answer within three seconds: open the saved copy, and have the new version ready for next time
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
