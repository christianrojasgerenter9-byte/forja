/* ============================================================
   FORJA — Service Worker
   Sube la VERSION cada vez que publiques cambios: eso invalida
   el caché viejo y todos reciben la app nueva en la siguiente carga.

   Regla de oro: aquí solo vive la cáscara (HTML, íconos, fuentes).
   Nada de Firestore ni de contenido PRO pasa por el caché.
   ============================================================ */

const VERSION = 'forja-v236'; const CACHE_SHELL = `${VERSION}-shell`;
const CACHE_EXTERNO = `${VERSION}-externo`;

const CASCARA = [
  './',
  './index.html',
  './forja-racha.js',
  './forja-coach.js',
  './forja-recetas.js', './forja-diario.js', './forja-rosa.js', './forja-box.js', './forja-programa5.js', './forja-convertidor.js', './forja-calent-anim.js', './forja-tema.css', './forja-aro.png', './forja-marco.png', './forja-boton.png', './forja-icono-caja.png', './forja-fondo.jpg', './forja-logros-invitar.js', './forja-yoga.js',
  './manifest.json',
  './forja-icono-192.png',
  './forja-icono-512.png',
  './forja-icono-maskable-512.png',
  './forja-emblema.png',
  './forja-favicon.png',
  './mq-f.webp',
  './mq-b.webp',
  './mq-f-pecho.webp',
  './mq-f-hombro.webp',
  './mq-f-brazo.webp',
  './mq-f-abs.webp',
  './mq-f-pierna.webp',
  './mq-b-hombro.webp',
  './mq-b-brazo.webp',
  './mq-b-espalda.webp',
  './mq-b-pierna.webp',
  './mq-f-pecho-on.webp',
  './mq-f-hombro-on.webp',
  './mq-f-brazo-on.webp',
  './mq-f-abs-on.webp',
  './mq-f-pierna-on.webp',
  './mq-b-hombro-on.webp',
  './mq-b-brazo-on.webp',
  './mq-b-espalda-on.webp',
  './mq-b-pierna-on.webp',
  './mq-mf.webp',
  './mq-mf-pecho.webp',
  './mq-mf-hombro.webp',
  './mq-mf-brazo.webp',
  './mq-mf-abs.webp',
  './mq-mf-pierna.webp',
  './mq-mb.webp',
  './mq-mb-hombro.webp',
  './mq-mb-brazo.webp',
  './mq-mb-espalda.webp',
  './mq-mb-pierna.webp'
];

// Librerias externas: no son datos del usuario, son codigo estatico.
// Guardarlas permite que la app abra completa sin conexion.
const EXTERNOS = [
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics-compat.js',
  'https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&display=swap'
];

// Solo los ENDPOINTS de datos quedan fuera del caché: sesión, cuentas y Firestore.
// Ojo: aquí no va 'firebase' a secas, porque eso también bloqueaba las
// librerías de gstatic y la app no abría sin conexión.
const SIEMPRE_EN_VIVO = [
  'firestore.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'firebaseremoteconfig.googleapis.com',
  'firebasestorage.googleapis.com',
  'identitytoolkit',
  'securetoken',
  'google-analytics.com',
  'googletagmanager.com'
];

/* ---------- Instalación ---------- */

self.addEventListener('install', evento => {
  evento.waitUntil((async () => {
    const shell = await caches.open(CACHE_SHELL);
    // Uno por uno: si un archivo falla, no se cae el precacheo completo.
    await Promise.all(CASCARA.map(u =>
      fetch(new Request(u, { cache: 'reload' }))
        .then(r => (r && r.ok) ? shell.put(u, r) : null)
        .catch(e => console.warn('FORJA SW: no se guardó', u, e))));

    const externo = await caches.open(CACHE_EXTERNO);
    await Promise.all(EXTERNOS.map(u =>
      fetch(u, { mode: 'cors' })
        .then(r => (r && r.ok) ? externo.put(u, r) : null)
        .catch(() => fetch(u, { mode: 'no-cors' })
          .then(r => externo.put(u, r)).catch(() => null))));

    await self.skipWaiting();
  })());
});

/* ---------- Activación: limpia versiones anteriores ---------- */

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys()
      .then(llaves => Promise.all(
        llaves.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* ---------- Estrategias ---------- */

function esEnVivo(url) {
  return SIEMPRE_EN_VIVO.some(d => url.includes(d));
}

// Navegación: red primero, caché como respaldo. Así los cambios llegan
// de inmediato y sin conexión sigue abriendo.
async function redPrimero(peticion) {
  const cache = await caches.open(CACHE_SHELL);
  try {
    // cache:'reload' salta la cache HTTP del navegador: siempre el archivo
    // real del servidor, nunca una copia vieja guardada por Chrome/Safari.
    const respuesta = await fetch(peticion.url, { cache: 'reload', credentials: 'same-origin' });
    if (respuesta && respuesta.ok) cache.put('./index.html', respuesta.clone());
    return respuesta;
  } catch (e) {
    return (await cache.match('./index.html')) ||
      (await cache.match('./')) ||
      new Response('Sin conexión y sin copia local.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
  }
}

// Estáticos: responde del caché al instante y actualiza por detrás.
async function cacheYActualiza(peticion, nombreCache) {
  const cache = await caches.open(nombreCache);
  const enCache = await cache.match(peticion);
  const enRed = fetch(peticion, { cache: 'no-cache' })
    .then(r => {
      if (r && (r.ok || r.type === 'opaque')) cache.put(peticion, r.clone());
      return r;
    })
    .catch(() => null);
  return enCache || (await enRed) || Response.error();
}

self.addEventListener('fetch', evento => {
  const { request } = evento;
  const url = request.url;

  if (request.method !== 'GET') return;          // POST/PUT van directo a la red
  if (esEnVivo(url)) return;                     // Firestore y auth, sin tocar
  // Videos: directo a la red. iPhone pide los videos por pedazos (Range)
  // y si el SW responde el archivo completo, el video se queda congelado.
  if (request.headers.has('range') || /\.(mp4|webm|mov)(\?|$)/i.test(url)) return;

  if (request.mode === 'navigate') {
    evento.respondWith(redPrimero(request));
    return;
  }

  const mismoOrigen = new URL(url).origin === self.location.origin;
  evento.respondWith(
    cacheYActualiza(request, mismoOrigen ? CACHE_SHELL : CACHE_EXTERNO)
  );
});

/* ---------- Mensajes desde la app ---------- */

self.addEventListener('message', evento => {
  if (evento.data === 'actualizar-ya') self.skipWaiting();
});

/* ---------- Recordatorio enviado por el servidor (push) ---------- */

self.addEventListener('push', evento => {
  let d = {};
  try { d = evento.data ? evento.data.json() : {}; } catch (e) { d = { cuerpo: evento.data ? evento.data.text() : '' }; }
  evento.waitUntil(self.registration.showNotification(d.titulo || 'FORJA', {
    body: d.cuerpo || 'Tu entrenamiento te espera 🔥',
    icon: 'forja-icono-192.png',
    badge: 'forja-icono-192.png',
    tag: d.etiqueta || 'forja-push',
    renotify: true,
    data: { url: d.url || './' }
  }));
});

/* ---------- Toque en un recordatorio: abre FORJA ---------- */

self.addEventListener('notificationclick', evento => {
  evento.notification.close();
  evento.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abiertas) {
      if (c.url.includes('/forja') || c.url.includes('index.html')) return c.focus();
    }
    return self.clients.openWindow('./');
  })());
});
