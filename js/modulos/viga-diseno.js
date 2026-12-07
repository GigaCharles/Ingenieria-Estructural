// Módulo 4: Diseño de viga a flexión y cortante (procedimiento de clase) con verificaciones del ACI 318-19.
// Fuente: CAPITULO 1- IE 2024.pdf, pp. 13-14 (ec. 1.2 a 1.8); CAPÍTULO 2 IE - 2025.pdf, Ej. 2.2 (pp. 26-27).
// Unidades de clase: kgf/cm², cm, T·m, T.

import { figura, seccionViga, vigaLongitudinal, diagramasViga, val } from '../dibujo.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));

// Tabla de varillas comerciales de clase (Cap. 2, p. 27).
const VARILLAS = { 8: 0.50, 10: 0.785, 12: 1.13, 14: 1.54, 16: 2.01, 18: 2.54, 20: 3.14, 22: 3.80, 25: 4.90, 28: 6.15, 32: 8.04 };

function beta1(fc) { // ACI 318-19 Tabla 22.2.2.4.3, en kgf/cm² (280 kgf/cm² ≈ 4000 psi)
  if (fc <= 280) return 0.85;
  return Math.max(0.65, 0.85 - 0.05 * (fc - 280) / 70);
}

function calcular(e) {
  const fc = Number(e.fc), fy = Number(e.fy), b = Number(e.b), h = Number(e.h);
  const d = h - Number(e.r) - Number(e.est) - Number(e.l);
  const phi = 0.9, j = 0.9;
  const coefExacto = phi * j * fy;
  const coef = e.redondeo === 'si' && Math.abs(fy - 4200) < 1e-9 ? 3400 : coefExacto;
  const Mneg = Math.abs(Number(e.Mneg)), Mpos = Math.abs(Number(e.Mpos));
  const AsNeg = Mneg * 1e5 / (coef * d), AsPos = Mpos * 1e5 / (coef * d);
  const rhoMin = Math.max(0.8 * Math.sqrt(fc) / fy, 14 / fy);
  const AsMin = rhoMin * b * d;
  const b1 = beta1(fc);
  const rhob = 0.85 * b1 * fc / fy * 6120 / (6120 + fy);
  const rhoMax = 0.75 * rhob;
  const AsMax = rhoMax * b * d;
  const db = Number(e.barra), Ab = VARILLAS[db] || Math.PI * (db / 10) ** 2 / 4;
  const AsDisNeg = Math.max(AsNeg, AsMin), AsDisPos = Math.max(AsPos, AsMin);
  const nNeg = AsDisNeg / Ab, nPos = AsDisPos / Ab;
  const NNeg = Math.max(2, Math.ceil(nNeg - 1e-9)), NPos = Math.max(2, Math.ceil(nPos - 1e-9));
  // Separación libre mínima: máx(2.5 cm, db) (ACI 318-19 25.2.1). Ancho necesario en una capa:
  const sl = Math.max(2.5, db / 10);
  const anchoReq = (N) => 2 * (Number(e.r) + Number(e.est)) + N * db / 10 + (N - 1) * sl;
  // Predimensionamiento (Cap. 1 ec. 1.3)
  const Ku = 0.145 * fc;
  const Mpre = Math.max(Mneg, Mpos);
  const dReq = Math.sqrt(Mpre * 1e5 / (Ku * b));
  const hReq = dReq + Number(e.r) + Number(e.est) + Number(e.l);
  const hAdop = Math.ceil(hReq / 5 - 1e-9) * 5;
  // Cortante (Cap. 1 ec. 1.5-1.8)
  const Vu = Math.abs(Number(e.Vu)) * 1000; // kgf
  const phiV = 0.75;
  const Vc = 0.53 * Math.sqrt(fc) * b * d;
  const VsReq = Math.max(Vu / phiV - Vc, 0);
  const VsLim = 2.2 * Math.sqrt(fc) * b * d;
  const dbe = Number(e.estribo), Abe = VARILLAS[dbe] || Math.PI * (dbe / 10) ** 2 / 4;
  const ramas = Number(e.ramas);
  const Av = ramas * Abe;
  const sCalc = VsReq > 0 ? Av * fy * d / VsReq : Infinity;
  const limite11 = 1.1 * Math.sqrt(fc) * b * d;
  const sMaxNorma = VsReq > limite11 ? Math.min(d / 4, 30) : Math.min(d / 2, 60);
  const sAvMin = Av * fy / Math.max(0.2 * Math.sqrt(fc) * b, 3.5 * b); // de Av,min (ACI 9.6.3.4)
  const sElegida = Math.floor(Math.min(sCalc, sMaxNorma, sAvMin) - 1e-9);
  const necesita = Vu > 0.5 * phiV * Vc;
  // Zona confinada (ACI 318-19 18.6.4.4) para pórticos especiales
  const sConf = Math.min(d / 4, 6 * db / 10, 15);
  // Detallado (Cap. 2, Fig. 2.2, p. 17): armado con 2 varillas continuas + refuerzo (Cap. 2, p. 27).
  const det = detallado({ ln: Number(e.ln), d, db, Ab, coef, Mneg, Mpos, NNeg, NPos, fc, fy });
  return { fc, fy, b, h, d, phi, j, coef, coefExacto, Mneg, Mpos, AsNeg, AsPos, rhoMin, AsMin, b1, rhob, rhoMax, AsMax, db, Ab, AsDisNeg, AsDisPos, nNeg, nPos, NNeg, NPos, sl, anchoReq,
    Ku, Mpre, dReq, hReq, hAdop, Vu, phiV, Vc, VsReq, VsLim, Av, Abe, ramas, sCalc, limite11, sMaxNorma, sAvMin, sElegida, necesita, sConf, dbe, det };
}

