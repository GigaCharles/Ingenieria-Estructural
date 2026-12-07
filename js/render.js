// Dibujo de contenido: Markdown + fórmulas, tablas, pasos, gráficos y esquemas SVG.
import { mostrar } from './unidades.js';
import { ajuste } from './estado.js';
import { grafXY, figura, invalido, bloqueFiguras, activarFiguras } from './dibujo.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- fórmulas ----------
export function tex(src, display = false) {
  if (!src) return '';
  if (window.katex) {
    try { return window.katex.renderToString(src, { throwOnError: false, displayMode: display, strict: 'ignore' }); } catch (e) { /* cae al texto */ }
  }
  return `<code>${esc(src)}</code>`;
}

// Texto plano con $...$ o $$...$$ dentro.
export function textoMath(s) {
  if (!s) return '';
  const partes = String(s).split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
  return partes.map(p => {
    if (p.startsWith('$$') && p.endsWith('$$') && p.length > 4) return tex(p.slice(2, -2), true);
    if (p.startsWith('$') && p.endsWith('$') && p.length > 2) return tex(p.slice(1, -1), false);
    return esc(p);
  }).join('');
}

// ---------- Markdown ----------
const titulosBloque = { clave: 'Idea clave', confusion: 'Lo que más se confunde', formula: 'Fórmula', nota: 'Nota' };

export function markdown(md) {
  md = String(md || '').replace(/\r\n/g, '\n');
  const bloques = [];
  md = md.replace(/^:::([\w-]+)[ \t]*([^\n]*)\n([\s\S]*?)^:::[ \t]*$/gm, (_, tipo, arg, cuerpo) => {
    let html;
    if (tipo === 'esquema') html = `<div class="esquema" data-esquema="${esc(arg.trim())}"></div>`;
    else if (tipo === 'figura') html = `<div class="figura-modulo" data-modulo="${esc(arg.trim())}" data-entradas="${esc(cuerpo.trim() || '{}')}"></div>`;
    else html = `<div class="bloque bloque-${esc(tipo)}"><div class="bloque-titulo">${esc(titulosBloque[tipo] || tipo)}</div>${markdown(cuerpo)}</div>`;
    bloques.push(html);
    return `\n\nBLOQUEESP${bloques.length - 1}FIN\n\n`;
  });
  const formulas = [];
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, f) => { formulas.push(tex(f.trim(), true)); return `FORMULAESP${formulas.length - 1}FIN`; });
  md = md.replace(/\$([^$\n]+?)\$/g, (_, f) => { formulas.push(tex(f.trim(), false)); return `FORMULAESP${formulas.length - 1}FIN`; });
  let html;
  if (window.marked) html = window.marked.parse(md, { gfm: true, breaks: false });
  else html = md.split(/\n{2,}/).map(p => `<p>${esc(p)}</p>`).join('');
  html = html.replace(/<p>\s*BLOQUEESP(\d+)FIN\s*<\/p>/g, (_, i) => bloques[i]).replace(/BLOQUEESP(\d+)FIN/g, (_, i) => bloques[i]);
  html = html.replace(/FORMULAESP(\d+)FIN/g, (_, i) => formulas[i]);
  html = html.replace(/<table>/g, '<div class="tabla-env"><table>').replace(/<\/table>/g, '</table></div>');
  return html;
}

// Convierte cada sección ## en un desplegable.
export function desplegables(contenedor, abiertas = 1) {
  const hijos = [...contenedor.childNodes];
  if (!hijos.some(n => n.nodeName === 'H2')) return;
  const frag = document.createDocumentFragment();
  let actual = null, cuenta = 0;
  for (const n of hijos) {
    if (n.nodeName === 'H2') {
      const d = document.createElement('details');
      d.className = 'seccion';
      if (cuenta < abiertas) d.open = true;
      cuenta++;
      const s = document.createElement('summary');
      s.innerHTML = n.innerHTML;
      const c = document.createElement('div');
      c.className = 'cuerpo prosa';
      d.append(s, c);
      frag.append(d);
      actual = c;
    } else if (actual) actual.append(n);
    else frag.append(n);
  }
  contenedor.replaceChildren(frag);
}

// ---------- números y tablas ----------
export function formatear(valor, decimales = 3) {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor.toFixed(decimales) : '—';
  return String(valor);
}

const pareceNumero = (s) => /^-?\d+([.,]\d+)?(\s*\(.+\))?$/.test(String(s).trim());

