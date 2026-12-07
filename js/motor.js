// Utilidades comunes para cargar y usar los módulos de cálculo.
// Las usan la calculadora, la práctica guiada y las pruebas.

const base = new URL('../', import.meta.url); // raíz del sitio
const cacheModulos = new Map();
const cacheTablas = new Map();

export function rutaSitio(relativa) { return new URL(relativa, base).href; }

export async function cargarModulo(id) {
  if (!cacheModulos.has(id)) {
    cacheModulos.set(id, (async () => {
      const m = (await import(rutaSitio(`js/modulos/${id}.js`))).default;
      const t = {};
      for (const nombre of m.tablas || []) t[nombre] = await cargarTabla(nombre);
      return { modulo: m, tablas: t };
    })());
  }
  return cacheModulos.get(id);
}

export async function cargarTabla(nombre) {
  if (!cacheTablas.has(nombre)) {
    cacheTablas.set(nombre, fetch(rutaSitio(`contenido/tablas/${nombre}.json`)).then(r => {
      if (!r.ok) throw new Error(`No se pudo cargar la tabla ${nombre}`);
      return r.json();
    }));
  }
  return cacheTablas.get(nombre);
}

export function entradasPorDefecto(m) {
  const e = {};
  for (const s of m.situaciones || []) e[s.id] = s.defecto;
  e.objetivo = m.objetivos?.[0]?.id;
  for (const c of m.entradas || []) e[c.id] = c.defecto;
  return e;
}

export function completarEntradas(m, parciales) {
  return { ...entradasPorDefecto(m), ...(parciales || {}) };
}

export function campoVisible(m, campo, e) {
  return typeof m.visible === 'function' ? m.visible(campo, e) : true;
}

// Compara un valor calculado contra uno esperado escrito como texto ("0.70").
// ok: coincide al redondear a los decimales publicados; aprox: dentro de ±2 %; falla: más de 2 %.
export function comparar(calculado, esperadoTexto) {
  const esp = parseFloat(esperadoTexto);
  const dec = (String(esperadoTexto).split('.')[1] || '').length;
  const medio = 0.5 * Math.pow(10, -dec);
  const d = calculado - esp;
  const rel = esp !== 0 ? d / esp : d;
  let estado = 'falla';
  if (Math.abs(d) <= medio + 1e-9) estado = 'ok';
  else if (Math.abs(rel) <= 0.02) estado = 'aprox';
  return { estado, diferencia: d, relativa: rel };
}

// Tolerancia de la práctica guiada: ±2 % (o media unidad del último decimal si el valor es muy pequeño).
export function dentroDeTolerancia(respuesta, correcto, decimales = 3) {
  if (correcto === null || correcto === undefined || Number.isNaN(respuesta)) return false;
  if (Math.abs(correcto) < 1e-12) return Math.abs(respuesta) <= 0.5 * Math.pow(10, -decimales);
  return Math.abs(respuesta - correcto) / Math.abs(correcto) <= 0.02 || Math.abs(respuesta - correcto) <= 0.5 * Math.pow(10, -decimales);
}

export function leerRuta(obj, ruta) {
  return ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
