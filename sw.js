/* Web de la clase como app (14/12/2026): service worker.
 * - Al instalarse guarda lo básico (portada, scripts, iconos).
 * - Páginas, scripts y datos: primero la red (siempre lo último) y, sin conexión, la copia guardada.
 * - PDF, imágenes y fuentes: primero la copia guardada (no cambian).
 * - Nunca toca el Google Sheet (Apps Script) ni el acceso (Supabase): sin conexión, los resultados no se envían.
 * Los tests se guardan al abrirlos o todos de una vez con «Guardar los tests sin conexión» (Utilidades).
 */
const CACHE = "clase-web";
const NUCLEO = ["./", "index.html", "js/config.js", "js/clase.js", "js/navegacion.js", "js/fondo.js", "manifest.webmanifest",
  "css/portada.css", "js/portada.js", "js/portada-navidad.js", "js/portada-cuenta-atras.js",
  "icons/icono-192.png", "icons/icono-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(NUCLEO)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });

function guardar(req, res) {
  if (res && (res.ok || res.type === "opaque")) {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(req, copia));
  }
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  const fuentes = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== self.location.origin && !fuentes) return;
  if (fuentes || /\.(pdf|png|jpe?g|svg|woff2?)$/i.test(u.pathname)) {
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => guardar(req, r))));
    return;
  }
  e.respondWith(
    fetch(req).then(r => guardar(req, r)).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(c => c || (req.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
