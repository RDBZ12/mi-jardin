importScripts("https://progressier.app/WznGzDvhK5atv9Ma91Ov/sw.js");

const CACHE_NAME = 'mi-jardin-shell-v10';
const APP_ROOT = new URL('./', self.registration.scope);
const SHELL_FILES = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'models/plantas/labels.json']
  .map((ruta) => new URL(ruta, APP_ROOT).href);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(APP_ROOT.href, { cache: 'reload' });
    if (!response.ok) throw new Error('No se pudo precachear Mi Jardín.');
    const html = await response.clone().text();
    await cache.put(APP_ROOT.href, response);

    // Vite genera rutas relativas para que funcione en GitHub Pages y Capacitor.
    const recursos = [...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css))"/g)]
      .map((match) => new URL(match[1], APP_ROOT).href)
      .filter((ruta) => new URL(ruta).origin === self.location.origin);
    await cache.addAll([...SHELL_FILES, ...recursos]);

    const recursosCss = await Promise.all(recursos
      .filter((ruta) => ruta.endsWith('.css'))
      .map(async (ruta) => {
        const css = await cache.match(ruta);
        if (!css) return [];
        const texto = await css.text();
        return [...texto.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
          .map((match) => new URL(match[1], ruta))
          .filter((url) => url.origin === self.location.origin && url.pathname.startsWith(APP_ROOT.pathname))
          .map((url) => url.href);
      }));
    await cache.addAll(recursosCss.flat());
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres
      .filter((nombre) => nombre.startsWith('mi-jardin-shell-') && nombre !== CACHE_NAME)
      .map((nombre) => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const appPath = APP_ROOT.pathname;
  const esApi = /\/(?:rest|auth|storage)\/v1\//.test(url.pathname);

  // Network First para documentos HTML y lecturas de API.
  if (request.mode === 'navigate' || esApi) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(new Request(request, { cache: 'no-store' }));
        if (response.ok || response.type === 'opaque') {
          await cache.put(request.mode === 'navigate' ? APP_ROOT.href : request, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(request.mode === 'navigate' ? APP_ROOT.href : request))
          || (request.mode === 'navigate' ? await cache.match(new URL('index.html', APP_ROOT).href) : null)
          || Response.error();
      }
    })());
    return;
  }

  // Cache First para bundles, imágenes, fuentes y manifest dentro del scope actual.
  const esEstatico = url.origin === self.location.origin
    && url.pathname.startsWith(appPath)
    && (/\/assets\//.test(url.pathname) || /\/icons\//.test(url.pathname) || /\/models\/plantas\//.test(url.pathname) || url.pathname.endsWith('/manifest.webmanifest'));
  if (!esEstatico) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const guardado = await cache.match(request);
    if (guardado) return guardado;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});

self.addEventListener('push', (event) => {
  let payload = {};
  let textoPlano = '';
  if (event.data) {
    const texto = event.data.text();
    try {
      const datos = JSON.parse(texto);
      if (datos && typeof datos === 'object' && !Array.isArray(datos)) payload = datos;
      else textoPlano = texto;
    } catch {
      textoPlano = texto;
    }
  }

  const title = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title
    : 'Mi Jardín';
  const body = typeof payload.body === 'string' && payload.body.trim()
    ? payload.body
    : textoPlano;
  const url = typeof payload.url === 'string' ? payload.url : '';
  const destino = (() => {
    try {
      const candidato = new URL(url || APP_ROOT.href, APP_ROOT);
      return candidato.origin === self.location.origin
        && candidato.pathname.startsWith(APP_ROOT.pathname)
        ? candidato.href
        : APP_ROOT.href;
    } catch {
      return APP_ROOT.href;
    }
  })();

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    data: { url: destino },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = event.notification.data?.url || APP_ROOT.href;
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const ventana of ventanas) {
      if (ventana.url.startsWith(APP_ROOT.href) && 'focus' in ventana) {
        if (ventana.url !== destino && 'navigate' in ventana) await ventana.navigate(destino);
        await ventana.focus();
        return;
      }
    }
    await self.clients.openWindow(destino);
  })());
});
