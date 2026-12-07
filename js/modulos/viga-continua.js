// Módulo 2: Viga continua. Método de los coeficientes del ACI 318-19 (6.5) y método de Cross; diagramas M y V;
// diferencias en % (Tarea 2).
// Fuente: CAPITULO 1- IE 2024.pdf, pp. 11-12 (condiciones y ejemplo de 2 vanos); ACI 318-19 Tablas 6.5.2 y 6.5.4.
// Supuestos para Cross (no los fija el profesor): luces centro a centro L = ln + a (a = ancho del apoyo), EI constante,
// extremos articulados (o empotrados, a elección). Unidades: T, m.

import { figura, vigaDatos, diagramasViga, val } from '../dibujo.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const frac = (c) => `\\tfrac{1}{${Math.round(1 / c)}}`;

function datos(e) {
  const ln = (Array.isArray(e.vanos) ? e.vanos : String(e.vanos).split(/[;,\s]+/)).map(Number).filter(x => x > 0);
  const a = Number(e.a);
  const qD = Number(e.qD), qL = Number(e.qL);
  let fD = 1.2, fLv = 1.6;
  if (e.combinacion === 'cec') { fD = 1.4; fLv = 1.7; }
  const qu = e.combinacion === 'manual' ? Number(e.qu) : fD * qD + fLv * qL;
  return { ln, a, qD, qL, fD, fLv, qu, ns: ln.length };
}

// ---------- Coeficientes del ACI ----------
function coeficientesACI(e, d) {
  const { ln, qu, ns } = d;
  const lprom = (i) => (ln[i - 1] + ln[i]) / 2; // apoyo interior i (1..ns-1)
  const neg = [], pos = [], cort = [];
  const ext = e.apoyoExt; // 'viga' | 'columna' | 'libre'
  const cExt = ext === 'viga' ? 1 / 24 : ext === 'columna' ? 1 / 16 : 0;
  const cExtTxt = ext === 'viga' ? 'Cara interior del apoyo exterior, apoyo = viga de borde' : ext === 'columna' ? 'Cara interior del apoyo exterior, apoyo = columna' : 'Apoyo exterior sin restricción';
  for (let s = 0; s <= ns; s++) {
    if (s === 0 || s === ns) {
      const L = s === 0 ? ln[0] : ln[ns - 1];
      neg.push({ apoyo: s, cara: s === 0 ? 'der' : 'izq', c: cExt, ln: L, M: -cExt * qu * L * L, caso: cExtTxt });
    } else {
      const L = lprom(s);
      // Cara exterior del primer apoyo interior: la izquierda del apoyo 1 y la derecha del apoyo ns-1.
      const cI = ns === 2 ? 1 / 9 : (s === 1 ? 1 / 10 : 1 / 11);
      const cD = ns === 2 ? 1 / 9 : (s === ns - 1 ? 1 / 10 : 1 / 11);
      const txt = (exterior) => ns === 2 ? 'Primer apoyo interior, 2 vanos' : exterior ? 'Cara exterior del primer apoyo interior, más de 2 vanos' : 'Otras caras de apoyos interiores';
      neg.push({ apoyo: s, cara: 'izq', c: cI, ln: L, M: -cI * qu * L * L, caso: txt(s === 1) });
      neg.push({ apoyo: s, cara: 'der', c: cD, ln: L, M: -cD * qu * L * L, caso: txt(s === ns - 1) });
    }
  }
  for (let i = 0; i < ns; i++) {
    const extremo = i === 0 || i === ns - 1;
    const c = extremo ? (ext === 'libre' ? 1 / 11 : 1 / 14) : 1 / 16;
    pos.push({ vano: i + 1, c, ln: ln[i], M: c * qu * ln[i] ** 2, caso: extremo ? (ext === 'libre' ? 'Vano extremo, extremo discontinuo sin restricción' : 'Vano extremo, extremo discontinuo monolítico con el apoyo') : 'Vano interior' });
  }
  for (let i = 0; i < ns; i++) {
    // Cortante en las caras del vano i: izquierda y derecha.
    const primeroIntDer = i === 0 && ns >= 2;            // cara derecha del vano 1 = cara exterior del primer apoyo interior
    const primeroIntIzq = i === ns - 1 && ns >= 2;       // cara izquierda del último vano
    const lI = primeroIntIzq ? (ln[i - 1] + ln[i]) / 2 : ln[i];
    const lD = primeroIntDer ? (ln[i] + ln[i + 1]) / 2 : ln[i];
    cort.push({ vano: i + 1, cara: 'izq', f: primeroIntIzq ? 1.15 : 1, ln: lI, V: (primeroIntIzq ? 1.15 : 1) * qu * lI / 2 });
    cort.push({ vano: i + 1, cara: 'der', f: primeroIntDer ? 1.15 : 1, ln: lD, V: (primeroIntDer ? 1.15 : 1) * qu * lD / 2 });
  }
  return { neg, pos, cort };
}

