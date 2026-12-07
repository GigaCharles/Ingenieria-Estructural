// Módulo 3: Envolvente de momentos con alternancia de carga viva.
// Fuente: CAPÍTULO 2 IE - 2025.pdf, Ej. 2.1 (pp. 18-25, CEC 2001) y Tarea 3 (tramo 2 con la NEC-2015).
// Dos formas de obtener los momentos de cada estado de carga (D, L+, L-, E→, E←):
//   'tabla'   : se escriben (como en la Tarea 3 o desde SAP2000);
//   'portico' : se calculan con un pórtico plano (apoyo-marco.js). Supuestos: bases empotradas, secciones brutas,
//               sin peso propio y sin deformación por corte. Los resultados del profesor (SAP2000) difieren.
// Unidades: T, m.

import { crearPortico, analizar, patronesViva } from './apoyo-marco.js';
import { figura, diagramasViga, portico, val } from '../dibujo.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const lista = (v) => (Array.isArray(v) ? v : String(v).split(/[;\s]+/)).map(Number).filter(x => !Number.isNaN(x));

// Combinaciones por norma. Cada término: [factor, estado]. Estados: D, L+, L-, E→, E←.
function combinaciones(e) {
  const fL = Number(e.factorL || 1);
  const Ls = ['L+', 'L-'], Es = ['E→', 'E←'];
  const c = [];
  if (e.norma === 'cec') {
    Ls.forEach(L => c.push({ nombre: `1.4D + 1.7${L}`, t: [[1.4, 'D'], [1.7, L]], ec: '(2.8)' }));
    Ls.forEach(L => Es.forEach(E => c.push({ nombre: `0.75(1.4D + 1.7${L} + 1.87${E})`, t: [[1.05, 'D'], [1.275, L], [1.4025, E]], ec: '(2.9a)' })));
    Es.forEach(E => c.push({ nombre: `0.9D + 1.43${E}`, t: [[0.9, 'D'], [1.43, E]], ec: '(2.10a)' }));
  } else if (e.norma === 'asce') {
    c.push({ nombre: '1.4D', t: [[1.4, 'D']], ec: '(2.1)' });
    Ls.forEach(L => c.push({ nombre: `1.2D + 1.6${L}`, t: [[1.2, 'D'], [1.6, L]], ec: '(2.2)' }));
    Ls.forEach(L => Es.forEach(E => c.push({ nombre: `1.2D + 1.0${E} + 0.5${L}`, t: [[1.2, 'D'], [1, E], [0.5, L]], ec: '(2.5)' })));
    Es.forEach(E => c.push({ nombre: `0.9D + 1.0${E}`, t: [[0.9, 'D'], [1, E]], ec: '(2.7)' }));
  } else {
    c.push({ nombre: '1.4D', t: [[1.4, 'D']], ec: '(2.13)' });
    Ls.forEach(L => c.push({ nombre: `1.2D + 1.6${L}`, t: [[1.2, 'D'], [1.6, L]], ec: '(2.14)' }));
    Ls.forEach(L => Es.forEach(E => c.push({ nombre: `1.2D + 1.0${E} + ${fL === 1 ? '' : fL}${L}`, t: [[1.2, 'D'], [1, E], [fL, L]], ec: '(2.17)' })));
    Es.forEach(E => c.push({ nombre: `0.9D + 1.0${E}`, t: [[0.9, 'D'], [1, E]], ec: '(2.19)' }));
  }
  return c;
}

