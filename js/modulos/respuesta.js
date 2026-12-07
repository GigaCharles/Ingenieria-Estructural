import { figura, oscilador, grafXY, invalido } from '../dibujo.js';
// Módulo 7: Espectro de respuesta elástico desde un acelerograma (Sa, Sd, PSV) con el método de Newmark.
// Fuente: CAPITULO 3 - IE 2024.pdf (ec. 3.4, 3.7, 3.8: ω = 2π/T, Sv = Sa/ω, Sd = Sa/ω²); Tarea 5 (registros PRISM del IGM).
// Integración: Newmark de aceleración promedio constante (γ = 1/2, β = 1/4), incondicionalmente estable.
// Se remuestrea a Δt ≤ 0.005 s para resolver bien los períodos cortos (como en la resolución de la Tarea 5).
// El registro se procesa en el navegador; no se envía a ningún servidor.

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const G = 981; // cm/s²

// Lee texto de 1 o 2 columnas. Devuelve aceleraciones en cm/s² y Δt.
function leerRegistro(e) {
  const filas = String(e.registro || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !/^[#%a-zA-Z]/.test(l));
  const nums = filas.map(l => l.replace(/,/g, ' ').split(/[\s;]+/).map(Number).filter(x => !Number.isNaN(x)));
  const dos = nums.length > 1 && nums.every(f => f.length >= 2);
  let t, a, dt;
  if (dos && e.columnas !== 'una') {
    t = nums.map(f => f[0]); a = nums.map(f => f[1]);
    dt = (t[t.length - 1] - t[0]) / (t.length - 1);
  } else {
    a = nums.flat(); dt = Number(e.dt); t = a.map((_, i) => i * dt);
  }
  const f = e.unidadA === 'g' ? G : e.unidadA === 'm/s2' ? 100 : 1;
  return { t, a: a.map(x => x * f), dt };
}

function sintetico(e) {
  const dt = 0.01, a0 = Number(e.a0) * G, Tp = Number(e.Tp), dur = Number(e.duracion);
  const N = Math.round((dur + 5) / dt);
  const t = [], a = [];
  for (let i = 0; i <= N; i++) {
    const ti = i * dt;
    let v = 0;
    if (e.forma === 'escalon') v = ti <= dur ? a0 : 0;
    else v = ti <= dur ? a0 * Math.sin(2 * Math.PI * ti / Tp) : 0;
    t.push(ti); a.push(v);
  }
  return { t, a, dt };
}

function remuestrear(a, dt, dtMax = 0.005) {
  if (dt <= dtMax + 1e-12) return { a, dt };
  const k = Math.ceil(dt / dtMax - 1e-9), dn = dt / k;
  const out = [];
  for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < k; j++) out.push(a[i] + (a[i + 1] - a[i]) * j / k);
  out.push(a[a.length - 1]);
  return { a: out, dt: dn };
}

// Newmark (aceleración promedio) para m = 1, ü_g en cm/s². Devuelve |u|máx en cm.
function newmark(ag, dt, T, xi) {
  const w = 2 * Math.PI / T, k = w * w, c = 2 * xi * w;
  const be = 0.25, ga = 0.5;
  const kh = k + ga / (be * dt) * c + 1 / (be * dt * dt);
  const A = 1 / (be * dt) + ga / be * c;
  const B = 1 / (2 * be) + dt * (ga / (2 * be) - 1) * c;
  let u = 0, v = 0, acc = -ag[0], umax = 0;
  for (let i = 0; i < ag.length - 1; i++) {
    const dp = -(ag[i + 1] - ag[i]);
    const du = (dp + A * v + B * acc) / kh;
    const dv = ga / (be * dt) * du - ga / be * v + dt * (1 - ga / (2 * be)) * acc;
    const da = du / (be * dt * dt) - v / (be * dt) - acc / (2 * be);
    u += du; v += dv; acc += da;
    const au = Math.abs(u); if (au > umax) umax = au;
  }
  return { umax, w, k, c, kh, A, B };
}

function calcular(e) {
  const reg = e.fuente === 'sintetico' ? sintetico(e) : leerRegistro(e);
  const xi = Number(e.beta) / 100;
  let PGA = 0, tPGA = 0;
  reg.a.forEach((x, i) => { if (Math.abs(x) > PGA) { PGA = Math.abs(x); tPGA = reg.t[i]; } });
  const rs = remuestrear(reg.a, reg.dt);
  const Tmin = Number(e.Tmin), Tmax = Number(e.Tmax), dT = Number(e.dT);
  const Ts = [];
  for (let T = Tmin; T <= Tmax + 1e-9; T += dT) Ts.push(Number(T.toFixed(4)));
  const esp = Ts.map(T => { const r = newmark(rs.a, rs.dt, T, xi); return { T, Sd: r.umax, Sa: r.w * r.w * r.umax / G, PSV: r.w * r.umax }; });
  const SaMax = esp.reduce((a, b) => (b.Sa > a.Sa ? b : a));
  const SdMax = esp.reduce((a, b) => (b.Sd > a.Sd ? b : a));
  const Tm = Number(e.Tmuestra);
  const muestra = { T: Tm, ...newmark(rs.a, rs.dt, Tm, xi) };
  return { reg, rs, xi, PGA, tPGA, duracion: reg.t[reg.t.length - 1] - reg.t[0], esp, SaMax, SdMax, muestra };
}

const modulo = {
  id: 'respuesta',
  nombre: 'Espectro de respuesta desde un acelerograma',
  tema: 'cap3-espectro-respuesta',
  parcial: 1,
  normas: ['Cap. 3, ec. (3.4), (3.7), (3.8)', 'Newmark (aceleración promedio)'],
  fuente: 'CAPITULO 3 - IE 2024.pdf; Tarea 5',

  situaciones: [
    { id: 'fuente', etiqueta: 'Registro', defecto: 'sintetico', opciones: [{ valor: 'archivo', texto: 'Pegar o cargar un registro (PRISM .txt)' }, { valor: 'sintetico', texto: 'Señal de práctica (pulso)' }] }
  ],
  objetivos: [{ id: 'espectro', texto: 'Espectros Sa, Sd y PSV' }],

  entradas: [
    { id: 'registro', etiqueta: 'Acelerograma', tipo: 'texto', defecto: '', soloArchivo: true, placeholder: '0.00\t21.23\n0.01\t5.43\n...', ayuda: 'Dos columnas: tiempo (s) y aceleración. Formato de PRISM. También sirve una sola columna con el Δt.' },
    { id: 'columnas', etiqueta: 'Columnas del archivo', tipo: 'opcion', defecto: 'dos', soloArchivo: true, opciones: [{ valor: 'dos', texto: 'Tiempo y aceleración' }, { valor: 'una', texto: 'Solo aceleración' }] },
    { id: 'dt', etiqueta: 'Intervalo de tiempo (si hay una sola columna)', simbolo: '\\Delta t', tipo: 'numero', defecto: 0.01, min: 0.0005, max: 0.1, unidad: 's', soloArchivo: true },
    { id: 'unidadA', etiqueta: 'Unidad de la aceleración', tipo: 'opcion', defecto: 'cm/s2', soloArchivo: true, opciones: [{ valor: 'cm/s2', texto: 'cm/s² (PRISM, IGM)' }, { valor: 'g', texto: 'g' }, { valor: 'm/s2', texto: 'm/s²' }] },
    { id: 'forma', etiqueta: 'Forma de la señal', tipo: 'opcion', defecto: 'seno', soloSintetico: true, opciones: [{ valor: 'seno', texto: 'Ciclos senoidales' }, { valor: 'escalon', texto: 'Escalón (aceleración constante)' }] },
    { id: 'a0', etiqueta: 'Amplitud', simbolo: 'a_0', tipo: 'numero', defecto: 0.3, min: 0.001, max: 3, unidad: 'g', soloSintetico: true },
    { id: 'Tp', etiqueta: 'Período de la señal', simbolo: 'T_p', tipo: 'numero', defecto: 0.5, min: 0.05, max: 5, unidad: 's', soloSintetico: true },
    { id: 'duracion', etiqueta: 'Duración de la señal', tipo: 'numero', defecto: 2, min: 0.1, max: 30, unidad: 's', soloSintetico: true },
    { id: 'beta', etiqueta: 'Amortiguamiento', simbolo: '\\beta', tipo: 'numero', defecto: 5, min: 0, max: 30, unidad: '%' },
    { id: 'Tmin', etiqueta: 'Período inicial', tipo: 'numero', defecto: 0.02, min: 0.01, max: 2, unidad: 's' },
    { id: 'Tmax', etiqueta: 'Período final', tipo: 'numero', defecto: 4, min: 0.1, max: 10, unidad: 's' },
    { id: 'dT', etiqueta: 'Paso entre períodos', tipo: 'numero', defecto: 0.02, min: 0.005, max: 0.5, unidad: 's' },
    { id: 'Tmuestra', etiqueta: 'Período para el cálculo de muestra', tipo: 'numero', defecto: 0.5, min: 0.02, max: 10, unidad: 's' }
  ],

  visible(c, e) {
    if (c.soloArchivo) return e.fuente === 'archivo' && (c.id !== 'dt' || e.columnas === 'una');
    if (c.soloSintetico) return e.fuente !== 'archivo';
    return true;
  },

  verificar(e) {
    const m = [];
    if (e.fuente === 'archivo') {
      const r = leerRegistro(e);
      if (r.a.length < 10) m.push({ tipo: 'error', mensaje: 'No se encontraron datos numéricos en el registro. Pegue el contenido del archivo o cárguelo con el botón.' });
      else m.push({ tipo: 'info', mensaje: `Registro leído: ${r.a.length} datos, Δt = ${n(r.dt, 4)} s, duración ${n(r.t[r.t.length - 1] - r.t[0], 2)} s.` });
    }
    if (Number(e.Tmax) <= Number(e.Tmin)) m.push({ tipo: 'error', mensaje: 'El período final debe ser mayor que el inicial.' });
    if ((Number(e.Tmax) - Number(e.Tmin)) / Number(e.dT) > 1000) m.push({ tipo: 'error', mensaje: 'Demasiados períodos (máximo 1000): aumente el paso.' });
    return m;
  },

  enunciado(e) {
    if (e.fuente === 'archivo') return `Con el acelerograma dado, construya los espectros de respuesta elásticos de aceleración, pseudo-desplazamiento y pseudo-velocidad para β = ${e.beta} %.`;
    return `Un oscilador de 1 GDL con β = ${e.beta} % se somete a ${e.forma === 'escalon' ? `una aceleración constante de ${e.a0} g durante ${e.duracion} s` : `ciclos senoidales de ${e.a0} g y período ${e.Tp} s durante ${e.duracion} s`}. Obtenga sus espectros de respuesta.`;
  },

  resolver(e) {
    const c = calcular(e);
    const pasos = [], graficos = [], resultados = {};
    pasos.push({ id: 'PGA', grupo: 'Registro', titulo: 'Aceleración máxima del suelo (PGA)', formula: 'PGA = |\\ddot{u}_g|_{máx}', sustitucion: `PGA = ${n(c.PGA, 2)}\\ \\text{cm/s²} = \\dfrac{${n(c.PGA, 2)}}{981}`, valor: c.PGA / G, decimales: 3, unidad: 'g', pedir: false, nota: `Ocurre en t = ${n(c.tPGA, 2)} s. Duración del registro: ${n(c.duracion, 2)} s.` });
    const ms = c.muestra, dt = c.rs.dt;
    pasos.push({ id: 'w', grupo: `Cálculo de muestra (T = ${r4(ms.T)} s)`, titulo: 'Frecuencia circular', formula: '\\omega = \\dfrac{2\\pi}{T}\\quad(3.4)', sustitucion: `\\omega = \\dfrac{2\\pi}{${r4(ms.T)}}`, valor: ms.w, decimales: 3, unidad: 'rad/s', norma: 'Cap. 3 ec. (3.4)', pedir: true });
    pasos.push({ id: 'kh', grupo: `Cálculo de muestra (T = ${r4(ms.T)} s)`, titulo: 'Rigidez efectiva de Newmark (m = 1)', formula: '\\hat{k} = k + \\dfrac{\\gamma}{\\beta\\,\\Delta t}c + \\dfrac{1}{\\beta\\,\\Delta t^2},\\quad k = \\omega^2,\\ c = 2\\xi\\omega', sustitucion: `\\hat{k} = ${n(ms.k, 2)} + \\dfrac{0.5}{0.25 \\times ${r4(dt)}} \\times ${n(ms.c, 4)} + \\dfrac{1}{0.25 \\times ${r4(dt)}^2}`, valor: ms.kh, decimales: 0, unidad: '1/s²', pedir: false, nota: `Δt de integración = ${r4(dt)} s (el registro se remuestrea si su Δt es mayor que 0.005 s).` });
    const Sdm = ms.umax, Sam = ms.w * ms.w * Sdm / G, PSVm = ms.w * Sdm;
    pasos.push({ id: 'Sd', grupo: `Cálculo de muestra (T = ${r4(ms.T)} s)`, titulo: 'Desplazamiento espectral (máximo de la respuesta)', formula: 'S_d = |u|_{máx}', sustitucion: `S_d = ${n(Sdm, 3)}`, valor: Sdm, decimales: 3, unidad: 'cm', pedir: false, nota: 'Sale de integrar la ecuación de movimiento paso a paso; no se calcula a mano.' });
    pasos.push({ id: 'Sa', grupo: `Cálculo de muestra (T = ${r4(ms.T)} s)`, titulo: 'Pseudo-aceleración espectral', formula: 'S_a = \\omega^2 S_d\\quad(3.8)', sustitucion: `S_a = \\dfrac{${n(ms.w, 3)}^2 \\times ${n(Sdm, 3)}}{981}`, valor: Sam, decimales: 3, unidad: 'g', norma: 'Cap. 3 ec. (3.8)', pedir: true, pista: 'Divida para 981 cm/s² para expresarla en g.' });
    pasos.push({ id: 'PSV', grupo: `Cálculo de muestra (T = ${r4(ms.T)} s)`, titulo: 'Pseudo-velocidad espectral', formula: 'PSV = \\omega\\,S_d\\quad(3.7)', sustitucion: `PSV = ${n(ms.w, 3)} \\times ${n(Sdm, 3)}`, valor: PSVm, decimales: 2, unidad: 'cm/s', norma: 'Cap. 3 ec. (3.7)', pedir: true });
    pasos.push({ id: 'SaMax', grupo: 'Espectro', titulo: 'Máxima pseudo-aceleración espectral', formula: 'S_{a,máx}', sustitucion: `S_{a,máx} = ${n(c.SaMax.Sa, 3)}\\ g\\ \\text{en } T = ${n(c.SaMax.T, 2)}\\ s`, valor: c.SaMax.Sa, decimales: 3, unidad: 'g', pedir: false, nota: `Amplificación Sa,máx/PGA = ${n(c.SaMax.Sa / (c.PGA / G), 2)}.` });
    pasos.push({ id: 'SdMax', grupo: 'Espectro', titulo: 'Máximo desplazamiento espectral', formula: 'S_{d,máx}', sustitucion: `S_{d,máx} = ${n(c.SdMax.Sd, 2)}\\ \\text{cm en } T = ${n(c.SdMax.T, 2)}\\ s`, valor: c.SdMax.Sd, decimales: 2, unidad: 'cm', pedir: false });
    const paso = Math.max(1, Math.floor(c.esp.length / 12));
    pasos.push({ id: 'tabla', grupo: 'Espectro', titulo: 'Valores del espectro (muestra)', valor: null, pedir: false,
      tabla: { columnas: ['T (s)', 'Sd (cm)', 'PSV (cm/s)', 'Sa (g)'], filas: c.esp.filter((_, i) => i % paso === 0).map(p => [n(p.T, 2), n(p.Sd, 3), n(p.PSV, 2), n(p.Sa, 3)]) } });
    Object.assign(resultados, { PGA: c.PGA / G, tPGA: c.tPGA, SaMax: c.SaMax.Sa, TSaMax: c.SaMax.T, SdMax: c.SdMax.Sd, TSdMax: c.SdMax.T, SdMuestra: Sdm, SaMuestra: Sam });
    // Gráficos de resultado (el acelerograma va en «Datos del problema»).
    const marcasX = [{ x: ms.T, texto: `T muestra = ${r4(ms.T)} s` }];
    graficos.push({ titulo: `Espectro de pseudo-aceleración (β = ${e.beta} %)`, ejeX: 'T (s)', ejeY: 'Sa (g)', unidadY: 'g', marcasX,
      series: [{ nombre: 'Sa', puntos: c.esp.map(p => ({ x: p.T, y: p.Sa })), destacada: true }, { nombre: 'Sa máximo', puntos: [{ x: c.SaMax.T, y: c.SaMax.Sa }], marcadores: true, color: 1, etiqueta: `${n(c.SaMax.Sa, 3)} g` }] });
    graficos.push({ titulo: `Espectro de pseudo-desplazamiento (β = ${e.beta} %)`, ejeX: 'T (s)', ejeY: 'Sd (cm)', unidadY: 'cm', decimalesY: 2, series: [{ nombre: 'Sd', puntos: c.esp.map(p => ({ x: p.T, y: p.Sd })), color: 1 }] });
    graficos.push({ titulo: `Espectro de pseudo-velocidad (β = ${e.beta} %)`, ejeX: 'T (s)', ejeY: 'PSV (cm/s)', unidadY: 'cm/s', decimalesY: 1, series: [{ nombre: 'PSV', puntos: c.esp.map(p => ({ x: p.T, y: p.PSV })), color: 2 }] });
    return { pasos, graficos, resultados, series: { Sa: c.esp.map(p => ({ x: p.T, y: p.Sa })), Sd: c.esp.map(p => ({ x: p.T, y: p.Sd })) } };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { fuente: 'sintetico', objetivo: 'espectro', forma: el(['seno', 'seno', 'escalon']), a0: el([0.1, 0.2, 0.3, 0.4]), Tp: el([0.2, 0.4, 0.6, 1.0]), duracion: el([1, 2, 3]), beta: el([2, 5, 5, 10]), Tmin: 0.02, Tmax: 3, dT: 0.02, Tmuestra: el([0.2, 0.5, 1.0]) };
  }
};

// ---------- Dibujos ----------
modulo.dibujarDatos = function (e, sis) {
  let reg;
  try { reg = e.fuente === 'sintetico' ? sintetico(e) : leerRegistro(e); } catch (_) { reg = null; }
  const figs = [figura('Oscilador sometido al movimiento del suelo', oscilador({ masa: 'm', rigidez: 'k (varía con T)', amort: `β = ${e.beta} %` }, sis),
    { nota: 'Se calcula la respuesta máxima de muchos osciladores, uno por cada período T, ante el mismo registro.' })];
  if (!reg || reg.a.length < 10) {
    figs.push(figura('Acelerograma', invalido(e.fuente === 'archivo' ? 'Pegue o cargue el archivo .txt del registro (PRISM).' : 'Revise los datos de la señal.')));
    return figs;
  }
  const k = Math.max(1, Math.ceil(reg.a.length / 3000));
  let ia = 0; reg.a.forEach((x, i) => { if (Math.abs(x) > Math.abs(reg.a[ia])) ia = i; });
  figs.push(figura('Acelerograma', grafXY({ ejeX: 't (s)', ejeY: 'a (g)', nombreX: 't', unidadTxtX: 's', unidadY: 'g', decimalesY: 3, ceroMarcado: true,
    series: [{ nombre: 'Aceleración del suelo', puntos: reg.a.filter((_, i) => i % k === 0).map((x, i) => ({ x: reg.t[i * k], y: x / G })) },
             { nombre: 'PGA', puntos: [{ x: reg.t[ia], y: reg.a[ia] / G }], marcadores: true, color: 1, etiqueta: `PGA = ${n(Math.abs(reg.a[ia]) / G, 3)} g` }] }, sis),
    { nota: `${reg.a.length} datos, Δt = ${n(reg.dt, 4)} s.${e.fuente === 'archivo' ? ' El registro se procesa en su navegador; no se envía a ningún lado.' : ''}` }));
  return figs;
};

export default modulo;
export { calcular, newmark, leerRegistro };