export function tablaHTML(t) {
  if (!t) return '';
  const cols = t.columnas || [];
  const filas = t.filas || [];
  const num = cols.map((_, j) => filas.length > 0 && filas.every(f => f[j] === '' || f[j] == null || typeof f[j] === 'number' || pareceNumero(f[j])));
  let h = '<div class="tabla-env"><table><thead><tr>';
  cols.forEach((c, j) => { h += `<th class="${num[j] ? 'num' : ''}">${esc(c)}</th>`; });
  h += '</tr></thead><tbody>';
  for (const f of filas) {
    h += '<tr>';
    f.forEach((v, j) => { h += `<td class="${num[j] ? 'num' : ''}">${esc(v)}</td>`; });
    h += '</tr>';
  }
  h += '</tbody></table></div>';
  if (t.muestra) h += `<p class="peq suave">Cálculo de muestra: ${esc(t.muestra)}</p>`;
  return h;
}

// Tabla de norma con forma { etiquetaFilas, etiquetaColumnas, columnas, filas: {clave: [..]} }.
export function tablaNormaHTML(tb) {
  const enc = [tb.etiquetaFilas || ''].concat(tb.columnas.map(c => (typeof c === 'number' && tb.etiquetaColumnas) ? `${tb.etiquetaColumnas} = ${c}` : String(c)));
  const filas = Object.entries(tb.filas).map(([k, vals]) => [k, ...vals.map(v => v === null ? 'Ver 11.4.8' : v)]);
  return tablaHTML({ columnas: enc, filas });
}

// ---------- pasos estilo cuaderno ----------
// Sirve para pasos de módulos ({valor, decimales}) y de archivos de contenido ({resultado}).
export function pasosHTML(pasos, opciones = {}) {
  const sistema = opciones.sistema || 'SI';
  let h = '', grupo = null, seccion = null, k = 0;
  for (const p of pasos) {
    if (p.seccion && p.seccion !== seccion) { seccion = p.seccion; h += `<h3 class="seccion-titulo">${esc(seccion)}</h3>`; }
    if (p.grupo && p.grupo !== grupo) { grupo = p.grupo; h += `<div class="grupo-titulo">${esc(grupo)}</div>`; }
    k++;
    let res = '';
    if (p.resultado !== undefined && p.resultado !== '') res = `${esc(p.resultado)} ${esc(p.unidad || '')}`;
    else if (p.valor !== null && p.valor !== undefined) {
      const m = mostrar(p.valor, p.unidad, sistema);
      res = `${esc(formatear(m.valor, p.decimales ?? 3))} ${esc(m.unidad || '')}`;
    }
    h += `<div class="paso"><div class="paso-num">${k}</div><div style="min-width:0">`;
    h += `<div class="paso-titulo">${esc(p.titulo)}</div>`;
    if (p.formula) h += `<div class="formula">${tex(p.formula, true)}</div>`;
    if (p.sustitucion) h += `<div class="sustitucion">${tex(p.sustitucion, true)}</div>`;
    if (res.trim()) h += `<div class="resultado">${res}</div>`;
    if (p.norma) h += ` <span class="chip">${esc(p.norma)}</span>`;
    if (p.tabla) h += tablaHTML(p.tabla);
    if (p.lista) h += `<ul class="lista-simple">${p.lista.map(x => `<li>${textoMath(x)}</li>`).join('')}</ul>`;
    if (p.tablasModulo) h += `<div class="tablas-modulo" data-indice="${k}"></div>`;
    if (p.nota) h += `<div class="nota">${textoMath(p.nota)}</div>`;
    h += `</div></div>`;
  }
  return h;
}

// ---------- gráficos y figuras (SVG generado por código, ver js/dibujo.js) ----------
export function destruirGraficos() { /* los SVG no necesitan limpieza */ }

// Un gráfico XY suelto (lo usan el modo edificio y los ejemplos con gráficos propios).
export function graficar(contenedor, def) {
  const sistema = ajuste('unidades');
  const tarjeta = document.createElement('div');
  tarjeta.className = 'tarjeta';
  tarjeta.innerHTML = figura(def.titulo || '', grafXY(def, sistema), { nota: def.nota || '' });
  contenedor.append(tarjeta);
  activarFiguras(tarjeta);
}

