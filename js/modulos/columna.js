// Módulo 5: Columna. Combinación crítica momento-carga axial, diagrama de interacción P-M y cuantía.
// Fuente: CAPÍTULO 2 IE - 2025.pdf, sección 2.7, Ej. 2.3 y 2.4 (pp. 28-33); Tarea 4.
// En clase la cuantía se lee de ábacos; aquí se calcula con el diagrama de interacción de la sección
// (compatibilidad de deformaciones, bloque de Whitney, ACI 318-19 22.2 y 22.4; φ según 21.2.2, columna con estribos).
// Unidades: T, T·m, cm, kgf/cm². Signo de P como en clase: negativo = compresión.

import { crearPortico, analizar, patronesViva } from './apoyo-marco.js';
import { VARILLAS } from './viga-diseno.js';
import { figura, seccionColumna, elevacionColumna, portico, grafXY } from '../dibujo.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const lista = (v) => (Array.isArray(v) ? v : String(v).split(/[;\s]+/)).map(Number).filter(x => !Number.isNaN(x));
const Es = 2.04e6; // kgf/cm² (200 000 MPa)

// ---------- Diagrama de interacción (sección rectangular, refuerzo simétrico en el perímetro) ----------
// nc barras por cara; capas a lo largo de h: nc capas, extremas con nc barras e intermedias con 2.
function capas(e, As) {
  const b = Number(e.b), h = Number(e.h), dp = Number(e.dp), nc = Math.max(2, Math.round(Number(e.nc)));
  const total = 4 * (nc - 1);
  const Ab = As / total;
  const out = [];
  for (let i = 0; i < nc; i++) {
    const y = dp + (h - 2 * dp) * i / (nc - 1); // profundidad desde la fibra comprimida
    out.push({ y, A: (i === 0 || i === nc - 1 ? nc : 2) * Ab });
  }
  return { b, h, capas: out, total };
}

function puntoDiagrama(e, sec, c) {
  const fc = Number(e.fc), fy = Number(e.fy);
  const b1 = fc <= 280 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (fc - 280) / 70);
  const a = Math.min(b1 * c, sec.h);
  let P = 0.85 * fc * a * sec.b, M = 0.85 * fc * a * sec.b * (sec.h / 2 - a / 2);
  let et = 0;
  sec.capas.forEach((cp, i) => {
    const es = 0.003 * (c - cp.y) / c; // + compresión
    let fs = Math.max(-fy, Math.min(fy, Es * es));
    if (cp.y <= a) fs -= 0.85 * fc; // descontar el hormigón desplazado
    P += fs * cp.A; M += fs * cp.A * (sec.h / 2 - cp.y);
    if (i === sec.capas.length - 1) et = -es; // deformación de la capa más traccionada (+ tracción)
  });
  const ey = fy / Es;
  const phi = et <= ey ? 0.65 : et >= ey + 0.003 ? 0.90 : 0.65 + 0.25 * (et - ey) / 0.003;
  return { c, Pn: P / 1000, Mn: M / 1e5, phi, et };
}

function diagrama(e, rho) {
  const Ag = Number(e.b) * Number(e.h), As = rho * Ag;
  const sec = capas(e, As);
  const fc = Number(e.fc), fy = Number(e.fy);
  const Po = (0.85 * fc * (Ag - As) + fy * As) / 1000;
  const PnMax = 0.80 * Po; // ACI 318-19 22.4.2.1, columnas con estribos
  const pts = [];
  for (let k = 0; k <= 160; k++) {
    const c = sec.h * Math.pow(10, -2 + 3.2 * k / 160); // de 0.01h a ~16h
    const p = puntoDiagrama(e, sec, c);
    pts.push({ ...p, phiPn: Math.min(p.phi * p.Pn, 0.65 * PnMax), phiMn: p.phi * p.Mn });
  }
  const Pt = -fy * As / 1000;
  pts.unshift({ Pn: Pt, Mn: 0, phi: 0.9, phiPn: 0.9 * Pt, phiMn: 0 });
  pts.sort((a, b) => a.phiPn - b.phiPn);
  return { pts, Po, PnMax, phiPnMax: 0.65 * PnMax, As, sec };
}

// Momento resistente φMn para una carga Pu (compresión +) por interpolación en la curva φ.
function phiMnEn(dg, Pu) {
  if (Pu > dg.phiPnMax + 1e-9) return -1;
  const p = dg.pts;
  let mejor = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i];
    if ((Pu - a.phiPn) * (Pu - b.phiPn) <= 0 && b.phiPn !== a.phiPn) {
      const t = (Pu - a.phiPn) / (b.phiPn - a.phiPn);
      mejor = Math.max(mejor, a.phiMn + t * (b.phiMn - a.phiMn));
    }
  }
  return mejor;
}

