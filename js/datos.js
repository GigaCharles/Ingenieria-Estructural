// Carga del contenido (/contenido). Agregar contenido = agregar el archivo y su id en indice.json.
import { rutaSitio } from './motor.js';

async function json(ruta) {
  const r = await fetch(rutaSitio(ruta), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se encontró ${ruta}`);
  try { return await r.json(); } catch (e) { throw new Error(`${ruta} tiene un error de formato JSON: ${e.message}`); }
}
async function texto(ruta) {
  const r = await fetch(rutaSitio(ruta), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se encontró ${ruta}`);
  return r.text();
}

// ---------- encabezado de metadatos de los .md ----------
function escalar(s) {
  s = s.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s !== '' && !Number.isNaN(Number(s))) return Number(s);
  return s;
}
function flujo(s) {
  let i = 0;
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  function valor() {
    ws();
    const c = s[i];
    if (c === '{') {
      i++; const o = {};
      for (;;) {
        ws(); if (s[i] === '}') { i++; break; }
        let k = ''; while (i < s.length && s[i] !== ':') k += s[i++];
        i++; o[k.trim()] = valor(); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === '}') { i++; break; }
        if (i >= s.length) break;
      }
      return o;
    }
    if (c === '[') {
      i++; const a = [];
      for (;;) {
        ws(); if (s[i] === ']') { i++; break; }
        a.push(valor()); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === ']') { i++; break; }
        if (i >= s.length) break;
      }
      return a;
    }
    if (c === '"' || c === "'") { i++; let t = ''; while (i < s.length && s[i] !== c) t += s[i++]; i++; return t; }
    let t = ''; while (i < s.length && !/[,\]}]/.test(s[i])) t += s[i++];
    return escalar(t);
  }
  return valor();
}
export function leerEncabezado(txt) {
  const m = txt.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, cuerpo: txt };
  const meta = {};
  for (const linea of m[1].split('\n')) {
    const p = linea.indexOf(':');
    if (p < 0 || !linea.trim()) continue;
    const k = linea.slice(0, p).trim(), v = linea.slice(p + 1).trim();
    meta[k] = (v.startsWith('{') || v.startsWith('[')) ? flujo(v) : escalar(v);
  }
  return { meta, cuerpo: m[2] };
}

// Capítulos con nombre (p. ej. "losas") van después de los numerados.
const numCap = (t) => { const n = Number(t.meta.capitulo); return Number.isNaN(n) ? 1000 : n; };

// ---------- carga de todo ----------
export async function cargarTodo() {
  const errores = [];
  const seguro = async (promesa, ruta) => { try { return await promesa; } catch (e) { errores.push(e.message || `Error en ${ruta}`); return null; } };
  const indice = await json('contenido/indice.json');
  const config = (await seguro(json('contenido/config.json'), 'config.json')) || {};
  const lista = (clave) => indice[clave] || [];

  const [teoria, ejemplos, tareas, bancos, formulario, tablas, novedades] = await Promise.all([
    Promise.all(lista('teoria').map(id => seguro(texto(`contenido/teoria/${id}.md`).then(t => { const r = leerEncabezado(t); r.meta.id ||= id; return r; }), id))),
    Promise.all(lista('ejemplos').map(id => seguro(json(`contenido/ejemplos/${id}.json`), id))),
    Promise.all(lista('tareas').map(id => seguro(json(`contenido/tareas/${id}.json`), id))),
    Promise.all(lista('preguntas').map(id => seguro(json(`contenido/preguntas/${id}.json`).then(b => ({ ...b, id })), id))),
    Promise.all(lista('formulario').map(id => seguro(json(`contenido/formulario/${id}.json`), id))),
    Promise.all(lista('tablas').map(id => seguro(json(`contenido/tablas/${id}.json`), id))),
    seguro(texto('NOVEDADES.md'), 'NOVEDADES.md')
  ]);

  const preguntas = [];
  for (const b of bancos.filter(Boolean)) {
    for (const p of (Array.isArray(b) ? b : b.preguntas || [])) {
      if (!p.id || !p.tipo) { errores.push(`Pregunta sin id o tipo en ${b.id}.json`); continue; }
      preguntas.push(p);
    }
  }
  const ids = new Set();
  preguntas.forEach(p => { if (ids.has(p.id)) errores.push(`Id de pregunta repetido: ${p.id}`); ids.add(p.id); });

  return {
    indice, config, errores,
    teoria: teoria.filter(Boolean).sort((a, b) => (numCap(a) - numCap(b)) || ((a.meta.orden || 0) - (b.meta.orden || 0))),
    ejemplos: ejemplos.filter(Boolean),
    tareas: tareas.filter(Boolean),
    preguntas,
    formulario: formulario.filter(Boolean),
    tablas: tablas.filter(Boolean),
    novedades: novedades || ''
  };
}
