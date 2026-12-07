// Modo edificio: encadena los módulos del segundo parcial para un edificio completo.
// pesos → espectro → cortante basal → distribución vertical → portal → derivas → diseño preliminar.
// No tiene fórmulas propias salvo el último paso (viga como en el Ej. 5.4); todo lo demás lo calculan los módulos.
import { cargarModulo, completarEntradas, campoVisible } from './motor.js';
import { campoHTML, leerFormulario } from './calculadora.js';
import { esc, tex, pasosHTML, destruirGraficos, tablaHTML, formatear, figurasModulo, bloqueDatos, bloqueResultado, activarFiguras } from './render.js';
import { figura, portico, elevacionEdificio } from './dibujo.js';
import { mostrar } from './unidades.js';
import { ajuste } from './estado.js';

const n = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const suelos = ['A', 'B', 'C', 'D', 'E'];
const temporal = { e: null };

// Formulario del edificio (mismo formato que las entradas de un módulo).
const formulario = {
  entradas: [
    { id: 'alturas', etiqueta: 'Altura de cada entrepiso, desde el piso 1', tipo: 'lista', defecto: [4, 3, 3, 3, 3], min: 2, max: 8, unidad: 'm', largoMax: 25, seccion: 'Geometría' },
    { id: 'area', etiqueta: 'Área de cada planta', simbolo: 'A', tipo: 'numero', defecto: 247, min: 10, max: 100000, unidad: 'm²', seccion: 'Geometría' },
    { id: 'vanos', etiqueta: 'Vanos del pórtico que se analiza (dirección del sismo)', tipo: 'lista', defecto: [6, 7, 6], min: 1, max: 20, unidad: 'm', largoMax: 12, seccion: 'Geometría' },
    { id: 'porticos', etiqueta: 'Número de pórticos iguales en esa dirección', tipo: 'numero', defecto: 4, min: 1, max: 30, unidad: '', seccion: 'Geometría', ayuda: 'La fuerza de cada piso se reparte por igual entre ellos.' },
    { id: 'anchoTrib', etiqueta: 'Ancho tributario del pórtico analizado', tipo: 'numero', defecto: 4.5, min: 1, max: 15, unidad: 'm', seccion: 'Geometría', ayuda: 'Ej. 5.4: (5 + 4)/2 = 4.5 m.' },
    { id: 'bcol', etiqueta: 'Ancho de columnas', tipo: 'numero', defecto: 0.4, min: 0.2, max: 1.5, unidad: 'm', seccion: 'Geometría' },
    { id: 'wD', etiqueta: 'Carga muerta de pisos (wD + wPP)', tipo: 'numero', defecto: 0.79, min: 0.1, max: 3, unidad: 'T/m²', seccion: 'Cargas' },
    { id: 'wL', etiqueta: 'Carga viva de pisos', tipo: 'numero', defecto: 0.25, min: 0, max: 3, unidad: 'T/m²', seccion: 'Cargas' },
    { id: 'wDcub', etiqueta: 'Carga muerta de cubierta', tipo: 'numero', defecto: 0.64, min: 0, max: 3, unidad: 'T/m²', seccion: 'Cargas' },
    { id: 'wLcub', etiqueta: 'Carga viva de cubierta', tipo: 'numero', defecto: 0.07, min: 0, max: 1, unidad: 'T/m²', seccion: 'Cargas' },
    { id: 'Z', etiqueta: 'Factor de zona', simbolo: 'Z', tipo: 'opcion', defecto: 0.40, normas: ['nec'], seccion: 'Sismo', opciones: [0.15, 0.25, 0.30, 0.35, 0.40, 0.50].map(z => ({ valor: z, texto: `Z = ${z}` })) },
    { id: 'suelo', etiqueta: 'Tipo de suelo', tipo: 'opcion', defecto: 'E', normas: ['nec'], seccion: 'Sismo', opciones: suelos.map(s => ({ valor: s, texto: `Tipo ${s}` })) },
    { id: 'region', etiqueta: 'Región', tipo: 'opcion', defecto: 'costa', normas: ['nec'], seccion: 'Sismo', opciones: [{ valor: 'costa', texto: 'Costa (η = 1.8)' }, { valor: 'sierra', texto: 'Sierra (η = 2.48)' }, { valor: 'oriente', texto: 'Oriente (η = 2.6)' }] },
    { id: 'I', etiqueta: 'Importancia', simbolo: 'I', tipo: 'opcion', defecto: 1.0, normas: ['nec'], seccion: 'Sismo', opciones: [{ valor: 1.0, texto: '1.0' }, { valor: 1.3, texto: '1.3' }, { valor: 1.5, texto: '1.5' }] },
    { id: 'sistemaNEC', etiqueta: 'Sistema (para el período)', tipo: 'opcion', defecto: 'hormigon', normas: ['nec'], seccion: 'Sismo', opciones: [{ valor: 'hormigon', texto: 'Pórticos de HA sin muros' }, { valor: 'hormigon-muros', texto: 'Pórticos de HA con muros o mampostería' }, { valor: 'acero', texto: 'Pórticos de acero' }] },
    { id: 'Ss', etiqueta: 'Ss', simbolo: 'S_S', tipo: 'numero', defecto: 1.5, min: 0, max: 3, unidad: 'g', normas: ['asce'], seccion: 'Sismo' },
    { id: 'S1', etiqueta: 'S1', simbolo: 'S_1', tipo: 'numero', defecto: 0.6, min: 0, max: 1.5, unidad: 'g', normas: ['asce'], seccion: 'Sismo' },
    { id: 'sitio', etiqueta: 'Clase de sitio', tipo: 'opcion', defecto: 'E', normas: ['asce'], seccion: 'Sismo', opciones: suelos.map(s => ({ valor: s, texto: `Clase ${s}` })) },
    { id: 'FaManual', etiqueta: 'Fa manual (opcional)', tipo: 'numero', defecto: 0.9, min: 0.5, max: 3, unidad: '', opcional: true, normas: ['asce'], seccion: 'Sismo' },
    { id: 'FvManual', etiqueta: 'Fv manual (opcional)', tipo: 'numero', defecto: 2.4, min: 0.5, max: 5, unidad: '', opcional: true, normas: ['asce'], seccion: 'Sismo' },
    { id: 'Ie', etiqueta: 'Importancia', simbolo: 'I_e', tipo: 'opcion', defecto: 1.0, normas: ['asce'], seccion: 'Sismo', opciones: [{ valor: 1.0, texto: '1.0' }, { valor: 1.25, texto: '1.25' }, { valor: 1.5, texto: '1.5' }] },
    { id: 'sistemaASCE', etiqueta: 'Sistema (para el período)', tipo: 'opcion', defecto: 'PCRM', normas: ['asce'], seccion: 'Sismo', opciones: [{ valor: 'PCRM', texto: 'Pórticos de hormigón (PCRM)' }, { valor: 'PARM', texto: 'Pórticos de acero (PARM)' }, { valor: 'otros', texto: 'Otros sistemas' }] },
    { id: 'R', etiqueta: 'Factor R', simbolo: 'R', tipo: 'numero', defecto: 8, min: 1, max: 8, unidad: '', seccion: 'Sismo' },
    { id: 'Cd', etiqueta: 'Factor Cd', simbolo: 'C_d', tipo: 'numero', defecto: 5.5, min: 1, max: 8, unidad: '', normas: ['asce'], seccion: 'Sismo' },
    { id: 'desplazamientos', etiqueta: 'Desplazamientos elásticos δxe del análisis (opcional)', tipo: 'lista', defecto: [], min: 0, max: 500, unidad: 'cm', largoMax: 25, opcional: true, seccion: 'Derivas', ayuda: 'Uno por piso, acumulados, desde el piso 1 (salen de SAP2000). Vacío: no se revisan derivas.' },
    { id: 'factorL', etiqueta: 'Factor de carga viva en la combinación con sismo', tipo: 'opcion', defecto: 1.0, normas: ['nec'], seccion: 'Diseño', opciones: [{ valor: 1.0, texto: '1.0 L (general)' }, { valor: 0.5, texto: '0.5 L (excepción 1: Lo ≤ 4.8 kN/m², p. ej. oficinas)' }], ayuda: 'NEC-SE-CG 3.4.3, excepción 1.' },
    { id: 'fc', etiqueta: "f'c", simbolo: "f'_c", tipo: 'numero', defecto: 280, min: 180, max: 500, unidad: 'kgf/cm²', seccion: 'Diseño' },
    { id: 'pisoDiseno', etiqueta: 'Piso de la viga a diseñar', tipo: 'numero', defecto: 4, min: 1, max: 25, unidad: '', seccion: 'Diseño' },
    { id: 'bViga', etiqueta: 'Ancho de la viga', tipo: 'numero', defecto: 25, min: 20, max: 60, unidad: 'cm', seccion: 'Diseño' },
    { id: 'bCol', etiqueta: 'Lado b de la columna', tipo: 'numero', defecto: 40, min: 25, max: 100, unidad: 'cm', seccion: 'Diseño' }
  ],
  visible(c, e) { return !c.normas || c.normas.includes(e.norma); }
};

