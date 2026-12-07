// Módulo 9: Cortante basal estático y distribución vertical de fuerzas (NEC-2015 y ASCE 7-16).
// Procedimiento: CAPITULO 5 Parte 1 IE 2024.pdf, pp. 11-30 (Ej. 5.1, 5.2 y 5.3).
// Unidades base: T (toneladas fuerza) y m, como en clase. El selector de unidades convierte a kN.
import { parametrosNEC, saNEC, regionNEC, parametrosASCE } from './espectros.js';
import { figura, elevacionEdificio, barras, val } from '../dibujo.js';

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const suma = (a) => a.reduce((s, x) => s + Number(x), 0);
const vacio = (x) => x === '' || x === null || x === undefined || Number.isNaN(Number(x));
const PIE = 3.28; // m -> pies, como en los ejemplos de clase (13 m = 42.64 ft)

const sistemasNEC = {
  'hormigon': { texto: 'Pórticos de hormigón armado sin muros ni diagonales', Ct: 0.055, a: 0.9 },
  'hormigon-muros': { texto: 'Pórticos de hormigón armado con muros o mampostería', Ct: 0.055, a: 0.75 },
  'acero': { texto: 'Pórticos de acero sin arriostramiento', Ct: 0.072, a: 0.8 },
  'acero-arriostrado': { texto: 'Pórticos de acero con arriostramiento', Ct: 0.073, a: 0.75 }
};
const sistemasASCE = {
  'PCRM': { texto: 'Pórticos de hormigón resistentes a momento', Ct: 0.016, x: 0.9, porN: true },
  'PARM': { texto: 'Pórticos de acero resistentes a momento', Ct: 0.028, x: 0.8, porN: true },
  'PAA': { texto: 'Pórticos de acero arriostrados (excéntrica o restringidos al pandeo)', Ct: 0.03, x: 0.75, porN: false },
  'otros': { texto: 'Todos los demás sistemas (p. ej. muros de mampostería)', Ct: 0.02, x: 0.75, porN: false }
};

const usaNEC = (e) => e.norma === 'nec';
const usaASCE = (e) => e.norma === 'asce';

function periodo(e) {
  const h = e.alturas.map(Number), hn = suma(h), N = h.length;
  if (usaNEC(e)) {
    const s = sistemasNEC[e.sistemaNEC];
    return { hn, N, Ct: s.Ct, exp: s.a, Ta1: s.Ct * Math.pow(hn, s.a), Ta2: null, T: s.Ct * Math.pow(hn, s.a) };
  }
  const s = sistemasASCE[e.sistemaASCE];
  const hft = hn * PIE;
  const Ta1 = s.Ct * Math.pow(hft, s.x);
  const permiteN = s.porN && N <= 12 && h.every(x => x >= 3);
  const Ta2 = permiteN ? 0.1 * N : null;
  let T = Ta1;
  if (e.metodoTa === 'n' && Ta2 != null) T = Ta2;
  if (e.metodoTa === 'promedio' && Ta2 != null) T = (Ta1 + Ta2) / 2;
  return { hn, hft, N, Ct: s.Ct, exp: s.x, Ta1, Ta2, T, permiteN };
}

function parametrosSismo(e, t) {
  if (usaNEC(e)) return parametrosNEC(e, t);
  if (e.origenASCE === 'dados') {
    const SDS = Number(e.SDSdado), SD1 = Number(e.SD1dado), S1 = vacio(e.S1) ? null : Number(e.S1);
    return { SDS, SD1, S1, TL: vacio(e.TL) || Number(e.TL) <= 0 ? null : Number(e.TL), dados: true };
  }
  return parametrosASCE(e, t);
}

function coeficiente(e, t, T) {
  const R = Number(e.R);
  if (usaNEC(e)) {
    const p = parametrosSismo(e, t);
    const Sa = saNEC(p, T);
    const Cs = p.I * Sa / (R * p.phiP * p.phiE);
    return { p, Sa, Cs, Cscalc: Cs };
  }
  const p = parametrosSismo(e, t);
  const Ie = Number(e.Ie), RIe = R / Ie;
  const Cs0 = p.SDS / RIe;
  const largo = p.TL != null && T > p.TL;
  const Csmax = largo ? p.SD1 * p.TL / (T * T * RIe) : p.SD1 / (T * RIe);
  const csA = Math.max(0.044 * p.SDS * Ie, 0.01);
  const csB = (p.S1 != null && p.S1 >= 0.6) ? 0.5 * p.S1 / RIe : null;
  const Csmin = csB == null ? csA : Math.max(csA, csB);
  const Cscalc = Math.max(Math.min(Cs0, Csmax), Csmin);
  const gobierna = Cscalc === Csmin && Csmin > Math.min(Cs0, Csmax) ? 'mínimo' : (Csmax < Cs0 ? 'límite superior' : 'SDS/(R/Ie)');
  return { p, Ie, RIe, Cs0, Csmax, largo, csA, csB, Csmin, Cs: Cscalc, Cscalc, gobierna };
}

