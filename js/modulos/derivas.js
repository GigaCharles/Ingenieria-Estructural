// Módulo 12: Derivas de piso y efecto P-Δ (NEC-2015 y ASCE 7-16).
// Procedimiento: CAPITULO 5 Parte 3 IE 2024.pdf, pp. 56-64 de la numeración del capítulo.
// Unidades base: T, m; desplazamientos en cm.

import { figura, elevacionEdificio, barras } from '../dibujo.js';

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));

const limitesASCE = {
  'hasta4': { texto: 'Hasta 4 pisos, con tabiques y cielos diseñados para la deriva', v: { 'I-II': 0.025, 'III': 0.020, 'IV': 0.015 } },
  'voladizo': { texto: 'Muros de corte de mampostería en voladizo', v: { 'I-II': 0.010, 'III': 0.010, 'IV': 0.010 } },
  'mamposteria': { texto: 'Otros muros de corte de mampostería', v: { 'I-II': 0.007, 'III': 0.007, 'IV': 0.007 } },
  'otras': { texto: 'Todas las demás estructuras', v: { 'I-II': 0.020, 'III': 0.015, 'IV': 0.010 } }
};
const riesgo = (Ie) => Number(Ie) >= 1.5 ? 'IV' : Number(Ie) >= 1.25 ? 'III' : 'I-II';
const usaNEC = (e) => e.norma === 'nec';

function analizar(e) {
  const h = e.alturas.map(Number), de = e.desplazamientos.map(Number);
  const N = h.length;
  const amp = usaNEC(e) ? 0.75 * Number(e.R) : Number(e.Cd) / Number(e.Ie);
  const di = de.map(x => amp * x);
  const Di = di.map((x, i) => x - (i ? di[i - 1] : 0));      // cm, inelástico
  const De = de.map((x, i) => x - (i ? de[i - 1] : 0));      // cm, elástico
  const th = Di.map((x, i) => x / (h[i] * 100));
  const lim = usaNEC(e) ? Number(e.limiteNEC) : limitesASCE[e.tipoASCE].v[riesgo(e.Ie)];
  const res = { h, de, di, Di, De, th, amp, lim, N };
  if (e.objetivo === 'pdelta') {
    const P = e.cargas.map(Number), V = e.cortantes.map(Number);
    if (usaNEC(e)) {
      const base = e.deltaNEC === 'inelastico' ? Di : De;
      res.Q = P.map((p, i) => p * base[i] / 100 / (V[i] * h[i]));
      res.f = res.Q.map(q => q < 0.1 ? 1 : (q < 0.3 ? 1 / (1 - q) : null));
    } else {
      const beta = 1;
      res.amax = Math.min(0.5 / (beta * Number(e.Cd)), 0.25);
      res.Q = P.map((p, i) => p * th[i] * Number(e.Ie) / (V[i] * Number(e.Cd)));
      res.f = res.Q.map(a => a <= 0.1 ? 1 : (a <= res.amax ? 1 / (1 - a) : null));
    }
  }
  return res;
}

const arr = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[;\s]+/).filter(Boolean)).map(Number);