function condicionesACI(e, d) {
  const out = [];
  const { ln, ns } = d;
  out.push({ ok: ns >= 2, txt: `a) Dos o más vanos: hay ${ns}.` });
  let peor = 1, par = '';
  for (let i = 0; i < ns - 1; i++) { const r = Math.max(ln[i], ln[i + 1]) / Math.min(ln[i], ln[i + 1]); if (r > peor) { peor = r; par = `${i + 1}-${i + 2}`; } }
  out.push({ ok: peor <= 1.2 + 1e-9, txt: `b) Vanos adyacentes: el mayor no excede al menor en más de 20 %: relación máxima ${n(peor, 3)}${par ? ` (vanos ${par})` : ''}.` });
  out.push({ ok: true, txt: 'c) Carga uniformemente distribuida: sí (dato del problema).' });
  if (e.combinacion !== 'manual') out.push({ ok: d.qL <= 3 * d.qD + 1e-9, txt: `d) L ≤ 3D: ${r4(d.qL)} ≤ 3 × ${r4(d.qD)} = ${n(3 * d.qD, 2)}.` });
  out.push({ ok: true, txt: 'e) Elementos prismáticos: se asume sección constante.' });
  return out;
}

// ---------- Método de Cross ----------
function cross(e, d) {
  const { ln, a, qu, ns } = d;
  const L = ln.map(x => e.luces === 'libres' ? x : x + a);
  const artIzq = e.extremos !== 'empotrado', artDer = e.extremos !== 'empotrado';
  // Extremos de barra: barra i tiene extremo izquierdo (nudo i) y derecho (nudo i+1). Momentos: horario positivo.
  const K = [], FEM = [];
  for (let i = 0; i < ns; i++) {
    const modIzq = i === 0 && artIzq, modDer = i === ns - 1 && artDer;
    const mod = (modIzq || modDer) && !(modIzq && modDer);
    K.push(mod ? 0.75 / L[i] : 1 / L[i]); // rigidez relativa (EI = 1): 4EI/L -> 1/L; modificada 3EI/L -> 0.75/L
    const w = qu * L[i] * L[i];
    if (modIzq && modDer) FEM.push([0, 0]);
    else if (modIzq) FEM.push([0, w / 8]);
    else if (modDer) FEM.push([-w / 8, 0]);
    else FEM.push([-w / 12, w / 12]);
  }
  // Factores de distribución en cada nudo.
  const FD = [];
  for (let j = 0; j <= ns; j++) {
    const izq = j > 0 ? K[j - 1] : 0, der = j < ns ? K[j] : 0;
    const libre = (j === 0 && artIzq) || (j === ns && artDer);
    const fijo = (j === 0 || j === ns) && !libre;
    if (fijo) FD.push([0, 0]);
    else if (j === 0 || j === ns) FD.push([0, 0]); // extremo articulado ya liberado (rigidez modificada)
    else FD.push([izq / (izq + der), der / (izq + der)]);
  }
  // Iteración
  const M = FEM.map(f => [...f]);
  const filas = [];
  const fmt = (arr) => arr.flatMap(x => [n(x[0], 3), n(x[1], 3)]);
  filas.push(['MEP', ...fmt(FEM)]);
  let ciclo = 0, maxCorr = Infinity;
  while (ciclo < 30 && maxCorr > 0.0005) {
    ciclo++;
    const eq = FEM.map(() => [0, 0]);
    maxCorr = 0;
    for (let j = 1; j < ns; j++) {
      const desb = M[j - 1][1] + M[j][0];
      eq[j - 1][1] = -desb * FD[j][0];
      eq[j][0] = -desb * FD[j][1];
      maxCorr = Math.max(maxCorr, Math.abs(desb));
    }
    // extremos empotrados: no se equilibran; extremos articulados: ya en cero.
    const tr = FEM.map(() => [0, 0]);
    for (let i = 0; i < ns; i++) {
      const modIzq = i === 0 && artIzq, modDer = i === ns - 1 && artDer;
      if (!modIzq) tr[i][0] = eq[i][1] * 0.5;
      if (!modDer) tr[i][1] = eq[i][0] * 0.5;
    }
    for (let i = 0; i < ns; i++) { M[i][0] += eq[i][0] + tr[i][0]; M[i][1] += eq[i][1] + tr[i][1]; }
    if (ciclo <= 4) { filas.push([`Equilibrio ${ciclo}`, ...fmt(eq)]); filas.push([`Transporte ${ciclo}`, ...fmt(tr)]); }
  }
  // Equilibrio final sin transporte para cerrar.
  for (let j = 1; j < ns; j++) {
    const desb = M[j - 1][1] + M[j][0];
    M[j - 1][1] -= desb * FD[j][0]; M[j][0] -= desb * FD[j][1];
  }
  filas.push([`Final (${ciclo} ciclos)`, ...fmt(M)]);
  // Momentos de viga (convención de viga: negativo = tracción arriba) en los ejes de los apoyos.
  const Mapoyo = [];
  for (let j = 0; j <= ns; j++) Mapoyo.push(j === 0 ? M[0][0] : -M[j - 1][1]);
  const tramos = L.map((Li, i) => {
    const Mi = Mapoyo[i], Mj = Mapoyo[i + 1];
    const Vi = qu * Li / 2 + (Mj - Mi) / Li;
    const Mx = (x) => Mi + Vi * x - qu * x * x / 2;
    const Vx = (x) => Vi - qu * x;
    const x0 = Math.min(Math.max(Vi / qu, 0), Li);
    return { L: Li, Mi, Mj, Vi, Vj: Vi - qu * Li, Mx, Vx, x0, Mmax: Mx(x0) };
  });
  return { L, K, FEM, FD, M, filas, ciclo, Mapoyo, tramos };
}