// Figuras de un módulo: "Datos del problema" (antes de calcular) y "Resultado" (después).
export function figurasModulo(m, e, r, sistema) {
  const datos = [], resultado = [];
  const seguro = (fn, lista, titulo) => {
    try { const x = fn(); if (x) lista.push(...[].concat(x).filter(Boolean)); }
    catch (err) { console.error(err); lista.push(figura(titulo, invalido('Hay datos que no se pueden dibujar todavía.'))); }
  };
  if (m.dibujarDatos) seguro(() => m.dibujarDatos(e, sistema), datos, 'Datos del problema');
  if (r) {
    if (m.dibujarResultado) seguro(() => m.dibujarResultado(e, r, sistema), resultado, 'Resultado');
    for (const g of r.graficos || []) resultado.push(figura(g.titulo || '', grafXY(g, sistema), { nota: g.nota || '' }));
  }
  return { datos, resultado };
}
export function bloqueDatos(figs, invalidos = []) {
  const aviso = invalidos.length ? `<div class="mensaje error">Dato no válido: ${esc(invalidos.join(', '))}. El dibujo lo marca en rojo.</div>` : '';
  return bloqueFiguras('datos', figs, aviso);
}
export function bloqueResultado(figs) { return bloqueFiguras('resultado', figs); }
export { activarFiguras };

// ---------- esquemas SVG generados por código ----------
function svgEspectro(curvas, etiquetas, marcasX, marcasY) {
  const W = 520, H = 250, x0 = 50, y0 = 215, ancho = 440, alto = 180, Tm = 3, Sm = 1.1;
  const X = (T) => x0 + T / Tm * ancho, Y = (s) => y0 - s / Sm * alto;
  let h = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Esquema del espectro">`;
  h += `<line x1="${x0}" y1="${y0}" x2="${x0 + ancho + 10}" y2="${y0}" stroke="var(--texto-2)" stroke-width="1.2"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - alto - 15}" stroke="var(--texto-2)" stroke-width="1.2"/>`;
  h += `<text x="${x0 + ancho + 12}" y="${y0 + 4}" font-size="12" fill="var(--texto-2)">T</text><text x="${x0 - 6}" y="${y0 - alto - 20}" font-size="12" fill="var(--texto-2)" text-anchor="middle">Sa</text>`;
  for (const m of marcasX) h += `<line x1="${X(m.T)}" y1="${y0}" x2="${X(m.T)}" y2="${Y(m.s)}" stroke="var(--linea)" stroke-dasharray="3 3"/><text x="${X(m.T)}" y="${y0 + 16}" font-size="12" text-anchor="middle" fill="var(--texto)">${m.t}</text>`;
  for (const m of marcasY) h += `<line x1="${x0}" y1="${Y(m.s)}" x2="${X(m.T)}" y2="${Y(m.s)}" stroke="var(--linea)" stroke-dasharray="3 3"/><text x="${x0 - 6}" y="${Y(m.s) + 4}" font-size="12" text-anchor="end" fill="var(--texto)">${m.t}</text>`;
  curvas.forEach((c) => {
    const pts = [];
    for (let T = 0; T <= Tm + 1e-9; T += 0.01) pts.push(`${X(T).toFixed(1)},${Y(c.f(T)).toFixed(1)}`);
    h += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c.color}" stroke-width="2.2" ${c.discontinua ? 'stroke-dasharray="6 4"' : ''}/>`;
  });
  for (const e of etiquetas) h += `<text x="${X(e.T)}" y="${Y(e.s)}" font-size="12.5" fill="var(--texto)" ${e.ancla ? `text-anchor="${e.ancla}"` : ''}>${e.t}</text>`;
  return h + '</svg>';
}

