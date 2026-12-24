const CACHE = 'mesa-v7'
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icone-luminaria-v2-192.png']))) })
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET') return
  const u = new URL(r.url)
  if (u.hostname.endsWith('supabase.co') || u.hostname === 'www.googleapis.com' || u.hostname === 'accounts.google.com' || u.pathname === '/versao.json' || u.pathname.startsWith('/api/')) return
  if (u.origin === location.origin && /^\/(ler|conectar|mcp|oauth|\.well-known)\b/.test(u.pathname)) return // outras páginas e o conector: não são a Mesa e não podem ocupar a cópia dela
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put('/', c)); return res }).catch(() => caches.match('/')))
    return
  }
  e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => { if (res.ok && (u.origin === location.origin || u.hostname.includes('fonts.g'))) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)) } return res })))
})