const modulo = {
  id: 'derivas',
  nombre: 'Derivas de piso y efecto P-Δ',
  tema: 'cap5-derivas',
  parcial: 2,
  normas: ['NEC-SE-DS 2015 (6.3.8, 6.3.9, Tabla 8)', 'ASCE 7-16 (12.8.6, 12.8.7, Tabla 12.12-1)'],
  fuente: 'CAPITULO 5 Parte 3 IE 2024.pdf, pp. 56-64 (numeración del capítulo)',

  situaciones: [
    { id: 'norma', etiqueta: 'Norma', defecto: 'nec', opciones: [{ valor: 'nec', texto: 'NEC-2015' }, { valor: 'asce', texto: 'ASCE 7-16' }] }
  ],
  objetivos: [
    { id: 'derivas', texto: 'Derivas inelásticas y control' },
    { id: 'pdelta', texto: 'Derivas y efecto P-Δ' }
  ],

  entradas: [
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso, desde el piso 1', tipo: 'lista', defecto: [4, 3, 3, 3, 3], min: 2, max: 8, unidad: 'm', largoMax: 40 },
    { id: 'desplazamientos', etiqueta: 'Desplazamientos elásticos δxe de cada piso (acumulados, desde el piso 1)', simbolo: '\\delta_{xe}', tipo: 'lista', defecto: [0.30, 0.55, 0.78, 0.96, 1.08], min: 0, max: 500, unidad: 'cm', largoMax: 40, ayuda: 'Salen del análisis (SAP2000) con las fuerzas reducidas.' },
    { id: 'R', etiqueta: 'Factor de reducción', simbolo: 'R', tipo: 'numero', defecto: 8, min: 1, max: 8, unidad: '', normas: ['nec'], norma: 'NEC-SE-DS Tablas 15-16' },
    { id: 'limiteNEC', etiqueta: 'Material de la estructura', tipo: 'opcion', defecto: 0.02, normas: ['nec'], norma: 'NEC-SE-DS 4.2.2 (Cap. 5: Tabla 8)',
      opciones: [{ valor: 0.02, texto: 'Hormigón armado, acero o madera (0.02)' }, { valor: 0.01, texto: 'Mampostería (0.01)' }] },
    { id: 'Cd', etiqueta: 'Factor de amplificación de desplazamientos', simbolo: 'C_d', tipo: 'numero', defecto: 5.5, min: 1, max: 8, unidad: '', normas: ['asce'], norma: 'ASCE 7-16 Tabla 12.2-1', ayuda: 'Pórticos especiales de hormigón (C5): 5.5.' },
    { id: 'Ie', etiqueta: 'Factor de importancia', simbolo: 'I_e', tipo: 'opcion', defecto: 1.0, normas: ['asce'], norma: 'ASCE 7-16 Tabla 1.5-2',
      opciones: [{ valor: 1.0, texto: 'Riesgo I o II (1.0)' }, { valor: 1.25, texto: 'Riesgo III (1.25)' }, { valor: 1.5, texto: 'Riesgo IV (1.5)' }] },
    { id: 'tipoASCE', etiqueta: 'Tipo de estructura (límite de deriva)', tipo: 'opcion', defecto: 'otras', normas: ['asce'], norma: 'ASCE 7-16 Tabla 12.12-1',
      opciones: Object.entries(limitesASCE).map(([k, x]) => ({ valor: k, texto: x.texto })) },
    { id: 'cargas', etiqueta: 'Carga vertical total sobre cada piso Px, desde el piso 1', simbolo: 'P_x', tipo: 'lista', defecto: [938, 743, 548, 353, 158], min: 0, max: 1e6, unidad: 'T', largoMax: 40, objetivos: ['pdelta'], ayuda: 'Peso de ese piso y de todos los de arriba (sin mayorar).' },
    { id: 'cortantes', etiqueta: 'Cortante sísmico de cada piso Vx, desde el piso 1', simbolo: 'V_x', tipo: 'lista', defecto: [84.4, 77.8, 65.7, 47.8, 24.1], min: 0.001, max: 1e6, unidad: 'T', largoMax: 40, objetivos: ['pdelta'] },
    { id: 'deltaNEC', etiqueta: 'Δi en el índice de estabilidad Qi', tipo: 'opcion', defecto: 'elastico', normas: ['nec'], objetivos: ['pdelta'],
      opciones: [{ valor: 'elastico', texto: 'Desplazamiento relativo elástico ΔE (NEC-SE-DS 6.3.8)' }, { valor: 'inelastico', texto: 'Desplazamiento relativo inelástico' }], ayuda: 'La NEC usa la deriva elástica ΔE en Qi.' }
  ],

  visible(c, e) {
    if (c.normas && !c.normas.includes(e.norma)) return false;
    if (c.objetivos && !c.objetivos.includes(e.objetivo)) return false;
    return true;
  },

  verificar(e) {
    const m = [];
    const N = e.alturas.length;
    if (e.desplazamientos.length !== N) m.push({ tipo: 'error', mensaje: `Hay ${N} alturas y ${e.desplazamientos.length} desplazamientos: deben ser la misma cantidad.` });
    if (e.objetivo === 'pdelta' && (e.cargas.length !== N || e.cortantes.length !== N)) m.push({ tipo: 'error', mensaje: 'Para P-Δ ingrese una carga P y un cortante V por piso.' });
    if (m.length) return m;
    if (e.desplazamientos.some((x, i) => i && x < e.desplazamientos[i - 1])) m.push({ tipo: 'aviso', mensaje: 'Los desplazamientos deben ser acumulados (cada piso respecto a la base), así que normalmente crecen con la altura.' });
    if (usaNEC(e) && e.objetivo === 'pdelta') m.push({ tipo: 'aviso', mensaje: 'Qi se calcula con la deriva elástica ΔE (NEC-SE-DS 6.3.8: fP-Δ se aplica a ΔEi). Ojo: el apunte del profesor (Cap. 5 Parte 3, p. 64) dice que fP-Δ multiplica las derivas inelásticas.' });
    return m;
  },

  enunciado(e) {
    const s = usaNEC(e) ? `NEC-2015, R = ${e.R}` : `ASCE 7-16, Cd = ${e.Cd}, Ie = ${e.Ie}`;
    return `Edificio de ${e.alturas.length} pisos (entrepisos de ${e.alturas.join(', ')} m). Desplazamientos elásticos del análisis: ${e.desplazamientos.join(', ')} cm desde el piso 1. ${s}. Calcule las derivas inelásticas y verifique el límite${e.objetivo === 'pdelta' ? '; revise el efecto P-Δ' : ''}.`;
  },

  resolver(e) {
    const a = analizar(e), pasos = [], resultados = { piso: {} };
    const N = a.N, k = N - 1;
    const g1 = 'Desplazamientos inelásticos';
    if (usaNEC(e)) pasos.push({ id: 'amp', grupo: g1, titulo: 'Factor de amplificación', formula: '\\delta_{xi} = 0.75\\,R\\,\\delta_{xe}\\quad(5.37)', sustitucion: `0.75 \\times ${e.R}`, valor: a.amp, decimales: 2, unidad: '', norma: 'NEC-SE-DS 6.3.9', pedir: true });
    else pasos.push({ id: 'amp', grupo: g1, titulo: 'Factor de amplificación', formula: '\\delta_{xi} = \\dfrac{C_d\\,\\delta_{xe}}{I_e}\\quad(5.2)', sustitucion: `\\dfrac{${e.Cd}}{${e.Ie}}`, valor: a.amp, decimales: 2, unidad: '', norma: 'ASCE 7-16 ec. 12.8-15', pedir: true });
    pasos.push({ id: 'di', grupo: g1, titulo: `Desplazamiento inelástico del piso ${N}`, formula: '\\delta_{xi} = (\\text{factor})\\,\\delta_{xe}', sustitucion: `\\delta_{${N}} = ${n(a.amp, 2)} \\times ${r4(a.de[k])}`, valor: a.di[k], decimales: 2, unidad: 'cm', pedir: true });
    pasos.push({ id: 'Dn', grupo: 'Derivas', titulo: `Desplazamiento relativo del piso ${N}`, formula: '\\Delta_x = \\delta_{xi} - \\delta_{(x-1)i}', sustitucion: N > 1 ? `\\Delta_{${N}} = ${n(a.di[k], 2)} - ${n(a.di[k - 1], 2)}` : `\\Delta_1 = ${n(a.di[0], 2)}`, valor: a.Di[k], decimales: 2, unidad: 'cm', pedir: true });
    pasos.push({ id: 'thn', grupo: 'Derivas', titulo: `Deriva del piso ${N}`, formula: '\\theta_x = \\dfrac{\\Delta_x}{h_{sx}}\\quad(5.36)', sustitucion: `\\theta_{${N}} = \\dfrac{${n(a.Di[k], 2)}}{${r4(a.h[k] * 100)}}`, valor: a.th[k], decimales: 4, unidad: '', norma: usaNEC(e) ? 'NEC-SE-DS 6.3.9' : 'ASCE 7-16 12.8.6', pedir: true });
    const imax = a.th.indexOf(Math.max(...a.th));
    pasos.push({ id: 'lim', grupo: 'Derivas', titulo: 'Deriva máxima y límite', formula: '\\theta_{máx} \\le \\theta_a', sustitucion: `\\theta_{máx} = ${n(a.th[imax], 4)}\\ (\\text{piso } ${imax + 1}) \\quad ${a.th[imax] <= a.lim ? '\\le' : '>'} \\quad ${a.lim}`, valor: a.th[imax], decimales: 4, unidad: '', norma: usaNEC(e) ? 'NEC-SE-DS 4.2.2 (Cap. 5: Tabla 8)' : 'ASCE 7-16 Tabla 12.12-1', pedir: true, nota: a.th[imax] <= a.lim ? 'Cumple el límite de deriva.' : 'No cumple: hay que rigidizar la estructura (secciones más grandes o muros).' });
    const filas = [];
    for (let i = k; i >= 0; i--) {
      const f = [i + 1, n(a.h[i], 2), n(a.de[i], 2), n(a.di[i], 2), n(a.Di[i], 2), n(a.th[i], 4), a.th[i] <= a.lim ? 'Cumple' : 'No cumple'];
      if (a.Q) f.push(n(a.Q[i], 4), a.f[i] == null ? 'Inestable' : n(a.f[i], 3));
      filas.push(f);
      resultados.piso[i + 1] = { di: a.di[i], Delta: a.Di[i], theta: a.th[i], Q: a.Q ? a.Q[i] : null, f: a.f ? a.f[i] : null };
    }
    const cols = ['Piso', 'h (m)', 'δxe (cm)', 'δxi (cm)', 'Δ (cm)', 'θ', `θ ≤ ${a.lim}`];
    if (a.Q) cols.push(usaNEC(e) ? 'Qi' : 'α', usaNEC(e) ? 'fPΔ' : '1/(1−α)');
    if (a.Q) {
      const g3 = 'Efecto P-Δ';
      const P = e.cargas.map(Number), V = e.cortantes.map(Number);
      if (usaNEC(e)) {
        const base = e.deltaNEC === 'inelastico' ? a.Di : a.De;
        pasos.push({ id: 'Q1', grupo: g3, titulo: 'Índice de estabilidad del piso 1', formula: 'Q_i = \\dfrac{P_i\\,\\Delta_i}{V_i\\,h_i}\\quad(5.43)', sustitucion: `Q_1 = \\dfrac{${r4(P[0])} \\times ${n(base[0] / 100, 5)}}{${r4(V[0])} \\times ${r4(a.h[0])}}`, valor: a.Q[0], decimales: 4, unidad: '', norma: 'NEC-SE-DS 6.3.8', pedir: true, nota: `Δi ${e.deltaNEC === 'inelastico' ? 'inelástico (elegido por usted)' : 'elástico ΔE'}, en metros. Qi < 0.1: se ignora. 0.1 a 0.3: fPΔ = 1/(1 − Qi), que la NEC aplica a ΔEi (el apunte del profesor, Cap. 5 P3 p. 64, lo aplica a las derivas inelásticas). Mayor a 0.3: inestable.` });
      } else {
        pasos.push({ id: 'amax', grupo: g3, titulo: 'Coeficiente de estabilidad máximo', formula: '\\alpha_{máx} = \\dfrac{0.5}{\\beta\\,C_d} \\le 0.25\\quad(5.40)', sustitucion: `\\alpha_{máx} = \\dfrac{0.5}{1 \\times ${e.Cd}}`, valor: a.amax, decimales: 4, unidad: '', norma: 'ASCE 7-16 ec. 12.8-17', pedir: true, nota: 'β = 1 (conservador).' });
        pasos.push({ id: 'Q1', grupo: g3, titulo: 'Coeficiente de estabilidad del piso 1', formula: '\\alpha = \\dfrac{P_x\\,\\theta_x\\,I_e}{V_x\\,C_d}\\quad(5.38)', sustitucion: `\\alpha_1 = \\dfrac{${r4(P[0])} \\times ${n(a.th[0], 4)} \\times ${e.Ie}}{${r4(V[0])} \\times ${e.Cd}}`, valor: a.Q[0], decimales: 4, unidad: '', norma: 'ASCE 7-16 ec. 12.8-16', pedir: true, nota: 'α ≤ 0.10: se ignora. Hasta αmáx: se amplifica por 1/(1 − α). Mayor a αmáx: inestable.' });
      }
      resultados.amax = a.amax;
    }
    pasos.push({ id: 'tabla', grupo: 'Todos los pisos', titulo: 'Tabla de derivas', valor: null, pedir: false, tabla: { columnas: cols, filas, muestra: `piso ${N}: δxi = ${n(a.amp, 2)} × ${r4(a.de[k])} = ${n(a.di[k], 2)} cm; θ = ${n(a.Di[k], 2)}/${r4(a.h[k] * 100)} = ${n(a.th[k], 4)}` } });
    const graficos = []; // las derivas se dibujan en dibujarResultado
    Object.assign(resultados, { amp: a.amp, limite: a.lim, thetaMax: Math.max(...a.th) });
    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const el = (x) => x[Math.floor(Math.random() * x.length)];
    const N = el([3, 4, 5, 6]);
    const alturas = Array.from({ length: N }, (_, i) => i === 0 ? el([3.5, 4]) : 3);
    const paso = el([0.15, 0.2, 0.25, 0.3]);
    const desplazamientos = []; let s = 0;
    for (let i = 0; i < N; i++) { s += Math.round(paso * (1 - 0.12 * i) * 100) / 100 + 0.05; desplazamientos.push(Math.round(s * 100) / 100); }
    return { norma: el(['nec', 'nec', 'asce']), objetivo: 'derivas', alturas, desplazamientos, R: 8, limiteNEC: 0.02, Cd: 5.5, Ie: 1.0, tipoASCE: 'otras', cargas: [], cortantes: [], deltaNEC: 'elastico' };
  }
};

