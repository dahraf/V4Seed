// Keeps a copy of the tool on the device, for people who asked for it on app.html. Written into site/sw.js by build.js.
// It stores only the public files below, never anything a visitor types, and it answers only for these files.
const FILES = '%FILES%'; // { name: SHA-256 }
const CACHE = 'v4seed-%VERSION%';

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function store() {
  const cache = await caches.open(CACHE);
  for (const [name, wanted] of Object.entries(FILES)) {
    const answer = await fetch(name, { cache: 'no-store', redirect: 'error', credentials: 'omit' });
    const body = await answer.arrayBuffer();
    // A file that differs from the published hash is never kept.
    if (!answer.ok || hex(await crypto.subtle.digest('SHA-256', body)) !== wanted) throw new Error(`wrong file: ${name}`);
    await cache.put(name, new Response(body, { headers: { 'content-type': answer.headers.get('content-type') ?? 'application/octet-stream' } }));
  }
}
self.addEventListener('install', (e) => e.waitUntil(store().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('v4seed-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const home = new URL('./', self.location.href);
  const name = url.pathname.slice(home.pathname.length);
  if (e.request.method !== 'GET' || url.origin !== home.origin || !url.pathname.startsWith(home.pathname) || !Object.hasOwn(FILES, name)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(name)).then((kept) => kept ?? fetch(e.request)));
});
