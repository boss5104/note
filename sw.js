/* Lumi Note — service worker
   - หน้าแอพ (index.html): ดึงจากเน็ตก่อนเสมอ (ได้เวอร์ชันล่าสุด) ถ้าช้า/ออฟไลน์ใช้สำเนาในเครื่อง → เปิดได้แม้ไม่มีเน็ต
   - ไอคอน / ฟอนต์ / ไลบรารีนำเข้าเอกสาร: ใช้สำเนาในเครื่อง (เร็ว) แล้วอัปเดตเบื้องหลัง
   - ไม่ยุ่งกับการซิงค์ Google Sheets (script.google.com) และการเช็กเวอร์ชัน
   - 2.11 สรุปเนื้อหาออฟไลน์: ไลบรารี/เครื่องสแกน OCR/ชุดภาษาไทย-อังกฤษ เก็บถาวรใน 'study-offline-v1'
     (แคชเดียวกับที่หน้าแอพใช้ผ่าน Cache API) — ใช้สำเนาในเครื่องก่อนเสมอ ไม่ลบเมื่ออัปเดตเวอร์ชัน */
const VERSION = '2.24.0';
const SHELL = 'lumi-shell-' + VERSION, ASSETS = 'lumi-assets-v1', STUDY = 'study-offline-v1';
const CORE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/favicon-64.png', 'icons/mascot.webp'];
const NAV_TIMEOUT = 1500, UPD_TIMEOUT = 12000;      // เปิดปกติรอเน็ตไม่เกิน 1.5 วิ • กำลังอัปเดตเวอร์ชัน (?v=…) รอไฟล์ใหม่ให้ครบ

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lumi-shell-') && k !== SHELL) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

const CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;
/* tesseract.min.js • worker.min.js • tesseract-core(-simd)-lstm.wasm.js • tha/eng.traineddata.gz • html2pdf • pdf.js • mammoth • jszip • xlsx • jspdf */
const STUDY_LIB = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/(tesseract\.js|tesseract\.js-core|@tesseract\.js-data\/[a-z_]+|html2pdf\.js)@|cdnjs\.cloudflare\.com\/ajax\/libs\/(pdf\.js|mammoth|jszip|xlsx|jspdf)\/)/;

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === self.location.origin;
  if (req.mode === 'navigate' && same) return e.respondWith(page(e));
  if (same && /\.(png|webp|svg|ico|webmanifest)$/.test(url.pathname)) return e.respondWith(swr(req, SHELL));
  if (STUDY_LIB.test(req.url)) return e.respondWith(study(req));
  if (CDN.test(req.url)) return e.respondWith(swr(req, ASSETS, true));
});

/* ไฟล์ชุดออฟไลน์: ในเครื่องก่อน (ชื่อไฟล์มีเวอร์ชัน ไม่เปลี่ยน) → ไม่มีค่อยดึงแบบ CORS แล้วเก็บถาวร
   (ไม่ส่งสำเนาแบบ opaque ให้ fetch() ของหน้าแอพ เพราะอ่านไบต์ไม่ได้) */
async function study(req) {
  const cache = await caches.open(STUDY), hit = await cache.match(req.url);
  if (hit) return hit;
  const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
  if (r && r.ok) cache.put(req.url, r.clone()).catch(() => {});
  return r;
}

/* หน้าแอพ: เน็ตก่อน (หมดเวลา → สำเนาในเครื่อง แล้วเก็บไฟล์ใหม่ไว้ใช้ครั้งหน้า) • เซิร์ฟเวอร์ตอบผิดพลาดก็ใช้สำเนาในเครื่อง */
async function page(e) {
  const cache = await caches.open(SHELL);
  const net = (async () => {
    const r = (await e.preloadResponse) || await fetch(e.request);
    if (r && r.ok && r.type === 'basic') cache.put('./', r.clone()).catch(() => {});
    return r;
  })();
  e.waitUntil(net.then(() => {}, () => {}));
  const cached = () => cache.match('./', { ignoreSearch: true }), wait = /[?&]v=/.test(e.request.url) ? UPD_TIMEOUT : NAV_TIMEOUT;
  try {
    const r = await Promise.race([net, new Promise((_, bad) => setTimeout(async () => (await cached()) ? bad(new Error('slow')) : null, wait))]);
    return r.status >= 400 ? (await cached()) || r : r;
  } catch (err) {
    const c = await cached(); if (c) return c;
    return net;
  }
}

/* ไฟล์ประกอบ: สำเนาในเครื่องก่อน แล้วอัปเดตเบื้องหลัง (ไฟล์ฟอนต์/ไลบรารีมีเวอร์ชันในชื่อ ไม่เปลี่ยน) */
async function swr(req, name, immutable) {
  const cache = await caches.open(name), hit = await cache.match(req);
  if (hit && immutable && !/fonts\.googleapis\.com/.test(req.url)) return hit;
  const fresh = fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { cache.put(req, r.clone()).then(() => trim(cache)).catch(() => {}); }
    return r;
  });
  if (hit) { fresh.catch(() => {}); return hit; }
  return fresh;
}
let trimming = false;
async function trim(cache) {
  if (trimming) return; trimming = true;
  try { const keys = await cache.keys(); for (let i = 0; i < keys.length - 250; i++) await cache.delete(keys[i]); } finally { trimming = false; }
}
