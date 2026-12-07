// Módulo 11: Método del portal (fuerzas sísmicas en un pórtico).
// Procedimiento: CAPITULO 5 Parte 3 IE 2024.pdf, pp. 31-39 de la numeración del capítulo (Ej. 5.4).
// Hipótesis: columna interior = 2 × exterior; puntos de inflexión a media altura de columnas y media luz de vigas.
// Unidades base: T, m.

import { figura, portico, elevacionEdificio } from '../dibujo.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const suma = (a) => a.reduce((s, x) => s + Number(x), 0);

// Resuelve el pórtico completo. pisos indexados desde 0 (piso 1).
function analizar(e) {
  const L = e.vanos.map(Number), h = e.alturas.map(Number), F = e.fuerzas.map(Number);
  const nv = L.length, N = h.length, partes = 2 * nv;
  const V = F.map((_, i) => suma(F.slice(i)));           // cortante de cada entrepiso
  const Vext = V.map(v => v / partes), Vint = V.map(v => 2 * v / partes);
  const Mcol = (i, j) => ((j === 0 || j === nv) ? Vext[i] : Vint[i]) * h[i] / 2; // momento en extremo de columna j del entrepiso i
  // vigas: nivel i = techo del entrepiso i
  const vigas = [];
  for (let i = 0; i < N; i++) {
    const fila = [];
    let Mizq = 0; // momento que llega al nudo desde la viga de la izquierda
    for (let j = 0; j < nv; j++) {
      const sumaCol = Mcol(i, j) + (i + 1 < N ? Mcol(i + 1, j) : 0);
      const Mv = sumaCol - Mizq;
      const Vv = 2 * Mv / L[j];
      const ln = L[j] - Number(e.bcol);
      const Mcara = Mv * (ln / 2) / (L[j] / 2);
      fila.push({ Mv, Vv, Mcara, ln, sumaCol, Mizq });
      Mizq = Mv;
    }
    vigas.push(fila);
  }
  // fuerza axial en columnas exteriores por el sismo (suma de cortantes de vigas que llegan, desde arriba)
  const axialExt = [];
  for (let i = N - 1; i >= 0; i--) axialExt[i] = (axialExt[i + 1] || 0) + vigas[i][0].Vv;
  return { L, h, F, nv, N, partes, V, Vext, Vint, vigas, axialExt, Mcol };
}