// Devuelve las funciones M(x) de cada estado y las estaciones de la tabla.
function estados(e) {
  if (e.origen === 'portico') {
    const vanos = lista(e.vanos), alturas = lista(e.alturas);
    const m = crearPortico({ vanos, alturas, bViga: Number(e.bViga), hViga: Number(e.hViga), bCol: Number(e.bCol), hCol: Number(e.hCol), E: Number(e.Ec), base: e.base });
    const nv = vanos.length, np = alturas.length;
    const vano = Math.min(Math.max(Math.round(Number(e.vano)), 1), nv);
    const piso = Math.min(Math.max(Math.round(Number(e.piso)), 1), np);
    const todas = (w, sel) => { const o = {}; for (let p = 1; p <= np; p++) for (let j = 1; j <= nv; j++) if (!sel || sel.includes(j)) o[`${p}-${j}`] = w; return o; };
    const pat = patronesViva(nv, vano, 'derecha');
    const Fs = lista(e.fuerzas);
    const lat = (s) => Fs.map((F, i) => ({ piso: i + 1, F: s * F })).filter(l => l.piso <= np);
    const res = {
      D: analizar(m, { vigas: todas(Number(e.qD)) }),
      'L+': analizar(m, { vigas: todas(Number(e.qL), pat.mas) }),
      'L-': analizar(m, { vigas: todas(Number(e.qL), pat.menos) }),
      'E→': analizar(m, { laterales: lat(1) }),
      'E←': analizar(m, { laterales: lat(-1) })
    };
    const viga = (r) => r.find(b => b.tipo === 'viga' && b.vano === vano && b.piso === piso);
    const L = vanos[vano - 1];
    const f = Object.fromEntries(Object.entries(res).map(([k, r]) => [k, (x) => viga(r).M(x)]));
    const xs = Array.from({ length: 11 }, (_, i) => L * i / 10);
    return { f, xs, L, pat, vano, piso };
  }
  const xs = lista(e.x);
  const datos = { D: lista(e.mD), 'L+': lista(e.mLmas), 'L-': lista(e.mLmenos), 'E→': lista(e.mEder), 'E←': lista(e.mEizq) };
  const interp = (ys) => (x) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (x <= xs[i] + 1e-12) { const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[i - 1] + t * (ys[i] - ys[i - 1]); }
    return ys[ys.length - 1];
  };
  const f = Object.fromEntries(Object.entries(datos).map(([k, ys]) => [k, interp(ys)]));
  return { f, xs, L: xs[xs.length - 1], datos };
}

function calcular(e) {
  const est = estados(e);
  const combos = combinaciones(e).map(c => ({ ...c, M: (x) => c.t.reduce((s, [k, st]) => s + k * est.f[st](x), 0) }));
  const tabla = est.xs.map(x => {
    const vals = combos.map(c => c.M(x));
    return { x, vals, max: Math.max(...vals), min: Math.min(...vals) };
  });
  // Envolvente fina (cada L/200) para ubicar los extremos.
  let Mmax = -Infinity, xMax = 0, Mmin = Infinity, xMin = 0, cMax = '', cMin = '';
  for (let k = 0; k <= 200; k++) {
    const x = est.L * k / 200;
    combos.forEach(c => { const v = c.M(x); if (v > Mmax) { Mmax = v; xMax = x; cMax = c.nombre; } if (v < Mmin) { Mmin = v; xMin = x; cMin = c.nombre; } });
  }
  return { est, combos, tabla, Mmax, xMax, cMax, Mmin, xMin, cMin };
}

