import { figura, oscilador, grafXY } from '../dibujo.js';
// Módulo 6: Oscilador de un grado de libertad (1 GDL).
// Fuente: CAPITULO 3 - IE 2024.pdf, pp. 8-13, ecuaciones (3.1) a (3.9), Ej. 3.1 y 3.2 (tomados de Taranath 1988).
// Sistema métrico: W en T, k en T/m, Sa en g, H en m. Sistema inglés (como el Ej. 3.1): W en kip, Sa en pie/s², H en pie.

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const G = { metrico: 9.81, ingles: 32.2 };

function calcular(e) {
  const sis = e.sistema === 'ingles' ? 'ingles' : 'metrico';
  const g = G[sis];
  const W = Number(sis === 'ingles' ? e.Wk : e.W);
  const m = W / g;                                   // masa
  let T, w, k = null;
  if (e.datos === 'rigidez') {
    k = Number(sis === 'ingles' ? e.kk : e.k);
    w = Math.sqrt(k / m); T = 2 * Math.PI / w;
  } else { T = Number(e.T); w = 2 * Math.PI / T; }
  const f = 1 / T;
  const beta = Number(e.beta) / 100;
  const Cc = 2 * m * w, C = beta * Cc;
  const SaAcel = sis === 'ingles' ? Number(e.Saft) : Number(e.Sa) * g; // aceleración en unidades de longitud/s²
  const Sag = SaAcel / g;
  const F = m * SaAcel;
  const Sv = SaAcel / w, Sd = SaAcel / (w * w);
  const H = Number(sis === 'ingles' ? e.Hft : e.H);
  const Mv = F * H;
  return { sis, g, W, m, k, T, w, f, beta, Cc, C, SaAcel, Sag, F, Sv, Sd, H, Mv, FW: F / W };
}

