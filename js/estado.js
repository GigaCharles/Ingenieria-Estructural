// Progreso y ajustes de cada usuario, guardados en su navegador (localStorage).
const CLAVE = 'ie-estudio-v1';

function inicial() {
  return {
    version: 1,
    ajustes: { parcial: 'todos', unidades: 'SI', tema: 'auto' },
    preguntas: {},     // id -> { caja, proxima, aciertos, fallos, ultima }
    ejercicios: {},    // modulo -> { intentos, pasosBien, pasosTotal, ultima }
    vistos: {},        // id de tema/ejemplo/tarea -> fecha
    simulacros: [],    // { fecha, puntaje, total, segundos }
    dias: []           // fechas con práctica
  };
}

let estado = cargar();

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return inicial();
    const e = JSON.parse(crudo);
    const base = inicial();
    return { ...base, ...e, ajustes: { ...base.ajustes, ...(e.ajustes || {}) } };
  } catch (e) { return inicial(); }
}

export function obtener() { return estado; }

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* almacenamiento no disponible */ }
}

export function ajuste(clave, valor) {
  if (valor === undefined) return estado.ajustes[clave];
  estado.ajustes[clave] = valor; guardar();
}

export function marcarVisto(id) { estado.vistos[id] = hoy(); guardar(); }

export function registrarDia() {
  const d = hoy();
  if (!estado.dias.includes(d)) { estado.dias.push(d); estado.dias = estado.dias.slice(-120); guardar(); }
}

export function racha() {
  const dias = new Set(estado.dias);
  let n = 0, d = new Date();
  if (!dias.has(fecha(d))) d.setDate(d.getDate() - 1);
  while (dias.has(fecha(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function registrarEjercicio(modulo, bien, total) {
  const r = estado.ejercicios[modulo] ||= { intentos: 0, pasosBien: 0, pasosTotal: 0, ultima: null };
  r.intentos++; r.pasosBien += bien; r.pasosTotal += total; r.ultima = hoy();
  registrarDia(); guardar();
}

export function registrarSimulacro(puntaje, total, segundos) {
  estado.simulacros.push({ fecha: hoy(), puntaje, total, segundos });
  estado.simulacros = estado.simulacros.slice(-50);
  registrarDia(); guardar();
}

// ---------- fechas locales ----------
export function fecha(d) {
  const z = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function hoy() { return fecha(new Date()); }
export function sumarDias(f, n) { const [a, m, d] = f.split('-').map(Number); const x = new Date(a, m - 1, d); x.setDate(x.getDate() + n); return fecha(x); }

// ---------- exportar / importar ----------
export function exportar() {
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `progreso-estudio-ie-${hoy()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importar(archivo) {
  const txt = await archivo.text();
  let e;
  try { e = JSON.parse(txt); } catch { throw new Error('El archivo no es un progreso válido.'); }
  if (!e || typeof e !== 'object' || !e.preguntas || !e.ajustes) throw new Error('El archivo no es un progreso de Estudio IE.');
  const base = inicial();
  estado = { ...base, ...e, ajustes: { ...base.ajustes, ...e.ajustes } };
  guardar();
}

export function reiniciar() { const aj = estado.ajustes; estado = inicial(); estado.ajustes = aj; guardar(); }
