// Funcionamiento sin internet.
// Archivos del sitio: primero la red (para ver siempre lo último) y, si no hay conexión, la copia guardada.
// Librerías externas (KaTeX, marked): primero la copia guardada.
const VERSION = 'estudio-ie-v6';
const BASE = [
  './', 'index.html', 'manifest.webmanifest', 'NOVEDADES.md', 'css/estilos.css',
  'js/app.js', 'js/datos.js', 'js/estado.js', 'js/repeticion.js', 'js/render.js', 'js/preguntas.js', 'js/calculadora.js',
  'js/vistas.js', 'js/edificio.js', 'js/dibujo.js', 'js/motor.js', 'js/unidades.js', 'js/iconos.js', 'js/modulos/apoyo-marco.js',
  'contenido/indice.json', 'contenido/config.json',
  'iconos/icono.svg', 'iconos/icono-192.png', 'iconos/icono-512.png'
];
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(BASE).catch(() => {});
    await Promise.all(CDN.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    try {
      const ind = await (await fetch('contenido/indice.json')).json();
      const extra = [
        ...(ind.teoria || []).map(i => `contenido/teoria/${i}.md`),
        ...(ind.ejemplos || []).map(i => `contenido/ejemplos/${i}.json`),
        ...(ind.tareas || []).map(i => `contenido/tareas/${i}.json`),
        ...(ind.preguntas || []).map(i => `contenido/preguntas/${i}.json`),
        ...(ind.formulario || []).map(i => `contenido/formulario/${i}.json`),
        ...(ind.tablas || []).map(i => `contenido/tablas/${i}.json`),
        ...(ind.modulos || []).map(i => `js/modulos/${i}.js`)
      ];
      await Promise.all(extra.map(u => c.add(u).catch(() => {})));
    } catch (e) { /* sin índice */ }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    ev.respondWith((async () => {
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok) { const c = await caches.open(VERSION); c.put(req, r.clone()); }
        return r;
      } catch (e) {
        const g = await caches.match(req, { ignoreSearch: true });
        if (g) return g;
        if (req.mode === 'navigate') return caches.match('index.html');
        throw e;
      }
    })());
  } else if (CDN.some(u => req.url.startsWith(u.split('/ajax/')[0]))) {
    ev.respondWith((async () => {
      const g = await caches.match(req);
      if (g) return g;
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(VERSION); c.put(req, r.clone()); }
      return r;
    })());
  }
});
