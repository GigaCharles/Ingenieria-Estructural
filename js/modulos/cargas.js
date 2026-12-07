import { figura, bloqueCargas, barras } from '../dibujo.js';
// Módulo 1: Cargas y combinaciones (NEC-2015, ASCE 7 y CEC 2001).
// Fuente: CAPÍTULO 2 IE - 2025.pdf, pp. 8-10, ec. (2.1)-(2.19); NEC-SE-CG 3.4.3 y Tabla 9; CAPITULO 1 - IE 2024.pdf, p. 10.
// La lista de ocupaciones se lee de /contenido/tablas/nec-se-cg.json (Tabla 9), así se amplía sin tocar el código.

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const kN_T = 1 / 9.80665;

let tabla9 = {};
try {
  const r = await fetch(new URL('../../contenido/tablas/nec-se-cg.json', import.meta.url));
  const j = await r.json();
  tabla9 = j.tablas.find(t => t.id === 'cargas-vivas')?.filas || {};
} catch { tabla9 = {}; }
const ocupaciones = Object.keys(tabla9);

// Lista de combinaciones: cada una devuelve los factores { D, L, Lr, S, R, W, E } y su expresión.
function combinaciones(e, fL) {
  const D = Number(e.D), L = Number(e.L), Lr = Number(e.Lr), S = Number(e.S), R = Number(e.R);
  const maxLSR = Math.max(Lr, S, R);
  const fuente = (v) => (v === Lr ? 'L_r' : v === S ? 'S' : 'R');
  if (e.norma === 'asce') {
    const SDS = Number(e.SDS), rho = Number(e.rho), fL5 = fL; // fL: 0.5 o 1.0
    const lsr22 = Math.max(0.5 * Lr, 0.3 * S, 0.5 * R);
    return [
      { id: '2.1', expr: '1.4D', partes: [[1.4, 'D', D]] },
      { id: '2.2', expr: '1.2D + 1.6L + (0.5L_r\\ \\text{ó}\\ 0.3S\\ \\text{ó}\\ 0.5R)', partes: [[1.2, 'D', D], [1.6, 'L', L], [1, '(0.5L_r|0.3S|0.5R)', lsr22]] },
      { id: '2.3', expr: '1.2D + (1.6L_r\\ \\text{ó}\\ S\\ \\text{ó}\\ 1.6R) + (0.5L\\ \\text{ó}\\ 0.5W)', partes: [[1.2, 'D', D], [1, '(1.6L_r|S|1.6R)', Math.max(1.6 * Lr, S, 1.6 * R)], [1, 'máx(0.5L, 0.5W)', null]], especial: 'c3asce' },
      { id: '2.4', expr: `1.2D + 1.0W + ${fL5}L + (0.5L_r\\ \\text{ó}\\ 0.3S\\ \\text{ó}\\ 0.5R)`, partes: [[1.2, 'D', D], [1, 'W', 'W'], [fL5, 'L', L], [1, '(0.5L_r|0.3S|0.5R)', lsr22]] },
      { id: '2.5d', expr: `(1.2 + 0.2S_{DS})D + \\rho Q_E + ${fL5}L + 0.15S`, partes: [[1.2 + 0.2 * SDS, 'D', D], [rho, 'E', 'E'], [fL5, 'L', L], [0.15, 'S', S]] },
      { id: '2.6', expr: '0.9D + 1.0W', partes: [[0.9, 'D', D], [1, 'W', 'W']] },
      { id: '2.7a', expr: '(0.9 - 0.2S_{DS})D + \\rho Q_E', partes: [[0.9 - 0.2 * SDS, 'D', D], [rho, 'E', 'E']] }
    ];
  }
  if (e.norma === 'cec') {
    return [
      { id: '2.8', expr: '1.4D + 1.7L', partes: [[1.4, 'D', D], [1.7, 'L', L]] },
      { id: '2.9', expr: '0.75(1.4D + 1.7L + 1.7W)', partes: [[1.05, 'D', D], [1.275, 'L', L], [1.275, 'W', 'W']] },
      { id: '2.10', expr: '0.9D + 1.3W', partes: [[0.9, 'D', D], [1.3, 'W', 'W']] },
      { id: '2.9a', expr: '0.75(1.4D + 1.7L + 1.87E)', partes: [[1.05, 'D', D], [1.275, 'L', L], [1.4025, 'E', 'E']] },
      { id: '2.10a', expr: '0.9D + 1.43E', partes: [[0.9, 'D', D], [1.43, 'E', 'E']] }
    ];
  }
  const f = fL;
  return [
    { id: '1', ec: '2.13', expr: '1.4D', partes: [[1.4, 'D', D]] },
    { id: '2', ec: '2.14', expr: '1.2D + 1.6L + 0.5\\,\\text{máx}[L_r; S; R]', partes: [[1.2, 'D', D], [1.6, 'L', L], [0.5, fuente(maxLSR), maxLSR]] },
    { id: '3', ec: '2.15', expr: `1.2D + 1.6\\,\\text{máx}[L_r; S; R] + \\text{máx}[${f === 1 ? '' : f}L; 0.5W]`, partes: [[1.2, 'D', D], [1.6, fuente(maxLSR), maxLSR], [1, `máx(${f}L, 0.5W)`, null]], especial: 'c3nec' },
    { id: '4', ec: '2.16', expr: `1.2D + 1.0W + ${f === 1 ? '' : f}L + 0.5\\,\\text{máx}[L_r; S; R]`, partes: [[1.2, 'D', D], [1, 'W', 'W'], [f, 'L', L], [0.5, fuente(maxLSR), maxLSR]] },
    { id: '5', ec: '2.17', expr: `1.2D + 1.0E + ${f === 1 ? '' : f}L + 0.2S`, partes: [[1.2, 'D', D], [1, 'E', 'E'], [f, 'L', L], [0.2, 'S', S]] },
    { id: '6', ec: '2.18', expr: '0.9D + 1.0W', partes: [[0.9, 'D', D], [1, 'W', 'W']] },
    { id: '7', ec: '2.19', expr: '0.9D + 1.0E', partes: [[0.9, 'D', D], [1, 'E', 'E']] }
  ];
}