const modulo = {
  id: 'envolvente',
  nombre: 'Envolvente de momentos',
  tema: 'cap2-envolvente',
  parcial: 1,
  normas: ['NEC-SE-CG 3.4.3', 'CEC 2001', 'ASCE 7 2.3'],
  fuente: 'CAPÍTULO 2 IE - 2025.pdf, Ej. 2.1, pp. 18-25; Tarea 3',

  situaciones: [
    { id: 'origen', etiqueta: 'Momentos de cada estado de carga', defecto: 'tabla', opciones: [{ valor: 'tabla', texto: 'Los escribo (Tarea 3 o resultados de SAP2000)' }, { valor: 'portico', texto: 'Calcularlos con el pórtico (aproximado)' }] },
    { id: 'norma', etiqueta: 'Combinaciones', defecto: 'nec', opciones: [{ valor: 'nec', texto: 'NEC-2015' }, { valor: 'cec', texto: 'CEC 2001 (Ej. 2.1)' }, { valor: 'asce', texto: 'ASCE 7' }] }
  ],
  objetivos: [{ id: 'envolvente', texto: 'Combinaciones y envolvente de momentos' }],

  entradas: [
    { id: 'x', etiqueta: 'Estaciones x a lo largo de la viga', tipo: 'lista', defecto: [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.4, 6], min: 0, max: 30, unidad: 'm', largoMax: 41, soloTabla: true, ayuda: 'Tarea 3: cada 0.6 m.' },
    { id: 'mD', etiqueta: 'Momentos por carga muerta D', tipo: 'lista', defecto: [-11.42, -5.51, -0.92, 2.37, 4.34, 5.00, 4.34, 2.37, -0.92, -5.51, -11.42], min: -1e5, max: 1e5, unidad: 'T·m', largoMax: 41, soloTabla: true },
    { id: 'mLmas', etiqueta: 'Momentos por L+ (máximo positivo)', tipo: 'lista', defecto: [-2.70, -0.89, 0.54, 1.55, 2.16, 2.36, 2.16, 1.55, 0.54, -0.89, -2.70], min: -1e5, max: 1e5, unidad: 'T·m', largoMax: 41, soloTabla: true },
    { id: 'mLmenos', etiqueta: 'Momentos por L− (máximo negativo)', tipo: 'lista', defecto: [-3.90, -1.94, -0.39, 0.80, 1.59, 1.95, 1.89, 1.41, 0.57, -0.68, -2.33], min: -1e5, max: 1e5, unidad: 'T·m', largoMax: 41, soloTabla: true },
    { id: 'mEder', etiqueta: 'Momentos por sismo E→', tipo: 'lista', defecto: [2.06, 1.64, 1.23, 0.83, 0.42, 0.00, -0.41, -0.81, -1.23, -1.64, -2.06], min: -1e5, max: 1e5, unidad: 'T·m', largoMax: 41, soloTabla: true },
    { id: 'mEizq', etiqueta: 'Momentos por sismo E←', tipo: 'lista', defecto: [-2.04, -1.64, -1.23, -0.81, -0.41, 0.00, 0.42, 0.83, 1.23, 1.64, 2.06], min: -1e5, max: 1e5, unidad: 'T·m', largoMax: 41, soloTabla: true },
    { id: 'vanos', etiqueta: 'Luces de los vanos (entre ejes)', tipo: 'lista', defecto: [6, 6, 6], min: 1, max: 15, unidad: 'm', largoMax: 8, soloPortico: true },
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso', tipo: 'lista', defecto: [3.5], min: 2, max: 8, unidad: 'm', largoMax: 10, soloPortico: true },
    { id: 'bViga', etiqueta: 'Ancho de las vigas', tipo: 'numero', defecto: 0.30, min: 0.15, max: 1.5, unidad: 'm', soloPortico: true },
    { id: 'hViga', etiqueta: 'Altura de las vigas', tipo: 'numero', defecto: 0.60, min: 0.2, max: 2, unidad: 'm', soloPortico: true },
    { id: 'bCol', etiqueta: 'Columnas: lado b', tipo: 'numero', defecto: 0.40, min: 0.15, max: 2, unidad: 'm', soloPortico: true },
    { id: 'hCol', etiqueta: 'Columnas: lado h (en el plano del pórtico)', tipo: 'numero', defecto: 0.40, min: 0.15, max: 2, unidad: 'm', soloPortico: true },
    { id: 'Ec', etiqueta: 'Módulo de elasticidad', simbolo: 'E_c', tipo: 'numero', defecto: 2500000, min: 1e5, max: 1e7, unidad: 'T/m²', soloPortico: true, ayuda: "Ec = 15100√f'c kg/cm²; f'c = 280 → 2.53 × 10⁶ T/m²." },
    { id: 'base', etiqueta: 'Base de las columnas', tipo: 'opcion', defecto: 'empotrada', soloPortico: true, opciones: [{ valor: 'empotrada', texto: 'Empotrada' }, { valor: 'articulada', texto: 'Articulada' }] },
    { id: 'qD', etiqueta: 'Carga muerta en todas las vigas', simbolo: 'q_D', tipo: 'numero', defecto: 2, min: 0, max: 50, unidad: 'T/m', soloPortico: true },
    { id: 'qL', etiqueta: 'Carga viva (se alterna por vanos)', simbolo: 'q_L', tipo: 'numero', defecto: 0.75, min: 0, max: 50, unidad: 'T/m', soloPortico: true },
    { id: 'fuerzas', etiqueta: 'Fuerza sísmica en cada piso, desde el piso 1', simbolo: 'E', tipo: 'lista', defecto: [7], min: 0, max: 1e4, unidad: 'T', largoMax: 10, soloPortico: true },
    { id: 'vano', etiqueta: 'Vano (tramo) que se analiza', tipo: 'numero', defecto: 1, min: 1, max: 8, unidad: '', soloPortico: true },
    { id: 'piso', etiqueta: 'Piso de la viga', tipo: 'numero', defecto: 1, min: 1, max: 10, unidad: '', soloPortico: true },
    { id: 'factorL', etiqueta: 'Factor de L en 1.2D + 1.0E + L', tipo: 'opcion', defecto: '1', norma: 'NEC-SE-CG 3.4.3 b', soloNEC: true, opciones: [{ valor: '1', texto: '1.0 (Cap. 2, ec. 2.17)' }, { valor: '0.5', texto: '0.5 (permitido si Lo ≤ 4.8 kN/m²)' }] }
  ],

  visible(c, e) {
    if (c.soloTabla) return e.origen !== 'portico';
    if (c.soloPortico) return e.origen === 'portico';
    if (c.soloNEC) return e.norma === 'nec';
    return true;
  },

  verificar(e) {
    const m = [];
    if (e.origen !== 'portico') {
      const nx = lista(e.x).length;
      for (const k of ['mD', 'mLmas', 'mLmenos', 'mEder', 'mEizq']) if (lista(e[k]).length !== nx) m.push({ tipo: 'error', mensaje: `La lista ${k} debe tener ${nx} valores (uno por estación).` });
    } else {
      m.push({ tipo: 'aviso', mensaje: 'Cálculo aproximado con supuestos propios (bases empotradas, secciones brutas, sin peso propio). El modelo de SAP2000 del profesor da otros valores: para la tarea use los momentos de su modelo con la opción «Los escribo».' });
      if (Math.round(Number(e.vano)) > lista(e.vanos).length) m.push({ tipo: 'error', mensaje: 'El vano elegido no existe.' });
    }
    if (e.norma === 'nec' && e.factorL === '0.5') m.push({ tipo: 'info', mensaje: 'Factor 0.5 para L: solo si Lo ≤ 4.8 kN/m² y no es estacionamiento ni lugar de reunión pública (NEC-SE-CG 3.4.3 b).' });
    return m;
  },

  enunciado(e) {
    const nombre = e.norma === 'cec' ? 'el CEC 2001' : e.norma === 'asce' ? 'la ASCE 7' : 'la NEC-2015';
    if (e.origen === 'portico') return `Pórtico de ${lista(e.vanos).length} vanos (${lista(e.vanos).join(', ')} m) y altura ${lista(e.alturas).join(', ')} m; vigas ${e.bViga}×${e.hViga} m, columnas ${e.bCol}×${e.hCol} m. qD = ${e.qD} T/m, qL = ${e.qL} T/m, E = ${lista(e.fuerzas).join(', ')} T. Construya la envolvente de momentos de la viga del tramo ${e.vano} usando ${nombre}.`;
    return `Con los momentos de cada estado de carga (D, L+, L−, E→, E←) en ${lista(e.x).length} estaciones, construya la envolvente de momentos de la viga usando ${nombre}.`;
  },

  resolver(e) {
    const c = calcular(e);
    const pasos = [], graficos = [], resultados = {};
    if (e.origen === 'portico') {
      pasos.push({ id: 'patrones', grupo: 'Estados de carga', titulo: 'Alternancia de la carga viva', valor: null, pedir: false, norma: 'Cap. 2, Ej. 2.1',
        nota: `L+ (máximo positivo en el tramo ${c.est.vano}): carga viva en los vanos ${c.est.pat.mas.join(', ')}. L− (máximo negativo en el apoyo derecho): carga viva en los vanos ${c.est.pat.menos.join(', ')}. E→ y E←: fuerza lateral en cada sentido.` });
    }
    const st = ['D', 'L+', 'L-', 'E→', 'E←'];
    pasos.push({ id: 'estados', grupo: 'Estados de carga', titulo: 'Momentos de cada estado de carga', valor: null, pedir: false,
      tabla: { columnas: ['x (m)', 'D', 'L+', 'L−', 'E→', 'E←'], filas: c.est.xs.map(x => [n(x, 2), ...st.map(s => n(c.est.f[s](x), 2))]) } });
    // Pasos de muestra en x = 0 (apoyo izquierdo) y en el centro.
    const x0 = c.est.xs[0];
    c.combos.forEach((cb, i) => {
      if (i > 4) return; // la tabla trae el resto
      const sus = cb.t.map(([k, s]) => `${r4(k)}(${n(c.est.f[s](x0), 2)})`).join(' + ').replace(/\+ -/g, '- ');
      pasos.push({ id: `c${i}`, grupo: 'Combinaciones (muestra en x = 0)', titulo: cb.nombre, formula: `M_u = ${cb.nombre.replace(/→/g, '\\rightarrow').replace(/←/g, '\\leftarrow')}`, sustitucion: `M_u = ${sus}`, valor: cb.M(x0), decimales: 2, unidad: 'T·m', norma: `${e.norma === 'nec' ? 'NEC-SE-CG 3.4.3' : e.norma === 'cec' ? 'CEC 2001' : 'ASCE 7'}; Cap. 2 ec. ${cb.ec}`, pedir: true });
    });
    pasos.push({ id: 'tablaComb', grupo: 'Combinaciones', titulo: 'Todas las combinaciones en cada estación', valor: null, pedir: false,
      tabla: { columnas: ['x (m)', ...c.combos.map(cb => cb.nombre), 'Envolvente +', 'Envolvente −'], filas: c.tabla.map(t => [n(t.x, 2), ...t.vals.map(v => n(v, 2)), n(t.max, 2), n(t.min, 2)]), muestra: `x = ${n(x0, 2)}: ${c.combos[0].nombre} = ${n(c.tabla[0].vals[0], 2)} T·m. La envolvente toma, en cada x, el mayor y el menor de todas las combinaciones.` } });
    pasos.push({ id: 'Mneg', grupo: 'Envolvente', titulo: 'Máximo momento negativo de diseño', formula: 'M_u^{-} = \\text{mín}(M_{u,i})', sustitucion: `M_u^- = ${n(c.Mmin, 2)}\\ \\text{en } x = ${n(c.xMin, 2)}\\ \\text{m}`, valor: c.Mmin, decimales: 2, unidad: 'T·m', pedir: true, nota: `Lo da ${c.cMin}.` });
    pasos.push({ id: 'Mpos', grupo: 'Envolvente', titulo: 'Máximo momento positivo de diseño', formula: 'M_u^{+} = \\text{máx}(M_{u,i})', sustitucion: `M_u^+ = ${n(c.Mmax, 2)}\\ \\text{en } x = ${n(c.xMax, 2)}\\ \\text{m}`, valor: c.Mmax, decimales: 2, unidad: 'T·m', pedir: true, nota: `Lo da ${c.cMax}. Con estos valores se diseña la viga (Ej. 2.2).` });
    resultados.Mneg = c.Mmin; resultados.Mpos = c.Mmax;
    resultados.envMax = c.tabla.map(t => t.max); resultados.envMin = c.tabla.map(t => t.min);
    resultados.x0 = Object.fromEntries(c.combos.map((cb, i) => [i, cb.M(x0)]));
    // Los diagramas (estados, combinaciones y envolvente) se dibujan en dibujarDatos / dibujarResultado.
    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { origen: 'portico', norma: el(['nec', 'nec', 'cec']), objetivo: 'envolvente', vanos: [6, 6, 6], alturas: [el([3, 3.5, 4])], bViga: 0.3, hViga: el([0.5, 0.6]), bCol: 0.4, hCol: el([0.4, 0.5]), Ec: 2500000, base: 'empotrada',
      qD: el([1.5, 2, 2.5, 3]), qL: el([0.5, 0.75, 1]), fuerzas: [el([5, 7, 9])], vano: el([1, 2]), piso: 1, factorL: '1' };
  }
};