// Longitud de desarrollo de barras rectas a tracción, método simplificado (ACI 318-19 25.4.2.3; de la norma, no del material del profesor).
// Supone separación libre ≥ db, recubrimiento ≥ db y estribos mínimos. ψe = 1 (sin epóxico), ψg = 1 (fy = 420 MPa), λ = 1.
function longitudDesarrollo(fc, fy, dbmm, superior) {
  const fyM = fy / 10.19716, fcM = fc / 10.19716;
  const psiT = superior ? 1.3 : 1.0;
  const div = dbmm <= 19 ? 2.1 : 1.7;
  const ld = Math.max(fyM * psiT / (div * Math.sqrt(fcM)) * dbmm, 300) / 1000; // m
  return { ld, psiT, div, fyM, fcM };
}
// Puntos de corte con el diagrama supuesto (parábola: Mu− en las caras y Mu+ al centro, carga uniforme).
function detallado({ ln, d, db, Ab, coef, Mneg, Mpos, NNeg, NPos, fc, fy }) {
  if (!(ln > 0)) return null;
  const k = Mneg + Mpos;
  const Mcont = 2 * Ab * coef * d / 1e5;            // T·m que resisten las 2 continuas (misma fórmula de clase)
  const ext = Math.max(d / 100, 12 * db / 1000);       // m: d o 12db
  const raiz = (r) => r <= 1 ? (1 - Math.sqrt(1 - r)) / 2 : null;
  const xPI = k > 0 ? raiz(Mneg / k) : null;           // fracción de ln
  const ldSup = longitudDesarrollo(fc, fy, db, true), ldInf = longitudDesarrollo(fc, fy, db, false);
  const arriba5 = (x) => Math.ceil(x * 20 - 1e-9) / 20;
  let sup = null, inf = null;
  if (NNeg > 2 && Mneg > Mcont) {
    const xt = raiz((Mneg - Mcont) / k) * ln;
    const c1 = xt + ext, c2 = ldSup.ld, c3 = xPI !== null ? xPI * ln + Math.max(d / 100, 12 * db / 1000, ln / 16) : 0;
    sup = { xt, c1, c2, c3, L: Math.min(arriba5(Math.max(c1, c2, c3)), ln / 2), n: NNeg - 2 };
  }
  if (NPos > 2 && Mpos > Mcont) {
    const u = raiz((Mneg + Mcont) / k);
    const xt = u !== null ? u * ln : 0;               // desde la cara, donde M+ = Mcont
    const mitad = Math.max((ln / 2 - xt) + ext, ldInf.ld);
    inf = { xt, mitad, L: Math.min(arriba5(2 * mitad), ln), n: NPos - 2 };
  }
  return { ln, Mcont, ext, xPI: xPI !== null ? xPI * ln : null, ldSup, ldInf, sup, inf };
}

