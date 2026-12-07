import { figura, fichaDatos, barras, invalido, cota, tx, abrir } from '../dibujo.js';
// Módulo 13: Irregularidades en planta y elevación (NEC-2015, coeficientes φP y φE).
// Procedimiento: CAPITULO 5 Parte 3 IE 2024.pdf, pp. 53-55 de la numeración del capítulo (Tablas 13 y 14 de la NEC).
// Cada irregularidad presente vale φ = 0.9. La combinación φP = φPA·φPB y φE = φEA·φEB es de NEC-SE-DS 5.2.3 (p. 51).
// En el resto de calculadoras φP = φE = 1.0 por defecto (estructura regular, Cap. 5 Parte 1, p. 18).

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const vacio = (x) => x === '' || x === null || x === undefined || Number.isNaN(Number(x));
const todos = (...xs) => xs.every(x => !vacio(x));

function evaluar(e) {
  const out = [];
  // Planta
  if (todos(e.d, e.d1, e.d2)) {
    const lim = 1.2 * (Number(e.d1) + Number(e.d2)) / 2;
    out.push({ id: 'P1', grupo: 'planta', bloque: 'A', nombre: 'Planta tipo 1 · Torsional', valor: Number(e.d), lim, hay: Number(e.d) > lim,
      formula: '\\Delta > 1.2\\,\\dfrac{\\Delta_1+\\Delta_2}{2}', sust: `${r4(e.d)} \\ ? \\ 1.2 \\times \\dfrac{${r4(e.d1)} + ${r4(e.d2)}}{2} = ${n(lim, 3)}` });
  }
  if (todos(e.pA, e.pB, e.pC, e.pD)) {
    const a = Number(e.pA) > 0.15 * Number(e.pB), c = Number(e.pC) > 0.15 * Number(e.pD);
    out.push({ id: 'P2', grupo: 'planta', bloque: 'A', nombre: 'Planta tipo 2 · Retrocesos excesivos en las esquinas', valor: Number(e.pA) / Number(e.pB), lim: 0.15, hay: a && c,
      formula: 'A > 0.15\\,B \\ \\text{y}\\ C > 0.15\\,D', sust: `A/B = ${n(e.pA / e.pB, 3)},\\ C/D = ${n(e.pC / e.pD, 3)}` });
  }
  if (todos(e.aA, e.aB, e.aC, e.aD)) {
    const hueco = Number(e.aC) * Number(e.aD) + (vacio(e.aE) ? 0 : Number(e.aC) * Number(e.aE));
    const lim = 0.5 * Number(e.aA) * Number(e.aB);
    out.push({ id: 'P3', grupo: 'planta', bloque: 'A', nombre: 'Planta tipo 3 · Discontinuidades en el sistema de piso', valor: hueco, lim, hay: hueco > lim,
      formula: 'C\\times D\\,(+\\,C\\times E) > 0.5\\,A\\times B', sust: `${n(hueco, 2)} \\ ? \\ 0.5 \\times ${r4(e.aA)} \\times ${r4(e.aB)} = ${n(lim, 2)}` });
  }
  if (e.ejes === 'si' || e.ejes === 'no') {
    out.push({ id: 'P4', grupo: 'planta', bloque: 'B', nombre: 'Planta tipo 4 · Ejes estructurales no paralelos', valor: null, lim: null, hay: e.ejes === 'si', formula: '', sust: e.ejes === 'si' ? '\\text{Hay ejes no paralelos}' : '\\text{Todos los ejes son paralelos}' });
  }
  // Elevación
  if (todos(e.kC, e.kD)) {
    const l1 = 0.70 * Number(e.kD);
    const tres = todos(e.kE, e.kF);
    const prom = tres ? (Number(e.kD) + Number(e.kE) + Number(e.kF)) / 3 : null;
    const l2 = tres ? 0.80 * prom : null;
    const hay = Number(e.kC) < l1 || (tres && Number(e.kC) < l2);
    out.push({ id: 'E1', grupo: 'elevacion', bloque: 'A', nombre: 'Elevación tipo 1 · Piso flexible', valor: Number(e.kC), lim: l1, hay,
      formula: 'K_c < 0.70\\,K_D \\ \\text{o}\\ K_c < 0.80\\,\\dfrac{K_D+K_E+K_F}{3}', sust: `${r4(e.kC)} \\ ? \\ 0.70 \\times ${r4(e.kD)} = ${n(l1, 3)}${tres ? `;\\ 0.80 \\times ${n(prom, 3)} = ${n(l2, 3)}` : ''}` });
  }
  if (todos(e.mD) && (todos(e.mE) || todos(e.mC))) {
    const vec = [e.mE, e.mC].filter(x => !vacio(x)).map(Number);
    const hay = e.cubierta !== 'si' && vec.some(m => Number(e.mD) > 1.5 * m);
    out.push({ id: 'E2', grupo: 'elevacion', bloque: 'B', nombre: 'Elevación tipo 2 · Distribución de masa', valor: Number(e.mD), lim: 1.5 * Math.min(...vec), hay,
      formula: 'm_D > 1.5\\,m_E \\ \\text{o}\\ m_D > 1.5\\,m_C', sust: `${r4(e.mD)} \\ ? \\ 1.5 \\times ${r4(Math.min(...vec))} = ${n(1.5 * Math.min(...vec), 2)}${e.cubierta === 'si' ? '\\ (\\text{cubierta más liviana: no aplica})' : ''}` });
  }
  if (todos(e.ga, e.gb)) {
    out.push({ id: 'E3', grupo: 'elevacion', bloque: 'B', nombre: 'Elevación tipo 3 · Irregularidad geométrica', valor: Number(e.ga), lim: 1.3 * Number(e.gb), hay: Number(e.ga) > 1.3 * Number(e.gb),
      formula: 'a > 1.3\\,b', sust: `${r4(e.ga)} \\ ? \\ 1.3 \\times ${r4(e.gb)} = ${n(1.3 * e.gb, 2)}` });
  }
  const phi = (g, b) => out.some(x => x.grupo === g && x.bloque === b && x.hay) ? 0.9 : 1.0;
  const pA = phi('planta', 'A'), pB = phi('planta', 'B'), eA = phi('elevacion', 'A'), eB = phi('elevacion', 'B');
  return { lista: out, pA, pB, eA, eB, phiP: pA * pB, phiE: eA * eB };
}

