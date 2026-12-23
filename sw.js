// Zhen: guarda o site no aparelho para abrir rápido e funcionar sem internet.
// Os dados das contas (Supabase) nunca passam por aqui.
const VERSAO = "zhen-v1";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./apple-touch-icon.png"];
// guardados já na primeira visita, para abrir sem internet (se algum falhar, o resto continua)
const EXTRA = ["img/tenis.jpg", "img/beach.jpg", "img/padel.jpg", "img/padel-retrato.jpg", "img/pickle.jpg", "img/squash.jpg", "img/badminton.jpg",
  "img/pingpong.jpg", "img/pingpong-retrato.jpg", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(BASE).catch(() => {}).then(() => Promise.all(EXTRA.map((u) => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const guarda = (req, res) => { if (res && (res.ok || res.type === "opaque")) { const c = res.clone(); caches.open(VERSAO).then((x) => x.put(req, c)); } return res; };

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co")) return;              // dados e fotos: sempre direto
  const mesmo = url.origin === self.location.origin;
  // a página: tenta a internet primeiro (pega a versão nova), sem internet usa a guardada
  if (req.mode === "navigate" || (mesmo && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(req).then((r) => guarda(req, r)).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("./index.html"))));
    return;
  }
  // imagens e ícones do site: guardados no aparelho, não baixa de novo
  if (mesmo && /\.(jpg|jpeg|png|webp|webmanifest|js)$/.test(url.pathname) && !url.pathname.endsWith("/sw.js")) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((x) => guarda(req, x))));
    return;
  }
  // biblioteca do Supabase e fontes: usa a guardada e atualiza por trás
  if (/(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => { const net = fetch(req).then((x) => guarda(req, x)).catch(() => r); return r || net; }));
  }
});
