import { figura, fichaDatos } from '../dibujo.js';
// Módulo 8: Espectros de diseño NEC-2015 y ASCE 7-16 (elástico e inelástico).
// Procedimiento: CAPITULO 4 - IE 2024.pdf (pp. 3-4 ASCE, pp. 16-19 NEC, p. 25 inelástico).
// Los valores de tabla se leen de /contenido/tablas/*.json (parámetro t).

const NEC = 'nec-se-ds';
const ASCE = 'asce7-16';

// ---------- utilidades ----------
const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const recortar = (x) => String(Number(Number(x).toFixed(4))); // 1.2000 -> "1.2"

function tabla(t, archivo, id) {
  const tb = t[archivo]?.tablas.find(x => x.id === id);
  if (!tb) throw new Error(`Falta la tabla ${id} en ${archivo}.json`);
  return tb;
}

// Interpolación lineal en una fila de tabla; devuelve null si cae en una celda vacía.
function interpolar(columnas, valores, x) {
  if (x <= columnas[0]) return valores[0];
  const u = columnas.length - 1;
  if (x >= columnas[u]) return valores[u];
  for (let i = 0; i < u; i++) {
    const a = columnas[i], b = columnas[i + 1];
    if (x >= a && x <= b) {
      const va = valores[i], vb = valores[i + 1];
      if (Math.abs(x - a) < 1e-9) return va;
      if (Math.abs(x - b) < 1e-9) return vb;
      if (va == null || vb == null) return null;
      return va + (vb - va) * (x - a) / (b - a);
    }
  }
  return null;
}

const usaNEC = (e) => e.norma === 'nec' || e.norma === 'ambas';
const usaASCE = (e) => e.norma === 'asce' || e.norma === 'ambas';
const conInelastico = (e) => e.objetivo === 'inelastico';

// ---------- NEC-2015 ----------
function parametrosNEC(e, t) {
  const Z = Number(e.Z);
  const tFa = tabla(t, NEC, 'Fa'), tFd = tabla(t, NEC, 'Fd'), tFs = tabla(t, NEC, 'Fs');
  const i = tFa.columnas.findIndex(c => Math.abs(c - Z) < 1e-9);
  const zonas = tabla(t, NEC, 'zonas');
  const zona = Object.keys(zonas.filas).find(k => Math.abs(zonas.filas[k][0] - Z) < 1e-9) || '?';
  const s = e.suelo;
  const Fa = i >= 0 && tFa.filas[s] ? tFa.filas[s][i] : null;
  const Fd = i >= 0 && tFd.filas[s] ? tFd.filas[s][i] : null;
  const Fs = i >= 0 && tFs.filas[s] ? tFs.filas[s][i] : null;
  const eta = tabla(t, NEC, 'eta').filas[e.region]?.[0] ?? null;
  const r = s === 'E' ? 1.5 : 1.0;
  const k = Fs * Fd / Fa;
  const To = 0.10 * k, Tc = 0.55 * k;
  const ZFa = Z * Fa, meseta = eta * Z * Fa;
  const I = Number(e.I), R = Number(e.R), fP = Number(e.phiP), fE = Number(e.phiE);
  const factorInel = I / (R * fP * fE);
  return { Z, zona, suelo: s, Fa, Fd, Fs, eta, r, k, To, Tc, ZFa, meseta, TL: 2.4 * Fd, I, R, phiP: fP, phiE: fE, factorInel };
}

function saNEC(p, T) {
  if (T <= p.To) return p.ZFa * (1 + (p.eta - 1) * T / p.To);
  if (T <= p.Tc) return p.meseta;
  return p.meseta * Math.pow(p.Tc / T, p.r);
}
function regionNEC(p, T) { return T <= p.To ? 1 : (T <= p.Tc ? 2 : 3); }
function calculoNEC(p, T) {
  const reg = regionNEC(p, T);
  if (reg === 1) return `${n(p.ZFa)}·[1+${recortar(p.eta - 1)}·${n(T)}/${n(p.To)}]`;
  if (reg === 2) return `η·Z·Fa = ${n(p.meseta)}`;
  return `${n(p.meseta)}·(${n(p.Tc, 4)}/${n(T, 2)})${p.r === 1 ? '' : '^' + p.r}`;
}

// ---------- ASCE 7-16 ----------
function parametrosASCE(e, t) {
  const Ss = Number(e.Ss), S1 = Number(e.S1), sitio = e.sitio;
  const tFa = tabla(t, ASCE, 'Fa'), tFv = tabla(t, ASCE, 'Fv');
  let Fa = null, Fv = null, origenFa = 'tabla', origenFv = 'tabla';
  if (e.FaManual !== '' && e.FaManual != null && !Number.isNaN(Number(e.FaManual)) && Number(e.FaManual) > 0) { Fa = Number(e.FaManual); origenFa = 'manual'; }
  else {
    Fa = interpolar(tFa.columnas, tFa.filas[sitio] || [], Ss);
    // Sitio E donde la Tabla 11.4-1 remite a 11.4.8: criterio del profesor en el Ej. 5.3 (Fa = 0.90, valor del ASCE 7-10).
    if (Fa == null && sitio === 'E' && Ss >= 1.0) { Fa = 0.90; origenFa = 'profesor'; }
  }
  if (e.FvManual !== '' && e.FvManual != null && !Number.isNaN(Number(e.FvManual)) && Number(e.FvManual) > 0) { Fv = Number(e.FvManual); origenFv = 'manual'; }
  else {
    Fv = interpolar(tFv.columnas, tFv.filas[sitio] || [], S1);
    // Sitio E donde la Tabla 11.4-2 remite a 11.4.8: criterio del Ej. 5.3 (Fv = 2.40, ASCE 7-10, válido para S1 ≥ 0.4).
    if (Fv == null && sitio === 'E' && S1 >= 0.4) { Fv = 2.40; origenFv = 'profesor'; }
  }
  const SMS = Fa * Ss, SM1 = Fv * S1;
  const SDS = 2 / 3 * SMS, SD1 = 2 / 3 * SM1;
  const Ts = SD1 / SDS, To = 0.2 * Ts;
  const TL = (e.TL === '' || e.TL == null || Number(e.TL) <= 0) ? null : Number(e.TL);
  const Ie = Number(e.Ie), R = Number(e.R);
  const RIe = R / Ie;
  const csA = Math.max(0.044 * SDS * Ie, 0.01);
  const csB = S1 >= 0.6 ? 0.5 * S1 / RIe : null;
  const Csmin = csB == null ? csA : Math.max(csA, csB);
  const Tstar = SD1 / (RIe * Csmin);
  const riesgo = Ie >= 1.5 ? 'IV' : (Ie >= 1.25 ? 'III' : 'II');
  return { Ss, S1, sitio, Fa, Fv, origenFa, origenFv, SMS, SM1, SDS, SD1, Ts, To, TL, Ie, R, RIe, csA, csB, Csmin, Tstar, riesgo };
}