const modulo = {
  id: 'portal',
  nombre: 'Método del portal',
  tema: 'cap5-portal',
  parcial: 2,
  normas: ['Cap. 5 ec. (5.27) y (5.28)'],
  fuente: 'CAPITULO 5 Parte 3 IE 2024.pdf, pp. 31-39 (numeración del capítulo)',

  situaciones: [],
  objetivos: [{ id: 'portal', texto: 'Cortantes y momentos sísmicos en columnas y vigas' }],

  entradas: [
    { id: 'vanos', etiqueta: 'Luces de los vanos (entre ejes)', tipo: 'lista', defecto: [6, 7, 6], min: 1, max: 20, unidad: 'm', largoMax: 12, ayuda: 'Ej. 5.4: 6; 7; 6' },
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso, desde el piso 1', tipo: 'lista', defecto: [4, 3, 3, 3, 3], min: 2, max: 8, unidad: 'm', largoMax: 25 },
    { id: 'fuerzas', etiqueta: 'Fuerza sísmica que llega al pórtico en cada piso, desde el piso 1', simbolo: 'F_i', tipo: 'lista', defecto: [2.2, 3.8, 5.5, 7.2, 7.2], min: 0, max: 100000, unidad: 'T', largoMax: 25, ayuda: 'Fuerza del piso dividida para el número de pórticos (o según su rigidez).' },
    { id: 'bcol', etiqueta: 'Ancho de columna (para el momento en la cara)', simbolo: 'b_c', tipo: 'numero', defecto: 0.4, min: 0, max: 1.5, unidad: 'm' },
    { id: 'pisoMuestra', etiqueta: 'Piso que quiere resolver paso a paso', tipo: 'numero', defecto: 4, min: 1, max: 25, unidad: '', ayuda: 'Las tablas muestran todos los pisos.' }
  ],

  verificar(e) {
    const m = [];
    if (e.alturas.length !== e.fuerzas.length) m.push({ tipo: 'error', mensaje: `Hay ${e.alturas.length} alturas y ${e.fuerzas.length} fuerzas: deben ser la misma cantidad.` });
    if (e.alturas.length > 25) m.push({ tipo: 'aviso', mensaje: 'El método del portal es aceptable hasta unos 25 pisos (Cap. 5 Parte 3).' });
    if (Number(e.pisoMuestra) > e.alturas.length) m.push({ tipo: 'error', mensaje: 'El piso de muestra no existe.' });
    const L = e.vanos.map(Number);
    if (Math.max(...L) > 1.5 * Math.min(...L)) m.push({ tipo: 'aviso', mensaje: 'Vanos muy distintos: el método supone pórticos regulares; el resultado es más aproximado.' });
    return m;
  },

  enunciado(e) {
    return `Pórtico de ${e.vanos.length} vanos (${e.vanos.join(', ')} m) y ${e.alturas.length} pisos (entrepisos de ${e.alturas.join(', ')} m), con fuerzas sísmicas de ${e.fuerzas.map(r4).join(', ')} T desde el piso 1. Resuelva con el método del portal; columnas de ${e.bcol} m.`;
  },

  resolver(e) {
    const a = analizar(e);
    const pasos = [], resultados = { piso: {} };
    const i = Math.round(Number(e.pisoMuestra)) - 1, N = a.N, p = i + 1;
    const g = `Piso ${p} (muestra)`;
    pasos.push({ id: 'partes', grupo: 'Reparto del cortante', titulo: 'Partes de cortante del pórtico', formula: '2\\cdot 1 + (n_{col}-2)\\cdot 2 = 2\\,n_{vanos}', sustitucion: `${a.nv} \\text{ vanos} \\Rightarrow 2 \\times ${a.nv}`, valor: a.partes, decimales: 0, unidad: '', pedir: true, pista: 'Exteriores toman 1 parte; interiores toman 2.' });
    pasos.push({ id: 'V', grupo: g, titulo: `Cortante del entrepiso ${p}`, formula: 'V_x = \\sum_{i \\ge x} F_i', sustitucion: `V_{${p}} = ${a.F.slice(i).map(r4).join(' + ')}`, valor: a.V[i], decimales: 2, unidad: 'T', pedir: true });
    pasos.push({ id: 'Vext', grupo: g, titulo: 'Cortante en columna exterior', formula: `V_{ext} = \\dfrac{V_x}{${a.partes}}`, sustitucion: `V_{ext} = \\dfrac{${n(a.V[i])}}{${a.partes}}`, valor: a.Vext[i], decimales: 2, unidad: 'T', pedir: true });
    if (a.nv > 1) pasos.push({ id: 'Vint', grupo: g, titulo: 'Cortante en columna interior', formula: 'V_{int} = 2\\,V_{ext}', sustitucion: `V_{int} = 2 \\times ${n(a.Vext[i])}`, valor: a.Vint[i], decimales: 2, unidad: 'T', pedir: true });
    pasos.push({ id: 'Mext', grupo: g, titulo: 'Momento en columna exterior', formula: 'M_c = V_c\\,\\dfrac{h}{2}\\quad(5.27)', sustitucion: `M_c = ${n(a.Vext[i])} \\times \\dfrac{${r4(a.h[i])}}{2}`, valor: a.Mcol(i, 0), decimales: 2, unidad: 'T·m', norma: 'Cap. 5 ec. (5.27)', pedir: true });
    const v = a.vigas[i][0];
    pasos.push({ id: 'Mv', grupo: g, titulo: `Momento en la viga exterior (nivel ${p}, nudo exterior)`, formula: 'M_v = M_{c,arriba} + M_{c,abajo}', sustitucion: i + 1 < N ? `M_v = ${n(a.Mcol(i + 1, 0))} + ${n(a.Mcol(i, 0))}` : `M_v = ${n(a.Mcol(i, 0))}\\ \\text{(último piso: solo columna de abajo)}`, valor: v.Mv, decimales: 2, unidad: 'T·m', pedir: true, pista: 'Equilibrio del nudo: lo que entregan las columnas lo toma la viga.' });
    pasos.push({ id: 'Vv', grupo: g, titulo: 'Cortante en la viga exterior', formula: 'V_v = \\dfrac{M_v}{l/2}\\quad(5.28)', sustitucion: `V_v = \\dfrac{${n(v.Mv)}}{${r4(a.L[0])}/2}`, valor: v.Vv, decimales: 2, unidad: 'T', norma: 'Cap. 5 ec. (5.28)', pedir: true });
    pasos.push({ id: 'Mcara', grupo: g, titulo: 'Momento en la cara de la columna', formula: 'M_{cara} = M_v\\,\\dfrac{l_n/2}{l/2}', sustitucion: `M_{cara} = ${n(v.Mv)} \\times \\dfrac{${r4(v.ln / 2)}}{${r4(a.L[0] / 2)}}`, valor: v.Mcara, decimales: 2, unidad: 'T·m', pedir: true, nota: `ln = ${r4(a.L[0])} − ${r4(e.bcol)} = ${r4(v.ln)} m (luz libre).` });

    const filasC = [], filasV = [];
    for (let k = N - 1; k >= 0; k--) {
      filasC.push([k + 1, n(a.F[k]), n(a.V[k]), n(a.Vext[k]), a.nv > 1 ? n(a.Vint[k]) : '—', n(a.Mcol(k, 0)), a.nv > 1 ? n(a.Mcol(k, 1)) : '—']);
      a.vigas[k].forEach((b, j) => filasV.push([k + 1, `${j + 1} (${r4(a.L[j])} m)`, n(b.Mv), n(b.Vv), n(b.Mcara)]));
      resultados.piso[k + 1] = { V: a.V[k], Vext: a.Vext[k], Vint: a.Vint[k], Mext: a.Mcol(k, 0), Mint: a.nv > 1 ? a.Mcol(k, 1) : null, Mv: a.vigas[k][0].Mv, Vv: a.vigas[k][0].Vv, Mcara: a.vigas[k][0].Mcara, axialExt: a.axialExt[k] };
    }
    pasos.push({ id: 'tabla-col', grupo: 'Todos los pisos', titulo: 'Columnas', valor: null, pedir: false, tabla: { columnas: ['Piso', 'F (T)', 'V piso (T)', 'V ext (T)', 'V int (T)', 'M ext (T·m)', 'M int (T·m)'], filas: filasC, muestra: `piso ${p}: V ext = ${n(a.V[i])}/${a.partes} = ${n(a.Vext[i])} T; M = ${n(a.Vext[i])} × ${r4(a.h[i])}/2 = ${n(a.Mcol(i, 0))} T·m` } });
    pasos.push({ id: 'tabla-vig', grupo: 'Todos los pisos', titulo: 'Vigas (momento en el eje del nudo, cortante y momento en la cara)', valor: null, pedir: false, tabla: { columnas: ['Nivel', 'Vano', 'M eje (T·m)', 'V (T)', 'M cara (T·m)'], filas: filasV, muestra: 'Nudo interior: M viga derecha = M col arriba + M col abajo − M viga izquierda.' } });
    resultados.partes = a.partes;
    return { pasos, graficos: [], resultados, series: {} };
  },

  aleatorio() {
    const el = (x) => x[Math.floor(Math.random() * x.length)];
    const N = el([3, 4, 5]), nv = el([2, 3, 3, 4]);
    const vanos = Array.from({ length: nv }, () => el([5, 6, 6, 7]));
    const alturas = Array.from({ length: N }, (_, k) => k === 0 ? el([3.5, 4]) : 3);
    const top = el([4, 5, 6, 7, 8]);
    const fuerzas = Array.from({ length: N }, (_, k) => Math.round(top * (k + 1) / N * 10) / 10);
    return { objetivo: 'portal', vanos, alturas, fuerzas, bcol: el([0.35, 0.4, 0.45]), pisoMuestra: el(Array.from({ length: N }, (_, k) => k + 1)) };
  }
};