const modulo = {
  id: 'ugdl',
  nombre: 'Oscilador de 1 GDL',
  tema: 'cap3-oscilador',
  parcial: 1,
  normas: ['Cap. 3, ec. (3.1)-(3.9)'],
  fuente: 'CAPITULO 3 - IE 2024.pdf, pp. 8-13',

  situaciones: [
    { id: 'sistema', etiqueta: 'Unidades del problema', defecto: 'metrico', opciones: [{ valor: 'metrico', texto: 'Métrico (T, m, Sa en g)' }, { valor: 'ingles', texto: 'Inglés (kip, pie, Sa en pie/s²), como el Ej. 3.1' }] },
    { id: 'datos', etiqueta: 'Dato de la estructura', defecto: 'periodo', opciones: [{ valor: 'periodo', texto: 'Conozco el período T' }, { valor: 'rigidez', texto: 'Conozco la rigidez k' }] }
  ],
  objetivos: [
    { id: 'dinamica', texto: 'Propiedades dinámicas: ω, T, f, amortiguamiento' },
    { id: 'fuerza', texto: 'Fuerza sísmica, cortante basal y momento de volcamiento' }
  ],

  entradas: [
    { id: 'W', etiqueta: 'Peso de la estructura', simbolo: 'W', tipo: 'numero', defecto: 300, min: 0.1, max: 1e6, unidad: 'T', sistema: 'metrico' },
    { id: 'Wk', etiqueta: 'Peso de la estructura', simbolo: 'W', tipo: 'numero', defecto: 720, min: 0.1, max: 1e7, unidad: 'kip', sistema: 'ingles' },
    { id: 'T', etiqueta: 'Período de vibración', simbolo: 'T', tipo: 'numero', defecto: 0.5, min: 0.01, max: 10, unidad: 's', datos: 'periodo' },
    { id: 'k', etiqueta: 'Rigidez lateral', simbolo: 'k', tipo: 'numero', defecto: 4800, min: 0.01, max: 1e8, unidad: 'T/m', datos: 'rigidez', sistema: 'metrico' },
    { id: 'kk', etiqueta: 'Rigidez lateral', simbolo: 'k', tipo: 'numero', defecto: 3500, min: 0.01, max: 1e8, unidad: 'kip/pie', datos: 'rigidez', sistema: 'ingles' },
    { id: 'beta', etiqueta: 'Amortiguamiento β', simbolo: '\\beta', tipo: 'numero', defecto: 5, min: 0, max: 50, unidad: '%', ayuda: 'Hormigón armado: 5 %. Acero: 2-3 % (Cap. 3).' },
    { id: 'Sa', etiqueta: 'Aceleración espectral (leída del espectro)', simbolo: 'S_a', tipo: 'numero', defecto: 0.8, min: 0, max: 5, unidad: 'g', sistema: 'metrico', objetivos: ['fuerza'] },
    { id: 'Saft', etiqueta: 'Aceleración espectral (leída del espectro)', simbolo: 'S_a', tipo: 'numero', defecto: 26.25, min: 0, max: 200, unidad: 'pie/s²', sistema: 'ingles', objetivos: ['fuerza'] },
    { id: 'H', etiqueta: 'Altura de la fuerza sobre la base', simbolo: 'H', tipo: 'numero', defecto: 15, min: 0, max: 500, unidad: 'm', sistema: 'metrico', objetivos: ['fuerza'] },
    { id: 'Hft', etiqueta: 'Altura de la fuerza sobre la base', simbolo: 'H', tipo: 'numero', defecto: 50, min: 0, max: 2000, unidad: 'pie', sistema: 'ingles', objetivos: ['fuerza'] }
  ],

  visible(c, e) {
    if (c.sistema && c.sistema !== (e.sistema || 'metrico')) return false;
    if (c.datos && c.datos !== (e.datos || 'periodo')) return false;
    return true;
  },

  verificar(e) {
    const m = [];
    if (Number(e.beta) > 20) m.push({ tipo: 'aviso', mensaje: 'Un amortiguamiento mayor a 20 % es poco común en edificios sin disipadores.' });
    return m;
  },

  enunciado(e) {
    const c = calcular(e), ing = c.sis === 'ingles';
    const uW = ing ? 'kip' : 'T';
    const dato = e.datos === 'rigidez' ? `rigidez lateral k = ${ing ? e.kk : e.k} ${ing ? 'kip/pie' : 'T/m'}` : `período T = ${e.T} s`;
    const sa = ing ? `Sa = ${e.Saft} pie/s²` : `Sa = ${e.Sa} g`;
    if (e.objetivo === 'fuerza') return `Una estructura de 1 GDL pesa W = ${c.W} ${uW}, tiene ${dato} y β = ${e.beta} %. Del espectro se lee ${sa}. Determine la fuerza sísmica, el cortante basal y el momento de volcamiento con H = ${c.H} ${ing ? 'pie' : 'm'}.`;
    return `Una estructura de 1 GDL pesa W = ${c.W} ${uW}, tiene ${dato} y β = ${e.beta} %. Determine ω, T, f, el amortiguamiento crítico y el amortiguamiento C.`;
  },

  resolver(e) {
    const c = calcular(e), ing = c.sis === 'ingles';
    const uM = ing ? 'kip·s²/pie' : 'T·s²/m', uF = ing ? 'kip' : 'T', uL = ing ? 'pie' : 'm';
    const pasos = [], resultados = {};
    pasos.push({ id: 'm', grupo: 'Propiedades dinámicas', titulo: 'Masa', formula: 'm = \\dfrac{W}{g}', sustitucion: `m = \\dfrac{${r4(c.W)}}{${c.g}}`, valor: c.m, decimales: 3, unidad: uM, pedir: true, pista: ing ? 'g = 32.2 pie/s².' : 'g = 9.81 m/s².' });
    if (e.datos === 'rigidez') {
      pasos.push({ id: 'w', grupo: 'Propiedades dinámicas', titulo: 'Frecuencia circular', formula: '\\omega = \\sqrt{\\dfrac{k}{m}}', sustitucion: `\\omega = \\sqrt{\\dfrac{${r4(c.k)}}{${n(c.m, 3)}}}`, valor: c.w, decimales: 2, unidad: 'rad/s', pedir: true });
      pasos.push({ id: 'T', grupo: 'Propiedades dinámicas', titulo: 'Período', formula: 'T = \\dfrac{2\\pi}{\\omega}\\quad(3.4)', sustitucion: `T = \\dfrac{2\\pi}{${n(c.w, 2)}}`, valor: c.T, decimales: 3, unidad: 's', norma: 'Cap. 3 ec. (3.4)', pedir: true });
    } else {
      pasos.push({ id: 'w', grupo: 'Propiedades dinámicas', titulo: 'Frecuencia circular', formula: '\\omega_n = \\dfrac{2\\pi}{T}\\quad(3.4)', sustitucion: `\\omega_n = \\dfrac{2\\pi}{${r4(c.T)}}`, valor: c.w, decimales: 2, unidad: 'rad/s', norma: 'Cap. 3 ec. (3.4)', pedir: true });
    }
    pasos.push({ id: 'f', grupo: 'Propiedades dinámicas', titulo: 'Frecuencia', formula: 'f = \\dfrac{1}{T}', sustitucion: `f = \\dfrac{1}{${n(c.T, 3)}}`, valor: c.f, decimales: 3, unidad: 'Hz', pedir: true, nota: 'Número de ciclos por segundo.' });
    pasos.push({ id: 'Cc', grupo: 'Amortiguamiento', titulo: 'Amortiguamiento crítico', formula: 'C_c = 2\\,m\\,\\omega_n\\quad(3.3)', sustitucion: `C_c = 2 \\times ${n(c.m, 3)} \\times ${n(c.w, 2)}`, valor: c.Cc, decimales: 2, unidad: ing ? 'kip·s/pie' : 'T·s/m', norma: 'Cap. 3 ec. (3.3)', pedir: true, nota: 'Con C = Cc la estructura vuelve a su posición sin oscilar.' });
    pasos.push({ id: 'C', grupo: 'Amortiguamiento', titulo: 'Coeficiente de amortiguamiento', formula: '\\beta = \\dfrac{C}{C_c}\\ (3.5)\\ \\Rightarrow\\ C = \\beta\\,C_c\\quad(3.6)', sustitucion: `C = ${r4(c.beta)} \\times ${n(c.Cc, 2)}`, valor: c.C, decimales: 3, unidad: ing ? 'kip·s/pie' : 'T·s/m', norma: 'Cap. 3 ec. (3.5) y (3.6)', pedir: true });
    Object.assign(resultados, { m: c.m, w: c.w, T: c.T, f: c.f, Cc: c.Cc, C: c.C });
    if (e.objetivo === 'fuerza') {
      const saTxt = ing ? r4(c.SaAcel) : `${r4(e.Sa)} \\times ${c.g}`;
      pasos.push({ id: 'F', grupo: 'Fuerza sísmica', titulo: 'Fuerza sísmica (segunda ley de Newton)', formula: 'F = m\\,\\ddot{u} = \\dfrac{W}{g}\\,S_a\\quad(3.1)', sustitucion: `F = ${n(c.m, 3)} \\times ${saTxt}`, valor: c.F, decimales: 2, unidad: uF, norma: 'Cap. 3 ec. (3.1)', pedir: true, pista: ing ? 'Sa ya está en pie/s²: multiplique por la masa.' : 'Sa en g: F = Sa·W.' });
      pasos.push({ id: 'FW', grupo: 'Fuerza sísmica', titulo: 'Fuerza como fracción del peso', formula: '\\dfrac{F}{W} = \\dfrac{S_a}{g}', sustitucion: `\\dfrac{${n(c.F, 2)}}{${r4(c.W)}}`, valor: c.FW, decimales: 2, unidad: '', pedir: true, nota: `La estructura recibe el ${n(c.FW * 100, 0)} % de su peso como fuerza lateral.` });
      pasos.push({ id: 'V', grupo: 'Fuerza sísmica', titulo: 'Cortante basal', formula: 'V = F', sustitucion: `V = ${n(c.F, 2)}`, valor: c.F, decimales: 2, unidad: uF, norma: 'Cap. 3, Ej. 3.2', pedir: false, nota: 'En un sistema de 1 GDL toda la fuerza baja a la base.' });
      pasos.push({ id: 'Mv', grupo: 'Fuerza sísmica', titulo: 'Momento de volcamiento', formula: 'M_v = F\\,H\\quad(3.9)', sustitucion: `M_v = ${n(c.F, 2)} \\times ${r4(c.H)}`, valor: c.Mv, decimales: 1, unidad: ing ? 'kip·pie' : 'T·m', norma: 'Cap. 3 ec. (3.9)', pedir: true });
      pasos.push({ id: 'Sv', grupo: 'Espectros relacionados', titulo: 'Seudovelocidad espectral', formula: 'S_v = \\dfrac{S_a}{\\omega_n}\\quad(3.7)', sustitucion: `S_v = \\dfrac{${n(c.SaAcel, 3)}}{${n(c.w, 2)}}`, valor: c.Sv, decimales: 3, unidad: ing ? 'pie/s' : 'm/s', norma: 'Cap. 3 ec. (3.7)', pedir: true });
      pasos.push({ id: 'Sd', grupo: 'Espectros relacionados', titulo: 'Desplazamiento espectral', formula: 'S_d = \\dfrac{S_a}{\\omega_n^2}\\quad(3.8)', sustitucion: `S_d = \\dfrac{${n(c.SaAcel, 3)}}{${n(c.w, 2)}^2}`, valor: c.Sd, decimales: 4, unidad: uL, norma: 'Cap. 3 ec. (3.8)', pedir: true, pista: 'Sa en unidades de aceleración (no en g).' });
      Object.assign(resultados, { F: c.F, FW: c.FW, Mv: c.Mv, Sv: c.Sv, Sd: c.Sd });
    }
    return { pasos, graficos: [], resultados, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { sistema: 'metrico', datos: el(['periodo', 'rigidez']), objetivo: el(['dinamica', 'fuerza', 'fuerza']), W: el([120, 250, 400, 600, 900]), T: el([0.3, 0.4, 0.5, 0.75, 1.0, 1.2]),
      k: el([1500, 3000, 4800, 8000]), beta: el([2, 5, 5, 10]), Sa: el([0.3, 0.45, 0.6, 0.8, 1.0]), H: el([6, 10, 15, 25]) };
  }
};

// ---------- Dibujos ----------
modulo.dibujarDatos = function (e, sis) {
  const ing = e.sistema === 'ingles';
  const W = ing ? `W = ${e.Wk} kip` : `W = ${e.W} T`;
  const rig = e.datos === 'rigidez' ? (ing ? `k = ${e.kk} kip/pie` : `k = ${e.k} T/m`) : `T = ${e.T} s`;
  const fz = e.objetivo === 'fuerza';
  return [figura('Oscilador de 1 GDL: masa, rigidez y amortiguamiento', oscilador({
    masa: W, rigidez: rig, amort: `β = ${e.beta} %`,
    F: fz ? `Sa = ${ing ? e.Saft + ' pie/s²' : e.Sa + ' g'}` : '', H: fz ? (ing ? `H = ${e.Hft} pie` : `H = ${e.H} m`) : ''
  }, sis), { nota: 'Toda la masa se concentra arriba; las columnas dan la rigidez lateral k. üg(t) es el movimiento del suelo.' })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const c = calcular(e);
  if (!(c.T > 0) || !(c.w > 0)) return [];
  const b = Math.min(c.beta, 0.99), wd = c.w * Math.sqrt(1 - b * b);
  const pts = [], env = [], envN = [];
  for (let i = 0; i <= 240; i++) {
    const t = 4 * c.T * i / 240, ex = Math.exp(-b * c.w * t);
    pts.push({ x: t, y: ex * (Math.cos(wd * t) + b / Math.sqrt(1 - b * b) * Math.sin(wd * t)) });
    env.push({ x: t, y: ex }); envN.push({ x: t, y: -ex });
  }
  const figs = [figura(`Vibración libre con β = ${e.beta} % (desplazamiento inicial u0 = 1)`, grafXY({
    ejeX: 't (s)', ejeY: 'u / u0', nombreX: 't', unidadTxtX: 's', decimalesY: 3, ceroMarcado: true,
    marcasX: [1, 2, 3].map(k => ({ x: k * c.T, texto: `${k}T` })),
    series: [{ nombre: 'u(t)/u0', puntos: pts, color: 0, destacada: true }, { nombre: 'Envolvente e^(−βωt)', puntos: env, color: 1, discontinua: true }, { nombre: '−e^(−βωt)', puntos: envN, color: 1, discontinua: true }]
  }, sis), { nota: `T = ${n(c.T, 3)} s, ω = ${n(c.w, 3)} rad/s, f = ${n(c.f, 3)} Hz. Cada ciclo la amplitud se multiplica por e^(−2πβ) ≈ ${n(Math.exp(-2 * Math.PI * b), 3)}.` })];
  if (e.objetivo === 'fuerza') {
    const ing = c.sis === 'ingles', uF = ing ? 'kip' : 'T', uM = ing ? 'kip·pie' : 'T·m', uL = ing ? 'pie' : 'm';
    figs.push(figura('Fuerza lateral equivalente y momento en la base', oscilador({ masa: ing ? `W = ${c.W} kip` : `W = ${c.W} T`, F: `F = ${n(c.F, 2)} ${uF}`, H: `H = ${c.H} ${uL}`, textos: [`F = m·Sa = ${n(c.F, 2)} ${uF} (${n(c.FW * 100, 1)} % de W)`, `M base = F·H = ${n(c.Mv, 1)} ${uM}`, `Sd = ${n(c.Sd * (ing ? 12 : 100), 2)} ${ing ? 'pulg' : 'cm'}`] }, sis)));
  }
  return figs;
};

export default modulo;
export { calcular };