function caras(e, d, cr) {
  const h = e.luces === 'libres' ? 0 : d.a / 2;
  return cr.tramos.map(t => ({ Mizq: t.Mx(h), Mder: t.Mx(t.L - h), Vizq: t.Vx(h), Vder: t.Vx(t.L - h) }));
}

const modulo = {
  id: 'viga-continua',
  nombre: 'Viga continua: ACI y Cross',
  tema: 'cap1-viga-continua',
  parcial: 1,
  normas: ['ACI 318-19 6.5 (Tablas 6.5.2 y 6.5.4)', 'Cap. 1, pp. 11-12'],
  fuente: 'CAPITULO 1- IE 2024.pdf, pp. 11-12; Tarea 2',

  situaciones: [
    { id: 'combinacion', etiqueta: 'Carga última qu', defecto: 'nec', opciones: [{ valor: 'nec', texto: '1.2qD + 1.6qL (NEC / ACI)' }, { valor: 'cec', texto: '1.4qD + 1.7qL (CEC 2001)' }, { valor: 'manual', texto: 'Escribir qu' }] },
    { id: 'apoyoExt', etiqueta: 'Apoyo exterior (para los coeficientes)', defecto: 'viga', opciones: [{ valor: 'viga', texto: 'Viga de borde (monolítico)' }, { valor: 'columna', texto: 'Columna (monolítico)' }, { valor: 'libre', texto: 'Sin restricción (simplemente apoyado)' }] },
    { id: 'extremos', etiqueta: 'Extremos para Cross', defecto: 'articulado', opciones: [{ valor: 'articulado', texto: 'Articulados' }, { valor: 'empotrado', texto: 'Empotrados' }] },
    { id: 'luces', etiqueta: 'Luces para Cross', defecto: 'centros', opciones: [{ valor: 'centros', texto: 'Centro a centro (ln + ancho del apoyo)' }, { valor: 'libres', texto: 'Luces libres ln' }] }
  ],
  objetivos: [
    { id: 'aci', texto: 'Momentos y cortantes con los coeficientes del ACI' },
    { id: 'cross', texto: 'Método de Cross: diagramas M y V' },
    { id: 'comparar', texto: 'Comparar ACI y Cross (diferencias en %)' }
  ],

  entradas: [
    { id: 'vanos', etiqueta: 'Luces libres ln de cada vano', simbolo: 'l_n', tipo: 'lista', defecto: [5.25, 6.25, 6.25, 5.25], min: 1, max: 15, unidad: 'm', largoMax: 8, ayuda: 'Tarea 2: 5.25; 6.25; 6.25; 5.25' },
    { id: 'a', etiqueta: 'Ancho de los apoyos (vigas principales)', simbolo: 'b_w', tipo: 'numero', defecto: 0.30, min: 0, max: 1.5, unidad: 'm' },
    { id: 'qD', etiqueta: 'Carga muerta (incluye peso propio)', simbolo: 'q_D', tipo: 'numero', defecto: 3.25, min: 0, max: 100, unidad: 'T/m', soloCombinar: true },
    { id: 'qL', etiqueta: 'Carga viva', simbolo: 'q_L', tipo: 'numero', defecto: 0.75, min: 0, max: 100, unidad: 'T/m', soloCombinar: true },
    { id: 'qu', etiqueta: 'Carga última', simbolo: 'q_u', tipo: 'numero', defecto: 5.1, min: 0.01, max: 200, unidad: 'T/m', soloManual: true }
  ],

  visible(c, e) {
    if (c.soloCombinar) return e.combinacion !== 'manual';
    if (c.soloManual) return e.combinacion === 'manual';
    return true;
  },

  verificar(e) {
    const d = datos(e), m = [];
    if (d.ns < 1) { m.push({ tipo: 'error', mensaje: 'Escriba al menos una luz.' }); return m; }
    if (e.objetivo !== 'cross') {
      for (const c of condicionesACI(e, d)) if (!c.ok) m.push({ tipo: 'aviso', mensaje: `No se cumple la condición ${c.txt} Los coeficientes del ACI no son aplicables (ACI 318-19 6.5.1); use Cross.` });
    }
    if (e.objetivo !== 'aci') m.push({ tipo: 'info', mensaje: 'Supuestos de Cross (no los fija el profesor): EI constante, luces centro a centro y extremos articulados, salvo que elija otra opción.' });
    return m;
  },

  enunciado(e) {
    const d = datos(e);
    const carga = e.combinacion === 'manual' ? `qu = ${e.qu} T/m` : `qD = ${e.qD} T/m y qL = ${e.qL} T/m (${d.fD}qD + ${d.fLv}qL)`;
    const que = e.objetivo === 'aci' ? 'Determine los momentos y cortantes de diseño con los coeficientes del ACI 318-19.' : e.objetivo === 'cross' ? 'Determine los diagramas de momento y cortante por el método de Cross (EI constante).' : 'Compare los momentos del ACI con los de Cross y exprese las diferencias en %.';
    return `Viga continua de ${d.ns} vanos con luces libres ${d.ln.join(', ')} m, apoyos de ${e.a} m de ancho y ${carga}. ${que}`;
  },

  resolver(e) {
    const d = datos(e);
    const pasos = [], graficos = [], resultados = {};
    pasos.push(e.combinacion === 'manual'
      ? { id: 'qu', grupo: 'Carga', titulo: 'Carga última', formula: 'q_u', sustitucion: `q_u = ${r4(d.qu)}`, valor: d.qu, decimales: 2, unidad: 'T/m', pedir: false }
      : { id: 'qu', grupo: 'Carga', titulo: 'Carga última', formula: `q_u = ${d.fD}\\,q_D + ${d.fLv}\\,q_L`, sustitucion: `q_u = ${d.fD} \\times ${r4(d.qD)} + ${d.fLv} \\times ${r4(d.qL)}`, valor: d.qu, decimales: 2, unidad: 'T/m', norma: e.combinacion === 'cec' ? 'CEC 2001, ec. (2.8)' : 'NEC-SE-CG 3.4.3, comb. 2', pedir: true });
    resultados.qu = d.qu;

    const hacerACI = e.objetivo === 'aci' || e.objetivo === 'comparar';
    const hacerCross = e.objetivo === 'cross' || e.objetivo === 'comparar';
    let aci = null, cr = null, cs = null;

    if (hacerACI) {
      aci = coeficientesACI(e, d);
      const cond = condicionesACI(e, d);
      pasos.push({ id: 'cond', grupo: 'Coeficientes del ACI', titulo: 'Condiciones de aplicación', valor: null, pedir: false, norma: 'ACI 318-19 6.5.1; Cap. 1, p. 11',
        tabla: { columnas: ['Condición', '¿Cumple?'], filas: cond.map(c => [c.txt, c.ok ? 'Sí' : 'No']) } });
      // Pasos de muestra: primer apoyo interior (gobierna flexión y cortante) y vano extremo.
      const nb = aci.neg.find(x => x.apoyo === 1 && (d.ns === 2 || x.cara === 'izq'));
      if (nb) {
        pasos.push({ id: 'MB', grupo: 'Coeficientes del ACI', titulo: 'Momento negativo en la cara exterior del primer apoyo interior', formula: `M_u = -${frac(nb.c)}\\,q_u\\,\\bar{l}_n^{\\,2},\\quad \\bar{l}_n = \\dfrac{l_{n1}+l_{n2}}{2}`, sustitucion: `M_u = -\\dfrac{${n(d.qu, 2)} \\times ${r4(nb.ln)}^2}{${Math.round(1 / nb.c)}}`, valor: nb.M, decimales: 2, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true, pista: d.ns === 2 ? 'Dos vanos: 1/9.' : 'Más de dos vanos: 1/10.', nota: 'Controla el diseño a flexión (Cap. 1, p. 12).' });
        resultados.MB = nb.M;
      }
      const ne = aci.neg[0];
      if (ne.c > 0) { pasos.push({ id: 'MA', grupo: 'Coeficientes del ACI', titulo: 'Momento negativo en el apoyo exterior', formula: `M_u = -${frac(ne.c)}\\,q_u\\,l_{n1}^2`, sustitucion: `M_u = -\\dfrac{${n(d.qu, 2)} \\times ${r4(ne.ln)}^2}{${Math.round(1 / ne.c)}}`, valor: ne.M, decimales: 2, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true, nota: ne.caso + '.' }); resultados.MA = ne.M; }
      const p1 = aci.pos[0];
      pasos.push({ id: 'M1', grupo: 'Coeficientes del ACI', titulo: 'Momento positivo en el vano extremo', formula: `M_u = +${frac(p1.c)}\\,q_u\\,l_{n1}^2`, sustitucion: `M_u = \\dfrac{${n(d.qu, 2)} \\times ${r4(p1.ln)}^2}{${Math.round(1 / p1.c)}}`, valor: p1.M, decimales: 2, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true });
      resultados.M1 = p1.M;
      if (d.ns > 2) { const p2 = aci.pos[1]; pasos.push({ id: 'M2', grupo: 'Coeficientes del ACI', titulo: 'Momento positivo en un vano interior', formula: `M_u = +\\tfrac{1}{16}\\,q_u\\,l_{n2}^2`, sustitucion: `M_u = \\dfrac{${n(d.qu, 2)} \\times ${r4(p2.ln)}^2}{16}`, valor: p2.M, decimales: 2, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true }); resultados.M2 = p2.M; }
      const vB = aci.cort.find(x => x.vano === 1 && x.cara === 'der');
      if (vB && d.ns >= 2) { pasos.push({ id: 'VB', grupo: 'Coeficientes del ACI', titulo: 'Cortante en la cara exterior del primer apoyo interior', formula: 'V_u = 1.15\\,\\dfrac{q_u\\,\\bar{l}_n}{2}', sustitucion: `V_u = 1.15 \\times \\dfrac{${n(d.qu, 2)} \\times ${r4(vB.ln)}}{2}`, valor: vB.V, decimales: 2, unidad: 'T', norma: 'ACI 318-19 Tabla 6.5.4', pedir: true, nota: 'Controla el diseño a cortante. El profesor usa el promedio de luces (Cap. 1, p. 12); el ACI usa la luz libre del vano.' }); resultados.VB = vB.V; }
      const vA = aci.cort[0];
      pasos.push({ id: 'VA', grupo: 'Coeficientes del ACI', titulo: 'Cortante en las demás caras (muestra: apoyo exterior)', formula: 'V_u = \\dfrac{q_u\\,l_n}{2}', sustitucion: `V_u = \\dfrac{${n(d.qu, 2)} \\times ${r4(vA.ln)}}{2}`, valor: vA.V, decimales: 2, unidad: 'T', norma: 'ACI 318-19 Tabla 6.5.4', pedir: true });
      resultados.VA = vA.V;
      const filasN = aci.neg.map(x => [x.apoyo + 1, x.cara === 'izq' ? 'izquierda' : 'derecha', `1/${x.c ? Math.round(1 / x.c) : '—'}`, n(x.ln, 3), n(x.M, 2), x.caso]);
      pasos.push({ id: 'tablaNeg', grupo: 'Coeficientes del ACI', titulo: 'Momentos negativos en todas las caras', valor: null, pedir: false, tabla: { columnas: ['Apoyo', 'Cara', 'Coef.', 'ln (m)', 'Mu (T·m)', 'Caso ACI'], filas: filasN, muestra: 'En los apoyos interiores ln es el promedio de las luces adyacentes (ACI 318-19 6.5.2).' } });
      pasos.push({ id: 'tablaPos', grupo: 'Coeficientes del ACI', titulo: 'Momentos positivos y cortantes', valor: null, pedir: false, tabla: { columnas: ['Vano', 'Coef. M+', 'Mu+ (T·m)', 'Vu izq. (T)', 'Vu der. (T)'], filas: aci.pos.map((p, i) => [p.vano, `1/${Math.round(1 / p.c)}`, n(p.M, 2), n(aci.cort[2 * i].V, 2), n(aci.cort[2 * i + 1].V, 2)]) } });
      resultados.aciNeg = aci.neg.map(x => x.M); resultados.aciPos = aci.pos.map(x => x.M);
    }

    if (hacerCross) {
      cr = cross(e, d);
      cs = caras(e, d, cr);
      const t0 = cr.tramos[0];
      pasos.push({ id: 'L', grupo: 'Método de Cross', titulo: 'Luces de cálculo', formula: e.luces === 'libres' ? 'L = l_n' : 'L = l_n + b_w', sustitucion: `L_1 = ${r4(d.ln[0])}${e.luces === 'libres' ? '' : ` + ${r4(d.a)}`}`, valor: cr.L[0], decimales: 2, unidad: 'm', pedir: true, nota: `Todas: ${cr.L.map(x => n(x, 2)).join('; ')} m.` });
      const mod = e.extremos !== 'empotrado';
      pasos.push({ id: 'MEP', grupo: 'Método de Cross', titulo: mod ? 'Momento de empotramiento del vano extremo (extremo lejano articulado)' : 'Momento de empotramiento perfecto', formula: mod ? 'M^{E} = \\dfrac{q_u L^2}{8}' : 'M^{E} = \\dfrac{q_u L^2}{12}', sustitucion: mod ? `M^E = \\dfrac{${n(d.qu, 2)} \\times ${n(cr.L[0], 2)}^2}{8}` : `M^E = \\dfrac{${n(d.qu, 2)} \\times ${n(cr.L[0], 2)}^2}{12}`, valor: Math.abs(cr.FEM[0][mod ? 1 : 0]), decimales: 3, unidad: 'T·m', pedir: true, nota: d.ns > 2 ? `Vanos interiores: qu·L²/12 = ${n(d.qu * cr.L[1] ** 2 / 12, 3)} T·m.` : '' });
      if (d.ns >= 2) {
        const fd = cr.FD[1];
        pasos.push({ id: 'FD', grupo: 'Método de Cross', titulo: 'Factores de distribución en el primer apoyo interior', formula: mod ? 'FD = \\dfrac{K_i}{\\sum K},\\quad K = \\tfrac{3}{4}\\tfrac{EI}{L}\\ \\text{(extremo articulado)},\\ K = \\tfrac{EI}{L}' : 'FD = \\dfrac{K_i}{\\sum K},\\quad K = \\dfrac{EI}{L}', sustitucion: `FD_{izq} = \\dfrac{${n(cr.K[0], 4)}}{${n(cr.K[0], 4)} + ${n(cr.K[1], 4)}}`, valor: fd[0], decimales: 3, unidad: '', pedir: true, nota: `FD derecha = ${n(fd[1], 3)}. Rigideces relativas con EI = 1.` });
      }
      const cols = ['Ciclo'];
      for (let i = 0; i < d.ns; i++) cols.push(`${i + 1}·izq`, `${i + 1}·der`);
      pasos.push({ id: 'tablaCross', grupo: 'Método de Cross', titulo: 'Tabla de Cross (momentos en los extremos, horario +)', valor: null, pedir: false, tabla: { columnas: cols, filas: cr.filas, muestra: `Se muestran los 4 primeros ciclos. En cada apoyo interior: desequilibrio × FD con signo contrario; transporte = ½ del equilibrio al otro extremo.` } });
      const MB = cr.Mapoyo[1];
      if (d.ns >= 2) { pasos.push({ id: 'MBc', grupo: 'Método de Cross', titulo: 'Momento en el eje del primer apoyo interior', formula: 'M_B', sustitucion: `M_B = ${n(MB, 3)}`, valor: MB, decimales: 2, unidad: 'T·m', pedir: true, nota: 'Negativo: tracción arriba.' }); resultados.MBeje = MB; }
      pasos.push({ id: 'V1', grupo: 'Método de Cross', titulo: 'Cortante en el extremo izquierdo del vano 1', formula: 'V_i = \\dfrac{q_u L}{2} + \\dfrac{M_j - M_i}{L}', sustitucion: `V_i = \\dfrac{${n(d.qu, 2)} \\times ${n(t0.L, 2)}}{2} + \\dfrac{${n(t0.Mj, 3)} - (${n(t0.Mi, 3)})}{${n(t0.L, 2)}}`, valor: t0.Vi, decimales: 2, unidad: 'T', pedir: true });
      pasos.push({ id: 'M1c', grupo: 'Método de Cross', titulo: 'Momento positivo máximo del vano 1', formula: 'M^{+} = M_i + \\dfrac{V_i^2}{2\\,q_u}\\quad\\text{en } x = V_i/q_u', sustitucion: `M^+ = ${n(t0.Mi, 3)} + \\dfrac{${n(t0.Vi, 3)}^2}{2 \\times ${n(d.qu, 2)}}`, valor: t0.Mmax, decimales: 2, unidad: 'T·m', pedir: true, nota: `x = ${n(t0.x0, 2)} m desde el apoyo izquierdo.` });
      const filasT = cr.tramos.map((t, i) => [i + 1, n(t.Mi, 2), n(t.Mmax, 2), n(t.x0, 2), n(t.Mj, 2), n(t.Vi, 2), n(t.Vj, 2), n(cs[i].Mizq, 2), n(cs[i].Mder, 2), n(cs[i].Vizq, 2), n(cs[i].Vder, 2)]);
      pasos.push({ id: 'tablaVanos', grupo: 'Método de Cross', titulo: 'Momentos y cortantes por vano', valor: null, pedir: false, tabla: { columnas: ['Vano', 'M izq. eje', 'M+ máx', 'x (m)', 'M der. eje', 'V izq. eje', 'V der. eje', 'M cara izq.', 'M cara der.', 'V cara izq.', 'V cara der.'], filas: filasT, muestra: e.luces === 'libres' ? 'Con luces libres el eje y la cara coinciden.' : `La cara está a ${r4(d.a / 2)} m del eje: M cara = M(x) con x = ${r4(d.a / 2)} m.` } });
      resultados.crossApoyos = cr.Mapoyo; resultados.crossPos = cr.tramos.map(t => t.Mmax);
      resultados.crossCaras = cs.flatMap(c => [c.Mizq, c.Mder]);
      // Los diagramas M y V se dibujan en dibujarResultado (SVG, a partir de estos resultados).
    }

    if (aci && cr) {
      const filas = [], difs = [];
      const pct = (a, c) => Math.abs(c) < 1e-9 ? NaN : (Math.abs(a) - Math.abs(c)) / Math.abs(c) * 100;
      aci.neg.forEach(x => {
        const k = x.apoyo;
        const mc = x.cara === 'izq' ? (k > 0 ? cs[k - 1].Mder : null) : (k < d.ns ? cs[k].Mizq : null);
        if (mc === null) return;
        const p = pct(x.M, mc); difs.push(p);
        filas.push([`Apoyo ${k + 1}, cara ${x.cara === 'izq' ? 'izq.' : 'der.'}`, n(x.M, 2), n(mc, 2), Number.isFinite(p) ? n(p, 1) + ' %' : '—']);
      });
      aci.pos.forEach((x, i) => { const p = pct(x.M, cr.tramos[i].Mmax); difs.push(p); filas.push([`Vano ${i + 1}, positivo`, n(x.M, 2), n(cr.tramos[i].Mmax, 2), n(p, 1) + ' %']); });
      aci.cort.forEach((x, j) => { const i = Math.floor(j / 2); const vc = x.cara === 'izq' ? cs[i].Vizq : -cs[i].Vder; const p = pct(x.V, vc); filas.push([`Vano ${i + 1}, cortante ${x.cara === 'izq' ? 'izq.' : 'der.'}`, n(x.V, 2), n(vc, 2), n(p, 1) + ' %']); });
      pasos.push({ id: 'comparacion', grupo: 'Comparación', titulo: 'Diferencias entre ACI y Cross', valor: null, pedir: false, norma: 'Tarea 2, literal c',
        tabla: { columnas: ['Ubicación', 'ACI', 'Cross (cara)', 'Diferencia'], filas, muestra: 'Diferencia = (|ACI| − |Cross|)/|Cross| × 100. Positiva: el ACI es más conservador.' } });
      const fin = difs.filter(Number.isFinite);
      resultados.difMax = Math.max(...fin); resultados.difMin = Math.min(...fin);
      pasos.push({ id: 'conclusion', grupo: 'Comparación', titulo: 'Lectura de las diferencias', valor: null, pedir: false,
        nota: `Las diferencias van de ${n(Math.min(...fin), 1)} % a ${n(Math.max(...fin), 1)} %. Los coeficientes del ACI ya consideran la alternancia de la carga viva y una restricción parcial en los apoyos; Cross con carga completa en todos los vanos y extremos articulados no la considera. Por eso los coeficientes suelen dar momentos mayores en los vanos y en los apoyos interiores.` });
    }

    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    const nv = el([2, 3, 4]);
    const base = el([4.5, 5, 5.5, 6]);
    const vanos = Array.from({ length: nv }, (_, i) => (i === 0 || i === nv - 1) ? base : el([base, base + 0.5, base + 1]));
    return { combinacion: 'nec', apoyoExt: el(['viga', 'columna']), extremos: 'articulado', luces: 'centros', objetivo: el(['aci', 'cross', 'comparar']), vanos, a: el([0.25, 0.3, 0.35]), qD: el([2, 2.5, 3, 3.25]), qL: el([0.5, 0.75, 1]), qu: 5 };
  }
};

