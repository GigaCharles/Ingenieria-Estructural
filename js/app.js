// Arranque: menú, filtros globales, tema y navegación por #/ruta.
import { cargarTodo } from './datos.js';
import { ajuste } from './estado.js';
import { iconos } from './iconos.js';
import { destruirGraficos, esc } from './render.js';
import * as V from './vistas.js';

const secciones = [
  { ruta: '#/', nombre: 'Inicio', icono: 'inicio', movil: true },
  { ruta: '#/teoria', nombre: 'Teoría', icono: 'teoria', movil: true },
  { ruta: '#/ejemplos', nombre: 'Ejemplos', icono: 'ejemplos' },
  { ruta: '#/tareas', nombre: 'Tareas', icono: 'tareas' },
  { ruta: '#/practica', nombre: 'Práctica', icono: 'practica', movil: true },
  { ruta: '#/calculadora', nombre: 'Calculadora', icono: 'calculadora', movil: true },
  { ruta: '#/formulario', nombre: 'Formulario y tablas', icono: 'formulario' },
  { ruta: '#/guias', nombre: 'Guías SAP2000 y PRISM', icono: 'guias' },
  { separador: true },
  { ruta: '#/progreso', nombre: 'Mi progreso', icono: 'progreso' },
  // Se muestra solo cuando contenido/config.json tiene "enlaceReporte".
  { ruta: '#/reportar', nombre: 'Reportar error', icono: 'error', siConfig: 'enlaceReporte' }
];
const visibles = () => secciones.filter(s => !s.siConfig || (D && D.config[s.siConfig]));

const rutas = [
  [/^\/$/, V.inicio], [/^\/hoy$/, V.hoy],
  [/^\/teoria$/, V.teoria], [/^\/tema\/([\w-]+)$/, V.tema, ['id']],
  [/^\/ejemplos$/, V.ejemplos], [/^\/ejemplo\/([\w-]+)$/, V.ejemplo, ['id']],
  [/^\/tareas$/, V.tareas], [/^\/tarea\/([\w-]+)$/, V.tarea, ['id']],
  [/^\/practica$/, V.practica], [/^\/practica\/tema\/([\w-]+)$/, V.practicaTema, ['id']],
  [/^\/practica\/repaso$/, V.repaso], [/^\/practica\/tarjetas$/, V.tarjetas], [/^\/practica\/simulacro$/, V.simulacro],
  [/^\/practica\/ejercicios$/, V.ejercicios], [/^\/practica\/ejercicio$/, V.ejercicio],
  [/^\/calculadora$/, V.calculadoras], [/^\/calculadora\/([\w-]+)$/, V.calculadoraModulo, ['id']], [/^\/edificio$/, V.edificio],
  [/^\/formulario$/, V.formulario], [/^\/guias$/, V.guias], [/^\/progreso$/, V.progreso], [/^\/reportar$/, V.reportar]
];

let D = null;
const vista = document.getElementById('vista');

function seccionActiva(ruta) {
  const r = ruta.split('?')[0];
  if (r === '#/' || r === '' || r === '#/hoy') return '#/';
  if (r.startsWith('#/tema')) return '#/teoria';
  if (r.startsWith('#/ejemplo')) return '#/ejemplos';
  if (r.startsWith('#/tarea')) return '#/tareas';
  if (r.startsWith('#/edificio')) return '#/calculadora';
  const s = secciones.find(x => x.ruta && x.ruta !== '#/' && r.startsWith(x.ruta));
  return s ? s.ruta : '';
}

function dibujarMenus() {
  const activa = seccionActiva(location.hash || '#/');
  document.getElementById('lateral').innerHTML = visibles().map(s => s.separador ? '<hr>' : `<a href="${s.ruta}" class="${s.ruta === activa ? 'activo' : ''}">${iconos[s.icono]}<span>${esc(s.nombre)}</span></a>`).join('');
  const movil = secciones.filter(s => s.movil);
  const enMas = !movil.some(s => s.ruta === activa);
  document.getElementById('menu-movil').innerHTML = movil.map(s => `<a href="${s.ruta}" class="${s.ruta === activa ? 'activo' : ''}">${iconos[s.icono]}<span>${esc(s.nombre)}</span></a>`).join('') +
    `<button class="${enMas ? 'activo' : ''}" id="boton-mas" aria-haspopup="dialog">${iconos.mas}<span>Más</span></button>`;
  document.getElementById('boton-mas').addEventListener('click', abrirMas);
}