const modulo = {
  id: 'viga-diseno',
  nombre: 'Diseño de vigas: flexión y cortante',
  tema: 'cap1-diseno-vigas',
  parcial: 1,
  normas: ['ACI 318-19 9.6, 9.7, 22.2, 22.5, 25.2, 18.6', 'Cap. 1 ec. (1.2)-(1.8)'],
  fuente: 'CAPITULO 1- IE 2024.pdf, pp. 13-14; CAPÍTULO 2 IE - 2025.pdf, pp. 26-27',

  situaciones: [
    { id: 'redondeo', etiqueta: 'Constante φ·j·fy', defecto: 'si', opciones: [{ valor: 'si', texto: 'Usar 3400 como en clase (fy = 4200)' }, { valor: 'no', texto: 'Valor exacto 0.9 × 0.9 × fy' }] },
    { id: 'sismo', etiqueta: 'Tipo de pórtico', defecto: 'especial', opciones: [{ valor: 'especial', texto: 'Resiste sismo (pórtico especial, ACI cap. 18)' }, { valor: 'ordinario', texto: 'Solo cargas de gravedad' }] }
  ],
  objetivos: [
    { id: 'flexion', texto: 'Acero a flexión (negativo y positivo) y armado' },
    { id: 'corte', texto: 'Estribos por cortante' },
    { id: 'predimensionar', texto: 'Predimensionar el peralte (Ku = 0.145 f\'c)' }
  ],

  entradas: [
    { id: 'Mneg', etiqueta: 'Momento negativo de diseño', simbolo: 'M_u^-', tipo: 'numero', defecto: -18.6, min: -1e4, max: 1e4, unidad: 'T·m', objetivos: ['flexion', 'predimensionar'], ayuda: 'De la envolvente (Ej. 2.2: −18.6 T·m).' },
    { id: 'Mpos', etiqueta: 'Momento positivo de diseño', simbolo: 'M_u^+', tipo: 'numero', defecto: 10, min: -1e4, max: 1e4, unidad: 'T·m', objetivos: ['flexion', 'predimensionar'] },
    { id: 'Vu', etiqueta: 'Cortante de diseño (en la cara o a d de la cara)', simbolo: 'V_u', tipo: 'numero', defecto: 16.9, min: 0, max: 1e4, unidad: 'T', objetivos: ['corte'] },
    { id: 'b', etiqueta: 'Ancho de la viga', simbolo: 'b_w', tipo: 'numero', defecto: 30, min: 15, max: 150, unidad: 'cm' },
    { id: 'h', etiqueta: 'Altura de la viga', simbolo: 'h', tipo: 'numero', defecto: 60, min: 20, max: 250, unidad: 'cm', objetivos: ['flexion', 'corte'] },
    { id: 'r', etiqueta: 'Recubrimiento', simbolo: 'r', tipo: 'numero', defecto: 4, min: 2, max: 10, unidad: 'cm' },
    { id: 'est', etiqueta: 'Diámetro del estribo (para d)', simbolo: 'e', tipo: 'numero', defecto: 1, min: 0.6, max: 2, unidad: 'cm' },
    { id: 'l', etiqueta: 'Mitad del diámetro de la barra (para d)', simbolo: 'l', tipo: 'numero', defecto: 1, min: 0.4, max: 2, unidad: 'cm', ayuda: 'Clase: d = h − r − e − l = 60 − 4 − 1 − 1 = 54 cm.' },
    { id: 'fc', etiqueta: 'Resistencia del hormigón', simbolo: "f'_c", tipo: 'numero', defecto: 280, min: 140, max: 700, unidad: 'kgf/cm²' },
    { id: 'fy', etiqueta: 'Fluencia del acero', simbolo: 'f_y', tipo: 'numero', defecto: 4200, min: 2800, max: 5600, unidad: 'kgf/cm²' },
    { id: 'barra', etiqueta: 'Diámetro de las barras longitudinales', tipo: 'opcion', defecto: 18, objetivos: ['flexion'], opciones: Object.keys(VARILLAS).map(k => ({ valor: Number(k), texto: `${k} mm (${VARILLAS[k]} cm²)` })) },
    { id: 'estribo', etiqueta: 'Diámetro del estribo', tipo: 'opcion', defecto: 10, objetivos: ['corte'], opciones: [8, 10, 12].map(k => ({ valor: k, texto: `${k} mm (${VARILLAS[k]} cm²)` })) },
    { id: 'ramas', etiqueta: 'Número de ramas del estribo', tipo: 'numero', defecto: 2, min: 2, max: 6, unidad: '', objetivos: ['corte'] },
    { id: 'ln', etiqueta: 'Luz libre del vano (para el detallado y la vista longitudinal)', simbolo: 'l_n', tipo: 'numero', defecto: 5.6, min: 1, max: 15, unidad: 'm', objetivos: ['flexion', 'corte'], ayuda: 'Ej. 2.1: vanos de 6 m entre ejes y columnas de 0.40 m: ln = 5.60 m.' },
    { id: 'bc', etiqueta: 'Ancho de las columnas (para el dibujo)', simbolo: 'b_c', tipo: 'numero', defecto: 0.4, min: 0.2, max: 1.5, unidad: 'm', objetivos: ['flexion', 'corte'] }
  ],

  verificar(e) {
    const c = calcular(e), m = [];
    if (e.objetivo === 'flexion') {
      if (c.AsNeg > c.AsMax || c.AsPos > c.AsMax) m.push({ tipo: 'error', mensaje: `El acero requerido supera As,máx = ${n(c.AsMax, 2)} cm² (ρ > 0.75ρb). Aumente la sección.` });
      if (c.anchoReq(Math.max(c.NNeg, c.NPos)) > c.b) m.push({ tipo: 'aviso', mensaje: `${Math.max(c.NNeg, c.NPos)} barras de ${c.db} mm necesitan ${n(c.anchoReq(Math.max(c.NNeg, c.NPos)), 1)} cm de ancho en una capa (separación libre ≥ ${n(c.sl, 1)} cm, ACI 25.2.1): use dos capas o barras más gruesas.` });
      m.push({ tipo: 'info', mensaje: 'As = Mu/(φ·j·d·fy) es la fórmula aproximada de clase (Cap. 1, ec. 1.4, con j = 0.9).' });
    }
    if (e.objetivo === 'corte' && c.VsReq > c.VsLim) m.push({ tipo: 'error', mensaje: `Vs = ${n(c.VsReq / 1000, 2)} T supera 2.2√f'c·bw·d = ${n(c.VsLim / 1000, 2)} T (Cap. 1, ec. 1.6): aumente la sección.` });
    if (e.objetivo === 'predimensionar') m.push({ tipo: 'info', mensaje: 'Ku = 0.145 f\'c sale de φ = 0.90 y ω = 0.18 (Cap. 1, ec. 1.2-1.3).' });
    return m;
  },

  enunciado(e) {
    if (e.objetivo === 'corte') return `Viga de ${e.b} × ${e.h} cm con Vu = ${Math.abs(e.Vu)} T, f'c = ${e.fc} kgf/cm², fy = ${e.fy} kgf/cm². Diseñe los estribos de ${e.estribo} mm (${e.ramas} ramas).`;
    if (e.objetivo === 'predimensionar') return `Predimensione una viga de bw = ${e.b} cm para Mu = ${Math.max(Math.abs(e.Mneg), Math.abs(e.Mpos))} T·m con f'c = ${e.fc} kgf/cm².`;
    return `Para una viga de ${e.b} × ${e.h} cm con Mu− = ${-Math.abs(e.Mneg)} T·m y Mu+ = ${Math.abs(e.Mpos)} T·m, f'c = ${e.fc} kgf/cm² y fy = ${e.fy} kgf/cm², determine el acero negativo y positivo y su armado con barras de ${e.barra} mm.`;
  },

  resolver(e) {
    const c = calcular(e);
    const pasos = [], resultados = {}, graficos = [];
    const dPaso = () => pasos.push({ id: 'd', grupo: 'Sección', titulo: 'Peralte efectivo', formula: 'd = h - r - e - l', sustitucion: `d = ${r4(c.h)} - ${r4(e.r)} - ${r4(e.est)} - ${r4(e.l)}`, valor: c.d, decimales: 1, unidad: 'cm', pedir: true, norma: 'Cap. 2, Ej. 2.2' });
    if (e.objetivo === 'predimensionar') {
      pasos.push({ id: 'Ku', grupo: 'Predimensionamiento', titulo: 'Coeficiente Ku', formula: "K_u = 0.145\\,f'_c", sustitucion: `K_u = 0.145 \\times ${r4(c.fc)}`, valor: c.Ku, decimales: 2, unidad: 'kgf/cm²', norma: 'Cap. 1, ec. (1.3)', pedir: true, pista: "Tabla de clase: f'c = 280 → Ku = 40.60." });
      pasos.push({ id: 'dReq', grupo: 'Predimensionamiento', titulo: 'Peralte requerido', formula: 'b_w\\,d^2 = \\dfrac{M_u}{K_u}\\ \\Rightarrow\\ d = \\sqrt{\\dfrac{M_u}{K_u\\,b_w}}', sustitucion: `d = \\sqrt{\\dfrac{${r4(c.Mpre)} \\times 10^5}{${n(c.Ku, 2)} \\times ${r4(c.b)}}}`, valor: c.dReq, decimales: 1, unidad: 'cm', norma: 'Cap. 1, ec. (1.3)', pedir: true, pista: 'Mu en kgf·cm: multiplique T·m por 10⁵.' });
      pasos.push({ id: 'hAdop', grupo: 'Predimensionamiento', titulo: 'Altura adoptada', formula: 'h = d + r + e + l', sustitucion: `h = ${n(c.dReq, 1)} + ${r4(e.r)} + ${r4(e.est)} + ${r4(e.l)} = ${n(c.hReq, 1)}\\ \\rightarrow\\ ${c.hAdop}`, valor: c.hAdop, decimales: 0, unidad: 'cm', pedir: true, nota: 'Se redondea hacia arriba a múltiplo de 5 cm.' });
      Object.assign(resultados, { Ku: c.Ku, dReq: c.dReq, hAdop: c.hAdop });
      return { pasos, graficos, resultados, series: {} };
    }
    dPaso();
    resultados.d = c.d;
    if (e.objetivo === 'flexion') {
      const k = c.coef === 3400 ? '3400' : `${c.phi} \\times ${c.j} \\times ${r4(c.fy)}`;
      pasos.push({ id: 'AsNeg', grupo: 'Acero a flexión', titulo: 'Acero negativo', formula: 'A_s = \\dfrac{M_u}{\\phi\\,j\\,d\\,f_y}\\quad(1.4)', sustitucion: `A_s^- = \\dfrac{${r4(c.Mneg)} \\times 10^5}{${k} \\times ${n(c.d, 1)}}`, valor: c.AsNeg, decimales: 2, unidad: 'cm²', norma: 'Cap. 1, ec. (1.4); φ = 0.90 (ACI 21.2.1)', pedir: true, pista: c.coef === 3400 ? 'Con fy = 4200: φ·j·fy ≈ 3400 kgf/cm².' : '' });
      pasos.push({ id: 'AsPos', grupo: 'Acero a flexión', titulo: 'Acero positivo', formula: 'A_s = \\dfrac{M_u}{\\phi\\,j\\,d\\,f_y}', sustitucion: `A_s^+ = \\dfrac{${r4(c.Mpos)} \\times 10^5}{${k} \\times ${n(c.d, 1)}}`, valor: c.AsPos, decimales: 2, unidad: 'cm²', norma: 'Cap. 1, ec. (1.4)', pedir: true });
      pasos.push({ id: 'AsMin', grupo: 'Límites', titulo: 'Acero mínimo', formula: "A_{s,mín} = \\text{máx}\\left(\\dfrac{0.8\\sqrt{f'_c}}{f_y}, \\dfrac{14}{f_y}\\right) b_w d", sustitucion: `A_{s,mín} = ${n(c.rhoMin, 4)} \\times ${r4(c.b)} \\times ${n(c.d, 1)}`, valor: c.AsMin, decimales: 2, unidad: 'cm²', norma: 'ACI 318-19 9.6.1.2', pedir: true, nota: `Con fy = 4200: 14/fy = 0.0033 (valor de clase). ${c.AsPos < c.AsMin ? 'El positivo es menor: se usa As,mín.' : 'Los dos aceros superan el mínimo: ok.'}` });
      pasos.push({ id: 'rhob', grupo: 'Límites', titulo: 'Cuantía balanceada', formula: "\\rho_b = \\dfrac{0.85\\,\\beta_1 f'_c}{f_y}\\left[\\dfrac{6120}{6120 + f_y}\\right]", sustitucion: `\\rho_b = \\dfrac{0.85 \\times ${r4(c.b1)} \\times ${r4(c.fc)}}{${r4(c.fy)}}\\left[\\dfrac{6120}{6120 + ${r4(c.fy)}}\\right]`, valor: c.rhob, decimales: 4, unidad: '', norma: 'ACI 318 (cuantía balanceada); β₁: ACI 318-19 Tabla 22.2.2.4.3', pedir: true, nota: 'En psi el corchete es 87000/(87000 + fy) (Cap. 2, p. 26).' });
      pasos.push({ id: 'AsMax', grupo: 'Límites', titulo: 'Acero máximo', formula: 'A_{s,máx} = 0.75\\,\\rho_b\\,b_w\\,d', sustitucion: `A_{s,máx} = ${n(c.rhoMax, 4)} \\times ${r4(c.b)} \\times ${n(c.d, 1)}`, valor: c.AsMax, decimales: 2, unidad: 'cm²', norma: 'Cap. 2, Ej. 2.2 (ρ ≤ 0.75ρb)', pedir: true });
      pasos.push({ id: 'nNeg', grupo: 'Armado', titulo: `Número de barras de ${c.db} mm (negativo)`, formula: 'n = \\dfrac{A_s}{A_b}', sustitucion: `n^- = \\dfrac{${n(c.AsDisNeg, 2)}}{${r4(c.Ab)}}`, valor: c.nNeg, decimales: 2, unidad: '', pedir: true, nota: `Adoptar ${c.NNeg} φ ${c.db} mm (As = ${n(c.NNeg * c.Ab, 2)} cm²): 2 continuas${c.NNeg > 2 ? ` + ${c.NNeg - 2} de refuerzo` : ''}.` });
      pasos.push({ id: 'nPos', grupo: 'Armado', titulo: `Número de barras de ${c.db} mm (positivo)`, formula: 'n = \\dfrac{A_s}{A_b}', sustitucion: `n^+ = \\dfrac{${n(c.AsDisPos, 2)}}{${r4(c.Ab)}}`, valor: c.nPos, decimales: 2, unidad: '', pedir: true, nota: `Adoptar ${c.NPos} φ ${c.db} mm (As = ${n(c.NPos * c.Ab, 2)} cm²): 2 continuas${c.NPos > 2 ? ` + ${c.NPos - 2} de refuerzo` : ''}.` });
      const det = ['Armado con 2 varillas continuas arriba y abajo en toda la viga + varillas de refuerzo donde el momento lo pide (Cap. 2, p. 27).'];
      if (e.sismo === 'especial') det.push('Pórtico especial: en la cara del nudo, el momento resistente positivo ≥ ½ del negativo; en cualquier sección, ambos ≥ ¼ del máximo en las caras (ACI 318-19 18.6.3.2). De la norma.', 'Cuantía máxima en pórticos especiales: ρ ≤ 0.025 (ACI 318-19 18.6.3.1). De la norma.');
      det.push('Corte de varillas (Cap. 2, Fig. 2.2, p. 17): prolongar d o 12db más allá del corte teórico; al menos ℓd desde la sección de máximo esfuerzo; y d, 12db o ln/16 pasado el punto de inflexión.');
      pasos.push({ id: 'detalle', grupo: 'Detallado', titulo: 'Reglas de detallado', valor: null, pedir: false, tabla: { columnas: ['Regla'], filas: det.map(t => [t]) } });
      const D = c.det;
      if (D) {
        const g = 'Detallado: corte de varillas';
        pasos.push({ id: 'Mcont', grupo: g, titulo: 'Momento que resisten las 2 varillas continuas', formula: 'M_{cont} = 2\\,A_b\\,\\phi\\,j\\,f_y\\,d', sustitucion: `M_{cont} = 2 \\times ${r4(c.Ab)} \\times ${c.coef === 3400 ? '3400' : r4(c.coef)} \\times ${n(c.d, 1)} / 10^5`, valor: D.Mcont, decimales: 2, unidad: 'T·m', pedir: true, norma: 'Cap. 1, ec. (1.4), despejando M',
          nota: 'Donde el momento es menor que este valor bastan las continuas: ahí está el corte teórico del refuerzo. Para ubicarlo se supone un diagrama parabólico (carga uniforme) con Mu− en las caras y Mu+ al centro.' });
        pasos.push({ id: 'ld', grupo: g, titulo: 'Longitud de desarrollo de las varillas superiores', formula: "\\ell_d = \\dfrac{f_y\\,\\psi_t\\,\\psi_e\\,\\psi_g}{" + D.ldSup.div + "\\,\\lambda\\sqrt{f'_c}}\\,d_b \\ \\ge 300\\ \\text{mm}", sustitucion: `\\ell_d = \\dfrac{${n(D.ldSup.fyM, 0)} \\times 1.3 \\times 1 \\times 1}{${D.ldSup.div}\\sqrt{${n(D.ldSup.fcM, 1)}}} \\times ${c.db}\\ \\text{mm}`, valor: D.ldSup.ld, decimales: 2, unidad: 'm', pedir: true,
          norma: 'ACI 318-19 25.4.2.3 (de la norma, no del material del profesor)', nota: `ψt = 1.3: barras superiores con más de 30 cm de hormigón debajo. Inferiores (ψt = 1.0): ℓd = ${n(D.ldInf.ld, 2)} m. f'c y fy en MPa. Supone separación libre ≥ db, recubrimiento ≥ db y estribos mínimos.` });
        if (D.sup) pasos.push({ id: 'Lsup', grupo: g, titulo: `Largo del refuerzo superior (${D.sup.n} φ${c.db}) desde la cara`, formula: '\\text{máx}\\left(x_t + \\text{máx}(d, 12d_b);\\ \\ell_d;\\ x_{PI} + \\text{máx}(d, 12d_b, l_n/16)\\right)', sustitucion: `\\text{máx}(${n(D.sup.c1, 2)};\\ ${n(D.sup.c2, 2)};\\ ${n(D.sup.c3, 2)})`, valor: D.sup.L, decimales: 2, unidad: 'm', pedir: true, norma: 'Cap. 2, Fig. 2.2 (p. 17)',
          nota: `Corte teórico xt = ${n(D.sup.xt, 2)} m; punto de inflexión xPI = ${n(D.xPI, 2)} m (desde la cara). Se redondea hacia arriba a 5 cm.` });
        else pasos.push({ id: 'Lsup', grupo: g, titulo: 'Refuerzo superior', valor: null, pedir: false, nota: 'Las 2 varillas continuas bastan para el momento negativo: no hay refuerzo que cortar.' });
        if (D.inf) pasos.push({ id: 'Linf', grupo: g, titulo: `Largo total del refuerzo inferior (${D.inf.n} φ${c.db}), centrado`, formula: '2\\,\\text{máx}\\left(\\tfrac{l_n}{2} - x_t + \\text{máx}(d, 12d_b);\\ \\ell_d\\right)', sustitucion: `2\\,\\text{máx}(${n(D.ln / 2 - D.inf.xt + D.ext, 2)};\\ ${n(D.ldInf.ld, 2)})`, valor: D.inf.L, decimales: 2, unidad: 'm', pedir: true, norma: 'Cap. 2, Fig. 2.2 (p. 17)',
          nota: `M+ = Mcont a ${n(D.inf.xt, 2)} m de cada cara. ℓd se mide desde el centro (máximo momento positivo). Se redondea hacia arriba a 5 cm.` });
        else pasos.push({ id: 'Linf', grupo: g, titulo: 'Refuerzo inferior', valor: null, pedir: false, nota: 'Las 2 varillas continuas bastan para el momento positivo: no hay refuerzo que cortar.' });
        resultados.Mcont = D.Mcont; resultados.ld = D.ldSup.ld; if (D.sup) resultados.Lsup = D.sup.L; if (D.inf) resultados.Linf = D.inf.L;
      }
      Object.assign(resultados, { AsNeg: c.AsNeg, AsPos: c.AsPos, AsMin: c.AsMin, rhob: c.rhob, rhoMax: c.rhoMax, AsMax: c.AsMax, nNeg: c.nNeg, nPos: c.nPos, NNeg: c.NNeg, NPos: c.NPos });
    }
    if (e.objetivo === 'corte') {
      const raiz = Math.sqrt(c.fc);
      pasos.push({ id: 'Vc', grupo: 'Cortante', titulo: 'Resistencia del hormigón', formula: "V_c = 0.53\\sqrt{f'_c}\\,b_w\\,d\\quad(1.7)", sustitucion: `V_c = 0.53\\sqrt{${r4(c.fc)}} \\times ${r4(c.b)} \\times ${n(c.d, 1)}`, valor: c.Vc / 1000, decimales: 2, unidad: 'T', norma: 'ACI 318-19 22.5.5.1; Cap. 1 ec. (1.7)', pedir: true, pista: 'El resultado sale en kgf: divida para 1000.' });
      pasos.push({ id: 'Vs', grupo: 'Cortante', titulo: 'Cortante que toma el acero', formula: 'V_s = \\dfrac{V_u}{\\phi} - V_c\\quad(1.6)', sustitucion: `V_s = \\dfrac{${n(c.Vu / 1000, 2)}}{0.75} - ${n(c.Vc / 1000, 2)}`, valor: c.VsReq / 1000, decimales: 2, unidad: 'T', norma: 'ACI 318-19 22.5.1.1; φ = 0.75 (21.2.1)', pedir: true, nota: c.VsReq <= 0 ? 'El hormigón resiste solo: va acero mínimo.' : '' });
      pasos.push({ id: 'VsLim', grupo: 'Cortante', titulo: 'Límite de Vs', formula: "V_{s} < 2.2\\sqrt{f'_c}\\,b_w\\,d", sustitucion: `2.2\\sqrt{${r4(c.fc)}} \\times ${r4(c.b)} \\times ${n(c.d, 1)}`, valor: c.VsLim / 1000, decimales: 2, unidad: 'T', norma: 'ACI 318-19 22.5.1.2; Cap. 1 ec. (1.6)', pedir: true, nota: c.VsReq < c.VsLim ? 'Cumple: la sección es suficiente.' : 'No cumple: aumente la sección.' });
      pasos.push({ id: 'Av', grupo: 'Estribos', titulo: 'Área de un estribo', formula: 'A_v = n_{ramas}\\,A_b', sustitucion: `A_v = ${c.ramas} \\times ${r4(c.Abe)}`, valor: c.Av, decimales: 2, unidad: 'cm²', pedir: true });
      if (c.VsReq > 0) pasos.push({ id: 's', grupo: 'Estribos', titulo: 'Separación por resistencia', formula: 'A_v = \\dfrac{V_s\\,s}{f_y\\,d}\\ \\Rightarrow\\ s = \\dfrac{A_v f_y d}{V_s}\\quad(1.8)', sustitucion: `s = \\dfrac{${n(c.Av, 2)} \\times ${r4(c.fy)} \\times ${n(c.d, 1)}}{${n(c.VsReq, 0)}}`, valor: c.sCalc, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 22.5.8.5.3; Cap. 1 ec. (1.8)', pedir: true });
      pasos.push({ id: 'sMax', grupo: 'Estribos', titulo: 'Separación máxima de la norma', formula: "V_s \\le 1.1\\sqrt{f'_c}\\,b_w d:\\ s \\le \\text{mín}(d/2;\\ 60);\\quad \\text{si no: } s \\le \\text{mín}(d/4;\\ 30)", sustitucion: `1.1\\sqrt{f'_c}\\,b_w d = ${n(c.limite11 / 1000, 2)}\\ \\text{T}`, valor: c.sMaxNorma, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 Tabla 9.7.6.2.2', pedir: true });
      pasos.push({ id: 'sAvMin', grupo: 'Estribos', titulo: 'Separación por acero mínimo', formula: "s \\le \\dfrac{A_v f_y}{\\text{máx}(0.2\\sqrt{f'_c};\\ 3.5)\\,b_w}", sustitucion: `s \\le \\dfrac{${n(c.Av, 2)} \\times ${r4(c.fy)}}{${n(Math.max(0.2 * raiz, 3.5), 2)} \\times ${r4(c.b)}}`, valor: c.sAvMin, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 9.6.3.4', pedir: true });
      pasos.push({ id: 'sAdop', grupo: 'Estribos', titulo: 'Separación adoptada (zona central)', formula: 's = \\text{mín}(s_{calc};\\ s_{máx};\\ s_{A_v,mín})', sustitucion: `s = ${n(Math.min(c.sCalc, c.sMaxNorma, c.sAvMin), 1)}\\ \\rightarrow\\ ${c.sElegida}`, valor: c.sElegida, decimales: 0, unidad: 'cm', pedir: true, nota: `Estribo φ${c.dbe} mm @ ${c.sElegida} cm. ${c.necesita ? '' : 'Vu ≤ φVc/2: en rigor no se requieren estribos por cálculo (ACI 9.6.3.1), pero en vigas se colocan siempre.'}` });
      if (e.sismo === 'especial') pasos.push({ id: 'sConf', grupo: 'Estribos', titulo: 'Zona confinada (2h desde cada cara)', formula: 's \\le \\text{mín}(d/4;\\ 6\\,d_b;\\ 15\\ \\text{cm})', sustitucion: `s \\le \\text{mín}(${n(c.d / 4, 1)};\\ ${n(6 * Number(e.barra || 18) / 10, 1)};\\ 15)`, valor: c.sConf, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 18.6.4.1 y 18.6.4.4 (de la norma, no del material del profesor)', pedir: true, nota: `Longitud de la zona: 2h = ${2 * c.h} cm desde cada cara (18.6.4.1); primer estribo a no más de 5 cm de la cara (18.6.4.4). db = barra longitudinal más delgada. Se adopta ${Math.floor(c.sConf - 1e-9)} cm.` });
      Object.assign(resultados, { Vc: c.Vc / 1000, Vs: c.VsReq / 1000, VsLim: c.VsLim / 1000, Av: c.Av, s: c.sCalc, sMax: c.sMaxNorma, sAdop: c.sElegida });
    }
    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { redondeo: 'si', sismo: el(['especial', 'ordinario']), objetivo: el(['flexion', 'flexion', 'corte', 'predimensionar']), Mneg: -el([12, 15, 18.6, 22, 25]), Mpos: el([7, 9, 10, 12]), Vu: el([10, 14, 17, 22]),
      b: el([25, 30, 35]), h: el([50, 55, 60, 65]), r: 4, est: 1, l: 1, fc: el([210, 240, 280]), fy: 4200, barra: el([16, 18, 20]), estribo: el([8, 10]), ramas: 2 };
  }
};

// ---------- Dibujos ----------
function diagramaSupuesto(c, conV, e, sis) {
  const L = Number(e.ln) > 0 ? Number(e.ln) : 6;
  const k = c.Mneg + c.Mpos;
  const pm = [], pv = [];
  for (let i = 0; i <= 60; i++) { const x = L * i / 60, u = x / L; pm.push({ x, y: -c.Mneg + 4 * k * u * (1 - u) }); pv.push({ x, y: (c.Vu / 1000) * (1 - 2 * u) }); }
  const paneles = [];
  if (conV) paneles.push({ titulo: 'Cortante de diseño V', unidad: 'T', series: [{ nombre: 'Vu (supuesto lineal)', pts: pv, color: 'var(--s1)', relleno: true, destacada: true, etiquetar: true }] });
  else paneles.push({ titulo: 'Momento de diseño M', unidad: 'T·m', invertir: true, series: [{ nombre: 'Mu (parábola con Mu− y Mu+)', pts: pm, color: 'var(--s1)', relleno: true, destacada: true, ceros: 'M', etiquetar: true }] });
  return diagramasViga({ tramos: [L], apoyos: ['empotrado', 'empotrado'], paneles }, sis);
}
modulo.dibujarDatos = function (e, sis) {
  const c = calcular(e);
  const figs = [];
  if (e.objetivo === 'predimensionar') {
    figs.push(figura('Sección: ancho conocido, altura por calcular', seccionViga({ b: c.b, h: Math.max(c.hAdop || 50, 30), r: e.r, est: e.est, sinEstribo: false, textoSup: `bw = ${c.b} cm; f'c = ${c.fc} kgf/cm²`, textoInf: `Mu = ${val(c.Mpre, 'T·m', sis)}` }, sis), { nota: 'La altura del dibujo es provisional: se calcula en el resultado.' }));
    return figs;
  }
  figs.push(figura('Sección transversal: datos', seccionViga({ b: c.b, h: c.h, r: e.r, est: e.est, d: c.d, textoSup: `d = h − r − e − l = ${n(c.d, 1)} cm`, textoInf: `f'c = ${c.fc} kgf/cm²; fy = ${c.fy} kgf/cm²` }, sis)));
  const diag = diagramaSupuesto(c, e.objetivo === 'corte', e, sis);
  figs.push(figura(e.objetivo === 'corte' ? 'Cortante de diseño a lo largo del vano' : 'Momentos de diseño a lo largo del vano', diag,
    { nota: e.objetivo === 'corte' ? `Vu = ${val(c.Vu / 1000, 'T', sis)} en las caras (dato). El dibujo supone carga uniforme: V varía en línea recta.` : `Mu− = ${val(-c.Mneg, 'T·m', sis)} en las caras y Mu+ = ${val(c.Mpos, 'T·m', sis)} al centro (datos de la envolvente). La forma parabólica es un supuesto para ubicar los cortes.` }));
  return figs;
};
modulo.dibujarResultado = function (e, r, sis) {
  const c = calcular(e);
  const figs = [];
  if (e.objetivo === 'predimensionar') {
    figs.push(figura('Sección predimensionada', seccionViga({ b: c.b, h: c.hAdop, r: e.r, est: e.est, d: c.dReq, textoSup: `${c.b} × ${c.hAdop} cm`, textoInf: `d requerido = ${n(c.dReq, 1)} cm` }, sis)));
    return figs;
  }
  if (e.objetivo === 'flexion') {
    const cont = { n: 2, db: c.db, tipo: 'cont' };
    figs.push(figura('Sección en el apoyo (momento negativo)', seccionViga({ b: c.b, h: c.h, r: e.r, est: e.est, d: c.d, estDb: e.estribo,
      sup: [cont, { n: c.NNeg - 2, db: c.db, tipo: 'ref' }], inf: [cont], textoSup: `Arriba: ${c.NNeg} φ${c.db} (2 continuas${c.NNeg > 2 ? ` + ${c.NNeg - 2} de refuerzo` : ''})`, textoInf: 'Abajo: 2 φ' + c.db + ' continuas' }, sis)));
    figs.push(figura('Sección al centro del vano (momento positivo)', seccionViga({ b: c.b, h: c.h, r: e.r, est: e.est, d: c.d, estDb: e.estribo,
      sup: [cont], inf: [cont, { n: c.NPos - 2, db: c.db, tipo: 'ref' }], textoSup: 'Arriba: 2 φ' + c.db + ' continuas', textoInf: `Abajo: ${c.NPos} φ${c.db} (2 continuas${c.NPos > 2 ? ` + ${c.NPos - 2} de refuerzo` : ''})` }, sis)));
    const D = c.det;
    if (D) figs.push(figura('Vista longitudinal: varillas continuas, refuerzo y puntos de corte', vigaLongitudinal({
      ln: D.ln, h: c.h, bc: Number(e.bc),
      sup: { cont: { n: 2, db: c.db }, ref: D.sup ? { n: D.sup.n, db: c.db, largo: D.sup.L } : null },
      inf: { cont: { n: 2, db: c.db }, ref: D.inf ? { n: D.inf.n, db: c.db, largo: D.inf.L } : null },
      estribos: null, cortesTeoricos: { sup: D.sup?.xt, inf: D.inf?.xt }
    }, sis), { nota: 'Estribos: ver el objetivo «Estribos por cortante». Negro: continuas; naranja: refuerzo.' }));
    return figs;
  }
  // cortante
  const sC = Math.floor(c.sConf - 1e-9), sM = c.sElegida;
  figs.push(figura('Sección con el estribo', seccionViga({ b: c.b, h: c.h, r: e.r, est: e.est, d: c.d, ramas: c.ramas, estDb: c.dbe,
    sup: [{ n: 2, db: Number(e.barra) || 18, tipo: 'cont' }], inf: [{ n: 2, db: Number(e.barra) || 18, tipo: 'cont' }],
    textoSup: `Estribo φ${c.dbe} mm, ${c.ramas} ramas (Av = ${n(c.Av, 2)} cm²)`, textoInf: e.sismo === 'especial' ? `@ ${sC} cm en la zona confinada; @ ${sM} cm al centro` : `@ ${sM} cm` }, sis)));
  if (Number(e.ln) > 0) figs.push(figura('Vista longitudinal: estribos y zona confinada', vigaLongitudinal({
    ln: Number(e.ln), h: c.h, bc: Number(e.bc), sup: { cont: { n: 2, db: Number(e.barra) || 18 } }, inf: { cont: { n: 2, db: Number(e.barra) || 18 } },
    estribos: e.sismo === 'especial' ? { db: c.dbe, zona: 2 * c.h / 100, sConf: sC, sCentro: sM, primero: 5 } : { db: c.dbe, zona: 0, sConf: sM, sCentro: sM, primero: 5 }
  }, sis), { nota: e.sismo === 'especial' ? 'Zona confinada 2h desde cada cara (ACI 318-19 18.6.4.1, de la norma). Varillas longitudinales: ver el objetivo de flexión.' : 'Solo gravedad: separación uniforme.' }));
  return figs;
};

export default modulo;
export { calcular, VARILLAS };