// ---------- Dibujos ----------
const ESTADOS = [['D', 'var(--s1)'], ['L+', 'var(--s3)'], ['L-', 'var(--s4)'], ['E→', 'var(--s2)'], ['E←', 'var(--s5)']];
function muestras(est, fx, portico) {
  if (!portico) return est.xs.map(x => ({ x, y: fx(x) }));
  return Array.from({ length: 61 }, (_, k) => { const x = est.L * k / 60; return { x, y: fx(x) }; });
}
function panelEstados(est, portico) {
  return { titulo: 'Momentos por estado de carga M', simbolo: 'M', unidad: 'T·m', invertir: true,
    series: ESTADOS.map(([s, color]) => ({ nombre: s === 'L-' ? 'L−' : s, pts: muestras(est, est.f[s], portico), color, discontinua: s.startsWith('E'), marcadores: false })) };
}
modulo.dibujarDatos = function (e, sis) {
  if (e.origen === 'portico') {
    const vanos = lista(e.vanos), alturas = lista(e.alturas);
    const nv = vanos.length, vano = Math.min(Math.max(Math.round(Number(e.vano)), 1), nv || 1);
    const pat = patronesViva(nv, vano, 'derecha');
    const res = { tipo: 'viga', piso: Math.round(Number(e.piso)), vano };
    return [
      figura('Pórtico con L+ (máximo positivo en el tramo)', portico({ vanos, alturas, fuerzas: lista(e.fuerzas), qD: e.qD, qL: e.qL, patronL: pat.mas, resaltar: res }, sis), { nota: `Azul: vanos con carga viva (${pat.mas.join(', ')}); gris: sin carga viva. La viga analizada está resaltada.` }),
      figura('Pórtico con L− (máximo negativo en el apoyo derecho)', portico({ vanos, alturas, qD: e.qD, qL: e.qL, patronL: pat.menos, resaltar: res }, sis), { nota: `Vanos con carga viva: ${pat.menos.join(', ')}.` })
    ];
  }
  const xs = lista(e.x);
  if (xs.length < 2) return [];
  const est = estados(e);
  const malos = ['mD', 'mLmas', 'mLmenos', 'mEder', 'mEizq'].filter(k => lista(e[k]).length !== xs.length);
  if (malos.length) return [figura('Momentos de cada estado', `<p class="mensaje error">Cada lista de momentos debe tener ${xs.length} valores (uno por estación).</p>`)];
  return [figura('Momentos de cada estado de carga (datos)', diagramasViga({ tramos: [est.L], apoyos: ['empotrado', 'empotrado'], paneles: [panelEstados(est, false)] }, sis),
    { nota: 'Valores escritos en el formulario (de SAP2000 o de la tarea). M negativo arriba.' })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const c = calcular(e);
  const portico = e.origen === 'portico';
  const series = c.combos.map(cb => ({ nombre: cb.nombre, pts: muestras(c.est, cb.M, portico), color: 'var(--texto-2)', discontinua: true }));
  const finos = Array.from({ length: 121 }, (_, k) => c.est.L * k / 120);
  const xsEnv = portico ? finos : [...new Set([...c.est.xs, ...finos.filter(x => x > c.est.xs[0] && x < c.est.L)])].sort((a, b) => a - b);
  series.push({ nombre: 'Envolvente (máximos)', pts: xsEnv.map(x => ({ x, y: Math.max(...c.combos.map(cb => cb.M(x))) })), color: 'var(--s1)', destacada: true, etiquetar: true, relleno: true });
  series.push({ nombre: 'Envolvente (mínimos)', pts: xsEnv.map(x => ({ x, y: Math.min(...c.combos.map(cb => cb.M(x))) })), color: 'var(--s2)', destacada: true, etiquetar: true, relleno: true });
  series.push({ nombre: 'Momentos de diseño', pts: [{ x: c.xMin, y: c.Mmin, etiqueta: `Mu− (${c.cMin})` }, { x: c.xMax, y: c.Mmax, etiqueta: `Mu+ (${c.cMax})` }], color: 'var(--s2)', marcadores: true });
  const paneles = [];
  if (portico) paneles.push(panelEstados(c.est, true));
  paneles.push({ titulo: 'Combinaciones y envolvente M', simbolo: 'M', unidad: 'T·m', invertir: true, series });
  return [figura('Envolvente de momentos de la viga', diagramasViga({ tramos: [c.est.L], apoyos: ['empotrado', 'empotrado'], paneles }, sis),
    { nota: `Líneas finas: cada combinación. Gruesas: envolvente. Mu− = ${val(c.Mmin, 'T·m', sis)} en x = ${c.xMin.toFixed(2)} m; Mu+ = ${val(c.Mmax, 'T·m', sis)} en x = ${c.xMax.toFixed(2)} m.` })];
};

export default modulo;
export { calcular };