function evaluar(e) {
  const LoT = e.ocupacion === 'manual' || !tabla9[e.ocupacion] ? Number(e.Lo) : tabla9[e.ocupacion][0] * kN_T;
  const LokN = LoT / kN_T;
  const usarL = e.usarLo === 'si';
  const ee = { ...e, L: usarL ? LoT : Number(e.L) };
  const reunion = e.reunion === 'si';
  let fL = 1, motivoL = '';
  if (e.norma === 'nec') {
    const permite = LokN <= 4.8 + 1e-9 && !reunion;
    fL = permite && e.factorL !== '1' ? 0.5 : 1;
    motivoL = permite ? (fL === 0.5 ? `Lo = ${n(LokN, 2)} kN/m² ≤ 4.8 kN/m²: el factor de L en las combinaciones 3, 4 y 5 puede ser 0.5 (NEC-SE-CG 3.4.3 b).` : 'Se usa el factor 1.0 para L en las combinaciones 3, 4 y 5 (opción elegida).') : 'Lo > 4.8 kN/m² o lugar de reunión pública / estacionamiento: el factor de L es 1.0.';
  } else if (e.norma === 'asce') {
    const completo = LokN >= 4.79 - 1e-9 || reunion;
    fL = completo ? 1 : 0.5;
    motivoL = completo ? 'L ≥ 100 lb/pie² (≈ 0.5 T/m²) o garaje / reunión pública: 0.5L se reemplaza por L (Cap. 2, excepción 1).' : 'Se usa 0.5L en las combinaciones (2.3), (2.4) y (2.5).';
  }
  const W = Number(e.W), E = Number(e.E);
  const lista = combinaciones(ee, fL).map(c => {
    const valor = (sW, sE) => c.partes.reduce((s, [k, nom, v]) => {
      if (v === 'W') return s + k * sW * W;
      if (v === 'E') return s + k * sE * E;
      if (v === null) {
        const a = c.especial === 'c3nec' ? Math.max(fL * ee.L, 0.5 * Math.abs(W)) : Math.max(0.5 * ee.L, 0.5 * Math.abs(W));
        return s + a;
      }
      return s + k * v;
    }, 0);
    const tieneW = c.partes.some(p => p[2] === 'W'), tieneE = c.partes.some(p => p[2] === 'E');
    const vals = [];
    for (const sW of tieneW ? [1, -1] : [1]) for (const sE of tieneE ? [1, -1] : [1]) vals.push(valor(sW, sE));
    return { ...c, max: Math.max(...vals), min: Math.min(...vals), tieneW, tieneE };
  });
  const gob = lista.reduce((a, b) => (b.max > a.max ? b : a));
  const gobMin = lista.reduce((a, b) => (b.min < a.min ? b : a));
  return { LoT, LokN, L: ee.L, fL, motivoL, lista, gob, gobMin, ee };
}