const campo = (id, etiqueta, simbolo, grupo, extra = {}) => ({ id, etiqueta, simbolo, tipo: 'numero', defecto: '', min: 0, max: 1e7, unidad: '', opcional: true, grupoCampo: grupo, ...extra });

const modulo = {
  id: 'irregularidades',
  nombre: 'Irregularidades en planta y elevación',
  tema: 'cap5-irregularidades',
  parcial: 2,
  normas: ['NEC-SE-DS 2015 (5.2, Tablas 13 y 14)'],
  fuente: 'CAPITULO 5 Parte 3 IE 2024.pdf, pp. 53-55 (numeración del capítulo)',

  situaciones: [
    { id: 'revisar', etiqueta: 'Qué revisar', defecto: 'ambas', opciones: [{ valor: 'planta', texto: 'Planta' }, { valor: 'elevacion', texto: 'Elevación' }, { valor: 'ambas', texto: 'Ambas' }] }
  ],
  objetivos: [{ id: 'phi', texto: 'Tipos de irregularidad presentes y coeficientes φP y φE' }],

  entradas: [
    campo('d', 'Tipo 1: deriva máxima en un extremo Δ', '\\Delta', 'planta', { ayuda: 'Deje vacío lo que no quiera revisar.' }),
    campo('d1', 'Tipo 1: deriva en el extremo 1', '\\Delta_1', 'planta'),
    campo('d2', 'Tipo 1: deriva en el extremo 2', '\\Delta_2', 'planta'),
    campo('pA', 'Tipo 2: retroceso A (dirección 1)', 'A', 'planta', { unidad: 'm' }),
    campo('pB', 'Tipo 2: dimensión de la planta B (dirección 1)', 'B', 'planta', { unidad: 'm' }),
    campo('pC', 'Tipo 2: retroceso C (dirección 2)', 'C', 'planta', { unidad: 'm' }),
    campo('pD', 'Tipo 2: dimensión de la planta D (dirección 2)', 'D', 'planta', { unidad: 'm' }),
    campo('aA', 'Tipo 3: largo de la planta A', 'A', 'planta', { unidad: 'm' }),
    campo('aB', 'Tipo 3: ancho de la planta B', 'B', 'planta', { unidad: 'm' }),
    campo('aC', 'Tipo 3: lado C de la abertura', 'C', 'planta', { unidad: 'm' }),
    campo('aD', 'Tipo 3: lado D de la abertura', 'D', 'planta', { unidad: 'm' }),
    campo('aE', 'Tipo 3: lado E de la segunda abertura (opcional)', 'E', 'planta', { unidad: 'm' }),
    { id: 'ejes', etiqueta: 'Tipo 4: ¿hay ejes estructurales no paralelos?', tipo: 'opcion', defecto: 'no', grupoCampo: 'planta', opciones: [{ valor: 'no', texto: 'No' }, { valor: 'si', texto: 'Sí' }] },
    campo('kC', 'Tipo 1: rigidez del piso que se revisa Kc', 'K_c', 'elevacion'),
    campo('kD', 'Tipo 1: rigidez del piso de arriba KD', 'K_D', 'elevacion'),
    campo('kE', 'Tipo 1: rigidez de 2 pisos arriba KE', 'K_E', 'elevacion'),
    campo('kF', 'Tipo 1: rigidez de 3 pisos arriba KF', 'K_F', 'elevacion'),
    campo('mD', 'Tipo 2: masa del piso que se revisa mD', 'm_D', 'elevacion'),
    campo('mE', 'Tipo 2: masa del piso de arriba mE', 'm_E', 'elevacion'),
    campo('mC', 'Tipo 2: masa del piso de abajo mC', 'm_C', 'elevacion'),
    { id: 'cubierta', etiqueta: 'Tipo 2: ¿el piso de arriba es una cubierta más liviana?', tipo: 'opcion', defecto: 'no', grupoCampo: 'elevacion', opciones: [{ valor: 'no', texto: 'No' }, { valor: 'si', texto: 'Sí (no se considera irregular)' }] },
    campo('ga', 'Tipo 3: dimensión del sistema resistente en el piso a', 'a', 'elevacion', { unidad: 'm' }),
    campo('gb', 'Tipo 3: dimensión en el piso adyacente b', 'b', 'elevacion', { unidad: 'm' })
  ],

  visible(c, e) { return e.revisar === 'ambas' || !c.grupoCampo || c.grupoCampo === e.revisar; },

  verificar(e) {
    const r = evaluar(this.filtrar(e));
    const m = [];
    if (!r.lista.length) m.push({ tipo: 'error', mensaje: 'Ingrese los datos de al menos un tipo de irregularidad.' });
    m.push({ tipo: 'info', mensaje: 'φP = φPA·φPB y φE = φEA·φEB (NEC-SE-DS 5.2.3, p. 51). En clase, para una estructura regular se usa φP = φE = 1.0 (Cap. 5 Parte 1, p. 18).' });
    return m;
  },

  filtrar(e) {
    const f = { ...e };
    if (e.revisar !== 'ambas') for (const c of this.entradas) if (c.grupoCampo && c.grupoCampo !== e.revisar) f[c.id] = c.tipo === 'opcion' ? '' : '';
    return f;
  },

  enunciado(e) {
    return 'Con los datos dados, determine qué irregularidades tiene la estructura según las Tablas 13 y 14 de la NEC-SE-DS y calcule φP y φE.';
  },

  resolver(e) {
    const r = evaluar(this.filtrar(e));
    const pasos = [];
    for (const x of r.lista) {
      pasos.push({ id: x.id, grupo: x.grupo === 'planta' ? 'Irregularidades en planta (Tabla 13)' : 'Irregularidades en elevación (Tabla 14)', titulo: x.nombre, formula: x.formula, sustitucion: x.sust,
        valor: null, resultado: x.hay ? 'Sí hay irregularidad: φ = 0.9' : 'No hay irregularidad: φ = 1.0', unidad: '', norma: x.grupo === 'planta' ? 'NEC-SE-DS Tabla 13' : 'NEC-SE-DS Tabla 14', pedir: false });
    }
    if (e.revisar !== 'elevacion') pasos.push({ id: 'phiP', grupo: 'Coeficientes', titulo: 'Coeficiente de planta φP', formula: '\\phi_P = \\phi_{PA}\\,\\phi_{PB}', sustitucion: `\\phi_{PA} = ${r.pA}\\ (\\text{tipos 1 a 3}),\\quad \\phi_{PB} = ${r.pB}\\ (\\text{tipo 4})`, valor: r.phiP, decimales: 2, unidad: '', norma: 'NEC-SE-DS 5.2.3', pedir: true, pista: 'Cada irregularidad presente vale 0.9; dentro de un mismo grupo se toma el menor.' });
    if (e.revisar !== 'planta') pasos.push({ id: 'phiE', grupo: 'Coeficientes', titulo: 'Coeficiente de elevación φE', formula: '\\phi_E = \\phi_{EA}\\,\\phi_{EB}', sustitucion: `\\phi_{EA} = ${r.eA}\\ (\\text{tipo 1}),\\quad \\phi_{EB} = ${r.eB}\\ (\\text{tipos 2 y 3})`, valor: r.phiE, decimales: 2, unidad: '', norma: 'NEC-SE-DS 5.2.3', pedir: true });
    pasos.push({ id: 'efecto', grupo: 'Coeficientes', titulo: 'Efecto en el cortante basal', formula: 'C_s = \\dfrac{I\\,S_a}{R\\,\\phi_P\\,\\phi_E}', sustitucion: `\\dfrac{1}{\\phi_P\\,\\phi_E} = \\dfrac{1}{${r.phiP} \\times ${r.phiE}}`, valor: 1 / (r.phiP * r.phiE), decimales: 3, unidad: '', pedir: false, nota: 'El cortante basal se multiplica por este factor respecto a una estructura regular.' });
    const resultados = { phiP: r.phiP, phiE: r.phiE };
    r.lista.forEach(x => { resultados[x.id] = x.hay ? 1 : 0; });
    return { pasos, graficos: [], resultados, series: {} };
  },

  aleatorio() {
    const el = (x) => x[Math.floor(Math.random() * x.length)];
    const d1 = el([0.8, 1.0, 1.2]), d2 = el([0.6, 0.9, 1.1]);
    return { revisar: 'ambas', objetivo: 'phi', d: Math.round((d1 + d2) / 2 * el([1.0, 1.15, 1.3, 1.4]) * 100) / 100, d1, d2,
      pA: el([2, 3, 4]), pB: 20, pC: el([1, 2, 3]), pD: 15, aA: '', aB: '', aC: '', aD: '', aE: '', ejes: el(['no', 'no', 'si']),
      kC: el([50, 65, 80]), kD: 100, kE: 100, kF: 100, mD: el([200, 250, 320]), mE: 200, mC: 200, cubierta: 'no', ga: el([20, 25, 28]), gb: 20 };
  }
};