function rhoRequerida(e, Pu, Mu) {
  const ok = (r) => phiMnEn(diagrama(e, r), Pu) >= Math.abs(Mu) - 1e-9;
  if (ok(0.0)) return 0;
  if (!ok(0.08)) return NaN;
  let lo = 0, hi = 0.08;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  return hi;
}

// ---------- Estados de carga y combinaciones ----------
function estados(e) {
  if (e.origen === 'portico') {
    const vanos = lista(e.vanos), alturas = lista(e.alturas);
    const m = crearPortico({ vanos, alturas, bViga: Number(e.bViga), hViga: Number(e.hViga), bCol: Number(e.b) / 100, hCol: Number(e.h) / 100, E: Number(e.Ec), base: e.base });
    const nv = vanos.length, np = alturas.length;
    const eje = Math.min(Math.max(Math.round(Number(e.eje)), 1), nv + 1), piso = Math.min(Math.max(Math.round(Number(e.piso)), 1), np);
    const vanoRef = Math.min(eje, nv);
    const pat = patronesViva(nv, vanoRef, eje > nv ? 'izquierda' : 'derecha');
    const todas = (w, sel) => { const o = {}; for (let p = 1; p <= np; p++) for (let j = 1; j <= nv; j++) if (!sel || sel.includes(j)) o[`${p}-${j}`] = w; return o; };
    const Fs = lista(e.fuerzas);
    const lat = (s) => Fs.map((F, i) => ({ piso: i + 1, F: s * F })).filter(l => l.piso <= np);
    const res = {
      D: analizar(m, { vigas: todas(Number(e.qD)) }),
      'L+': analizar(m, { vigas: todas(Number(e.qL), pat.mas) }),
      'L-': analizar(m, { vigas: todas(Number(e.qL), pat.menos) }),
      'E→': analizar(m, { laterales: lat(1) }),
      'E←': analizar(m, { laterales: lat(-1) })
    };
    const col = (r) => r.find(b => b.tipo === 'columna' && b.eje === eje && b.piso === piso);
    // Convención de clase (Ej. 2.3): Mus positivo cuando la columna exterior izquierda se dobla hacia adentro arriba.
    const o = {};
    for (const [k, r] of Object.entries(res)) { const b = col(r); o[k] = { P: b.N, Ms: -b.M(b.L), Mi: -b.M(0) }; }
    return { st: o, pat, eje, piso, viva2: true };
  }
  const v = (k) => ({ P: Number(e[`P_${k}`]), Ms: Number(e[`Ms_${k}`]), Mi: Number(e[`Mi_${k}`]) });
  const st = { D: v('D'), 'L+': v('L'), 'E→': v('E') };
  st['E←'] = { P: -st['E→'].P, Ms: -st['E→'].Ms, Mi: -st['E→'].Mi };
  const L2 = v('L2');
  const viva2 = e.alternancia === 'si';
  st['L-'] = viva2 ? L2 : st['L+'];
  return { st, viva2 };
}

function combinaciones(e, viva2) {
  const fL = Number(e.factorL || 1);
  const Ls = viva2 ? ['L+', 'L-'] : ['L+'];
  const nomL = (L) => viva2 ? L.replace('-', '−') : 'L';
  const c = [];
  if (e.norma === 'cec') {
    Ls.forEach(L => c.push({ nombre: `1.4D + 1.7${nomL(L)}`, t: [[1.4, 'D'], [1.7, L]] }));
    Ls.forEach(L => ['E→', 'E←'].forEach(E => c.push({ nombre: `0.75(1.4D + 1.7${nomL(L)} + 1.87${E})`, t: [[1.05, 'D'], [1.275, L], [1.4025, E]] })));
    ['E→', 'E←'].forEach(E => c.push({ nombre: `0.9D + 1.43${E}`, t: [[0.9, 'D'], [1.43, E]] }));
  } else {
    c.push({ nombre: '1.4D', t: [[1.4, 'D']] });
    Ls.forEach(L => c.push({ nombre: `1.2D + 1.6${nomL(L)}`, t: [[1.2, 'D'], [1.6, L]] }));
    Ls.forEach(L => ['E→', 'E←'].forEach(E => c.push({ nombre: `1.2D + 1.0${E} + ${fL === 1 ? '' : fL}${nomL(L)}`, t: [[1.2, 'D'], [1, E], [fL, L]] })));
    ['E→', 'E←'].forEach(E => c.push({ nombre: `0.9D + 1.0${E}`, t: [[0.9, 'D'], [1, E]] }));
  }
  return c;
}