function saASCE(p, T) {
  if (T <= p.To) return p.SDS * (0.4 + 0.6 * T / p.To);
  if (T <= p.Ts) return p.SDS;
  if (p.TL == null || T <= p.TL) return p.SD1 / T;
  return p.SD1 * p.TL / (T * T);
}
function csASCE(p, T) { return Math.max(saASCE(p, T) / p.RIe, p.Csmin); }
function regionASCE(p, T) { return T <= p.To ? 1 : T <= p.Ts ? 2 : (p.TL == null || T <= p.TL) ? 3 : 4; }
function calculoASCE(p, T) {
  const reg = regionASCE(p, T);
  if (reg === 1) return `${n(p.SDS)}·(0.4+0.6·${n(T)}/${n(p.To)})`;
  if (reg === 2) return `SDS = ${n(p.SDS)}`;
  if (reg === 3) return `${n(p.SD1)}/${n(T, 2)}`;
  return `${n(p.SD1)}·${p.TL}/${n(T, 2)}²`;
}

function categoriaDiseno(p) {
  const iv = p.riesgo === 'IV';
  const porSDS = p.SDS < 0.167 ? 'A' : p.SDS < 0.33 ? (iv ? 'C' : 'B') : p.SDS < 0.5 ? (iv ? 'D' : 'C') : 'D';
  const porSD1 = p.SD1 < 0.067 ? 'A' : p.SD1 < 0.133 ? (iv ? 'C' : 'B') : p.SD1 < 0.2 ? (iv ? 'D' : 'C') : 'D';
  let cds = porSDS > porSD1 ? porSDS : porSD1;
  if (p.S1 >= 0.75) cds = iv ? 'F' : 'E';
  return { porSDS, porSD1, cds };
}

// ---------- puntos de tabla y curvas ----------
function periodosTabla(quiebres, Tmax, paso) {
  const lista = [0];
  for (let T = paso; T <= Tmax + 1e-9; T += paso) lista.push(Math.round(T * 1000) / 1000);
  quiebres.forEach(q => { if (q > 0 && q < Tmax && !lista.some(x => Math.abs(x - q) < 0.005)) lista.push(q); });
  return lista.sort((a, b) => a - b);
}
function curva(fn, quiebres, Tmax) {
  const xs = [];
  for (let T = 0; T <= Tmax + 1e-9; T += 0.02) xs.push(Math.round(T * 100) / 100);
  quiebres.forEach(q => { if (q > 0 && q < Tmax) xs.push(q); });
  return [...new Set(xs)].sort((a, b) => a - b).map(T => ({ x: T, y: fn(T) }));
}

// ---------- definición del módulo ----------
const opcionesZ = [
  { valor: 0.15, texto: 'Zona I · Z = 0.15' }, { valor: 0.25, texto: 'Zona II · Z = 0.25' },
  { valor: 0.30, texto: 'Zona III · Z = 0.30' }, { valor: 0.35, texto: 'Zona IV · Z = 0.35' },
  { valor: 0.40, texto: 'Zona V · Z = 0.40' }, { valor: 0.50, texto: 'Zona VI · Z ≥ 0.50' }
];
const suelos = ['A', 'B', 'C', 'D', 'E'].map(s => ({ valor: s, texto: `Tipo ${s}` }));