// ---------- Dibujos ----------
const num = (x) => vacio(x) ? NaN : Number(x);
// Esquema a escala dentro de una caja de 640 × alto.
function esquema(titulo, dibujar, alto = 250) {
  return `<div class="fig-cuerpo">${abrir(640, alto, titulo)}${dibujar()}</svg></div>`;
}
function plantaRetroceso(e) {
  const A = num(e.pA), B = num(e.pB), C = num(e.pC), D = num(e.pD);
  if (![A, B, C, D].every(v => v > 0) || A >= B || C >= D) return invalido('Retrocesos: A < B y C < D, todos mayores que 0.');
  const s = Math.min(380 / B, 180 / D), x0 = 130, y0 = 30, w = B * s, h = D * s, a = A * s, c = C * s;
  return esquema('Planta con retroceso en una esquina', () =>
    `<path d="M${x0},${y0 + c} H${x0 + w - a} V${y0} H${x0 + w} V${y0 + h} H${x0} Z" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="2"/>` +
    `<rect x="${x0}" y="${y0}" width="${w - a}" height="${c}" fill="var(--s4)" opacity="0.18" stroke="var(--s4)" stroke-dasharray="5 3"/>` +
    cota(x0, y0 + h + 20, x0 + w, y0 + h + 20, `B = ${B} m`, { lado: 1 }) + cota(x0 - 20, y0, x0 - 20, y0 + h, `D = ${D} m`) +
    cota(x0, y0 - 12, x0 + w - a, y0 - 12, `A = ${A} m`) + cota(x0 + w - a + 16, y0, x0 + w - a + 16, y0 + c, `C = ${C} m`, { lado: 1 }) +
    tx(x0 + w + 12, y0 + h / 2, `A/B = ${(A / B).toFixed(2)}`, { a: 'start', tam: 12 }) + tx(x0 + w + 12, y0 + h / 2 + 18, `C/D = ${(C / D).toFixed(2)}`, { a: 'start', tam: 12 }) +
    tx(x0 + w + 12, y0 + h / 2 + 36, 'límite 0.15', { a: 'start', tam: 11, c: 'var(--texto-2)' }), y0 + h + 50);
}
function plantaAbertura(e) {
  const A = num(e.aA), B = num(e.aB), C = num(e.aC), D = num(e.aD), E = num(e.aE);
  if (![A, B, C, D].every(v => v > 0) || C >= A || D >= B) return invalido('Abertura: C < A y D < B, todos mayores que 0.');
  const s = Math.min(380 / A, 180 / B), x0 = 130, y0 = 24, w = A * s, h = B * s;
  const hueco = C * D + (E > 0 ? C * E : 0);
  let g = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="2"/>`;
  const ax = x0 + (w - C * s) / 2, ay = y0 + (h - D * s) / 2;
  g += `<rect x="${ax}" y="${ay}" width="${C * s}" height="${D * s}" fill="var(--error-suave)" stroke="var(--error)" stroke-dasharray="5 3"/>` + tx(ax + C * s / 2, ay + D * s / 2 + 4, 'abertura', { tam: 11, c: 'var(--error)' });
  g += cota(x0, y0 + h + 20, x0 + w, y0 + h + 20, `A = ${A} m`, { lado: 1 }) + cota(x0 - 20, y0, x0 - 20, y0 + h, `B = ${B} m`);
  g += cota(ax, ay - 10, ax + C * s, ay - 10, `C = ${C} m`) + cota(ax + C * s + 14, ay, ax + C * s + 14, ay + D * s, `D = ${D} m`, { lado: 1 });
  g += tx(x0 + w + 12, y0 + h / 2, `aberturas = ${hueco.toFixed(2)} m²`, { a: 'start', tam: 12 }) + tx(x0 + w + 12, y0 + h / 2 + 18, `0.5·A·B = ${(0.5 * A * B).toFixed(2)} m²`, { a: 'start', tam: 12 });
  if (E > 0) g += tx(x0 + w + 12, y0 + h / 2 + 36, `(incluye C × E = ${(C * E).toFixed(2)} m²)`, { a: 'start', tam: 11, c: 'var(--texto-2)' });
  return esquema('Planta con abertura en el piso', () => g, y0 + h + 50);
}
function elevacionGeometrica(e) {
  const a = num(e.ga), b = num(e.gb);
  if (!(a > 0 && b > 0)) return invalido('Escriba a y b mayores que 0.');
  const s = 360 / Math.max(a, b), x0 = 140, cxm = x0 + 180, hp = 70;
  let g = `<rect x="${cxm - b * s / 2}" y="40" width="${b * s}" height="${hp}" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="2"/>`;
  g += `<rect x="${cxm - a * s / 2}" y="${40 + hp}" width="${a * s}" height="${hp}" fill="var(--s1)" fill-opacity="0.18" stroke="var(--texto)" stroke-width="2"/>`;
  g += cota(cxm - b * s / 2, 28, cxm + b * s / 2, 28, `b = ${b} m (piso adyacente)`) + cota(cxm - a * s / 2, 40 + 2 * hp + 18, cxm + a * s / 2, 40 + 2 * hp + 18, `a = ${a} m (piso que se revisa)`, { lado: 1 });
  g += tx(cxm + Math.max(a, b) * s / 2 + 14, 40 + hp + 4, `a/b = ${(a / b).toFixed(2)} (límite 1.3)`, { a: 'start', tam: 12 });
  return esquema('Elevación: dimensión del sistema resistente', () => g, 40 + 2 * hp + 50);
}
modulo.dibujarDatos = function (e0, sis) {
  const e = this.filtrar(e0), figs = [];
  const algo = (...k) => k.some(x => !vacio(e[x]));
  if (algo('pA', 'pB', 'pC', 'pD')) figs.push(figura('Planta tipo 2: retrocesos en las esquinas', plantaRetroceso(e)));
  if (algo('aA', 'aB', 'aC', 'aD')) figs.push(figura('Planta tipo 3: discontinuidad del piso', plantaAbertura(e)));
  if (algo('ga', 'gb')) figs.push(figura('Elevación tipo 3: irregularidad geométrica', elevacionGeometrica(e)));
  const filas = [];
  if (algo('d', 'd1', 'd2')) filas.push(['Torsión: Δ, Δ1, Δ2', `${e.d || '?'}, ${e.d1 || '?'}, ${e.d2 || '?'}`, 'Tabla 13, tipo 1']);
  if (e.revisar !== 'elevacion') filas.push(['Ejes no paralelos', e.ejes === 'si' ? 'Sí' : 'No', 'Tabla 13, tipo 4']);
  if (algo('kC', 'kD', 'kE', 'kF')) filas.push(['Rigideces Kc, KD, KE, KF', [e.kC, e.kD, e.kE, e.kF].map(x => x || '—').join(', '), 'Tabla 14, tipo 1']);
  if (algo('mD', 'mE', 'mC')) filas.push(['Masas mD, mE, mC', [e.mD, e.mE, e.mC].map(x => x || '—').join(', '), 'Tabla 14, tipo 2']);
  if (filas.length) figs.push(figura('Otros datos', fichaDatos({ filas }, sis)));
  return figs;
};
modulo.dibujarResultado = function (e0, r, sis) {
  const x = evaluar(this.filtrar(e0));
  const items = x.lista.map(i => ({ nombre: i.nombre.split(' · ')[0], valor: i.hay ? 0.9 : 1.0, destacado: i.hay, nota: i.nombre.split(' · ')[1] + (i.hay ? ': hay irregularidad' : ': no hay') }));
  if (e0.revisar !== 'elevacion') items.push({ nombre: 'φP = φPA·φPB', valor: x.phiP, destacado: x.phiP < 1 });
  if (e0.revisar !== 'planta') items.push({ nombre: 'φE = φEA·φEB', valor: x.phiE, destacado: x.phiE < 1 });
  return [figura('Coeficientes φ por tipo de irregularidad', barras({ items, decimales: 2, limite: { valor: 1, texto: 'regular = 1.0' } }, sis),
    { nota: `Barras resaltadas: irregularidad presente (φ = 0.9). El cortante basal se multiplica por 1/(φP·φE) = ${(1 / (x.phiP * x.phiE)).toFixed(3)} (NEC-SE-DS 5.2.3).` })];
};

export default modulo;