function exponenteK(T) {
  if (T <= 0.5) return 1;
  if (T >= 2.5) return 2;
  return Math.round((0.75 + 0.5 * T) * 100) / 100;
}

const opcionesZ = [0.15, 0.25, 0.30, 0.35, 0.40, 0.50].map((z, i) => ({ valor: z, texto: `Zona ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]} · Z = ${z}` }));
const suelos = ['A', 'B', 'C', 'D', 'E'];

const modulo = {
  id: 'cortante',
  nombre: 'Cortante basal y distribución vertical',
  tema: 'cap5-cortante-basal',
  parcial: 2,
  normas: ['NEC-SE-DS 2015 (6.3.2 a 6.3.5)', 'ASCE 7-16 (12.8.1 a 12.8.3)'],
  tablas: ['nec-se-ds', 'asce7-16'],
  fuente: 'CAPITULO 5 Parte 1 IE 2024.pdf, pp. 11-30',

  situaciones: [
    { id: 'norma', etiqueta: 'Norma', defecto: 'nec', opciones: [{ valor: 'nec', texto: 'NEC-2015' }, { valor: 'asce', texto: 'ASCE 7-16' }] }
  ],

  objetivos: [
    { id: 'cortante', texto: 'Período, peso sísmico y cortante basal V' },
    { id: 'distribucion', texto: 'Cortante basal y fuerzas por piso (Fx y Vx)' }
  ],

  entradas: [
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso, desde el piso 1', tipo: 'lista', defecto: [4, 3, 3, 3, 3], min: 2, max: 8, unidad: 'm', largoMax: 40, ayuda: 'Ej. 5.3: 4; 3; 3; 3; 3' },
    { id: 'pesos', etiqueta: 'Peso sísmico de cada piso, desde el piso 1', simbolo: 'W_i', tipo: 'lista', defecto: [195, 195, 195, 195, 158], min: 0.1, max: 100000, unidad: 'T', largoMax: 40, norma: 'NEC-SE-DS 6.1.7; ASCE 7-16 12.7.2', ayuda: 'W = Σ(wD + wPP + 0.25 wL solo en bodegas)·A' },
    { id: 'sistemaNEC', etiqueta: 'Sistema estructural (para Ct y α)', tipo: 'opcion', defecto: 'hormigon', normas: ['nec'], norma: 'NEC-SE-DS 6.3.3', opciones: Object.entries(sistemasNEC).map(([k, s]) => ({ valor: k, texto: `${s.texto} (Ct = ${s.Ct}, α = ${s.a})` })) },
    { id: 'sistemaASCE', etiqueta: 'Sistema estructural (para Ct y x)', tipo: 'opcion', defecto: 'PCRM', normas: ['asce'], norma: 'ASCE 7-16 Tabla 12.8-2', opciones: Object.entries(sistemasASCE).map(([k, s]) => ({ valor: k, texto: `${s.texto} (Ct = ${s.Ct}, x = ${s.x})` })) },
    { id: 'metodoTa', etiqueta: 'Período aproximado Ta', tipo: 'opcion', defecto: 'promedio', normas: ['asce'], norma: 'ASCE 7-16 12.8.2.1',
      opciones: [{ valor: 'promedio', texto: 'Promedio de Ct·hn^x y 0.1N (como en clase)' }, { valor: 'ct', texto: 'Solo Ct·hn^x' }, { valor: 'n', texto: 'Solo 0.1N' }] },
    { id: 'TManual', etiqueta: 'Período dado (opcional)', simbolo: 'T', tipo: 'numero', defecto: '', min: 0.05, max: 6, unidad: 's', opcional: true, ayuda: 'Vacío: se usa el período aproximado.' },
    { id: 'Z', etiqueta: 'Factor de zona', simbolo: 'Z', tipo: 'opcion', opciones: opcionesZ, defecto: 0.40, unidad: 'g', normas: ['nec'], norma: 'NEC-SE-DS Tabla 1' },
    { id: 'suelo', etiqueta: 'Tipo de suelo', tipo: 'opcion', opciones: suelos.map(s => ({ valor: s, texto: `Tipo ${s}` })), defecto: 'D', normas: ['nec'], norma: 'NEC-SE-DS Tabla 2' },
    { id: 'region', etiqueta: 'Región del país', simbolo: 'η', tipo: 'opcion', defecto: 'costa', normas: ['nec'], norma: 'NEC-SE-DS 3.3.1',
      opciones: [{ valor: 'costa', texto: 'Costa (η = 1.8)' }, { valor: 'sierra', texto: 'Sierra, Esmeraldas, Galápagos (η = 2.48)' }, { valor: 'oriente', texto: 'Oriente (η = 2.6)' }] },
    { id: 'I', etiqueta: 'Coeficiente de importancia', simbolo: 'I', tipo: 'opcion', defecto: 1.0, normas: ['nec'], norma: 'NEC-SE-DS Tabla 6',
      opciones: [{ valor: 1.0, texto: 'Otras estructuras (1.0)' }, { valor: 1.3, texto: 'Ocupación especial (1.3)' }, { valor: 1.5, texto: 'Esenciales (1.5)' }] },
    { id: 'phiP', etiqueta: 'Irregularidad en planta', simbolo: 'φ_P', tipo: 'numero', defecto: 1.0, min: 0.5, max: 1, unidad: '', normas: ['nec'], norma: 'NEC-SE-DS 5.2', ayuda: 'Regular: 1.0. Calcúlelo con el módulo de irregularidades.' },
    { id: 'phiE', etiqueta: 'Irregularidad en elevación', simbolo: 'φ_E', tipo: 'numero', defecto: 1.0, min: 0.5, max: 1, unidad: '', normas: ['nec'], norma: 'NEC-SE-DS 5.2', ayuda: 'Regular: 1.0.' },
    { id: 'origenASCE', etiqueta: 'Parámetros sísmicos', tipo: 'opcion', defecto: 'calcular', normas: ['asce'],
      opciones: [{ valor: 'calcular', texto: 'Calcular desde Ss, S1 y clase de sitio' }, { valor: 'dados', texto: 'Tengo SDS y SD1 (dados en el enunciado)' }] },
    { id: 'Ss', etiqueta: 'Aceleración MCE en roca, 0.2 s', simbolo: 'S_S', tipo: 'numero', defecto: 1.5, min: 0, max: 3, unidad: 'g', normas: ['asce'], soloCalcular: true, norma: 'ASCE 7-16 Cap. 22' },
    { id: 'S1', etiqueta: 'Aceleración MCE en roca, 1 s', simbolo: 'S_1', tipo: 'numero', defecto: 0.6, min: 0, max: 1.5, unidad: 'g', normas: ['asce'], opcional: true, norma: 'ASCE 7-16 Cap. 22', ayuda: 'Se usa también para el Cs mínimo si S1 ≥ 0.6 g. Vacío: no se revisa esa condición.' },
    { id: 'sitio', etiqueta: 'Clase de sitio', tipo: 'opcion', opciones: suelos.map(s => ({ valor: s, texto: `Clase ${s}` })), defecto: 'D', normas: ['asce'], soloCalcular: true, norma: 'ASCE 7-16 Tabla 20.3-1' },
    { id: 'FaManual', etiqueta: 'Fa manual (opcional)', simbolo: 'F_a', tipo: 'numero', defecto: '', min: 0.5, max: 3, unidad: '', normas: ['asce'], soloCalcular: true, opcional: true, norma: 'ASCE 7-16 11.4.8', ayuda: 'Ej. 5.3 (sitio E): Fa = 0.90.' },
    { id: 'FvManual', etiqueta: 'Fv manual (opcional)', simbolo: 'F_v', tipo: 'numero', defecto: '', min: 0.5, max: 5, unidad: '', normas: ['asce'], soloCalcular: true, opcional: true, norma: 'ASCE 7-16 11.4.8', ayuda: 'Ej. 5.3 (sitio E): Fv = 2.40.' },
    { id: 'SDSdado', etiqueta: 'Parámetro de diseño SDS', simbolo: 'S_{DS}', tipo: 'numero', defecto: 1.0, min: 0.01, max: 3, unidad: 'g', normas: ['asce'], soloDados: true },
    { id: 'SD1dado', etiqueta: 'Parámetro de diseño SD1', simbolo: 'S_{D1}', tipo: 'numero', defecto: 0.51, min: 0.01, max: 3, unidad: 'g', normas: ['asce'], soloDados: true },
    { id: 'TL', etiqueta: 'Período de transición largo (opcional)', simbolo: 'T_L', tipo: 'numero', defecto: '', min: 1, max: 20, unidad: 's', normas: ['asce'], opcional: true, norma: 'ASCE 7-16 Figs. 22-14 a 22-17' },
    { id: 'Ie', etiqueta: 'Factor de importancia', simbolo: 'I_e', tipo: 'opcion', defecto: 1.0, normas: ['asce'], norma: 'ASCE 7-16 Tabla 1.5-2',
      opciones: [{ valor: 1.0, texto: 'Riesgo I o II (1.0)' }, { valor: 1.25, texto: 'Riesgo III (1.25)' }, { valor: 1.5, texto: 'Riesgo IV (1.5)' }] },
    { id: 'R', etiqueta: 'Factor de reducción de respuesta', simbolo: 'R', tipo: 'numero', defecto: 8, min: 1, max: 8, unidad: '', norma: 'NEC-SE-DS Tablas 15-16; ASCE 7-16 Tabla 12.2-1', ayuda: 'Pórticos especiales: 8. Muros de mampostería reforzada (A7): 5.' },
    { id: 'CsAdoptado', etiqueta: 'Cs redondeado (opcional)', simbolo: 'C_s', tipo: 'numero', defecto: '', min: 0.001, max: 2, unidad: '', opcional: true, ayuda: 'Solo si quiere seguir con Cs redondeado, como hace el profesor en el Ej. 5.3 (0.1125 → 0.11).' }
  ],

  visible(campo, e) {
    if (campo.normas && !campo.normas.includes(e.norma)) return false;
    if (campo.soloCalcular && e.origenASCE === 'dados') return false;
    if (campo.soloDados && e.origenASCE !== 'dados') return false;
    return true;
  },

  verificar(e, t) {
    const m = [];
    const h = e.alturas || [], w = e.pesos || [];
    if (!h.length) m.push({ tipo: 'error', mensaje: 'Ingrese al menos una altura de entrepiso.' });
    if (h.length !== w.length) m.push({ tipo: 'error', mensaje: `Hay ${h.length} alturas y ${w.length} pesos: deben ser la misma cantidad (uno por piso).` });
    if (m.length) return m;
    if (usaASCE(e) && e.origenASCE !== 'dados') {
      const p = parametrosASCE(e, t);
      if (p.Fa == null) m.push({ tipo: 'error', mensaje: `Clase ${e.sitio} con Ss = ${e.Ss}: la Tabla 11.4-1 remite a la Sección 11.4.8. Ingrese Fa manual.` });
      if (p.Fv == null) m.push({ tipo: 'error', mensaje: `Clase ${e.sitio} con S1 = ${e.S1}: la Tabla 11.4-2 remite a la Sección 11.4.8. Ingrese Fv manual.` });
      if (vacio(e.S1)) m.push({ tipo: 'error', mensaje: 'Para calcular desde el mapa se necesita S1.' });
    }
    if (usaASCE(e)) {
      const pe = periodo(e);
      if (e.metodoTa !== 'ct' && pe.Ta2 == null && vacio(e.TManual)) m.push({ tipo: 'aviso', mensaje: 'Ta = 0.1N solo vale para pórticos resistentes a momento de hasta 12 pisos con entrepisos de 3 m o más (ASCE 7-16 12.8.2.1). Se usa solo Ct·hn^x.' });
      if (e.origenASCE === 'dados' && vacio(e.S1)) m.push({ tipo: 'info', mensaje: 'Sin S1 no se revisa el Cs mínimo 0.5·S1/(R/Ie) (ec. 5.8).' });
    }
    if (usaNEC(e) && !suelos.includes(e.suelo)) m.push({ tipo: 'error', mensaje: 'Suelo F: requiere estudio de sitio.' });
    if (usaNEC(e)) m.push({ tipo: 'info', mensaje: 'La NEC-2015 no tiene un Cs mínimo como el del ASCE: Cs = I·Sa/(R·φP·φE).' });
    return m;
  },

  enunciado(e) {
    const N = e.alturas.length;
    const base = `Edificio de ${N} pisos, entrepisos de ${e.alturas.join(', ')} m, pesos por piso (desde el piso 1) ${e.pesos.map(x => r4(x)).join(', ')} T.`;
    const sis = usaNEC(e)
      ? ` NEC-2015: ${sistemasNEC[e.sistemaNEC].texto.toLowerCase()}, Z = ${e.Z}, suelo ${e.suelo}, I = ${e.I}, R = ${e.R}.`
      : ` ASCE 7-16: ${sistemasASCE[e.sistemaASCE].texto.toLowerCase()}, ${e.origenASCE === 'dados' ? `SDS = ${e.SDSdado} g, SD1 = ${e.SD1dado} g` : `Ss = ${e.Ss} g, S1 = ${e.S1} g, sitio ${e.sitio}${e.FaManual ? `, Fa = ${e.FaManual}` : ''}${e.FvManual ? `, Fv = ${e.FvManual}` : ''}`}, Ie = ${e.Ie}, R = ${e.R}.`;
    const obj = e.objetivo === 'distribucion' ? ' Calcule el cortante basal y distribúyalo en altura.' : ' Calcule el período, el peso sísmico y el cortante basal.';
    return base + sis + obj;
  },

  resolver(e, t) {
    const pasos = [], graficos = [], resultados = {};
    const h = e.alturas.map(Number), w = e.pesos.map(Number);
    const pe = periodo(e);
    const g1 = 'Período aproximado';
    pasos.push({ id: 'hn', grupo: g1, titulo: 'Altura total del edificio', formula: 'h_n = \\sum h_i', sustitucion: `h_n = ${h.map(r4).join(' + ')}`, valor: pe.hn, decimales: 2, unidad: 'm', pedir: false });
    if (usaNEC(e)) {
      pasos.push({ id: 'Ta', grupo: g1, titulo: 'Período (método 1)', formula: 'T = C_t\\,h_n^{\\alpha}\\quad(5.17)', sustitucion: `T = ${pe.Ct} \\times ${r4(pe.hn)}^{${pe.exp}}`, valor: pe.Ta1, decimales: 3, unidad: 's', norma: 'NEC-SE-DS 6.3.3', pedir: true, pista: 'hn en metros. Con muros o mampostería el exponente es 0.75.' });
    } else {
      pasos.push({ id: 'hft', grupo: g1, titulo: 'Altura en pies', formula: 'h_n\\,[\\text{ft}] = 3.28\\,h_n\\,[\\text{m}]', sustitucion: `h_n = 3.28 \\times ${r4(pe.hn)}`, valor: pe.hft, decimales: 2, unidad: 'ft', pedir: true, pista: 'Las Ct del ASCE (0.016, 0.028…) son para hn en pies.' });
      pasos.push({ id: 'Ta1', grupo: g1, titulo: 'Período aproximado con Ct', formula: 'T_a = C_t\\,h_n^{\\,x}\\quad(5.10)', sustitucion: `T_a = ${pe.Ct} \\times ${n(pe.hft, 2)}^{${pe.exp}}`, valor: pe.Ta1, decimales: 3, unidad: 's', norma: 'ASCE 7-16 12.8.2.1, Tabla 12.8-2', pedir: true });
      if (pe.Ta2 != null && e.metodoTa !== 'ct') pasos.push({ id: 'Ta2', grupo: g1, titulo: 'Período aproximado por número de pisos', formula: 'T_a = 0.1\\,N\\quad(5.12)', sustitucion: `T_a = 0.1 \\times ${pe.N}`, valor: pe.Ta2, decimales: 2, unidad: 's', norma: 'ASCE 7-16 ec. 12.8-8', pedir: true });
      if (pe.Ta2 != null && e.metodoTa === 'promedio') pasos.push({ id: 'Tprom', grupo: g1, titulo: 'Período adoptado (promedio, como en clase)', formula: 'T = \\dfrac{T_{a1} + T_{a2}}{2}', sustitucion: `T = \\dfrac{${n(pe.Ta1)} + ${n(pe.Ta2, 2)}}{2}`, valor: pe.T, decimales: 3, unidad: 's', norma: 'Cap. 5 Parte 1, p. 16 (Ej. 5.1)', pedir: true });
    }
    let T = pe.T;
    if (!vacio(e.TManual)) { T = Number(e.TManual); pasos.push({ id: 'Tdado', grupo: g1, titulo: 'Período dado en el enunciado', formula: 'T', sustitucion: `T = ${r4(T)}\\ \\text{s}`, valor: T, decimales: 3, unidad: 's', pedir: false, nota: 'Se usa este valor en lugar del aproximado.' }); }

    const W = suma(w);
    pasos.push({ id: 'W', grupo: 'Peso sísmico', titulo: 'Peso sísmico total', formula: 'W = \\sum W_i\\quad(5.15,\\ 5.20)', sustitucion: `W = ${w.map(r4).join(' + ')}`, valor: W, decimales: 1, unidad: 'T', norma: 'NEC-SE-DS 6.1.7; ASCE 7-16 12.7.2', pedir: true });

    const c = coeficiente(e, t, T);
    const g3 = 'Coeficiente sísmico';
    if (usaNEC(e)) {
      const p = c.p, reg = regionNEC(p, T);
      pasos.push({ id: 'To-Tc', grupo: g3, titulo: 'Períodos límite del espectro', formula: 'T_o = 0.10\\,F_s\\dfrac{F_d}{F_a},\\quad T_c = 0.55\\,F_s\\dfrac{F_d}{F_a}', sustitucion: `F_a = ${r4(p.Fa)},\\ F_d = ${r4(p.Fd)},\\ F_s = ${r4(p.Fs)} \\Rightarrow T_c = 0.55 \\times ${r4(p.Fs)} \\times \\dfrac{${r4(p.Fd)}}{${r4(p.Fa)}}`, valor: p.Tc, decimales: 3, unidad: 's', norma: 'NEC-SE-DS Tablas 3-5, 3.3.1', pedir: true, pista: 'Busque Fa, Fd y Fs en las Tablas 3, 4 y 5 con el suelo y Z.' });
      const form = reg === 1 ? 'S_a = Z\\,F_a\\left[1+(\\eta-1)\\dfrac{T}{T_o}\\right]' : reg === 2 ? 'S_a = \\eta\\,Z\\,F_a\\quad(T_o < T \\le T_c)' : 'S_a = \\eta\\,Z\\,F_a\\left(\\dfrac{T_c}{T}\\right)^r';
      const sust = reg === 1 ? `S_a = ${n(p.ZFa)}\\left[1 + ${r4(p.eta - 1)}\\dfrac{${n(T)}}{${n(p.To)}}\\right]` : reg === 2 ? `S_a = ${p.eta} \\times ${r4(p.Z)} \\times ${r4(p.Fa)}` : `S_a = ${n(p.meseta)}\\left(\\dfrac{${n(p.Tc)}}{${n(T)}}\\right)^{${p.r}}`;
      pasos.push({ id: 'Sa', grupo: g3, titulo: `Aceleración espectral Sa(T) (región ${reg})`, formula: form, sustitucion: sust, valor: c.Sa, decimales: 3, unidad: 'g', norma: 'NEC-SE-DS 3.3.1', pedir: true, pista: `Compare T = ${n(T)} s con To = ${n(p.To)} s y Tc = ${n(p.Tc)} s.` });
      pasos.push({ id: 'Cs', grupo: g3, titulo: 'Coeficiente sísmico Cs', formula: 'C_s = \\dfrac{I\\,S_a}{R\\,\\phi_P\\,\\phi_E}\\quad(5.16)', sustitucion: `C_s = \\dfrac{${p.I} \\times ${n(c.Sa)}}{${e.R} \\times ${p.phiP} \\times ${p.phiE}}`, valor: c.Cs, decimales: 4, unidad: '', norma: 'NEC-SE-DS 6.3.2', pedir: true });
      Object.assign(resultados, { Fa: p.Fa, Fd: p.Fd, Fs: p.Fs, To: p.To, Tc: p.Tc, Sa: c.Sa });
    } else {
      const p = c.p;
      if (!p.dados) {
        pasos.push({ id: 'SDS', grupo: g3, titulo: 'Parámetro de diseño SDS', formula: 'S_{DS} = \\tfrac{2}{3}\\,F_a\\,S_S', sustitucion: `S_{DS} = \\tfrac{2}{3} \\times ${r4(p.Fa)} \\times ${p.Ss}`, valor: p.SDS, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.4 y 11.4.5', pedir: true });
        pasos.push({ id: 'SD1', grupo: g3, titulo: 'Parámetro de diseño SD1', formula: 'S_{D1} = \\tfrac{2}{3}\\,F_v\\,S_1', sustitucion: `S_{D1} = \\tfrac{2}{3} \\times ${r4(p.Fv)} \\times ${p.S1}`, valor: p.SD1, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.4 y 11.4.5', pedir: true });
      } else {
        pasos.push({ id: 'SDS', grupo: g3, titulo: 'Parámetros de diseño (dados)', formula: 'S_{DS},\\ S_{D1}', sustitucion: `S_{DS} = ${r4(p.SDS)}\\,g,\\quad S_{D1} = ${r4(p.SD1)}\\,g`, valor: null, unidad: '', pedir: false });
      }
      pasos.push({ id: 'Cs0', grupo: g3, titulo: 'Coeficiente sísmico', formula: 'C_s = \\dfrac{S_{DS}}{R/I_e}\\quad(5.4)', sustitucion: `C_s = \\dfrac{${n(p.SDS)}}{${e.R}/${e.Ie}}`, valor: c.Cs0, decimales: 4, unidad: '', norma: 'ASCE 7-16 ec. 12.8-2', pedir: true });
      pasos.push({ id: 'Csmax', grupo: g3, titulo: 'Límite superior', formula: c.largo ? 'C_s \\le \\dfrac{S_{D1}\\,T_L}{T^2\\,(R/I_e)}\\quad(5.6)' : 'C_s \\le \\dfrac{S_{D1}}{T\\,(R/I_e)}\\quad(5.5)', sustitucion: c.largo ? `\\dfrac{${n(p.SD1)} \\times ${p.TL}}{${n(T)}^2 \\times ${r4(c.RIe)}}` : `\\dfrac{${n(p.SD1)}}{${n(T)} \\times ${r4(c.RIe)}}`, valor: c.Csmax, decimales: 4, unidad: '', norma: c.largo ? 'ASCE 7-16 ec. 12.8-4' : 'ASCE 7-16 ec. 12.8-3', pedir: true, nota: c.Csmax >= c.Cs0 ? 'Cs es menor que el límite superior: cumple.' : 'Cs supera el límite superior: se usa el límite.' });
      const sustMin = c.csB == null ? `C_{s,mín} = \\max(0.044 \\times ${n(p.SDS)} \\times ${e.Ie};\\ 0.01)` : `C_{s,mín} = \\max\\left(0.044 \\times ${n(p.SDS)} \\times ${e.Ie};\\ 0.01;\\ \\dfrac{0.5 \\times ${p.S1}}{${r4(c.RIe)}}\\right)`;
      pasos.push({ id: 'Csmin', grupo: g3, titulo: 'Límite inferior', formula: 'C_s \\ge 0.044\\,S_{DS}\\,I_e \\ge 0.01;\\quad S_1 \\ge 0.6g:\\ C_s \\ge \\dfrac{0.5\\,S_1}{R/I_e}\\quad(5.7,\\ 5.8)', sustitucion: sustMin, valor: c.Csmin, decimales: 4, unidad: '', norma: 'ASCE 7-16 ec. 12.8-5 y 12.8-6', pedir: true });
      pasos.push({ id: 'Cs', grupo: g3, titulo: 'Coeficiente sísmico de diseño', formula: 'C_s = \\max\\left[\\min(C_s;\\ C_{s,máx});\\ C_{s,mín}\\right]', sustitucion: `\\text{Gobierna: ${c.gobierna}}`, valor: c.Cs, decimales: 4, unidad: '', norma: 'ASCE 7-16 12.8.1.1', pedir: true });
      Object.assign(resultados, { SDS: p.SDS, SD1: p.SD1, Cs0: c.Cs0, Csmax: c.Csmax, Csmin: c.Csmin });
    }
    let Cs = c.Cs;
    if (!vacio(e.CsAdoptado)) {
      Cs = Number(e.CsAdoptado);
      pasos.push({ id: 'CsAdoptado', grupo: g3, titulo: 'Cs redondeado para seguir', formula: 'C_s', sustitucion: `C_s = ${n(c.Cs, 4)} \\approx ${r4(Cs)}`, valor: Cs, decimales: 3, unidad: '', pedir: false, nota: 'Valor redondeado ingresado por usted (el profesor lo hace en el Ej. 5.3).' });
    }
    const V = Cs * W;
    pasos.push({ id: 'V', grupo: 'Cortante basal', titulo: 'Cortante basal V', formula: 'V = C_s\\,W\\quad(5.3)', sustitucion: `V = ${n(Cs, 4)} \\times ${n(W, 1)}`, valor: V, decimales: 2, unidad: 'T', norma: usaNEC(e) ? 'NEC-SE-DS 6.3.2' : 'ASCE 7-16 ec. 12.8-1', pedir: true });
    Object.assign(resultados, { hn: pe.hn, N: pe.N, Ta1: pe.Ta1, Ta2: pe.Ta2, T, W, Cs, CsCalculado: c.Cs, V });

    if (e.objetivo === 'distribucion') {
      const k = exponenteK(T);
      const g4 = 'Distribución vertical';
      const nk = T <= 0.5 ? 'T ≤ 0.5 s: k = 1' : T >= 2.5 ? 'T ≥ 2.5 s: k = 2' : 'Se redondea a 2 decimales, como en clase (Ej. 5.3: k = 1.02).';
      pasos.push({ id: 'k', grupo: g4, titulo: 'Exponente k', formula: 'k = \\begin{cases} 1 & T \\le 0.5 \\\\ 0.75 + 0.5\\,T & 0.5 < T < 2.5 \\\\ 2 & T \\ge 2.5 \\end{cases}\\quad(5.24)', sustitucion: (T > 0.5 && T < 2.5) ? `k = 0.75 + 0.5 \\times ${n(T)}` : `T = ${n(T)}\\ \\text{s}`, valor: k, decimales: 2, unidad: '', norma: usaNEC(e) ? 'NEC-SE-DS 6.3.5' : 'ASCE 7-16 12.8.3', pedir: true, nota: nk });
      const hx = []; let acum = 0;
      h.forEach(x => { acum += x; hx.push(acum); });
      const whk = w.map((wi, i) => wi * Math.pow(hx[i], k));
      const S = suma(whk);
      const Cv = whk.map(x => x / S), F = Cv.map(x => x * V);
      const Vp = F.map((_, i) => suma(F.slice(i)));
      const N = h.length;
      pasos.push({ id: 'sumWhk', grupo: g4, titulo: 'Suma Σ W·h^k', formula: '\\sum_{i=1}^{n} W_i\\,h_i^{\\,k}', sustitucion: `\\text{Con } h \\text{ medida desde la base; último piso: } ${r4(w[N - 1])} \\times ${r4(hx[N - 1])}^{${k}} = ${n(whk[N - 1], 0)}`, valor: S, decimales: 0, unidad: '', pedir: true, pista: 'h es la altura de cada piso desde la base (acumulada), no la de entrepiso.' });
      pasos.push({ id: 'Fn', grupo: g4, titulo: `Fuerza en el último piso (piso ${N})`, formula: 'F_x = C_{vx}\\,V = \\dfrac{W_x\\,h_x^{\\,k}}{\\sum W_i\\,h_i^{\\,k}}\\,V\\quad(5.22,\\ 5.23)', sustitucion: `F_{${N}} = \\dfrac{${n(whk[N - 1], 0)}}{${n(S, 0)}} \\times ${n(V, 2)}`, valor: F[N - 1], decimales: 2, unidad: 'T', norma: usaNEC(e) ? 'NEC-SE-DS 6.3.5' : 'ASCE 7-16 12.8.3', pedir: true });
      if (N > 1) pasos.push({ id: 'F1', grupo: g4, titulo: 'Fuerza en el piso 1', formula: 'F_1 = \\dfrac{W_1\\,h_1^{\\,k}}{\\sum W_i\\,h_i^{\\,k}}\\,V', sustitucion: `F_1 = \\dfrac{${n(whk[0], 0)}}{${n(S, 0)}} \\times ${n(V, 2)}`, valor: F[0], decimales: 2, unidad: 'T', pedir: true });
      const filas = [];
      for (let i = N - 1; i >= 0; i--) filas.push([i + 1, n(hx[i], 2), n(w[i], 1), n(whk[i], 0), n(Cv[i], 3), n(F[i], 2), n(Vp[i], 2)]);
      filas.push(['Σ', '', n(W, 1), n(S, 0), n(suma(Cv), 3), n(suma(F), 2), '']);
      pasos.push({ id: 'tabla', grupo: g4, titulo: 'Tabla de distribución (de arriba hacia abajo)', valor: null, pedir: false, norma: usaNEC(e) ? 'NEC-SE-DS 6.3.5' : 'ASCE 7-16 12.8.3',
        tabla: { columnas: ['Piso', 'h (m)', 'W (T)', 'W·h^k', 'Cv', 'F (T)', 'V (T)'], filas, muestra: `piso ${N}: Cv = ${n(whk[N - 1], 0)}/${n(S, 0)} = ${n(Cv[N - 1], 3)}; F = ${n(Cv[N - 1], 3)} × ${n(V, 2)} = ${n(F[N - 1], 2)} T. El cortante V de cada piso es la suma de las F de ese piso y los de arriba.` } });
      resultados.k = k; resultados.sumaWhk = S; resultados.piso = {};
      for (let i = 0; i < N; i++) resultados.piso[i + 1] = { h: hx[i], W: w[i], Whk: whk[i], Cv: Cv[i], F: F[i], V: Vp[i] };
      // Los dibujos (fuerzas como flechas y cortante de piso) están en dibujarResultado.
    }
    return { pasos, graficos, resultados, series: {} };
  },

  aleatorio() {
    const elegir = (a) => a[Math.floor(Math.random() * a.length)];
    const N = elegir([3, 4, 4, 5, 5, 6, 7]);
    const primero = elegir([3, 3.5, 4]);
    const tipico = elegir([3, 3, 3.2]);
    const area = elegir([150, 200, 247, 300]);
    const wpiso = elegir([0.75, 0.8, 0.85, 0.9, 1.0]);
    const wcub = elegir([0.6, 0.65, 0.7]);
    const alturas = Array.from({ length: N }, (_, i) => i === 0 ? primero : tipico);
    const pesos = Array.from({ length: N }, (_, i) => Math.round((i === N - 1 ? wcub : wpiso) * area));
    const norma = elegir(['nec', 'nec', 'asce']);
    return {
      norma, objetivo: elegir(['cortante', 'distribucion', 'distribucion']), alturas, pesos,
      sistemaNEC: elegir(['hormigon', 'hormigon', 'hormigon-muros']), sistemaASCE: elegir(['PCRM', 'PCRM', 'otros']), metodoTa: 'promedio', TManual: '',
      Z: elegir([0.3, 0.35, 0.4, 0.5]), suelo: elegir(['C', 'D', 'D', 'E']), region: 'costa', I: 1.0, phiP: 1, phiE: 1,
      origenASCE: 'dados', SDSdado: elegir([0.8, 0.9, 1.0]), SD1dado: elegir([0.45, 0.51, 0.6, 0.96]), S1: elegir([0.4, 0.5, 0.6]), Ss: 1.5, sitio: 'D', FaManual: '', FvManual: '', TL: '',
      Ie: 1.0, R: elegir([8, 8, 5]), CsAdoptado: ''
    };
  }
};

// ---------- Dibujos ----------
const arr = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[;\s]+/).filter(Boolean)).map(Number);
modulo.dibujarDatos = function (e, sis) {
  const alturas = arr(e.alturas), pesos = arr(e.pesos);
  const nota = pesos.length !== alturas.length ? `Hay ${alturas.length} alturas y ${pesos.length} pesos: deben ser iguales (uno por piso).` : 'Pesos sísmicos por piso y alturas de entrepiso.';
  return [figura('Elevación del edificio: pisos, alturas y pesos', elevacionEdificio({ alturas, pesos }, sis), { nota })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const R = r.resultados;
  const alturas = arr(e.alturas), pesos = arr(e.pesos);
  if (R.piso) {
    const N = alturas.length;
    const F = Array.from({ length: N }, (_, i) => R.piso[i + 1]?.F), V = Array.from({ length: N }, (_, i) => R.piso[i + 1]?.V);
    return [figura('Fuerzas Fx por piso y cortante de entrepiso Vx', elevacionEdificio({ alturas, pesos, fuerzas: F, cortantes: V }, sis),
      { nota: `V basal = ${val(R.V, 'T', sis)} (Cs = ${Number(R.Cs).toFixed(4)}); k = ${R.k}. Las flechas son proporcionales a Fx; el diagrama de la derecha es el cortante de cada entrepiso.` })];
  }
  return [figura('Cortante basal frente al peso sísmico', barras({ items: [{ nombre: 'Peso sísmico W', valor: R.W }, { nombre: `Cortante basal V = Cs·W`, valor: R.V, destacado: true, nota: `Cs = ${Number(R.Cs).toFixed(4)}` }], unidad: 'T' }, sis),
    { nota: `T = ${Number(R.T).toFixed(3)} s. Para ver la fuerza de cada piso elija «Cortante basal y fuerzas por piso».` })];
};

export default modulo;
export { periodo, coeficiente, exponenteK, sistemasNEC, sistemasASCE };