// ---------- Dibujos ----------
modulo.dibujarDatos = function (e, sis) {
  const alturas = arr(e.alturas), desplaz = arr(e.desplazamientos);
  const figs = [figura('Elevación: alturas y desplazamientos elásticos δxe', elevacionEdificio({ alturas, desplaz }, sis),
    { nota: desplaz.length !== alturas.length ? `Hay ${alturas.length} alturas y ${desplaz.length} desplazamientos: deben ser iguales.` : 'Desplazamientos acumulados de cada piso (análisis elástico con fuerzas reducidas).' })];
  if (e.objetivo === 'pdelta') figs.push(figura('Cargas verticales Px por piso', elevacionEdificio({ alturas, pesos: arr(e.cargas), cortantes: arr(e.cortantes) }, sis),
    { nota: 'Px sobre cada piso (W en el dibujo) y cortante sísmico de cada entrepiso Vx.' }));
  return figs;
};
modulo.dibujarResultado = function (e, r, sis) {
  const R = r.resultados, alturas = arr(e.alturas);
  const N = alturas.length;
  const th = Array.from({ length: N }, (_, i) => R.piso?.[i + 1]?.theta);
  const figs = [figura('Deriva inelástica por piso frente al límite', elevacionEdificio({ alturas, derivas: th, limite: R.limite }, sis),
    { nota: `θ = Δ/h con desplazamientos inelásticos (factor ${Number(R.amp).toFixed(2)}). Línea roja: límite ${R.limite}. Una barra roja indica que ese piso no cumple.` })];
  if (e.objetivo === 'pdelta') {
    const Q = Array.from({ length: N }, (_, i) => R.piso?.[i + 1]?.Q);
    const nec = e.norma === 'nec';
    figs.push(figura(nec ? 'Índice de estabilidad Qi por piso' : 'Coeficiente de estabilidad α por piso', barras({
      items: Q.map((q, i) => ({ nombre: `Piso ${i + 1}`, valor: q, destacado: q > 0.1, nota: q > 0.1 ? 'Mayor a 0.10: amplificar' : 'Se ignora el P-Δ' })).reverse(),
      decimales: 4, limite: { valor: 0.1, texto: '0.10' }
    }, sis), { nota: nec ? 'Qi < 0.10: se ignora; 0.10 a 0.30: fPΔ = 1/(1 − Qi); mayor a 0.30: inestable (NEC-SE-DS 6.3.8).' : `α ≤ 0.10: se ignora; hasta αmáx = ${Number(R.amax).toFixed(4)}: 1/(1 − α) (ASCE 7-16 12.8.7).` }));
  }
  return figs;
};

export default modulo;