function calcular(e) {
  const Ag = Number(e.b) * Number(e.h);
  if (e.origen === 'directo') {
    const rho = Number(e.rho) / 100;
    return { directo: true, rho, Ag };
  }
  const { st, viva2, pat } = estados(e);
  const combos = combinaciones(e, viva2).map(cb => {
    const s = (campo) => cb.t.reduce((acc, [k, nom]) => acc + k * st[nom][campo], 0);
    const P = s('P'), Ms = s('Ms'), Mi = s('Mi');
    const Pc = -P; // compresión positiva para el diagrama
    const rs = rhoRequerida(e, Pc, Ms), ri = rhoRequerida(e, Pc, Mi);
    return { ...cb, P, Ms, Mi, rs, ri, rmax: Math.max(rs || 0, ri || 0), falla: Number.isNaN(rs) || Number.isNaN(ri) };
  });
  const critica = combos.reduce((a, b) => (b.rmax > a.rmax ? b : a));
  const rhoMin = 0.01;
  const rho = Math.max(critica.rmax, rhoMin);
  return { st, viva2, pat, combos, critica, rho, rhoCalc: critica.rmax, Ag };
}

const modulo = {
  id: 'columna',
  nombre: 'Columnas: combinación crítica y cuantía',
  tema: 'cap2-columnas',
  parcial: 1,
  normas: ['ACI 318-19 10.6.1, 18.7.4.1, 21.2.2, 22.4', 'NEC-SE-HM 4.3.3', 'NEC-SE-CG 3.4.3'],
  fuente: 'CAPÍTULO 2 IE - 2025.pdf, pp. 28-33 (Ej. 2.3 y 2.4); Tarea 4',

  situaciones: [
    { id: 'origen', etiqueta: 'Datos de la columna', defecto: 'tabla', opciones: [{ valor: 'tabla', texto: 'Escribo P y M de cada estado (de SAP2000)' }, { valor: 'portico', texto: 'Calcular con el pórtico (aproximado)' }, { valor: 'directo', texto: 'Ya tengo la cuantía (Ej. 2.4)' }] },
    { id: 'norma', etiqueta: 'Combinaciones', defecto: 'nec', opciones: [{ valor: 'nec', texto: 'NEC-2015' }, { valor: 'cec', texto: 'CEC 2001 (Ej. 2.3)' }] }
  ],
  objetivos: [{ id: 'cuantia', texto: 'Cuantía de refuerzo y armado' }],

  entradas: [
    { id: 'rho', etiqueta: 'Cuantía de la combinación crítica', simbolo: '\\rho', tipo: 'numero', defecto: 1.25, min: 0.1, max: 10, unidad: '%', soloDirecto: true },
    { id: 'P_D', etiqueta: 'D: carga axial P', tipo: 'numero', defecto: -5.27, min: -1e5, max: 1e5, unidad: 'T', soloTabla: true, ayuda: 'Negativo = compresión (como en clase).' },
    { id: 'Ms_D', etiqueta: 'D: momento arriba Ms', tipo: 'numero', defecto: 2.62, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'Mi_D', etiqueta: 'D: momento abajo Mi', tipo: 'numero', defecto: -1.28, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'P_L', etiqueta: 'L (o L+): carga axial P', tipo: 'numero', defecto: -2.17, min: -1e5, max: 1e5, unidad: 'T', soloTabla: true },
    { id: 'Ms_L', etiqueta: 'L (o L+): momento arriba Ms', tipo: 'numero', defecto: 1.19, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'Mi_L', etiqueta: 'L (o L+): momento abajo Mi', tipo: 'numero', defecto: -0.58, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'alternancia', etiqueta: '¿Hay un segundo patrón de carga viva (L−)?', tipo: 'opcion', defecto: 'no', soloTabla: true, opciones: [{ valor: 'no', texto: 'No: una sola L' }, { valor: 'si', texto: 'Sí: L+ y L−' }] },
    { id: 'P_L2', etiqueta: 'L−: carga axial P', tipo: 'numero', defecto: -2.0, min: -1e5, max: 1e5, unidad: 'T', soloL2: true },
    { id: 'Ms_L2', etiqueta: 'L−: momento arriba Ms', tipo: 'numero', defecto: 0.88, min: -1e5, max: 1e5, unidad: 'T·m', soloL2: true },
    { id: 'Mi_L2', etiqueta: 'L−: momento abajo Mi', tipo: 'numero', defecto: -0.43, min: -1e5, max: 1e5, unidad: 'T·m', soloL2: true },
    { id: 'P_E', etiqueta: 'E→: carga axial P', tipo: 'numero', defecto: 0.75, min: -1e5, max: 1e5, unidad: 'T', soloTabla: true, ayuda: 'E← se toma con los signos contrarios.' },
    { id: 'Ms_E', etiqueta: 'E→: momento arriba Ms', tipo: 'numero', defecto: -2.56, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'Mi_E', etiqueta: 'E→: momento abajo Mi', tipo: 'numero', defecto: 3.29, min: -1e5, max: 1e5, unidad: 'T·m', soloTabla: true },
    { id: 'vanos', etiqueta: 'Luces de los vanos', tipo: 'lista', defecto: [6, 6, 6], min: 1, max: 15, unidad: 'm', largoMax: 8, soloPortico: true },
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso', tipo: 'lista', defecto: [3.5], min: 2, max: 8, unidad: 'm', largoMax: 10, soloPortico: true },
    { id: 'bViga', etiqueta: 'Ancho de las vigas', tipo: 'numero', defecto: 0.30, min: 0.15, max: 1.5, unidad: 'm', soloPortico: true },
    { id: 'hViga', etiqueta: 'Altura de las vigas', tipo: 'numero', defecto: 0.60, min: 0.2, max: 2, unidad: 'm', soloPortico: true },
    { id: 'Ec', etiqueta: 'Módulo de elasticidad', simbolo: 'E_c', tipo: 'numero', defecto: 2500000, min: 1e5, max: 1e7, unidad: 'T/m²', soloPortico: true },
    { id: 'base', etiqueta: 'Base de las columnas', tipo: 'opcion', defecto: 'empotrada', soloPortico: true, opciones: [{ valor: 'empotrada', texto: 'Empotrada' }, { valor: 'articulada', texto: 'Articulada' }] },
    { id: 'qD', etiqueta: 'Carga muerta en las vigas', simbolo: 'q_D', tipo: 'numero', defecto: 2, min: 0, max: 50, unidad: 'T/m', soloPortico: true },
    { id: 'qL', etiqueta: 'Carga viva en las vigas', simbolo: 'q_L', tipo: 'numero', defecto: 0.75, min: 0, max: 50, unidad: 'T/m', soloPortico: true },
    { id: 'fuerzas', etiqueta: 'Fuerza sísmica en cada piso', tipo: 'lista', defecto: [7], min: 0, max: 1e4, unidad: 'T', largoMax: 10, soloPortico: true },
    { id: 'eje', etiqueta: 'Eje de la columna (1 = exterior izquierda)', tipo: 'numero', defecto: 1, min: 1, max: 9, unidad: '', soloPortico: true },
    { id: 'piso', etiqueta: 'Piso de la columna', tipo: 'numero', defecto: 1, min: 1, max: 10, unidad: '', soloPortico: true },
    { id: 'b', etiqueta: 'Columna: lado b', tipo: 'numero', defecto: 40, min: 20, max: 200, unidad: 'cm' },
    { id: 'h', etiqueta: 'Columna: lado h (dirección del momento)', tipo: 'numero', defecto: 40, min: 20, max: 200, unidad: 'cm' },
    { id: 'dp', etiqueta: 'Recubrimiento al centro de las barras', simbolo: "d'", tipo: 'numero', defecto: 6, min: 3, max: 15, unidad: 'cm', noDirecto: true },
    { id: 'nc', etiqueta: 'Barras por cara (distribución en el perímetro)', tipo: 'numero', defecto: 3, min: 2, max: 10, unidad: '', noDirecto: true, ayuda: '3 por cara = 8 barras.' },
    { id: 'fc', etiqueta: 'Resistencia del hormigón', simbolo: "f'_c", tipo: 'numero', defecto: 280, min: 140, max: 700, unidad: 'kgf/cm²' },
    { id: 'fy', etiqueta: 'Fluencia del acero', simbolo: 'f_y', tipo: 'numero', defecto: 4200, min: 2800, max: 5600, unidad: 'kgf/cm²' },
    { id: 'barra', etiqueta: 'Diámetro de las barras', tipo: 'opcion', defecto: 18, opciones: Object.keys(VARILLAS).filter(k => k >= 12).map(k => ({ valor: Number(k), texto: `${k} mm (${VARILLAS[k]} cm²)` })) },
    { id: 'estribo', etiqueta: 'Diámetro del estribo', tipo: 'opcion', defecto: 10, opciones: [8, 10, 12].map(k => ({ valor: k, texto: `${k} mm (${VARILLAS[k]} cm²)` })) },
    { id: 'Hn', etiqueta: 'Altura libre de la columna (para la zona confinada y el dibujo)', simbolo: 'H_n', tipo: 'numero', defecto: 3.0, min: 1, max: 10, unidad: 'm', ayuda: 'Altura de entrepiso menos el peralte de la viga.' },
    { id: 'factorL', etiqueta: 'Factor de L en 1.2D + 1.0E + L', tipo: 'opcion', defecto: '1', soloNEC: true, opciones: [{ valor: '1', texto: '1.0' }, { valor: '0.5', texto: '0.5 (Lo ≤ 4.8 kN/m²)' }] }
  ],

  visible(c, e) {
    if (c.soloDirecto) return e.origen === 'directo';
    if (c.soloTabla) return e.origen === 'tabla';
    if (c.soloL2) return e.origen === 'tabla' && e.alternancia === 'si';
    if (c.soloPortico) return e.origen === 'portico';
    if (c.noDirecto) return e.origen !== 'directo';
    if (c.soloNEC) return e.norma === 'nec' && e.origen !== 'directo';
    return true;
  },

  verificar(e) {
    const m = [];
    if (e.origen === 'portico') m.push({ tipo: 'aviso', mensaje: 'Cálculo aproximado (bases empotradas, secciones brutas, sin peso propio). En el Ej. 2.3 el profesor obtiene con SAP2000 Mus = +6.03 T·m; este cálculo da 5.69 T·m (6 % menos). Para la tarea use los valores de su modelo.' });
    if (e.origen !== 'directo') m.push({ tipo: 'info', mensaje: 'La cuantía se obtiene del diagrama de interacción de la sección, en lugar de los ábacos de clase. Los ábacos pueden dar valores un poco distintos.' });
    return m;
  },

  enunciado(e) {
    if (e.origen === 'directo') return `Para una columna de ${e.b} × ${e.h} cm la combinación crítica da una cuantía de ${e.rho} %. Determine el armado a flexocompresión con barras de ${e.barra} mm.`;
    return `Columna de ${e.b} × ${e.h} cm, f'c = ${e.fc} kgf/cm², fy = ${e.fy} kgf/cm². Con las cargas de cada estado (D, L, ±E), obtenga las combinaciones ${e.norma === 'cec' ? 'del CEC 2001' : 'de la NEC-2015'}, la cuantía de cada extremo y el armado.`;
  },

  resolver(e) {
    const c = calcular(e);
    const pasos = [], graficos = [], resultados = {};
    if (!c.directo) {
      const st = c.st, nombres = c.viva2 ? ['D', 'L+', 'L-', 'E→', 'E←'] : ['D', 'L+', 'E→', 'E←'];
      pasos.push({ id: 'estados', grupo: 'Estados de carga', titulo: 'Fuerzas en la columna por estado de carga', valor: null, pedir: false, norma: 'Cap. 2, sección 2.7.2, paso 1',
        tabla: { columnas: ['Estado', 'P (T)', 'M arriba (T·m)', 'M abajo (T·m)'], filas: nombres.map(k => [c.viva2 ? k.replace('-', '−') : (k === 'L+' ? 'L' : k), n(st[k].P, 2), n(st[k].Ms, 2), n(st[k].Mi, 2)]) } });
      const c0 = c.combos[0];
      const sus = (campo) => c0.t.map(([k, nom]) => `${r4(k)}(${n(st[nom][campo], 2)})`).join(' + ').replace(/\+ -/g, '- ');
      pasos.push({ id: 'Pu1', grupo: `Muestra: ${c0.nombre}`, titulo: 'Carga axial', formula: `P_u = ${c0.nombre.replace(/→/g, '\\rightarrow').replace(/←/g, '\\leftarrow')}`, sustitucion: `P_u = ${sus('P')}`, valor: c0.P, decimales: 2, unidad: 'T', pedir: true });
      pasos.push({ id: 'Mus1', grupo: `Muestra: ${c0.nombre}`, titulo: 'Momento arriba', formula: 'M_{us}', sustitucion: `M_{us} = ${sus('Ms')}`, valor: c0.Ms, decimales: 2, unidad: 'T·m', pedir: true });
      pasos.push({ id: 'Mui1', grupo: `Muestra: ${c0.nombre}`, titulo: 'Momento abajo', formula: 'M_{ui}', sustitucion: `M_{ui} = ${sus('Mi')}`, valor: c0.Mi, decimales: 2, unidad: 'T·m', pedir: true });
      pasos.push({ id: 'tablaComb', grupo: 'Combinaciones', titulo: 'Combinaciones y cuantía de cada extremo', valor: null, pedir: false, norma: e.norma === 'cec' ? 'CEC 2001 (Cap. 2)' : 'NEC-SE-CG 3.4.3',
        tabla: { columnas: ['Combinación', 'Pu (T)', 'Mus (T·m)', 'ρs (%)', 'Mui (T·m)', 'ρi (%)'], filas: c.combos.map(cb => [cb.nombre, n(cb.P, 2), n(cb.Ms, 2), Number.isNaN(cb.rs) ? '> 8' : n(cb.rs * 100, 2), n(cb.Mi, 2), Number.isNaN(cb.ri) ? '> 8' : n(cb.ri * 100, 2)]),
          muestra: 'Cada par (Pu, Mu) se ubica en el diagrama de interacción: ρ es la menor cuantía cuya curva φPn-φMn encierra el punto (en clase se lee de los ábacos).' } });
      pasos.push({ id: 'rhoCrit', grupo: 'Cuantía', titulo: 'Cuantía de la combinación crítica', formula: '\\rho = \\text{máx}(\\rho_{us}, \\rho_{ui})', sustitucion: `\\rho = ${n(c.rhoCalc * 100, 2)}\\ \\%\\ (${c.critica.nombre})`, valor: c.rhoCalc * 100, decimales: 2, unidad: '%', pedir: true, nota: c.rhoCalc < 0.01 ? 'Menor que el 1 %: se usa la mínima, 1 %.' : '' });
      Object.assign(resultados, { Pu: c.combos.map(cb => cb.P), Mus: c.combos.map(cb => cb.Ms), Mui: c.combos.map(cb => cb.Mi), rhoCalc: c.rhoCalc * 100 });
      // El diagrama de interacción con los puntos se dibuja en dibujarResultado.
      resultados.phiPnMax = diagrama(e, c.rho).phiPnMax;
    }
    const rho = c.rho;
    const cumple = (lim) => rho <= lim + 1e-9 ? 'cumple' : 'NO cumple';
    pasos.push({ id: 'limites', grupo: 'Cuantía', titulo: 'Verificar la cuantía con las dos normas', formula: '\\text{ACI: } 1\\,\\% \\le \\rho \\le 6\\,\\%\\qquad \\text{NEC: } \\rho \\le 3\\,\\%', sustitucion: `\\rho = ${n(rho * 100, 2)}\\ \\%`, valor: rho * 100, decimales: 2, unidad: '%',
      norma: 'ACI 318-19 10.6.1.1 y 18.7.4.1; NEC-SE-HM 4.3.3 (citada por el profesor en el Ej. 2.4)', pedir: false,
      tabla: { columnas: ['Norma', 'Límite', '¿Cumple?'], filas: [
        ['ACI 318-19 10.6.1.1 (mínimo)', 'ρ ≥ 1 %', rho >= 0.01 - 1e-9 ? 'cumple' : 'NO cumple: use 1 %'],
        ['ACI 318-19 18.7.4.1 (pórtico especial)', 'ρ ≤ 6 %', cumple(0.06)],
        ['NEC-SE-HM 4.3.3', 'ρ ≤ 3 %', cumple(0.03)]
      ] },
      nota: rho > 0.03 + 1e-9 ? 'Supera el 3 % de la NEC: aumente la sección.' : 'Dentro de los límites de las dos normas.' });
    const As = rho * c.Ag;
    pasos.push({ id: 'As', grupo: 'Armado', titulo: 'Área de acero', formula: 'A_s = \\rho\\,b\\,h', sustitucion: `A_s = ${r4(rho)} \\times ${r4(e.b)} \\times ${r4(e.h)}`, valor: As, decimales: 2, unidad: 'cm²', norma: 'Cap. 2, Ej. 2.4', pedir: true });
    const db = Number(e.barra), Ab = VARILLAS[db];
    const nb = As / Ab;
    let N = Math.max(4, Math.ceil(nb - 1e-9));
    if (N % 2) N++; // armado simétrico
    pasos.push({ id: 'nb', grupo: 'Armado', titulo: `Número de barras de ${db} mm`, formula: 'n = \\dfrac{A_s}{A_b}', sustitucion: `n = \\dfrac{${n(As, 2)}}{${r4(Ab)}}`, valor: nb, decimales: 2, unidad: '', pedir: true, nota: `Adoptar ${N} φ ${db} mm (As = ${n(N * Ab, 2)} cm², ρ = ${n(N * Ab / c.Ag * 100, 2)} %), repartidas en el perímetro.` });
    const z = confinamiento(e, N);
    const gD = 'Detallado (ACI 318-19 cap. 18: de la norma, no del material del profesor)';
    pasos.push({ id: 'lo', grupo: gD, titulo: 'Longitud de la zona confinada en cada extremo', formula: 'l_o \\ge \\text{máx}\\left(h_{máx};\\ \\dfrac{H_n}{6};\\ 45\\ \\text{cm}\\right)', sustitucion: `l_o = \\text{máx}(${r4(z.hmax)};\\ ${n(z.Hn * 100 / 6, 1)};\\ 45)`, valor: z.lo, decimales: 0, unidad: 'cm', norma: 'ACI 318-19 18.7.5.1', pedir: true, nota: 'Se redondea hacia arriba a 5 cm.' });
    pasos.push({ id: 'hx', grupo: gD, titulo: 'Separación entre barras con soporte lateral', formula: 'h_x \\le 35\\ \\text{cm}', sustitucion: `h_x = ${n(z.hx, 1)}\\ \\text{cm}\\ (${z.nh}\\ \\text{barras en las caras de } ${e.h}\\ \\text{cm},\\ ${z.nb}\\ \\text{en las de } ${e.b}\\ \\text{cm})`, valor: z.hx, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 18.7.5.2', pedir: false, nota: z.hx <= 35 ? 'Con un gancho suplementario en cada barra intermedia todas quedan soportadas.' : 'Supera 35 cm: agregue barras intermedias.' });
    pasos.push({ id: 'so', grupo: gD, titulo: 'Separación de estribos en la zona confinada', formula: 's_o \\le \\text{mín}\\left(\\dfrac{b_{mín}}{4};\\ 6\\,d_b;\\ s_0\\right),\\quad s_0 = 10 + \\dfrac{35 - h_x}{3},\\ 10 \\le s_0 \\le 15\\ \\text{cm}', sustitucion: `s_o = \\text{mín}(${n(z.bmin / 4, 1)};\\ ${n(6 * db / 10, 1)};\\ ${n(z.s0, 1)})`, valor: z.so, decimales: 0, unidad: 'cm', norma: 'ACI 318-19 18.7.5.3', pedir: true, nota: 'Se adopta el entero inferior.' });
    pasos.push({ id: 'sFuera', grupo: gD, titulo: 'Separación de estribos fuera de la zona confinada', formula: 's \\le \\text{mín}(6\\,d_b;\\ 15\\ \\text{cm})', sustitucion: `s = \\text{mín}(${n(6 * db / 10, 1)};\\ 15)`, valor: z.s, decimales: 0, unidad: 'cm', norma: 'ACI 318-19 18.7.5.5', pedir: true });
    pasos.push({ id: 'detalle', grupo: gD, titulo: 'Otras reglas', valor: null, pedir: false,
      tabla: { columnas: ['Regla'], filas: [
        ['Mínimo 4 barras en columnas rectangulares con estribos (ACI 318-19 10.7.3.1).'],
        ['Separación libre entre barras longitudinales ≥ máx(4 cm, 1.5db) (ACI 318-19 25.2.3).'],
        ['Las cuantías de la tarea se leen de ábacos de interacción; el diagrama de esta página es equivalente.']
      ] } });
    Object.assign(resultados, { rho: rho * 100, As, nb, N, lo: z.lo, so: z.so, s: z.s });
    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { origen: el(['tabla', 'directo']), norma: 'nec', objetivo: 'cuantia', rho: el([1.1, 1.25, 1.6, 2.0]), P_D: -el([20, 35, 50]), Ms_D: el([2, 3, 4]), Mi_D: -el([1, 1.5, 2]), P_L: -el([5, 8, 12]), Ms_L: el([0.8, 1.2]), Mi_L: -el([0.4, 0.6]),
      alternancia: 'no', P_L2: -2, Ms_L2: 0.9, Mi_L2: -0.4, P_E: el([2, 4, 6]), Ms_E: -el([4, 6, 8]), Mi_E: el([6, 8, 10]), b: el([35, 40, 45]), h: el([40, 45, 50]), dp: 6, nc: 3, fc: el([240, 280]), fy: 4200, barra: el([16, 18, 20]), limite: 'aci-sismo', factorL: '1' };
  }
};

// Reparto de N barras en el perímetro (igual que el dibujo): nh por cara de largo h, nb por cara de largo b.
function reparto(N) {
  let nh = Math.floor((N + 4) / 4), nb = nh;
  const resto = N - (2 * nh + 2 * nb - 4);
  if (resto > 0) nh += resto / 2;
  return { nh, nb };
}
// Zona confinada de columnas (ACI 318-19 18.7.5; de la norma, no del material del profesor).
function confinamiento(e, N) {
  const b = Number(e.b), h = Number(e.h), dp = Number(e.dp) || 6, db = Number(e.barra), Hn = Number(e.Hn) || 3;
  const { nh, nb } = reparto(N);
  const hx = Math.max((h - 2 * dp) / (nh - 1), (b - 2 * dp) / (nb - 1));
  const hmax = Math.max(b, h), bmin = Math.min(b, h);
  const lo = Math.ceil(Math.max(hmax, Hn * 100 / 6, 45) / 5 - 1e-9) * 5;
  const s0 = Math.min(15, Math.max(10, 10 + (35 - hx) / 3));
  const so = Math.floor(Math.min(bmin / 4, 6 * db / 10, s0) + 1e-9);
  const s = Math.floor(Math.min(6 * db / 10, 15) + 1e-9);
  return { nh, nb, hx, hmax, bmin, lo, s0, so, s, Hn };
}

// ---------- Dibujos ----------
function barrasAdoptadas(e, rho) {
  const As = rho * Number(e.b) * Number(e.h), Ab = VARILLAS[Number(e.barra)];
  let N = Math.max(4, Math.ceil(As / Ab - 1e-9)); if (N % 2) N++;
  return N;
}
modulo.dibujarDatos = function (e, sis) {
  const figs = [];
  figs.push(figura('Sección de la columna: datos', seccionColumna({ b: e.b, h: e.h, dp: e.origen === 'directo' ? 6 : e.dp, modo: 'datos', texto: `f'c = ${e.fc} kgf/cm²; fy = ${e.fy} kgf/cm²`, texto2: e.origen === 'directo' ? `Cuantía dada: ρ = ${e.rho} %` : '' }, sis)));
  if (e.origen === 'tabla') {
    const est = [{ nombre: 'D', P: e.P_D, Ms: e.Ms_D, Mi: e.Mi_D }, { nombre: e.alternancia === 'si' ? 'L+' : 'L', P: e.P_L, Ms: e.Ms_L, Mi: e.Mi_L }];
    if (e.alternancia === 'si') est.push({ nombre: 'L−', P: e.P_L2, Ms: e.Ms_L2, Mi: e.Mi_L2 });
    est.push({ nombre: 'E→', P: e.P_E, Ms: e.Ms_E, Mi: e.Mi_E }, { nombre: 'E←', P: -Number(e.P_E), Ms: -Number(e.Ms_E), Mi: -Number(e.Mi_E) });
    figs.push(figura('Elevación: cargas P y momentos de cada estado', elevacionColumna({ Hn: e.Hn, h: e.h, estados: est }, sis)));
  } else if (e.origen === 'portico') {
    const vanos = lista(e.vanos), alturas = lista(e.alturas);
    figs.push(figura('Pórtico: cargas y columna analizada', portico({ vanos, alturas, fuerzas: lista(e.fuerzas), qD: e.qD, qL: e.qL, resaltar: { tipo: 'columna', piso: Math.round(Number(e.piso)), eje: Math.round(Number(e.eje)) } }, sis), { nota: 'La columna analizada está resaltada. La carga viva se alterna por vanos (L+ y L−).' }));
  }
  return figs;
};
modulo.dibujarResultado = function (e, r, sis) {
  const figs = [];
  const c = calcular(e);
  const rho = c.rho, N = barrasAdoptadas(e, rho);
  const z = confinamiento(e, N);
  figs.push(figura('Sección armada', seccionColumna({ b: e.b, h: e.h, dp: Number(e.dp) || 6, N, db: e.barra, estDb: e.estribo, modo: 'resultado', texto: `${N} φ${e.barra} mm (ρ = ${(N * VARILLAS[Number(e.barra)] / (e.b * e.h) * 100).toFixed(2)} %)`, texto2: `Estribo φ${e.estribo} mm + ganchos suplementarios` }, sis)));
  figs.push(figura('Elevación: zona confinada y separación de estribos', elevacionColumna({ modo: 'resultado', Hn: z.Hn, h: e.h, lo: z.lo, so: z.so, s: z.s }, sis), { nota: 'ACI 318-19 18.7.5 (de la norma, no del material del profesor).' }));
  if (!c.directo) {
    const dg = diagrama(e, rho);
    const crit = c.critica;
    const otros = c.combos.filter(cb => cb !== crit);
    const pts = (cb) => [{ x: Math.abs(cb.Ms), y: -cb.P, etiqueta: `${cb.nombre} (arriba)` }, { x: Math.abs(cb.Mi), y: -cb.P, etiqueta: `${cb.nombre} (abajo)` }];
    const def = { titulo: '', ejeX: 'φMn, Mu (T·m)', ejeY: 'φPn, Pu (T)', nombreX: 'M', nombreY: 'P', unidadX: 'T·m', unidadValorY: 'T', decimalesY: 1, ceroMarcado: true, alto: 360,
      series: [
        { nombre: `φPn-φMn (ρ = ${(rho * 100).toFixed(2)} %)`, puntos: dg.pts.map(p => ({ x: p.phiMn, y: p.phiPn })), color: 0, destacada: true },
        { nombre: 'Pn-Mn (nominal)', puntos: dg.pts.map(p => ({ x: p.Mn, y: Math.min(p.Pn, dg.PnMax) })), discontinua: true, color: 2 },
        { nombre: 'Combinaciones (arriba y abajo)', puntos: otros.flatMap(pts), marcadores: true, color: 3 },
        { nombre: `Crítica: ${crit.nombre}`, puntos: pts(crit), marcadores: true, destacada: true, color: 1 }
      ] };
    figs.push(figura('Diagrama de interacción P-M con las combinaciones', grafXY(def, sis), { nota: 'P positivo = compresión en este diagrama. Pase el dedo o el cursor por un punto para ver su combinación. La crítica es la que pide mayor cuantía.' }));
  }
  return figs;
};

export default modulo;
export { diagrama, phiMnEn, rhoRequerida, calcular };
