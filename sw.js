/* Lets the app open at once, also without internet: always from the copy saved on the phone.
   The browser looks for a newer version of this file each time the app is opened. A new version is saved completely, checked, and only then used.
   It only handles files of this app, from this address, and never touches the training data. */
const VER = 'ddbf3c865961', BOX = 'pta-app-' + VER, FILES = ['./', 'icon.png', 'manifest.webmanifest'];
const get = f => fetch(new Request(f, {cache: 'no-cache'})).then(r => { if (!r.ok || r.redirected) throw Error('not usable'); return r; });
self.addEventListener('install', e => e.waitUntil((async () => {
  const all = await Promise.all(FILES.map(get));
  // the web can hand out the new version of this file a little before the new app: then try again later
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await all[0].clone().arrayBuffer()));
  if (![...sum].map(b => b.toString(16).padStart(2, '0')).join('').startsWith(VER)) throw Error('not the matching app yet');
  const box = await caches.open(BOX);
  await Promise.all(FILES.map((f, i) => box.put(f, all[i])));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pta-app-') && n != BOX).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.registration.scope);
  if (e.request.method != 'GET' || u.origin != root.origin || !u.pathname.startsWith(root.pathname)) return;
  const page = u.pathname == root.pathname || u.pathname == root.pathname + 'index.html', name = page ? './' : u.pathname.slice(root.pathname.length);
  if (!page && !FILES.includes(name)) return;
  e.respondWith(caches.open(BOX).then(c => c.match(name)).then(r => r || get(name)).catch(() => Response.error()));
});