const esquemas = {
  'espectro-nec': () => {
    const ZFa = 0.5, m = 0.9, To = 0.16, Tc = 0.85;
    const f = (T) => T <= To ? ZFa + (m - ZFa) * T / To : T <= Tc ? m : m * Tc / T;
    return svgEspectro([{ f, color: 'var(--s1)' }],
      [{ T: 0.35, s: 0.96, t: 'Sa = η·Z·Fa' }, { T: 1.35, s: 0.62, t: 'Sa = η·Z·Fa·(Tc/T)^r' }, { T: 0.03, s: 0.42, t: 'Z·Fa' }],
      [{ T: To, s: m, t: 'To' }, { T: Tc, s: m, t: 'Tc' }], []);
  },
  'espectro-asce': () => {
    const SDS = 0.95, SD1 = 0.55, Ts = SD1 / SDS, To = 0.2 * Ts, TL = 2.3;
    const f = (T) => T <= To ? SDS * (0.4 + 0.6 * T / To) : T <= Ts ? SDS : T <= TL ? SD1 / T : SD1 * TL / (T * T);
    return svgEspectro([{ f, color: 'var(--s2)' }],
      [{ T: 0.2, s: 1.0, t: 'SDS' }, { T: 1.1, s: 0.62, t: 'Sa = SD1/T' }, { T: 2.35, s: 0.3, t: 'SD1·TL/T²' }],
      [{ T: To, s: SDS, t: 'T0' }, { T: Ts, s: SDS, t: 'Ts' }, { T: 1, s: SD1, t: '1.0' }, { T: TL, s: SD1 / TL, t: 'TL' }],
      [{ T: 1, s: SD1, t: 'SD1' }]);
  },
  'espectro-inelastico': () => {
    const ZFa = 0.5, m = 0.9, To = 0.16, Tc = 0.85, R = 4, piso = 0.1;
    const f = (T) => T <= To ? ZFa + (m - ZFa) * T / To : T <= Tc ? m : m * Tc / T;
    return svgEspectro([{ f, color: 'var(--s1)' }, { f: (T) => Math.max(f(T) / R, piso), color: 'var(--s1)', discontinua: true }],
      [{ T: 1.25, s: 0.72, t: 'Elástico' }, { T: 0.35, s: 0.3, t: 'Inelástico = Sa·I/R' }, { T: 2.0, s: 0.15, t: 'Cs,mín (ASCE)' }],
      [{ T: To, s: m, t: 'To' }, { T: Tc, s: m, t: 'Tc' }], []);
  },
  'fuerzas-piso': () => {
    const x0 = 120, ancho = 160, y0 = 230, hp = 40, n = 5;
    let h = `<svg viewBox="0 0 520 260" role="img" aria-label="Fuerzas sísmicas por piso"><defs><marker id="fl" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--s1)"/></marker></defs>`;
    h += `<line x1="${x0 - 30}" y1="${y0}" x2="${x0 + ancho + 30}" y2="${y0}" stroke="var(--texto-2)" stroke-width="2"/>`;
    for (let i = 1; i <= n; i++) {
      const y = y0 - i * hp, L = 18 + i * 14;
      h += `<line x1="${x0}" y1="${y + hp}" x2="${x0}" y2="${y}" stroke="var(--texto)" stroke-width="2"/><line x1="${x0 + ancho}" y1="${y + hp}" x2="${x0 + ancho}" y2="${y}" stroke="var(--texto)" stroke-width="2"/><line x1="${x0}" y1="${y}" x2="${x0 + ancho}" y2="${y}" stroke="var(--texto)" stroke-width="2"/>`;
      h += `<line x1="${x0 - 12 - L}" y1="${y}" x2="${x0 - 4}" y2="${y}" stroke="var(--s1)" stroke-width="2" marker-end="url(#fl)"/><text x="${x0 - 18 - L}" y="${y + 4}" font-size="12" text-anchor="end" fill="var(--texto)">F${i}</text>`;
      h += `<text x="${x0 + ancho + 14}" y="${y + 4}" font-size="12" fill="var(--texto-2)">h${i}</text>`;
    }
    h += `<text x="${x0 + ancho / 2}" y="${y0 + 20}" font-size="12.5" text-anchor="middle" fill="var(--texto)">V = ΣF (cortante basal)</text>`;
    h += `<text x="${x0 + ancho + 60}" y="80" font-size="12.5" fill="var(--texto)">Fx = Cvx · V</text><text x="${x0 + ancho + 60}" y="100" font-size="12.5" fill="var(--texto)">Cvx = wx·hx^k / Σ wi·hi^k</text>`;
    return h + '</svg>';
  },
  portal: () => {
    const x = [60, 180, 320, 440], y0 = 220, y1 = 90;
    let h = `<svg viewBox="0 0 520 260" role="img" aria-label="Hipótesis del método del portal">`;
    x.forEach(xi => { h += `<line x1="${xi}" y1="${y0}" x2="${xi}" y2="${y1}" stroke="var(--texto)" stroke-width="2.5"/><rect x="${xi - 9}" y="${y0}" width="18" height="6" fill="var(--texto-2)"/>`; });
    h += `<line x1="${x[0]}" y1="${y1}" x2="${x[3]}" y2="${y1}" stroke="var(--texto)" stroke-width="2.5"/>`;
    const pi = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="5" fill="var(--superficie)" stroke="var(--s2)" stroke-width="2"/>`;
    x.forEach(xi => { h += pi(xi, (y0 + y1) / 2); });
    for (let i = 0; i < 3; i++) h += pi((x[i] + x[i + 1]) / 2, y1);
    const et = ['V', '2V', '2V', 'V'];
    x.forEach((xi, i) => { h += `<text x="${xi + 10}" y="${y0 - 10}" font-size="13" fill="var(--s1)">${et[i]}</text>`; });
    h += `<line x1="10" y1="${y1}" x2="${x[0] - 6}" y2="${y1}" stroke="var(--s1)" stroke-width="2"/><path d="M${x[0] - 6},${y1 - 5} L${x[0]},${y1} L${x[0] - 6},${y1 + 5} z" fill="var(--s1)"/><text x="14" y="${y1 - 8}" font-size="12.5" fill="var(--texto)">F</text>`;
    h += `<circle cx="70" cy="245" r="5" fill="var(--superficie)" stroke="var(--s2)" stroke-width="2"/><text x="82" y="249" font-size="12" fill="var(--texto)">punto de inflexión (M = 0) a media altura y media luz</text>`;
    return h + '</svg>';
  },
  'viga-coeficientes': () => {
    const xA = 50, xB = 260, xC = 470, yv = 90;
    let h = `<svg viewBox="0 0 520 275" role="img" aria-label="Coeficientes ACI en una viga de dos vanos">`;
    h += `<line x1="${xA}" y1="${yv}" x2="${xC}" y2="${yv}" stroke="var(--texto)" stroke-width="3"/>`;
    [xA, xB, xC].forEach((x, i) => { h += `<path d="M${x},${yv + 2} l-9,14 h18 z" fill="none" stroke="var(--texto-2)" stroke-width="1.6"/><text x="${x}" y="${yv + 32}" font-size="12.5" text-anchor="middle" fill="var(--texto)">${'ABC'[i]}</text>`; });
    for (let x = xA; x <= xC; x += 15) h += `<line x1="${x}" y1="${yv - 30}" x2="${x}" y2="${yv - 4}" stroke="var(--s1)" stroke-width="1.2"/>`;
    h += `<line x1="${xA}" y1="${yv - 30}" x2="${xC}" y2="${yv - 30}" stroke="var(--s1)" stroke-width="1.2"/><text x="${(xA + xC) / 2}" y="${yv - 38}" font-size="12.5" text-anchor="middle" fill="var(--texto)">qu = wu · s · f</text>`;
    const y0 = 185, k = 40;
    const pts = [];
    for (let i = 0; i <= 100; i++) { const t = i / 100; const x = xA + (xC - xA) * t; const s = t < 0.5 ? t * 2 : (t - 0.5) * 2; const v = Math.sin(Math.PI * s) * 0.75 - (t < 0.5 ? s : 1 - s) * 1.25 - 0.1; pts.push(`${x.toFixed(1)},${(y0 - v * k).toFixed(1)}`); }
    h += `<line x1="${xA}" y1="${y0}" x2="${xC}" y2="${y0}" stroke="var(--linea)"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--s2)" stroke-width="2.2"/>`;
    h += `<text x="${xA}" y="${y0 + 22}" font-size="12" text-anchor="middle" fill="var(--texto)">−1/24</text><text x="${xB}" y="${y0 + 78}" font-size="12" text-anchor="middle" fill="var(--texto)">−1/9 (2 vanos)</text><text x="${xC}" y="${y0 + 22}" font-size="12" text-anchor="middle" fill="var(--texto)">−1/24</text>`;
    h += `<text x="${(xA + xB) / 2}" y="${y0 - 30}" font-size="12" text-anchor="middle" fill="var(--texto)">+1/14</text><text x="${(xB + xC) / 2}" y="${y0 - 30}" font-size="12" text-anchor="middle" fill="var(--texto)">+1/14</text>`;
    return h + '</svg>';
  },
  oscilador: () => {
    let h = `<svg viewBox="0 0 520 230" role="img" aria-label="Oscilador de un grado de libertad">`;
    h += `<line x1="60" y1="200" x2="460" y2="200" stroke="var(--texto-2)" stroke-width="2"/>`;
    for (let x = 70; x < 460; x += 18) h += `<line x1="${x}" y1="200" x2="${x - 10}" y2="212" stroke="var(--texto-2)"/>`;
    h += `<line x1="200" y1="200" x2="200" y2="70" stroke="var(--texto)" stroke-width="3"/><line x1="320" y1="200" x2="320" y2="70" stroke="var(--texto)" stroke-width="3"/>`;
    h += `<rect x="180" y="45" width="160" height="30" rx="4" fill="var(--s1)" opacity="0.4" stroke="var(--texto)"/><text x="260" y="65" font-size="13" text-anchor="middle" fill="var(--texto)">masa m</text>`;
    h += `<text x="170" y="140" font-size="12.5" text-anchor="end" fill="var(--texto)">rigidez k</text><text x="335" y="140" font-size="12.5" fill="var(--texto)">amortiguamiento C</text>`;
    h += `<line x1="350" y1="60" x2="420" y2="60" stroke="var(--s2)" stroke-width="2"/><path d="M420,55 l8,5 l-8,5 z" fill="var(--s2)"/><text x="432" y="64" font-size="12.5" fill="var(--texto)">u(t)</text>`;
    h += `<line x1="230" y1="222" x2="300" y2="222" stroke="var(--s2)" stroke-width="2"/><path d="M300,217 l8,5 l-8,5 z" fill="var(--s2)"/><text x="225" y="226" font-size="12.5" text-anchor="end" fill="var(--texto)">üg(t) del suelo</text>`;
    h += `<text x="20" y="25" font-size="12.5" fill="var(--texto)">T = 2π √(m/k) · ωn = 2π/T · Cc = 2 m ωn · β = C/Cc</text>`;
    return h + '</svg>';
  },
  'losa-nervada': () => {
    const y = 60, ts = 18, hn = 70, bw = 22, s = 130;
    let h = `<svg viewBox="0 0 520 200" role="img" aria-label="Corte de una losa nervada">`;
    h += `<rect x="30" y="${y}" width="460" height="${ts}" fill="var(--s1)" opacity="0.35" stroke="var(--texto)"/>`;
    for (let i = 0; i < 4; i++) {
      const xn = 60 + i * s;
      h += `<rect x="${xn}" y="${y + ts}" width="${bw}" height="${hn}" fill="var(--s1)" opacity="0.35" stroke="var(--texto)"/>`;
      if (i < 3) h += `<rect x="${xn + bw + 4}" y="${y + ts + 4}" width="${s - bw - 8}" height="${hn - 8}" fill="none" stroke="var(--texto-2)" stroke-dasharray="4 3"/><text x="${xn + bw + (s - bw) / 2}" y="${y + ts + hn / 2 + 4}" font-size="12" text-anchor="middle" fill="var(--texto-2)">bloque</text>`;
    }
    h += `<text x="500" y="${y + ts / 2 + 4}" font-size="12" fill="var(--texto)" text-anchor="end"></text>`;
    h += `<text x="30" y="${y - 10}" font-size="12.5" fill="var(--texto)">loseta (ts)</text>`;
    h += `<text x="${60 + bw / 2}" y="${y + ts + hn + 18}" font-size="12.5" text-anchor="middle" fill="var(--texto)">bw</text>`;
    h += `<line x1="${60 + bw / 2}" y1="${y + ts + hn + 30}" x2="${60 + s + bw / 2}" y2="${y + ts + hn + 30}" stroke="var(--texto-2)"/><text x="${60 + s / 2 + bw / 2}" y="${y + ts + hn + 46}" font-size="12.5" text-anchor="middle" fill="var(--texto)">separación de nervios (≈ 50 cm)</text>`;
    h += `<line x1="20" y1="${y}" x2="20" y2="${y + ts + hn}" stroke="var(--texto-2)"/><text x="14" y="${y + (ts + hn) / 2}" font-size="12.5" text-anchor="end" fill="var(--texto)">h</text>`;
    return h + '</svg>';
  }
};

export function dibujarEsquemas(raiz) {
  raiz.querySelectorAll('[data-esquema]').forEach(el => {
    const fn = esquemas[el.dataset.esquema];
    el.innerHTML = fn ? fn() : `<p class="suave peq">Esquema «${esc(el.dataset.esquema)}» no disponible.</p>`;
  });
}