// ---------- Dibujos (datos del problema y resultado) ----------
const nombreApoyo = { articulado: 'articulado', empotrado: 'empotrado' };
function geometria(e, d) {
  const libres = e.objetivo !== 'aci' && e.luces === 'libres';
  const L = d.ln.map(x => libres ? x : x + d.a);
  return { L, h: libres ? 0 : d.a / 2 };
}
function apoyosDe(e, ns) {
  const ext = e.objetivo === 'aci' ? 'articulado' : (nombreApoyo[e.extremos] || 'articulado');
  return Array.from({ length: ns + 1 }, (_, i) => (i === 0 || i === ns) ? ext : 'rodillo');
}
modulo.dibujarDatos = function (e, sis) {
  const d = datos(e);
  const crudo = (Array.isArray(e.vanos) ? e.vanos : []).map(Number);
  const malos = (e._invalidos || []).some(t => /luces|ancho/i.test(t));
  const a = Number(e.a);
  const cargas = e.combinacion === 'manual' ? [{ nombre: 'qu', valor: e.qu, unidad: 'T/m', color: 'var(--s2)' }]
    : [{ nombre: 'qL', valor: e.qL, unidad: 'T/m', color: 'var(--s2)' }, { nombre: 'qD', valor: e.qD, unidad: 'T/m', color: 'var(--s1)' }];
  const nota = e.combinacion === 'manual' ? '' : `Carga última: qu = ${d.fD} qD + ${d.fLv} qL = ${val(d.qu, 'T/m', sis)}. Apoyos interiores: vigas principales de ancho bw.`;
  return [figura('Viga continua: apoyos, luces y cargas', vigaDatos({
    tramos: crudo.map(x => x + (Number.isFinite(a) ? a : 0)), libres: crudo, bw: a, apoyos: apoyosDe(e, crudo.length), cargas,
    invalido: malos ? 'Hay un dato marcado en rojo en el formulario.' : '', notaCarga: nota
  }, sis), { nota: e.objetivo === 'aci' ? `Apoyo exterior para los coeficientes: ${e.apoyoExt === 'viga' ? 'viga de borde (monolítico)' : e.apoyoExt === 'columna' ? 'columna (monolítico)' : 'sin restricción'}.` : `Para Cross: extremos ${e.extremos === 'empotrado' ? 'empotrados' : 'articulados'}, luces ${e.luces === 'libres' ? 'libres' : 'centro a centro'}.` })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const d = datos(e);
  if (d.ns < 1) return [];
  const hacerACI = e.objetivo !== 'cross', hacerCross = e.objetivo !== 'aci';
  const { L, h } = geometria(e, d);
  const xs = [0]; L.forEach(x => xs.push(xs[xs.length - 1] + x));
  const pV = { titulo: 'Fuerza cortante V', unidad: 'T', series: [] }, pM = { titulo: 'Momento flector M', unidad: 'T·m', invertir: true, series: [] };
  if (hacerCross) {
    const cr = cross(e, d);
    const pm = [], pv = [];
    cr.tramos.forEach((t, i) => { for (let k = 0; k <= 60; k++) { const x = t.L * k / 60; pm.push({ x: xs[i] + x, y: t.Mx(x) }); pv.push({ x: xs[i] + x, y: t.Vx(x) }); } });
    pV.series.push({ nombre: 'Cross', pts: pv, color: 'var(--s1)', relleno: true, destacada: true, ceros: 'V', etiquetar: true });
    pM.series.push({ nombre: 'Cross', pts: pm, color: 'var(--s1)', relleno: true, destacada: true, ceros: 'M', etiquetar: true });
  }
  if (hacerACI) {
    const aci = coeficientesACI(e, d);
    const mv = [], mm = [], pts = [];
    L.forEach((Li, i) => {
      const a = xs[i] + h, b = xs[i] + Li - h, c = (a + b) / 2;
      mv.push({ x: a, y: aci.cort[2 * i].V }, { x: b, y: -aci.cort[2 * i + 1].V });
      const izq = aci.neg.find(x => x.apoyo === i && x.cara === 'der'), der = aci.neg.find(x => x.apoyo === i + 1 && x.cara === 'izq');
      const y1 = izq.M, y2 = aci.pos[i].M, y3 = der.M;
      for (let k = 0; k <= 30; k++) {
        const x = a + (b - a) * k / 30;
        const l1 = ((x - c) * (x - b)) / ((a - c) * (a - b)), l2 = ((x - a) * (x - b)) / ((c - a) * (c - b)), l3 = ((x - a) * (x - c)) / ((b - a) * (b - c));
        mm.push({ x, y: y1 * l1 + y2 * l2 + y3 * l3 });
      }
      pts.push({ x: a, y: y1, etiqueta: `Cara der. del apoyo ${i + 1}` }, { x: c, y: y2, etiqueta: `Vano ${i + 1}, positivo` }, { x: b, y: y3, etiqueta: `Cara izq. del apoyo ${i + 2}` });
    });
    const solo = !hacerCross;
    pV.series.push({ nombre: 'Coeficientes ACI', pts: mv, color: 'var(--s2)', discontinua: !solo, relleno: solo, destacada: solo, etiquetar: solo, ceros: solo ? 'V' : null });
    pM.series.push({ nombre: 'Coeficientes ACI', pts: mm, color: 'var(--s2)', discontinua: !solo, relleno: solo, destacada: solo, etiquetar: solo });
    pM.series.push({ nombre: 'Valores de la tabla ACI', pts, color: 'var(--s2)', marcadores: true });
  }
  const notaACI = hacerACI ? ' La curva ACI pasa por los valores de la tabla (caras de los apoyos y centro del vano); es solo para verlos juntos: el ACI da valores puntuales.' : '';
  return [figura(hacerACI && hacerCross ? 'Diagramas V y M: Cross y coeficientes ACI superpuestos' : hacerCross ? 'Diagramas V y M (Cross)' : 'Diagramas V y M (coeficientes ACI)',
    diagramasViga({ tramos: L, apoyos: apoyosDe(e, d.ns), paneles: [pV, pM] }, sis),
    { nota: `M negativo arriba, positivo abajo (lado en tracción). PI = punto de inflexión; distancias desde el eje del apoyo izquierdo de cada vano.${notaACI}` })];
};

export default modulo;
export { coeficientesACI, cross };
