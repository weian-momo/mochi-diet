// 📴 麻糬減脂小日記：讓 App 沒網路也能打開
// 頁面本身：先拿最新版（4 秒拿不到就用存著的）；圖表、圖示程式庫、字型：用存著的
const CACHE = 'mochi-v2';
const CORE = ['./', './index.html', './icon.png', './lib/chart.umd.min.js', './lib/lucide.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE);
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (same && (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/'))) {
    // 頁面：網路優先 → 存一份新的；沒網路或太慢 → 用存著的
    e.respondWith(timeout(fetch(req), 4000).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com/.test(url.host) || (same && /\/(lib\/.*\.(js|mjs|wasm|task)|icon\.png)$/.test(url.pathname))) {
    // 程式庫和字型：有存就直接用，沒有就抓一次存起來
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});