function abrirMas() {
  const h = document.createElement('div');
  h.className = 'hoja';
  h.setAttribute('role', 'dialog');
  h.setAttribute('aria-label', 'Más secciones');
  h.innerHTML = `<div class="hoja-panel">${visibles().filter(s => !s.movil && !s.separador).map(s => `<a href="${s.ruta}">${iconos[s.icono]}<span>${esc(s.nombre)}</span></a>`).join('')}</div>`;
  h.addEventListener('click', (ev) => { if (ev.target === h || ev.target.closest('a')) h.remove(); });
  document.body.append(h);
}

function cerrarMas() {
  document.querySelectorAll('.hoja').forEach(h => h.remove());
}
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarMas(); });

function dibujarControles() {
  document.querySelectorAll('#filtro-parcial button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.parcial === String(ajuste('parcial')))));
  document.querySelectorAll('#selector-unidades button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.unidades === ajuste('unidades'))));
  const t = ajuste('tema');
  const b = document.getElementById('boton-tema');
  b.innerHTML = t === 'dark' ? iconos.luna : t === 'light' ? iconos.sol : iconos.auto;
  b.title = t === 'dark' ? 'Modo oscuro (cambiar a automático)' : t === 'light' ? 'Modo claro (cambiar a oscuro)' : 'Modo automático (cambiar a claro)';
  if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}

function parametros(hash) {
  const [ruta, qs] = hash.replace(/^#/, '').split('?');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  return { ruta: ruta || '/', q };
}

async function navegar() {
  if (!D) return;
  cerrarMas();
  destruirGraficos();
  V.detenerReloj();
  const { ruta, q } = parametros(location.hash || '#/');
  dibujarMenus();
  for (const [re, fn, nombres] of rutas) {
    const m = ruta.match(re);
    if (!m) continue;
    const p = { ...q };
    (nombres || []).forEach((n, i) => { p[n] = decodeURIComponent(m[i + 1]); });
    vista.innerHTML = '';
    try { await fn(vista, D, p); }
    catch (e) { console.error(e); vista.innerHTML = `<div class="mensaje error">Ocurrió un error al mostrar esta página: ${esc(e.message)}</div>`; }
    if (!location.hash.includes('ejercicio')) window.scrollTo({ top: 0 });
    vista.focus({ preventScroll: true });
    return;
  }
  vista.innerHTML = '<div class="tarjeta vacio">Página no encontrada. <a href="#/">Ir al inicio</a></div>';
}

async function arrancar() {
  dibujarControles();
  document.querySelectorAll('#filtro-parcial button').forEach(b => b.addEventListener('click', () => { ajuste('parcial', b.dataset.parcial); dibujarControles(); navegar(); }));
  document.querySelectorAll('#selector-unidades button').forEach(b => b.addEventListener('click', () => { ajuste('unidades', b.dataset.unidades); dibujarControles(); navegar(); }));
  document.getElementById('boton-tema').addEventListener('click', () => {
    const sig = { auto: 'light', light: 'dark', dark: 'auto' }[ajuste('tema')] || 'auto';
    ajuste('tema', sig); dibujarControles(); navegar();
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (ajuste('tema') === 'auto') navegar(); });
  try { D = await cargarTodo(); }
  catch (e) { vista.innerHTML = `<div class="mensaje error">No se pudo cargar el contenido (${esc(e.message)}). Abra el sitio con un servidor local, no haciendo doble clic en index.html.</div>`; return; }
  window.addEventListener('hashchange', navegar);
  navegar();
}

arrancar();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