function sustitucion(c, ee) {
  const val = { D: ee.D, L: ee.L, Lr: ee.Lr, S: ee.S, R: ee.R };
  return c.partes.map(([k, nom, v]) => {
    if (v === 'W') return `${r4(k)}(\\pm ${r4(ee.W)})`;
    if (v === 'E') return `${r4(k)}(\\pm ${r4(ee.E)})`;
    if (v === null) return `\\text{${nom}}`;
    if (nom.startsWith('(')) return r4(v);
    return `${r4(k)}(${r4(v)})`;
  }).join(' + ').replace(/\+ -/g, '- ') + (val ? '' : '');
}

const normaTxt = { nec: 'NEC-SE-CG 3.4.3', asce: 'ASCE 7 sección 2.3 (Cap. 2)', cec: 'CEC 2001 (Cap. 2)' };

const modulo = {
  id: 'cargas',
  nombre: 'Cargas y combinaciones',
  tema: 'cap2-cargas-combinaciones',
  parcial: 1,
  normas: ['NEC-SE-CG 3.4.3 y Tabla 9', 'ASCE 7 2.3', 'CEC 2001'],
  fuente: 'CAPÍTULO 2 IE - 2025.pdf, pp. 8-10; NEC-SE-CG (2015), pp. 19 y 25-28',
  tablas: ['nec-se-cg'],

  situaciones: [
    { id: 'norma', etiqueta: 'Norma', defecto: 'nec', opciones: [{ valor: 'nec', texto: 'NEC-2015' }, { valor: 'asce', texto: 'ASCE 7' }, { valor: 'cec', texto: 'CEC 2001 (Ej. 2.1)' }] },
    { id: 'usarLo', etiqueta: 'Carga viva L', defecto: 'si', opciones: [{ valor: 'si', texto: 'Tomarla de la ocupación (Tabla 9)' }, { valor: 'no', texto: 'Escribir el efecto de L' }] }
  ],
  objetivos: [{ id: 'combinaciones', texto: 'Todas las combinaciones y la que gobierna' }],

  entradas: [
    { id: 'ocupacion', etiqueta: 'Ocupación o uso', tipo: 'opcion', defecto: ocupaciones.includes('Edificios de oficinas · oficinas') ? 'Edificios de oficinas · oficinas' : 'manual', norma: 'NEC-SE-CG Tabla 9',
      opciones: [...ocupaciones.map(o => ({ valor: o, texto: `${o} (${n(tabla9[o][0], 2)} kN/m²)` })), { valor: 'manual', texto: 'Otra: escribir Lo' }] },
    { id: 'Lo', etiqueta: 'Carga viva Lo', simbolo: 'L_o', tipo: 'numero', defecto: 0.25, min: 0, max: 3, unidad: 'T/m²', soloManual: true },
    { id: 'reunion', etiqueta: '¿Es estacionamiento o lugar de reunión pública?', tipo: 'opcion', defecto: 'no', opciones: [{ valor: 'no', texto: 'No' }, { valor: 'si', texto: 'Sí' }] },
    { id: 'D', etiqueta: 'Carga muerta (D)', simbolo: 'D', tipo: 'numero', defecto: 0.63, min: -1e6, max: 1e6, unidad: 'T/m²', ayuda: 'Puede ser carga, momento o fuerza: use la misma unidad en todas.' },
    { id: 'L', etiqueta: 'Carga viva (L)', simbolo: 'L', tipo: 'numero', defecto: 0.25, min: -1e6, max: 1e6, unidad: 'T/m²', soloEscribirL: true },
    { id: 'Lr', etiqueta: 'Carga viva de cubierta (Lr)', simbolo: 'L_r', tipo: 'numero', defecto: 0, min: -1e6, max: 1e6, unidad: 'T/m²' },
    { id: 'S', etiqueta: 'Granizo (S)', simbolo: 'S', tipo: 'numero', defecto: 0, min: -1e6, max: 1e6, unidad: 'T/m²', soloNoCEC: true },
    { id: 'R', etiqueta: 'Lluvia (R)', simbolo: 'R', tipo: 'numero', defecto: 0, min: -1e6, max: 1e6, unidad: 'T/m²', soloNoCEC: true },
    { id: 'W', etiqueta: 'Viento (W), se prueba con ±', simbolo: 'W', tipo: 'numero', defecto: 0, min: -1e6, max: 1e6, unidad: 'T/m²' },
    { id: 'E', etiqueta: 'Sismo (E), se prueba con ±', simbolo: 'E', tipo: 'numero', defecto: 0, min: -1e6, max: 1e6, unidad: 'T/m²', ayuda: 'En ASCE es QE (efecto de las fuerzas horizontales).' },
    { id: 'factorL', etiqueta: 'Factor de L en las combinaciones 3, 4 y 5', tipo: 'opcion', defecto: '0.5', norma: 'NEC-SE-CG 3.4.3 b', soloNEC: true,
      opciones: [{ valor: '0.5', texto: '0.5 si la norma lo permite (Lo ≤ 4.8 kN/m²)' }, { valor: '1', texto: 'Siempre 1.0' }] },
    { id: 'SDS', etiqueta: 'SDS (para la componente vertical Ev = 0.2·SDS·D)', simbolo: 'S_{DS}', tipo: 'numero', defecto: 0, min: 0, max: 3, unidad: 'g', soloASCE: true, ayuda: '0 si no se considera Ev.' },
    { id: 'rho', etiqueta: 'Factor de redundancia ρ', simbolo: '\\rho', tipo: 'numero', defecto: 1.0, min: 1, max: 1.3, unidad: '', soloASCE: true }
  ],

  visible(c, e) {
    if (c.soloManual) return e.usarLo === 'si' && e.ocupacion === 'manual';
    if (c.id === 'ocupacion' || c.id === 'reunion') return e.usarLo === 'si' || c.id === 'reunion';
    if (c.soloEscribirL) return e.usarLo !== 'si';
    if (c.soloNEC) return e.norma === 'nec';
    if (c.soloASCE) return e.norma === 'asce';
    if (c.soloNoCEC) return e.norma !== 'cec';
    return true;
  },

  verificar(e) {
    const m = [];
    const r = evaluar(e);
    if (e.norma !== 'cec') m.push({ tipo: 'info', mensaje: r.motivoL });
    if (e.usarLo !== 'si') m.push({ tipo: 'info', mensaje: 'Si L no viene de la Tabla 9, el factor 0.5 se decide con la ocupación elegida arriba.' });
    if (e.norma === 'cec') m.push({ tipo: 'aviso', mensaje: 'El CEC 2001 ya no está vigente; se incluye porque el Ej. 2.1 de clase lo usa.' });
    return m;
  },

  enunciado(e) {
    const r = evaluar(e);
    const occ = e.usarLo === 'si' ? (e.ocupacion === 'manual' ? `Lo = ${e.Lo} T/m²` : `uso «${e.ocupacion}»`) : `L = ${e.L}`;
    return `Con D = ${e.D}, ${occ}${Number(e.Lr) ? `, Lr = ${e.Lr}` : ''}${Number(e.W) ? `, W = ±${e.W}` : ''}${Number(e.E) ? `, E = ±${e.E}` : ''}, obtenga las combinaciones de carga de ${e.norma === 'nec' ? 'la NEC-2015' : e.norma === 'asce' ? 'la ASCE 7' : 'el CEC 2001'} y diga cuál gobierna. (L = ${n(r.L, 3)})`;
  },

  resolver(e) {
    const r = evaluar(e);
    const pasos = [], resultados = {};
    if (e.usarLo === 'si') {
      if (e.ocupacion !== 'manual') pasos.push({ id: 'Lo', grupo: 'Carga viva', titulo: 'Carga viva de la Tabla 9', formula: 'L_o', sustitucion: `L_o = ${n(r.LokN, 2)}\\ \\text{kN/m²} = ${n(r.LokN, 2)} \\times 0.102`, valor: r.LoT, decimales: 3, unidad: 'T/m²', norma: 'NEC-SE-CG Tabla 9', pedir: true, pista: '1 kN/m² = 0.102 T/m² (dividir para 9.81).' });
      resultados.Lo = r.LoT;
    }
    r.lista.forEach((c, i) => {
      const ambos = c.tieneW || c.tieneE;
      pasos.push({ id: `c${c.id}`, grupo: 'Combinaciones', titulo: e.norma === 'nec' ? `Combinación ${c.id}` : `Combinación (${c.id})`, formula: c.expr + (e.norma === 'nec' ? `\\quad(${c.ec})` : ''), sustitucion: sustitucion(c, r.ee), valor: c.max, decimales: 3, unidad: 'T/m²', norma: e.norma === 'nec' ? `NEC-SE-CG 3.4.3; Cap. 2 ec. (${c.ec})` : normaTxt[e.norma], pedir: true,
        nota: ambos ? `Con el signo que suma: ${n(c.max, 3)}; con el signo contrario: ${n(c.min, 3)}.` : '' });
      resultados[`c${c.id}`] = c.max;
      if (ambos) resultados[`c${c.id}min`] = c.min;
    });
    pasos.push({ id: 'gob', grupo: 'Resultado', titulo: 'Combinación que gobierna (valor máximo)', formula: '\\text{máx}(U_i)', sustitucion: `U = ${n(r.gob.max, 3)}\\ \\text{(combinación ${r.gob.id})}`, valor: r.gob.max, decimales: 3, unidad: 'T/m²', pedir: false,
      nota: r.gobMin.min < 0 ? `También revise el mínimo: ${n(r.gobMin.min, 3)} en la combinación ${r.gobMin.id} (inversión de esfuerzos).` : 'En la práctica se diseña con cada combinación y se toma la envolvente.' });
    resultados.max = r.gob.max; resultados.min = r.gobMin.min; resultados.gobierna = r.gob.id;
    return { pasos, graficos: [], resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    const occ = ocupaciones.length ? el(ocupaciones.filter(o => tabla9[o][0] <= 7.2)) : 'manual';
    return { norma: el(['nec', 'nec', 'asce']), usarLo: 'si', objetivo: 'combinaciones', ocupacion: occ, Lo: 0.25, reunion: 'no', D: el([0.6, 0.68, 0.74, 0.8, 0.9]), L: 0.25, Lr: el([0, 0, 0.07, 0.1]), S: 0, R: 0, W: 0, E: el([0, 0, 0.2, 0.35]), factorL: '0.5', SDS: 0, rho: 1 };
  }
};

// ---------- Dibujos ----------
modulo.dibujarDatos = function (e, sis) {
  let r = null; try { r = evaluar(e); } catch (_) { /* datos incompletos */ }
  const capas = [['D', e.D], ['L', r ? r.L : NaN], ['Lr', e.Lr], ['S', e.norma !== 'cec' ? e.S : 0], ['R', e.norma !== 'cec' ? e.R : 0], ['W (±)', e.W], ['E (±)', e.E]]
    .filter(([k, v]) => k === 'D' || k === 'L' || Number(v) !== 0)
    .map(([k, v], i) => ({ nombre: k, valor: Number(v), unidad: 'T/m²' }));
  const nota = e.usarLo === 'si' ? `L = Lo de la NEC-SE-CG Tabla 9 (${e.ocupacion === 'manual' ? 'escrita por usted' : e.ocupacion}). Las cargas en 0 no se dibujan.` : 'Efectos escritos por usted. Las cargas en 0 no se dibujan.';
  return [figura('Cargas que actúan (sin mayorar)', bloqueCargas({ capas }, sis), { nota })];
};
modulo.dibujarResultado = function (e, res, sis) {
  const r = evaluar(e);
  const items = r.lista.map(c => ({ nombre: e.norma === 'nec' ? `Comb. ${c.id}` : `(${c.id})`, valor: c.max, destacado: c.id === r.gob.id, nota: (c.tieneW || c.tieneE) ? `Con el signo contrario: ${n(c.min, 3)}` : '' }));
  return [figura('Combinaciones de carga: la que gobierna', barras({ items, unidad: 'T/m²', decimales: 3 }, sis),
    { nota: `Gobierna la combinación ${r.gob.id} con ${n(r.gob.max, 3)} T/m².${r.gobMin.min < 0 ? ` Mínimo ${n(r.gobMin.min, 3)} en la ${r.gobMin.id} (inversión de esfuerzos).` : ''}` })];
};

export default modulo;
export { evaluar };