// ---------- Dibujos ----------
const arr = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[;\s]+/).filter(Boolean)).map(Number);
modulo.dibujarDatos = function (e, sis) {
  return [figura('Pórtico: luces, alturas y fuerzas sísmicas', portico({ vanos: arr(e.vanos), alturas: arr(e.alturas), fuerzas: arr(e.fuerzas) }, sis),
    { nota: 'Fuerzas aplicadas en cada nivel (las que llegan a este pórtico). Bases empotradas.' })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const a = analizar({ ...e, vanos: arr(e.vanos), alturas: arr(e.alturas), fuerzas: arr(e.fuerzas) });
  const columnas = [], vigas = [], cortantes = [];
  for (let i = 0; i < a.N; i++) {
    columnas.push(Array.from({ length: a.nv + 1 }, (_, j) => a.Mcol(i, j)));
    cortantes.push(Array.from({ length: a.nv + 1 }, (_, j) => (j === 0 || j === a.nv) ? a.Vext[i] : a.Vint[i]));
    vigas.push(a.vigas[i].map(v => v.Mv));
  }
  return [
    figura('Momentos sísmicos en columnas y vigas (método del portal)', portico({ vanos: a.L, alturas: a.h, fuerzas: a.F, momentos: { columnas, vigas }, cortantes }, sis),
      { nota: 'Azul: columnas; naranja: vigas. M = 0 a media altura de cada columna y a media luz de cada viga (puntos de inflexión supuestos). Pase el dedo o el cursor por un elemento para ver M y V.' }),
    figura('Fuerzas por piso y cortante de entrepiso', elevacionEdificio({ alturas: a.h, fuerzas: a.F, cortantes: a.V }, sis),
      { nota: `Vx = suma de las fuerzas desde el piso x hacia arriba. Cada columna exterior toma Vx/${a.partes}; cada interior, 2Vx/${a.partes}.` })
  ];
};

export default modulo;
export { analizar };