function porDefecto() { const e = { norma: 'asce' }; formulario.entradas.forEach(c => { e[c.id] = c.defecto; }); return e; }

function seccionHTML(titulo, numero, cuerpo, abierta = false) {
  return `<details class="seccion" ${abierta ? 'open' : ''}><summary><span><span class="chip acento">${numero}</span> ${esc(titulo)}</span></summary><div class="cuerpo">${cuerpo}</div></details>`;
}
const mensajes = (ms) => ms.filter(x => x.tipo !== 'info').map(x => `<div class="mensaje ${x.tipo === 'error' ? 'error' : 'aviso'}">${esc(x.mensaje)}</div>`).join('');

export async function modoEdificio(cont) {
  const e = temporal.e || porDefecto();
  const sistema = ajuste('unidades');
  cont.innerHTML = `
    <div class="tarjeta">
      <p class="suave">Ingrese el edificio una sola vez. El sitio encadena las calculadoras: pesos → espectro → cortante basal → distribución vertical → método del portal → derivas → diseño preliminar. Los datos iniciales son los del Ej. 5.3 y 5.4 (dirección X).</p>
      <div class="campo"><label>Norma</label><div class="segmentado" data-norma>${[['nec', 'NEC-2015'], ['asce', 'ASCE 7-16']].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${e.norma === v}">${t}</button>`).join('')}</div></div>
      <form class="campos" novalidate></form>
      <div class="acciones"><button class="boton primario calcular">Calcular el edificio</button></div>
    </div>
    <div class="zona-datos"></div>
    <div class="resumen-edificio"></div>
    <div class="salida"></div>`;
  const form = cont.querySelector('form'), salida = cont.querySelector('.salida'), resumen = cont.querySelector('.resumen-edificio');
  const zonaDatos = cont.querySelector('.zona-datos');
  // Dibujo de los datos, en vivo
  const dibujarDatos = () => {
    const e2 = { ...e };
    leerFormulario(form, formulario, e2, sistema);
    const invalidos = [...form.querySelectorAll('.invalida')].map(x => x.closest('.campo')?.querySelector('label')?.textContent?.trim()).filter(Boolean);
    try {
      zonaDatos.innerHTML = bloqueDatos(datosEdificio(e2, sistema), invalidos);
      activarFiguras(zonaDatos);
    } catch (err) { console.error(err); }
  };
  let reloj = null;
  form.addEventListener('input', () => { clearTimeout(reloj); reloj = setTimeout(dibujarDatos, 250); });
  form.addEventListener('change', () => { clearTimeout(reloj); reloj = setTimeout(dibujarDatos, 250); });
  const dibujar = () => {
    let html = '', sec = null;
    for (const c of formulario.entradas.filter(c => campoVisible(formulario, c, e))) {
      if (c.seccion !== sec) { sec = c.seccion; html += `<h3 style="grid-column:1/-1;margin:10px 0 0">${esc(sec)}</h3>`; }
      html += campoHTML(c, e[c.id], sistema);
    }
    form.innerHTML = html;
  };
  dibujar();
  dibujarDatos();
  cont.querySelectorAll('[data-norma] button').forEach(b => b.addEventListener('click', () => {
    leerFormulario(form, formulario, e, sistema);
    e.norma = b.dataset.v;
    cont.querySelectorAll('[data-norma] button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    dibujar();
    dibujarDatos();
  }));
  const calcular = async () => {
    destruirGraficos();
    if (!leerFormulario(form, formulario, e, sistema)) { salida.innerHTML = '<div class="mensaje error">Revise los datos marcados.</div>'; return; }
    temporal.e = { ...e };
    try { await resolverEdificio(e, salida, resumen, sistema); }
    catch (err) { console.error(err); salida.innerHTML = `<div class="mensaje error">${esc(err.message)}</div>`; }
  };
  cont.querySelector('.calcular').addEventListener('click', (ev) => { ev.preventDefault(); calcular().then(() => resumen.scrollIntoView({ behavior: 'smooth', block: 'start' })); });
}

const lista = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[;\s]+/).filter(Boolean)).map(Number);
function datosEdificio(e, sis) {
  const alturas = lista(e.alturas), A = Number(e.area);
  const pesos = alturas.map((_, i) => (i === alturas.length - 1 ? Number(e.wDcub) : Number(e.wD)) * A);
  return [
    figura('Elevación: pisos, alturas y pesos', elevacionEdificio({ alturas, pesos }, sis), { nota: `W = wD·A con A = ${e.area} m² por planta; la cubierta con wD,cub.` }),
    figura(`Pórtico analizado (uno de ${e.porticos})`, portico({ vanos: lista(e.vanos), alturas }, sis), { nota: `Ancho tributario del pórtico: ${e.anchoTrib} m. Columnas de ${e.bcol} m.` })
  ];
}
const figurasDe = (m, ent, r, sis) => bloqueResultado(figurasModulo(m, ent, r, sis).resultado);

async function resolverEdificio(e, salida, resumen, sistema) {
  const N = e.alturas.length;
  const A = Number(e.area);
  let html = '';

  // 1. Pesos por piso
  const pesos = e.alturas.map((_, i) => (i === N - 1 ? Number(e.wDcub) : Number(e.wD)) * A);
  html += seccionHTML('Pesos por piso', 1, pasosHTML([
    { titulo: 'Peso de un piso típico', formula: 'W_i = (w_D + w_{PP})\\,A', sustitucion: `W_i = ${r4(e.wD)} \\times ${r4(A)}`, valor: pesos[0], decimales: 1, unidad: 'T', norma: 'ASCE 7-16 12.7.2; NEC-SE-DS 6.1.7' },
    { titulo: 'Peso de la cubierta', formula: 'W_n = w_{D,cub}\\,A', sustitucion: `W_{${N}} = ${r4(e.wDcub)} \\times ${r4(A)}`, valor: pesos[N - 1], decimales: 1, unidad: 'T', nota: 'Oficinas o viviendas: sin carga viva en W (solo 25 % en bodegas).' }
  ], { sistema }));

  // 2-4. Espectro, cortante basal y distribución (módulo 9)
  const mc = await cargarModulo('cortante');
  const ec = completarEntradas(mc.modulo, {
    norma: e.norma, objetivo: 'distribucion', alturas: e.alturas, pesos, sistemaNEC: e.sistemaNEC, sistemaASCE: e.sistemaASCE, metodoTa: 'promedio', TManual: '',
    Z: e.Z, suelo: e.suelo, region: e.region, I: e.I, phiP: 1, phiE: 1, origenASCE: 'calcular', Ss: e.Ss, S1: e.S1, sitio: e.sitio, FaManual: e.FaManual, FvManual: e.FvManual, TL: '', Ie: e.Ie, R: e.R, CsAdoptado: ''
  });
  const vc = mc.modulo.verificar(ec, mc.tablas);
  if (vc.some(x => x.tipo === 'error')) { salida.innerHTML = html + mensajes(vc); resumen.innerHTML = ''; return; }
  const rc = mc.modulo.resolver(ec, mc.tablas);
  const pasosEsp = rc.pasos.filter(p => ['Período aproximado', 'Coeficiente sísmico'].includes(p.grupo) || p.id === 'W');
  const pasosDist = rc.pasos.filter(p => p.grupo === 'Cortante basal' || p.grupo === 'Distribución vertical');
  html += seccionHTML('Espectro y coeficiente sísmico', 2, mensajes(vc) + pasosHTML(pasosEsp, { sistema }));
  html += seccionHTML('Cortante basal y distribución vertical', 3, pasosHTML(pasosDist, { sistema }) + figurasDe(mc.modulo, ec, rc, sistema));

  // 5. Método del portal (módulo 11)
  const F = Object.values(rc.resultados.piso).map(p => p.F);
  const fuerzas = F.map(f => f / Number(e.porticos));
  const mp = await cargarModulo('portal');
  const piso = Math.min(Math.max(1, Math.round(Number(e.pisoDiseno))), N);
  const ep = completarEntradas(mp.modulo, { vanos: e.vanos, alturas: e.alturas, fuerzas, bcol: e.bcol, pisoMuestra: piso });
  const vp = mp.modulo.verificar(ep);
  const rp = mp.modulo.resolver(ep);
  html += seccionHTML(`Método del portal (un pórtico de ${e.porticos})`, 4, `<p class="suave">Fuerza de cada piso dividida para ${e.porticos} pórticos: ${fuerzas.map(f => n(mostrar(f, 'T', sistema).valor)).join(', ')} ${esc(mostrar(1, 'T', sistema).unidad)} (desde el piso 1).</p>` + mensajes(vp) + pasosHTML(rp.pasos, { sistema }) + figurasDe(mp.modulo, ep, rp, sistema));

  // 6. Derivas (módulo 12), solo si hay desplazamientos
  let thetaMax = null, limite = null;
  if (e.desplazamientos.length) {
    const md = await cargarModulo('derivas');
    const ed = completarEntradas(md.modulo, { norma: e.norma, objetivo: 'derivas', alturas: e.alturas, desplazamientos: e.desplazamientos, R: e.R, Cd: e.Cd, Ie: e.Ie, limiteNEC: 0.02, tipoASCE: 'otras' });
    const vd = md.modulo.verificar(ed);
    if (vd.some(x => x.tipo === 'error')) html += seccionHTML('Derivas', 5, mensajes(vd));
    else {
      const rd = md.modulo.resolver(ed);
      thetaMax = rd.resultados.thetaMax; limite = rd.resultados.limite;
      html += seccionHTML('Derivas', 5, mensajes(vd) + pasosHTML(rd.pasos, { sistema }) + figurasDe(md.modulo, ed, rd, sistema));
    }
  } else html += seccionHTML('Derivas', 5, '<p class="suave">Ingrese los desplazamientos elásticos δxe del análisis (SAP2000) para revisar las derivas y el efecto P-Δ. El método del portal no da desplazamientos.</p>');

  // 7. Diseño preliminar: columna interior (módulo 10) y viga del piso elegido (procedimiento del Ej. 5.4)
  const mcol = await cargarModulo('predimensionamiento');
  const L = e.vanos.map(Number);
  const ecol = completarEntradas(mcol.modulo, { reduccion: 'asce', Lx1: L[0], Lx2: L.length > 1 ? L[1] : 0, Ly1: Number(e.anchoTrib), Ly2: Number(e.anchoTrib), pisos: N - 1, wD: e.wD, wL: e.wL, wDcub: e.wDcub, wLcub: e.wLcub, KLL: 4, alfa: 0.21, fc: e.fc, b: e.bCol });
  const rcol = mcol.modulo.resolver(ecol);
  const ln = L.reduce((s, x) => s + x, 0) / L.length - Number(e.bcol);
  const qD = Number(e.wD) * Number(e.anchoTrib), qL = Number(e.wL) * Number(e.anchoTrib);
  const MD = qD * ln * ln / 10, ML = qL * ln * ln / 10;
  const ME = rp.resultados.piso[piso].Mcara;
  const SDS = rc.resultados.SDS;
  const Mu1 = 1.2 * MD + 1.6 * ML;
  const Mu2 = e.norma === 'asce' ? (1.2 + 0.2 * SDS) * MD + ME + 0.5 * ML : 1.2 * MD + ME + Number(e.factorL) * ML;
  const Mu = Math.max(Mu1, Mu2);
  const Ku = 0.145 * Number(e.fc);
  const d = Math.sqrt(Mu * 1e5 / (Ku * Number(e.bViga)));
  const hV = Math.ceil((d + 6) / 5 - 1e-9) * 5;
  const pasosViga = [
    { titulo: 'Luz libre promedio', formula: 'l_n = \\bar{L} - b_c', sustitucion: `l_n = ${n(ln + Number(e.bcol))} - ${r4(e.bcol)}`, valor: ln, decimales: 2, unidad: 'm' },
    { titulo: 'Momentos de gravedad en la viga', formula: 'M = \\dfrac{q\\,l_n^2}{10},\\quad q = w\\,a_{trib}', sustitucion: `M_D = \\dfrac{${n(qD)} \\times ${n(ln)}^2}{10};\\quad M_L = \\dfrac{${n(qL)} \\times ${n(ln)}^2}{10}`, valor: MD, decimales: 2, unidad: 'T·m', nota: `MD = ${n(MD)} T·m; ML = ${n(ML)} T·m (como en el Ej. 5.4, con la carga muerta de pisos).`, norma: 'ACI 318-19 Tabla 6.5.2' },
    { titulo: `Momento sísmico en la cara (portal, piso ${piso})`, formula: 'M_E', sustitucion: `M_E = ${n(ME)}`, valor: ME, decimales: 2, unidad: 'T·m' },
    { titulo: 'Combinación de gravedad', formula: 'M_u = 1.2\\,D + 1.6\\,L', sustitucion: `M_u = 1.2(${n(MD)}) + 1.6(${n(ML)})`, valor: Mu1, decimales: 2, unidad: 'T·m', norma: e.norma === 'asce' ? 'ASCE 7-16 2.3.1' : 'NEC-SE-CG 3.4.3' },
    e.norma === 'asce'
      ? { titulo: 'Combinación con sismo', formula: 'M_u = (1.2 + 0.2\\,S_{DS})\\,D + \\rho\\,Q_E + 0.5\\,L', sustitucion: `M_u = (1.2 + 0.2 \\times ${n(SDS, 3)})(${n(MD)}) + ${n(ME)} + 0.5(${n(ML)})`, valor: Mu2, decimales: 2, unidad: 'T·m', norma: 'ASCE 7-16 12.4.2.3 (ρ = 1)' }
      : { titulo: 'Combinación con sismo', formula: 'M_u = 1.2\\,D + 1.0\\,E + L + 0.2\\,S', sustitucion: `M_u = 1.2(${n(MD)}) + ${n(ME)} + ${Number(e.factorL) === 1 ? '' : '0.5'}(${n(ML)}) + 0.2(0)`, valor: Mu2, decimales: 2, unidad: 'T·m', norma: 'NEC-SE-CG 3.4.3; Cap. 2 ec. 2.17', nota: `S = 0: el edificio no tiene carga de granizo. ${Number(e.factorL) === 1 ? 'Si Lo ≤ 4.8 kN/m² (oficinas) puede usar 0.5 L (excepción 1) en el campo "Factor de carga viva".' : 'Se usa 0.5 L por la excepción 1 (Lo ≤ 4.8 kN/m²).'}` },
    { titulo: 'Peralte efectivo requerido', formula: "d = \\sqrt{\\dfrac{M_u}{K_u\\,b}},\\quad K_u = 0.145\\,f'_c", sustitucion: `d = \\sqrt{\\dfrac{${n(Mu)} \\times 10^5}{${n(Ku, 1)} \\times ${e.bViga}}}`, valor: d, decimales: 1, unidad: 'cm', nota: `Viga adoptada: ${e.bViga} × ${hV} cm (h = d + 6 cm, como en el Ej. 5.4: h = 55, d = 49).` }
  ];
  html += seccionHTML('Diseño preliminar', 6, `<h3>Columna interior del piso 1</h3>${pasosHTML(rcol.pasos, { sistema })}${figurasDe(mcol.modulo, ecol, rcol, sistema)}<h3>Viga del piso ${piso}</h3>${pasosHTML(pasosViga, { sistema })}<div class="mensaje aviso">Es un predimensionamiento con el procedimiento del Ej. 5.4. El diseño final (acero, cortante, detallado) se hace con el análisis completo.</div>`);
  salida.innerHTML = html;

  activarFiguras(salida);

  // resumen
  const R = rc.resultados;
  const fila = (a, v, u) => { const m = mostrar(v, u, sistema); return [a, typeof v === 'number' ? `${formatear(m.valor, 2)} ${m.unidad}` : v]; };
  const filas = [
    ['Período T', `${n(R.T, 3)} s`], fila('Peso sísmico W', R.W, 'T'), ['Coeficiente Cs', n(R.Cs, 4)], fila('Cortante basal V', R.V, 'T'),
    fila(`Fuerza en el piso ${N}`, R.piso[N].F, 'T'), ['Columna interior (piso 1)', `${e.bCol} × ${rcol.resultados.hAdop} cm`], [`Viga del piso ${piso}`, `${e.bViga} × ${hV} cm`],
    ['Deriva máxima', thetaMax == null ? 'Sin desplazamientos' : `${n(thetaMax, 4)} ${thetaMax <= limite ? '≤' : '>'} ${limite}`]
  ];
  resumen.innerHTML = `<div class="tarjeta"><h2>Resumen del edificio</h2>${tablaHTML({ columnas: ['Resultado', 'Valor'], filas })}<p class="peq suave">Abra cada etapa abajo para ver los pasos con la norma y la sección.</p></div>`;
}