const modulo = {
  id: 'espectros',
  nombre: 'Espectros de diseño NEC-2015 y ASCE 7-16',
  tema: 'cap4-espectro-nec',
  parcial: 1,
  normas: ['NEC-SE-DS 2015 (3.1 a 3.3, 6.3)', 'ASCE 7-16 (11.4, 12.8)'],
  tablas: [NEC, ASCE],
  fuente: 'CAPITULO 4 - IE 2024.pdf, pp. 3-4, 16-19, 25',

  situaciones: [
    { id: 'norma', etiqueta: 'Norma', defecto: 'nec', opciones: [
      { valor: 'nec', texto: 'NEC-2015' }, { valor: 'asce', texto: 'ASCE 7-16' }, { valor: 'ambas', texto: 'Comparar ambas' }] }
  ],

  objetivos: [
    { id: 'parametros', texto: 'Coeficientes y períodos límite', entradas: [] },
    { id: 'sa', texto: 'Sa para un período T', entradas: ['T'] },
    { id: 'espectro', texto: 'Espectro elástico (tabla y gráfico)', entradas: ['Tmax', 'paso'] },
    { id: 'inelastico', texto: 'Espectro elástico e inelástico', entradas: ['R', 'I', 'phiP', 'phiE', 'Ie', 'Tmax', 'paso'] }
  ],

  entradas: [
    { id: 'Z', etiqueta: 'Factor de zona', simbolo: 'Z', tipo: 'opcion', opciones: opcionesZ, defecto: 0.40, unidad: 'g', normas: ['nec'], norma: 'NEC-SE-DS Tabla 1', ayuda: 'Guayaquil: 0.40. Pedernales: zona VI (≥ 0.50).' },
    { id: 'suelo', etiqueta: 'Tipo de suelo', tipo: 'opcion', opciones: suelos, defecto: 'D', unidad: '', normas: ['nec'], norma: 'NEC-SE-DS Tabla 2', ayuda: 'N entre 15 y 50 golpes: suelo D.' },
    { id: 'region', etiqueta: 'Región del país', simbolo: 'η', tipo: 'opcion', defecto: 'costa', unidad: '', normas: ['nec'], norma: 'NEC-SE-DS 3.3.1',
      opciones: [{ valor: 'costa', texto: 'Costa (η = 1.8)' }, { valor: 'sierra', texto: 'Sierra, Esmeraldas, Galápagos (η = 2.48)' }, { valor: 'oriente', texto: 'Oriente (η = 2.6)' }] },
    { id: 'Ss', etiqueta: 'Aceleración MCE en roca, 0.2 s', simbolo: 'S_S', tipo: 'numero', defecto: 1.5, min: 0, max: 3, paso: 0.05, unidad: 'g', normas: ['asce'], norma: 'ASCE 7-16 Cap. 22', ayuda: 'Sin mapa (Ecuador): 1.5 g (Fig. 21.2-1).' },
    { id: 'S1', etiqueta: 'Aceleración MCE en roca, 1 s', simbolo: 'S_1', tipo: 'numero', defecto: 0.6, min: 0, max: 1.5, paso: 0.05, unidad: 'g', normas: ['asce'], norma: 'ASCE 7-16 Cap. 22', ayuda: 'Sin mapa (Ecuador): 0.6 g (Fig. 21.2-1).' },
    { id: 'sitio', etiqueta: 'Clase de sitio', tipo: 'opcion', opciones: suelos.map(s => ({ valor: s.valor, texto: `Clase ${s.valor}` })), defecto: 'D', unidad: '', normas: ['asce'], norma: 'ASCE 7-16 Tabla 20.3-1' },
    { id: 'FaManual', etiqueta: 'Fa manual (opcional)', simbolo: 'F_a', tipo: 'numero', defecto: '', min: 0.5, max: 3, paso: 0.01, unidad: '', normas: ['asce'], opcional: true, norma: 'ASCE 7-16 11.4.8', ayuda: 'Déjelo vacío para leerlo de la Tabla 11.4-1.' },
    { id: 'FvManual', etiqueta: 'Fv manual (opcional)', simbolo: 'F_v', tipo: 'numero', defecto: '', min: 0.5, max: 5, paso: 0.01, unidad: '', normas: ['asce'], opcional: true, norma: 'ASCE 7-16 11.4.8', ayuda: 'Necesario para sitio E con S1 > 0.1.' },
    { id: 'TL', etiqueta: 'Período de transición largo (opcional)', simbolo: 'T_L', tipo: 'numero', defecto: '', min: 1, max: 20, paso: 0.5, unidad: 's', normas: ['asce'], opcional: true, norma: 'ASCE 7-16 Figs. 22-14 a 22-17', ayuda: 'Vacío: no se considera la región 4 (en Ecuador TL suele ser mayor a 4 s).' },
    { id: 'T', etiqueta: 'Período de la estructura', simbolo: 'T', tipo: 'numero', defecto: 1.0, min: 0, max: 6, paso: 0.05, unidad: 's', objetivos: ['sa'] },
    { id: 'R', etiqueta: 'Factor de reducción de respuesta', simbolo: 'R', tipo: 'numero', defecto: 8, min: 1, max: 8, paso: 0.5, unidad: '', objetivos: ['inelastico'], norma: 'Cap. 4, Tabla 14', ayuda: 'Pórticos especiales a momento: R = 8 (NEC-2015 y ASCE 7-16).' },
    { id: 'I', etiqueta: 'Coeficiente de importancia NEC', simbolo: 'I', tipo: 'opcion', defecto: 1.0, unidad: '', normas: ['nec'], objetivos: ['inelastico'], norma: 'NEC-SE-DS Tabla 6',
      opciones: [{ valor: 1.0, texto: 'Otras estructuras (1.0)' }, { valor: 1.3, texto: 'Ocupación especial (1.3)' }, { valor: 1.5, texto: 'Esenciales (1.5)' }] },
    { id: 'phiP', etiqueta: 'Irregularidad en planta', simbolo: 'φ_P', tipo: 'numero', defecto: 1.0, min: 0.5, max: 1, paso: 0.05, unidad: '', normas: ['nec'], objetivos: ['inelastico'], norma: 'NEC-SE-DS 5.2', ayuda: 'Estructura regular: 1.0.' },
    { id: 'phiE', etiqueta: 'Irregularidad en elevación', simbolo: 'φ_E', tipo: 'numero', defecto: 1.0, min: 0.5, max: 1, paso: 0.05, unidad: '', normas: ['nec'], objetivos: ['inelastico'], norma: 'NEC-SE-DS 5.2', ayuda: 'Estructura regular: 1.0.' },
    { id: 'Ie', etiqueta: 'Factor de importancia ASCE', simbolo: 'I_e', tipo: 'opcion', defecto: 1.0, unidad: '', normas: ['asce'], norma: 'ASCE 7-16 Tabla 1.5-2',
      opciones: [{ valor: 1.0, texto: 'Riesgo I o II (1.0)' }, { valor: 1.25, texto: 'Riesgo III (1.25)' }, { valor: 1.5, texto: 'Riesgo IV (1.5)' }] },
    { id: 'Tmax', etiqueta: 'Período máximo', simbolo: 'T_{máx}', tipo: 'numero', defecto: 4, min: 1, max: 6, paso: 0.5, unidad: 's', objetivos: ['espectro', 'inelastico'] },
    { id: 'paso', etiqueta: 'Intervalo de la tabla', simbolo: 'ΔT', tipo: 'numero', defecto: 0.5, min: 0.05, max: 1, paso: 0.05, unidad: 's', objetivos: ['espectro', 'inelastico'] }
  ],

  // ¿Qué campos se muestran con esta norma y objetivo?
  visible(campo, e) {
    if (campo.normas) {
      const ok = campo.normas.some(x => (x === 'nec' && usaNEC(e)) || (x === 'asce' && usaASCE(e)));
      if (!ok) return false;
    }
    if (campo.objetivos && !campo.objetivos.includes(e.objetivo)) return false;
    return true;
  },

  verificar(e, t) {
    const m = [];
    if (usaNEC(e)) {
      if (!['A', 'B', 'C', 'D', 'E'].includes(e.suelo)) m.push({ tipo: 'error', mensaje: 'Suelo F: la NEC exige un estudio de respuesta de sitio (NEC-SE-DS 10.5.4). La calculadora no lo cubre.' });
      if (Number(e.Z) >= 0.5) m.push({ tipo: 'info', mensaje: 'Zona VI: se usa la columna Z ≥ 0.50 de las Tablas 3, 4 y 5.' });
      if (e.objetivo === 'sa' && Number(e.T) < parametrosNEC(e, t).To) m.push({ tipo: 'aviso', mensaje: 'T < To: la NEC indica que la rama ascendente se usa solo para modos distintos al fundamental (NEC-SE-DS 3.3.1, Fig. 3).' });
    }
    if (usaASCE(e)) {
      const p = parametrosASCE(e, t);
      if (p.Fa == null) m.push({ tipo: 'error', mensaje: `Clase ${e.sitio} con Ss = ${e.Ss}: la Tabla 11.4-1 remite a la Sección 11.4.8. Ingrese Fa manual.` });
      else if (p.origenFa === 'profesor') m.push({ tipo: 'aviso', mensaje: 'Clase E con Ss ≥ 1.0: la Tabla 11.4-1 remite a 11.4.8. Se usa Fa = 0.90, criterio del profesor en el Ej. 5.3 (valor del ASCE 7-10). Si su caso usa otro criterio, escriba Fa manual.' });
      if (p.Fv == null) m.push({ tipo: 'error', mensaje: `Clase ${e.sitio} con S1 = ${e.S1}: la Tabla 11.4-2 remite a la Sección 11.4.8. Ingrese Fv manual.` });
      else if (p.origenFv === 'profesor') m.push({ tipo: 'aviso', mensaje: 'Clase E con S1 ≥ 0.2: la Tabla 11.4-2 remite a 11.4.8. Se usa Fv = 2.40, criterio del profesor en el Ej. 5.3 (valor del ASCE 7-10). Si su caso usa otro criterio, escriba Fv manual.' });
      if (p.origenFv === 'manual' && e.sitio === 'E') m.push({ tipo: 'info', mensaje: `Se usa Fv = ${recortar(p.Fv)} ingresado a mano.` });
      if (e.sitio === 'D' && Number(e.S1) >= 0.2 && p.origenFv === 'tabla') m.push({ tipo: 'info', mensaje: 'Sitio D con S1 ≥ 0.2: la nota (a) de la Tabla 11.4-2 remite a 11.4.8. En clase se usa el valor tabulado (Ej. 4.1).' });
      if (Number(e.S1) >= 0.75) m.push({ tipo: 'aviso', mensaje: 'S1 ≥ 0.75 g: la CDS es E (riesgo I a III) o F (riesgo IV).' });
      if (p.TL == null && e.objetivo !== 'parametros') m.push({ tipo: 'info', mensaje: 'TL vacío: no se considera la región 4 (Cap. 4, p. 4).' });
    }
    if (conInelastico(e) && Number(e.R) < 1) m.push({ tipo: 'error', mensaje: 'R debe ser mayor o igual a 1.' });
    return m;
  },

  enunciado(e) {
    const partes = [];
    if (usaNEC(e)) partes.push(`NEC-2015: Z = ${recortar(e.Z)}, suelo tipo ${e.suelo}, región ${e.region === 'costa' ? 'Costa' : e.region === 'sierra' ? 'Sierra' : 'Oriente'}`);
    if (usaASCE(e)) partes.push(`ASCE 7-16: Ss = ${e.Ss} g, S1 = ${e.S1} g, sitio clase ${e.sitio}${e.FvManual ? `, Fv = ${e.FvManual} (dado)` : ''}`);
    const obj = { parametros: 'Determine los coeficientes de sitio y los períodos límite del espectro.',
      sa: `Determine la aceleración espectral Sa para T = ${e.T} s.`,
      espectro: `Construya el espectro elástico de diseño hasta T = ${e.Tmax} s.`,
      inelastico: `Construya los espectros elástico e inelástico con R = ${e.R}${usaNEC(e) ? `, I = ${e.I}` : ''}${usaASCE(e) ? `, Ie = ${e.Ie}` : ''}.` }[e.objetivo];
    return `${partes.join('. ')}. ${obj}`;
  },

  evaluar(e, t, T) {
    const out = {};
    if (usaNEC(e)) { const p = parametrosNEC(e, t); out['nec-elastico'] = saNEC(p, T); out['nec-inelastico'] = saNEC(p, T) * p.factorInel; }
    if (usaASCE(e)) { const p = parametrosASCE(e, t); out['asce-elastico'] = saASCE(p, T); out['asce-inelastico'] = csASCE(p, T); }
    return out;
  },

  resolver(e, t) {
    const pasos = [], graficos = [], resultados = {}, series = {};
    const Tmax = Number(e.Tmax) || 4, dT = Number(e.paso) || 0.5;
    let pN = null, pA = null;

    if (usaNEC(e)) {
      const p = pN = parametrosNEC(e, t);
      resultados.nec = { Z: p.Z, Fa: p.Fa, Fd: p.Fd, Fs: p.Fs, eta: p.eta, r: p.r, To: p.To, Tc: p.Tc, ZFa: p.ZFa, meseta: p.meseta, TL: p.TL, factorInel: p.factorInel };
      const g = 'NEC-2015';
      pasos.push({ id: 'nec-Z', grupo: g, titulo: 'Factor de zona Z', formula: 'Z', sustitucion: `\\text{Zona ${p.zona}} \\Rightarrow Z = ${recortar(p.Z)}`, valor: p.Z, decimales: 2, unidad: 'g', norma: 'NEC-SE-DS 3.1.1, Tabla 1', pedir: false });
      pasos.push({ id: 'nec-Fa', grupo: g, titulo: 'Coeficiente de sitio Fa', formula: 'F_a', sustitucion: `\\text{Suelo ${p.suelo}},\\; Z = ${recortar(p.Z)} \\Rightarrow F_a = ${recortar(p.Fa)}`, valor: p.Fa, decimales: 2, unidad: '', norma: 'NEC-SE-DS Tabla 3', pedir: true, pista: 'Fila del tipo de suelo, columna del valor de Z.' });
      pasos.push({ id: 'nec-Fd', grupo: g, titulo: 'Coeficiente de sitio Fd', formula: 'F_d', sustitucion: `F_d = ${recortar(p.Fd)}`, valor: p.Fd, decimales: 2, unidad: '', norma: 'NEC-SE-DS Tabla 4', pedir: true, pista: 'Misma fila y columna que Fa, pero en la Tabla 4.' });
      pasos.push({ id: 'nec-Fs', grupo: g, titulo: 'Coeficiente de sitio Fs', formula: 'F_s', sustitucion: `F_s = ${recortar(p.Fs)}`, valor: p.Fs, decimales: 2, unidad: '', norma: 'NEC-SE-DS Tabla 5', pedir: true, pista: 'Misma fila y columna, Tabla 5.' });
      pasos.push({ id: 'nec-eta', grupo: g, titulo: 'Razón de amplificación η', formula: '\\eta', sustitucion: `\\text{${{ costa: 'Costa', sierra: 'Sierra', oriente: 'Oriente' }[e.region]}} \\Rightarrow \\eta = ${p.eta}`, valor: p.eta, decimales: 2, unidad: '', norma: 'NEC-SE-DS 3.3.1', pedir: true, pista: 'Depende de la región, no del suelo: Costa 1.8, Sierra 2.48, Oriente 2.6.' });
      pasos.push({ id: 'nec-To', grupo: g, titulo: 'Período límite To', formula: 'T_o = 0.10\\,F_s\\,\\dfrac{F_d}{F_a}\\quad(4.9)', sustitucion: `T_o = 0.10 \\times ${recortar(p.Fs)} \\times \\dfrac{${recortar(p.Fd)}}{${recortar(p.Fa)}}`, valor: p.To, decimales: 3, unidad: 's', norma: 'NEC-SE-DS 3.3.1', pedir: true });
      pasos.push({ id: 'nec-Tc', grupo: g, titulo: 'Período límite Tc', formula: 'T_c = 0.55\\,F_s\\,\\dfrac{F_d}{F_a}\\quad(4.10)', sustitucion: `T_c = 0.55 \\times ${recortar(p.Fs)} \\times \\dfrac{${recortar(p.Fd)}}{${recortar(p.Fa)}}`, valor: p.Tc, decimales: 3, unidad: 's', norma: 'NEC-SE-DS 3.3.1', pedir: true, nota: 'Tc es 5.5 veces To.' });
      pasos.push({ id: 'nec-Sa0', grupo: g, titulo: 'Ordenada en T = 0', formula: 'S_a(0) = Z\\,F_a', sustitucion: `S_a(0) = ${recortar(p.Z)} \\times ${recortar(p.Fa)}`, valor: p.ZFa, decimales: 3, unidad: 'g', norma: 'NEC-SE-DS 3.3.1, ec. (4.11)', pedir: true });
      pasos.push({ id: 'nec-meseta', grupo: g, titulo: 'Meseta del espectro', formula: 'S_a = \\eta\\,Z\\,F_a\\quad(4.12)', sustitucion: `S_a = ${p.eta} \\times ${recortar(p.Z)} \\times ${recortar(p.Fa)}`, valor: p.meseta, decimales: 3, unidad: 'g', norma: 'NEC-SE-DS 3.3.1', pedir: true });
      pasos.push({ id: 'nec-r', grupo: g, titulo: 'Exponente r de la rama descendente', formula: 'r', sustitucion: `\\text{Suelo ${p.suelo}} \\Rightarrow r = ${p.r}`, valor: p.r, decimales: 1, unidad: '', norma: 'NEC-SE-DS 3.3.1', pedir: true, pista: 'r = 1.0 para suelos A a D; r = 1.5 para suelo E.' });

      if (e.objetivo === 'sa') {
        const T = Number(e.T), reg = regionNEC(p, T), Sa = saNEC(p, T);
        const sust = reg === 1 ? `S_a = ${n(p.ZFa)}\\left[1 + ${recortar(p.eta - 1)}\\,\\dfrac{${n(T)}}{${n(p.To)}}\\right]`
          : reg === 2 ? `T_o < ${n(T)} \\le T_c \\Rightarrow S_a = \\eta\\,Z\\,F_a`
          : `S_a = ${n(p.meseta)}\\left(\\dfrac{${n(p.Tc)}}{${n(T, 2)}}\\right)^{${p.r}}`;
        const form = reg === 1 ? 'S_a = Z\\,F_a\\left[1+(\\eta-1)\\dfrac{T}{T_o}\\right]\\quad(4.11)' : reg === 2 ? 'S_a = \\eta\\,Z\\,F_a\\quad(4.12)' : 'S_a = \\eta\\,Z\\,F_a\\left(\\dfrac{T_c}{T}\\right)^r\\quad(4.13)';
        pasos.push({ id: 'nec-SaT', grupo: g, titulo: `Sa para T = ${T} s (región ${reg})`, formula: form, sustitucion: sust, valor: Sa, decimales: 3, unidad: 'g', norma: 'NEC-SE-DS 3.3.1', pedir: true, pista: `Compare T con To = ${n(p.To)} s y Tc = ${n(p.Tc)} s para saber la región.` });
        resultados.nec.SaT = Sa;
      }
      if (e.objetivo === 'espectro' || e.objetivo === 'inelastico') {
        if (p.r === 1) pasos.push({ id: 'nec-rama', grupo: g, titulo: 'Rama descendente (T > Tc)', formula: 'S_a = \\eta\\,Z\\,F_a\\,\\dfrac{T_c}{T}', sustitucion: `S_a = \\dfrac{${n(p.meseta)} \\times ${n(p.Tc)}}{T} = \\dfrac{${n(p.meseta * p.Tc)}}{T}`, valor: p.meseta * p.Tc, decimales: 3, unidad: 'g·s', norma: 'NEC-SE-DS 3.3.1, ec. (4.13)', pedir: true, nota: 'Con r = 1 basta dividir esta constante para cada T.' });
        else pasos.push({ id: 'nec-rama', grupo: g, titulo: 'Rama descendente (T > Tc), suelo E', formula: 'S_a = \\eta\\,Z\\,F_a\\left(\\dfrac{T_c}{T}\\right)^{1.5}', sustitucion: `S_a = ${n(p.meseta)}\\left(\\dfrac{${n(p.Tc, 4)}}{T}\\right)^{1.5}`, valor: null, unidad: '', norma: 'NEC-SE-DS 3.3.1, ec. (4.13)', pedir: false });
        const inel = conInelastico(e);
        if (inel) pasos.push({ id: 'nec-factor', grupo: g, titulo: 'Factor para el espectro inelástico', formula: 'S_{a,inel} = \\dfrac{I\\,S_a}{R\\,\\phi_P\\,\\phi_E}', sustitucion: `\\dfrac{I}{R\\,\\phi_P\\,\\phi_E} = \\dfrac{${p.I}}{${p.R} \\times ${p.phiP} \\times ${p.phiE}}`, valor: p.factorInel, decimales: 4, unidad: '', norma: 'NEC-SE-DS 6.3.2; Cap. 4 p. 25', pedir: true, nota: 'Se dividen las ordenadas elásticas para R y se multiplican por I.' });
        const Ts = periodosTabla([p.To, p.Tc], Tmax, dT);
        const marca = (T) => Math.abs(T - p.To) < 1e-6 ? ' (To)' : Math.abs(T - p.Tc) < 1e-6 ? ' (Tc)' : '';
        const filas = Ts.map(T => {
          const sa = saNEC(p, T);
          const f = [n(T, Number.isInteger(T * 100) ? 2 : 3) + marca(T), regionNEC(p, T), calculoNEC(p, T), n(sa)];
          if (inel) f.push(n(sa * p.factorInel, 4));
          return f;
        });
        const cols = ['T (s)', 'Región', 'Cálculo', 'Sa (g)'];
        if (inel) cols.push('Sa inelástico (g)');
        const Tm = Ts.find(x => x > p.Tc) ?? Tmax;
        pasos.push({ id: 'nec-tabla', grupo: g, titulo: 'Tabla del espectro NEC-2015', formula: '', sustitucion: '', valor: null, pedir: false, norma: 'NEC-SE-DS 3.3.1',
          tabla: { columnas: cols, filas, muestra: `Muestra (región ${regionNEC(p, Tm)}, T = ${n(Tm, 2)} s): ${calculoNEC(p, Tm)} = ${n(saNEC(p, Tm))} g` } });
        series['nec-elastico'] = curva(T => saNEC(p, T), [p.To, p.Tc], Tmax);
        if (inel) series['nec-inelastico'] = curva(T => saNEC(p, T) * p.factorInel, [p.To, p.Tc], Tmax);
      }
    }

    if (usaASCE(e)) {
      const p = pA = parametrosASCE(e, t);
      resultados.asce = { Fa: p.Fa, Fv: p.Fv, SMS: p.SMS, SM1: p.SM1, SDS: p.SDS, SD1: p.SD1, To: p.To, Ts: p.Ts, Csmin: p.Csmin, Tstar: p.Tstar };
      const g = 'ASCE 7-16';
      if (p.Fa != null && p.Fv != null) {
        pasos.push({ id: 'asce-S', grupo: g, titulo: 'Parámetros en roca', formula: 'S_S,\\; S_1', sustitucion: `S_S = ${p.Ss}\\,g,\\quad S_1 = ${p.S1}\\,g`, valor: null, unidad: '', norma: 'ASCE 7-16 Cap. 22; Fig. 21.2-1', pedir: false });
        const notaProf = 'La tabla del ASCE 7-16 remite a 11.4.8; se usa el criterio del profesor en el Ej. 5.3 (valor del ASCE 7-10).';
        const notaFa = p.origenFa === 'profesor' ? notaProf : p.origenFa === 'manual' ? 'Valor ingresado a mano.' : 'Interpolar linealmente si Ss no coincide con una columna.';
        pasos.push({ id: 'asce-Fa', grupo: g, titulo: 'Coeficiente de sitio Fa', formula: 'F_a', sustitucion: `\\text{Clase ${p.sitio}},\\; S_S = ${p.Ss} \\Rightarrow F_a = ${recortar(p.Fa)}`, valor: p.Fa, decimales: 2, unidad: '', norma: 'ASCE 7-16 Tabla 11.4-1', pedir: true, nota: notaFa, pista: 'Fila de la clase de sitio, columna de Ss.' });
        pasos.push({ id: 'asce-Fv', grupo: g, titulo: 'Coeficiente de sitio Fv', formula: 'F_v', sustitucion: `\\text{Clase ${p.sitio}},\\; S_1 = ${p.S1} \\Rightarrow F_v = ${recortar(p.Fv)}`, valor: p.Fv, decimales: 2, unidad: '', norma: 'ASCE 7-16 Tabla 11.4-2', pedir: p.origenFv !== 'manual', nota: p.origenFv === 'manual' ? 'Valor dado (Sección 11.4.8).' : p.origenFv === 'profesor' ? notaProf : '', pista: 'Fila de la clase de sitio, columna de S1.' });
        pasos.push({ id: 'asce-SMS', grupo: g, titulo: 'Parámetro ajustado SMS', formula: 'S_{MS} = F_a\\,S_S\\quad(4.1a)', sustitucion: `S_{MS} = ${recortar(p.Fa)} \\times ${p.Ss}`, valor: p.SMS, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.4', pedir: true });
        pasos.push({ id: 'asce-SM1', grupo: g, titulo: 'Parámetro ajustado SM1', formula: 'S_{M1} = F_v\\,S_1\\quad(4.1b)', sustitucion: `S_{M1} = ${recortar(p.Fv)} \\times ${p.S1}`, valor: p.SM1, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.4', pedir: true });
        pasos.push({ id: 'asce-SDS', grupo: g, titulo: 'Parámetro de diseño SDS', formula: 'S_{DS} = \\tfrac{2}{3}\\,S_{MS}\\quad(4.2a)', sustitucion: `S_{DS} = \\tfrac{2}{3} \\times ${n(p.SMS)}`, valor: p.SDS, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.5', pedir: true });
        pasos.push({ id: 'asce-SD1', grupo: g, titulo: 'Parámetro de diseño SD1', formula: 'S_{D1} = \\tfrac{2}{3}\\,S_{M1}\\quad(4.2b)', sustitucion: `S_{D1} = \\tfrac{2}{3} \\times ${n(p.SM1)}`, valor: p.SD1, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.5', pedir: true });
        pasos.push({ id: 'asce-Ts', grupo: g, titulo: 'Período Ts', formula: 'T_S = \\dfrac{S_{D1}}{S_{DS}}\\quad(4.5)', sustitucion: `T_S = \\dfrac{${n(p.SD1)}}{${n(p.SDS)}}`, valor: p.Ts, decimales: 3, unidad: 's', norma: 'ASCE 7-16 11.4.6', pedir: true });
        pasos.push({ id: 'asce-To', grupo: g, titulo: 'Período To', formula: 'T_0 = 0.2\\,T_S\\quad(4.3)', sustitucion: `T_0 = 0.2 \\times ${n(p.Ts)}`, valor: p.To, decimales: 3, unidad: 's', norma: 'ASCE 7-16 11.4.6', pedir: true });
        if (e.objetivo === 'parametros') {
          const c = categoriaDiseno(p);
          pasos.push({ id: 'asce-CDS', grupo: g, titulo: 'Categoría de diseño sísmico', formula: '\\text{CDS}', sustitucion: `\\text{Riesgo ${p.riesgo}: por } S_{DS} \\to ${c.porSDS},\\; \\text{por } S_{D1} \\to ${c.porSD1}`, valor: c.cds, unidad: '', norma: 'ASCE 7-16 Tablas 11.6-1 y 11.6-2', pedir: false, nota: 'Se adopta la más severa.' });
        }
        if (e.objetivo === 'sa') {
          const T = Number(e.T), reg = regionASCE(p, T), Sa = saASCE(p, T);
          const form = ['', 'S_a = S_{DS}\\left(0.4+0.6\\dfrac{T}{T_0}\\right)\\quad(4.4)', 'S_a = S_{DS}\\quad(4.6)', 'S_a = \\dfrac{S_{D1}}{T}\\quad(4.7)', 'S_a = \\dfrac{S_{D1}\\,T_L}{T^2}\\quad(4.8)'][reg];
          const sust = ['', `S_a = ${n(p.SDS)}\\left(0.4+0.6\\,\\dfrac{${n(T)}}{${n(p.To)}}\\right)`, `S_a = ${n(p.SDS)}`, `S_a = \\dfrac{${n(p.SD1)}}{${n(T, 2)}}`, `S_a = \\dfrac{${n(p.SD1)} \\times ${p.TL}}{${n(T, 2)}^2}`][reg];
          pasos.push({ id: 'asce-SaT', grupo: g, titulo: `Sa para T = ${T} s (región ${reg})`, formula: form, sustitucion: sust, valor: Sa, decimales: 3, unidad: 'g', norma: 'ASCE 7-16 11.4.6', pedir: true, pista: `Compare T con T0 = ${n(p.To)} s y Ts = ${n(p.Ts)} s.` });
          resultados.asce.SaT = Sa;
        }
        if (e.objetivo === 'espectro' || e.objetivo === 'inelastico') {
          const inel = conInelastico(e);
          if (inel) {
            pasos.push({ id: 'asce-Cs', grupo: g, titulo: 'Meseta inelástica Cs', formula: 'C_s = \\dfrac{S_a}{R/I_e} \\Rightarrow \\dfrac{S_{DS}}{R/I_e}', sustitucion: `C_s = \\dfrac{${n(p.SDS)}}{${p.R}/${p.Ie}}`, valor: p.SDS / p.RIe, decimales: 4, unidad: 'g', norma: 'ASCE 7-16 12.8.1.1; Cap. 4 p. 25', pedir: true });
            const sustMin = p.csB == null
              ? `C_{s,mín} = \\max(0.044 \\times ${n(p.SDS)} \\times ${p.Ie};\\ 0.01)`
              : `C_{s,mín} = \\max\\left(0.044 \\times ${n(p.SDS)} \\times ${p.Ie};\\ 0.01;\\ \\dfrac{0.5 \\times ${p.S1}}{${p.R}/${p.Ie}}\\right)`;
            pasos.push({ id: 'asce-Csmin', grupo: g, titulo: 'Cs mínimo', formula: 'C_{s,mín} = 0.044\\,S_{DS}\\,I_e \\ge 0.01;\\quad \\text{si } S_1 \\ge 0.6g:\\ \\dfrac{0.5\\,S_1}{R/I_e}\\quad(4.14)', sustitucion: sustMin, valor: p.Csmin, decimales: 4, unidad: 'g', norma: 'ASCE 7-16 ec. 12.8-5 y 12.8-6', pedir: true, nota: p.csB == null ? 'S1 < 0.6 g: solo aplica la primera expresión.' : 'S1 ≥ 0.6 g: se toma la mayor de las expresiones.' });
            pasos.push({ id: 'asce-Tstar', grupo: g, titulo: 'Período desde el que gobierna Cs mínimo', formula: 'T^* = \\dfrac{S_{D1}}{(R/I_e)\\,C_{s,mín}}', sustitucion: `T^* = \\dfrac{${n(p.SD1)}}{${n(p.RIe, 2)} \\times ${n(p.Csmin, 4)}}`, valor: p.Tstar, decimales: 3, unidad: 's', norma: 'Derivado de (4.7) y (4.14)', pedir: true, nota: 'Desde T* el espectro inelástico es una recta horizontal.' });
          }
          const q = [p.To, p.Ts]; if (inel) q.push(p.Tstar); if (p.TL) q.push(p.TL);
          const Ts = periodosTabla(q, Tmax, dT);
          const marca = (T) => Math.abs(T - p.To) < 1e-6 ? ' (T0)' : Math.abs(T - p.Ts) < 1e-6 ? ' (Ts)' : (inel && Math.abs(T - p.Tstar) < 1e-6) ? ' (T*)' : '';
          const filas = Ts.map(T => {
            const sa = saASCE(p, T);
            const f = [n(T, Number.isInteger(T * 100) ? 2 : 3) + marca(T), regionASCE(p, T), calculoASCE(p, T), n(sa)];
            if (inel) { const cs = sa / p.RIe; f.push(n(cs, 4), n(Math.max(cs, p.Csmin), 4), cs >= p.Csmin - 1e-9 ? 'Sa/(R/Ie)' : 'Cs,mín'); }
            return f;
          });
          const cols = ['T (s)', 'Región', 'Cálculo', 'Sa (g)'];
          if (inel) cols.push('Sa/(R/Ie)', 'Cs adoptado (g)', 'Gobierna');
          const Tm = Ts.find(x => x > p.Ts) ?? Tmax;
          pasos.push({ id: 'asce-tabla', grupo: g, titulo: 'Tabla del espectro ASCE 7-16', formula: '', sustitucion: '', valor: null, pedir: false, norma: 'ASCE 7-16 11.4.6',
            tabla: { columnas: cols, filas, muestra: `Muestra (región ${regionASCE(p, Tm)}, T = ${n(Tm, 2)} s): ${calculoASCE(p, Tm)} = ${n(saASCE(p, Tm))} g` } });
          series['asce-elastico'] = curva(T => saASCE(p, T), q, Tmax);
          if (inel) series['asce-inelastico'] = curva(T => csASCE(p, T), q, Tmax);
        }
      }
    }

    if (e.norma === 'ambas' && pN && pA && pA.Fa != null && pA.Fv != null) {
      const a1 = saASCE(pA, 1), n1 = saNEC(pN, 1);
      pasos.push({ id: 'cmp-1s', grupo: 'Comparación', titulo: 'Relación NEC / ASCE en T = 1 s', formula: '\\dfrac{S_{a,NEC}(1\\,s)}{S_{a,ASCE}(1\\,s)}', sustitucion: `\\dfrac{${n(n1)}}{${n(a1)}}`, valor: n1 / a1, decimales: 2, unidad: '', norma: '', pedir: false, nota: `Mesetas: NEC ${n(pN.meseta)} g, ASCE ${n(pA.SDS)} g. Fin de meseta: Tc = ${n(pN.Tc)} s, Ts = ${n(pA.Ts)} s.` });
    }

    // gráficos
    const nombres = { 'nec-elastico': 'NEC-2015 elástico', 'nec-inelastico': 'NEC-2015 inelástico', 'asce-elastico': 'ASCE 7-16 elástico', 'asce-inelastico': 'ASCE 7-16 inelástico' };
    // Para el gráfico se dibuja siempre el espectro elástico, aunque el objetivo no pida la tabla.
    const sg = { ...series };
    if (pN && !sg['nec-elastico']) sg['nec-elastico'] = curva(T => saNEC(pN, T), [pN.To, pN.Tc], Tmax);
    if (pA && pA.Fa != null && pA.Fv != null && !sg['asce-elastico']) sg['asce-elastico'] = curva(T => saASCE(pA, T), [pA.To, pA.Ts].concat(pA.TL ? [pA.TL] : []), Tmax);
    const claves = Object.keys(sg);
    if (claves.length) {
      // Marcas de los períodos característicos y del período de la estructura.
      const marcasX = [];
      const mk = (x, texto, color, fila = 0) => { if (Number.isFinite(x) && x > 0) marcasX.push({ x, texto, color, fila }); };
      if (pN && (e.norma === 'nec' || e.norma === 'ambas')) { mk(pN.To, 'T0', 'var(--s1)'); mk(pN.Tc, 'Tc', 'var(--s1)'); mk(pN.TL, 'TL', 'var(--s1)'); }
      if (pA && (e.norma === 'asce' || e.norma === 'ambas')) { mk(pA.To, 'T0', 'var(--s2)', 1); mk(pA.Ts, 'Ts', 'var(--s2)', 1); mk(pA.TL, 'TL', 'var(--s2)', 1); }
      if (e.T !== '' && e.T != null && e.objetivo === 'sa') mk(Number(e.T), `T = ${e.T} s`, 'var(--texto)', 2);
      graficos.push({ marcasX,
        titulo: e.norma === 'ambas' ? 'Espectros NEC-2015 y ASCE 7-16' : (usaNEC(e) ? `Espectro NEC-2015 · Z = ${recortar(e.Z)}, suelo ${e.suelo}` : `Espectro ASCE 7-16 · Ss = ${e.Ss}, S1 = ${e.S1}, sitio ${e.sitio}`),
        ejeX: 'T (s)', ejeY: 'Sa (g)',
        series: [
          ...claves.map(k => ({ nombre: nombres[k], puntos: sg[k], discontinua: k.endsWith('inelastico'), grupo: k.startsWith('nec') ? 0 : 1, destacada: k.endsWith('elastico') && !k.endsWith('inelastico') && claves.length === 1 })),
          ...(e.objetivo === 'sa' && e.T !== '' && e.T != null ? [
            ...(pN ? [{ nombre: `Sa NEC en T = ${e.T} s`, puntos: [{ x: Number(e.T), y: saNEC(pN, Number(e.T)) }], etiqueta: n(saNEC(pN, Number(e.T))) + ' g', marcadores: true, color: 0 }] : []),
            ...(pA && pA.Fa != null && pA.Fv != null ? [{ nombre: `Sa ASCE en T = ${e.T} s`, puntos: [{ x: Number(e.T), y: saASCE(pA, Number(e.T)) }], etiqueta: n(saASCE(pA, Number(e.T))) + ' g', marcadores: true, color: 1 }] : [])
          ] : [])
        ]
      });
    }
    return { pasos, graficos, resultados, series };
  },

  aleatorio() {
    const elegir = (a) => a[Math.floor(Math.random() * a.length)];
    const norma = elegir(['nec', 'nec', 'asce']);
    const objetivo = elegir(['sa', 'sa', 'parametros', 'inelastico']);
    return {
      norma, objetivo,
      Z: elegir([0.25, 0.30, 0.35, 0.40, 0.50]), suelo: elegir(['A', 'B', 'C', 'D', 'E']), region: elegir(['costa', 'costa', 'sierra', 'oriente']),
      Ss: elegir([0.5, 0.75, 1.0, 1.25, 1.5]), S1: elegir([0.2, 0.3, 0.4, 0.5, 0.6]), sitio: elegir(['A', 'B', 'C', 'D']), FaManual: '', FvManual: '', TL: '',
      T: elegir([0.3, 0.5, 0.8, 1.0, 1.2, 1.5, 2.0, 2.5]), R: 8, I: elegir([1.0, 1.0, 1.3, 1.5]), phiP: 1, phiE: 1, Ie: 1.0, Tmax: 4, paso: 0.5
    };
  }
};

// ---------- Dibujos ----------
const num = (x) => (x === '' || x == null) ? NaN : Number(x);
modulo.dibujarDatos = function (e, sis) {
  const filas = [];
  if (usaNEC(e)) filas.push(['Factor de zona Z', num(e.Z), 'NEC-SE-DS Tabla 1'], ['Tipo de suelo', e.suelo, 'NEC-SE-DS Tabla 2'], ['Región (η)', e.region, 'NEC-SE-DS 3.3.1']);
  if (usaASCE(e)) filas.push(['Ss (g)', num(e.Ss), 'ASCE 7-16 Cap. 22'], ['S1 (g)', num(e.S1), 'ASCE 7-16 Cap. 22'], ['Clase de sitio', e.sitio, 'ASCE 7-16 Tabla 20.3-1']);
  if (e.objetivo === 'sa') filas.push(['Período de la estructura T (s)', num(e.T), '']);
  if (e.objetivo === 'inelastico') { filas.push(['R', num(e.R), 'Cap. 4, Tabla 14']); if (usaNEC(e)) filas.push(['I · φP · φE', `${e.I} · ${e.phiP} · ${e.phiE}`, 'NEC-SE-DS 4.1, 5.2']); if (usaASCE(e)) filas.push(['Ie', num(e.Ie), 'ASCE 7-16 Tabla 1.5-2']); }
  return [figura('Parámetros sísmicos del sitio', fichaDatos({ filas }, sis), { nota: 'Con estos datos se leen las tablas de la norma y se construye la curva Sa–T.' })];
};

export default modulo;
// Funciones compartidas con otros módulos (cortante basal, modo edificio).
export { parametrosNEC, saNEC, regionNEC, parametrosASCE, saASCE, regionASCE, tabla, interpolar };
