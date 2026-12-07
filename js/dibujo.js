// Componentes de dibujo SVG generados por código.
// Los MISMOS componentes se usan en la calculadora, la práctica guiada, los ejemplos, las tareas y la teoría.
// Cada componente devuelve un texto HTML (SVG + leyenda). Los valores se escriben con las unidades del selector global.
// Interacción: al pasar el dedo o el cursor se ve el valor en ese punto (activarFiguras).
import { mostrar } from './unidades.js';

const escS = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f1 = (x) => String(Math.round(x * 10) / 10);
export const COLORES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
export const col = (i) => COLORES[((Number(i) % 5) + 5) % 5];
export const ok = (x) => typeof x === 'number' && Number.isFinite(x);
const num = (x) => (x === '' || x === null || x === undefined) ? NaN : Number(x);

// ---------- formato con unidades ----------
export function val(v, u, sis, d = 2) {
  if (!ok(v)) return '—';
  const m = mostrar(v, u, sis);
  return `${Number(m.valor).toFixed(d)}${m.unidad ? ' ' + m.unidad : ''}`;
}
export const uni = (u, sis) => mostrar(1, u, sis).unidad;
const conv = (v, u, sis) => u ? mostrar(v, u, sis).valor : v;
const m2 = (x) => `${Number(x).toFixed(2)} m`;

// ---------- primitivas ----------
export function tx(x, y, s, o = {}) {
  const { a = 'middle', tam = 12, c = 'var(--texto)', peso = '', halo = true, rot = 0 } = o;
  return `<text x="${f1(x)}" y="${f1(y)}" font-size="${tam}" text-anchor="${a}" fill="${c}"${peso ? ` font-weight="${peso}"` : ''}${halo ? ' class="halo"' : ''}${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}>${escS(s)}</text>`;
}
export function ln(x1, y1, x2, y2, o = {}) {
  const { c = 'var(--texto)', w = 1.5, dash = '', op = 1, cap = '' } = o;
  return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}${op < 1 ? ` opacity="${op}"` : ''}${cap ? ` stroke-linecap="${cap}"` : ''}/>`;
}
export function flecha(x1, y1, x2, y2, o = {}) {
  const { c = 'var(--texto)', w = 1.6, cab = 7 } = o;
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const bx = x2 - ux * cab, by = y2 - uy * cab;
  return ln(x1, y1, bx, by, { c, w }) + `<path d="M${f1(x2)},${f1(y2)} L${f1(bx - uy * cab * 0.5)},${f1(by + ux * cab * 0.5)} L${f1(bx + uy * cab * 0.5)},${f1(by - ux * cab * 0.5)} z" fill="${c}"/>`;
}
// Cota horizontal (y fija) o vertical (x fija), con marcas oblicuas en los extremos.
export function cota(x1, y1, x2, y2, texto, o = {}) {
  const { c = 'var(--texto-2)', tc = 'var(--texto)', tam = 11.5, lado = -1 } = o;
  const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  let h = ln(x1, y1, x2, y2, { c, w: 1 });
  h += ln(x1 - 4, y1 + 4, x1 + 4, y1 - 4, { c, w: 1.2 }) + ln(x2 - 4, y2 + 4, x2 + 4, y2 - 4, { c, w: 1.2 });
  if (!texto) return h;
  if (vert) h += tx(x1 + lado * 6, (y1 + y2) / 2, texto, { tam, c: tc, rot: -90, a: 'middle' }).replace('<text ', `<text dy="${lado < 0 ? 0 : 9}" `);
  else h += tx((x1 + x2) / 2, y1 + (lado < 0 ? -5 : 14), texto, { tam, c: tc });
  return h;
}
function sombreado(x, y, w, h, c = 'var(--texto-2)', paso = 6) {
  let s = '';
  for (let k = -h; k < w; k += paso) {
    const xa = x + Math.max(k, 0), ya = y + h - Math.max(-k, 0);
    const xb = x + Math.min(k + h, w), yb = y + h - (Math.min(k + h, w) - k);
    s += ln(xa, ya, xb, yb, { c, w: 0.8, op: 0.7 });
  }
  return s;
}
// Símbolos de apoyo. lado: -1 extremo izquierdo, +1 extremo derecho (para el empotramiento).
export function apoyo(tipo, x, y, lado = -1) {
  const c = 'var(--texto-2)';
  if (tipo === 'articulado') return `<path d="M${f1(x)},${f1(y)} l-9,15 h18 z" fill="none" stroke="${c}" stroke-width="1.6"/>` + ln(x - 14, y + 15, x + 14, y + 15, { c }) + sombreado(x - 14, y + 15, 28, 6, c, 5);
  if (tipo === 'rodillo') return `<path d="M${f1(x)},${f1(y)} l-8,12 h16 z" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="${f1(x - 4)}" cy="${f1(y + 15)}" r="2.6" fill="none" stroke="${c}"/><circle cx="${f1(x + 4)}" cy="${f1(y + 15)}" r="2.6" fill="none" stroke="${c}"/>` + ln(x - 13, y + 18.5, x + 13, y + 18.5, { c });
  if (tipo === 'empotrado') {
    let s = ln(x, y - 18, x, y + 18, { c: 'var(--texto)', w: 2.4 });
    for (let k = -16; k <= 14; k += 6) s += ln(x, y + k, x + lado * 7, y + k + 6, { c, w: 1 });
    return s;
  }
  return '';
}
export const abrir = (W, H, aria, id = '') => `<svg viewBox="0 0 ${W} ${H}" class="dib" role="img" aria-label="${escS(aria)}"${id ? ` data-fig="${id}"` : ''}>`;
const cursorSVG = () => `<line class="cursor" x1="0" y1="0" x2="0" y2="0" visibility="hidden" stroke="var(--texto-2)" stroke-width="1" stroke-dasharray="3 3"/><g class="cursor-puntos"></g>`;

export function invalido(mensaje, W = 640, H = 110) {
  return `<div class="fig-cuerpo">${abrir(W, H, 'Datos no válidos')}<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="10" fill="var(--error-suave)" stroke="var(--error)" stroke-dasharray="6 4" stroke-width="1.5"/>${tx(W / 2, H / 2 - 4, 'No se puede dibujar con estos datos', { c: 'var(--error)', tam: 14, peso: 600, halo: false })}${tx(W / 2, H / 2 + 18, mensaje, { c: 'var(--error)', tam: 12, halo: false })}</svg></div>`;
}

// Tarjeta de una figura y bloque "Datos del problema" / "Resultado".
export function figura(titulo, cuerpo, { nota = '' } = {}) {
  return `<figure class="fig"><figcaption>${escS(titulo)}</figcaption>${cuerpo}${nota ? `<p class="fig-nota">${escS(nota)}</p>` : ''}</figure>`;
}
export function bloqueFiguras(tipo, figuras, extra = '') {
  if (!figuras || !figuras.length) return '';
  const titulo = tipo === 'datos' ? 'Datos del problema' : 'Resultado';
  return `<section class="tarjeta bloque-figuras bloque-${tipo}"><h2>${titulo}</h2>${extra}<div class="figs">${figuras.join('')}</div></section>`;
}
export function leyenda(items) {
  if (!items || items.length < 2) return '';
  return `<div class="fig-leyenda">${items.map(it => `<span><i class="${it.marcador ? 'mk' : it.discontinua ? 'dash' : 'lin'}${it.destacada ? ' grueso' : ''}" style="--c:${it.color}"></i>${escS(it.nombre)}</span>`).join('')}</div>`;
}

// ---------- registro de interacción ----------
const registro = new Map();
let secuencia = 0;
function registrar(consultar) {
  const id = 'f' + (++secuencia);
  registro.set(id, consultar);
  if (registro.size > 400) registro.delete(registro.keys().next().value);
  return id;
}
export function activarFiguras(raiz) {
  if (!raiz) return;
  raiz.querySelectorAll('svg[data-fig]').forEach(svg => {
    if (svg._activo) return;
    const consultar = registro.get(svg.dataset.fig);
    if (!consultar) return;
    svg._activo = true;
    const cont = svg.closest('.fig-cuerpo') || svg.parentElement;
    cont.classList.add('fig-interactiva');
    let tip = cont.querySelector(':scope > .fig-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'fig-tip'; tip.hidden = true; cont.append(tip); }
    const cursor = svg.querySelector('.cursor'), puntos = svg.querySelector('.cursor-puntos');
    const ocultar = () => { tip.hidden = true; cursor?.setAttribute('visibility', 'hidden'); if (puntos) puntos.innerHTML = ''; };
    const mover = (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
      const q = p.matrixTransform(ctm.inverse());
      const r = consultar(q.x, q.y);
      if (!r) { ocultar(); return; }
      tip.innerHTML = r.html; tip.hidden = false;
      const rc = cont.getBoundingClientRect();
      let left = ev.clientX - rc.left + 14, top = ev.clientY - rc.top + 14;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      if (left + w > rc.width) left = Math.max(0, ev.clientX - rc.left - w - 14);
      if (top + h > rc.height) top = Math.max(0, ev.clientY - rc.top - h - 14);
      tip.style.left = left + 'px'; tip.style.top = top + 'px';
      if (cursor && r.linea) { const L = r.linea; cursor.setAttribute('x1', L[0]); cursor.setAttribute('y1', L[1]); cursor.setAttribute('x2', L[2]); cursor.setAttribute('y2', L[3]); cursor.setAttribute('visibility', 'visible'); }
      else cursor?.setAttribute('visibility', 'hidden');
      if (puntos) puntos.innerHTML = (r.puntos || []).map(pt => `<circle cx="${f1(pt.x)}" cy="${f1(pt.y)}" r="4.5" fill="${pt.c}" stroke="var(--superficie)" stroke-width="2"/>`).join('');
    };
    svg.addEventListener('pointermove', mover);
    svg.addEventListener('pointerdown', mover);
    svg.addEventListener('pointerleave', ocultar);
  });
}
const filaTip = (color, texto) => `<div class="tip-fila"><i style="background:${color}"></i>${escS(texto)}</div>`;
// Puntos de interés: muestra el texto del punto más cercano (para pórticos, secciones, plantas).
function consultaPuntos(lista, radio = 26) {
  return (x, y) => {
    let mejor = null, dm = radio;
    for (const p of lista) { const d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; mejor = p; } }
    if (!mejor) return null;
    return { html: `<div class="tip-titulo">${escS(mejor.titulo || '')}</div>${(mejor.lineas || []).map(l => `<div>${escS(l)}</div>`).join('')}`, puntos: [{ x: mejor.x, y: mejor.y, c: mejor.c || 'var(--acento)' }] };
  };
}

// ---------- escalas ----------
export function marcas(min, max, n = 5) {
  const span = (max - min) || 1, paso0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(paso0))), e = paso0 / mag;
  const paso = (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * mag;
  const out = [];
  for (let v = Math.ceil(min / paso - 1e-9) * paso; v <= max + paso * 1e-9; v += paso) out.push(Math.abs(v) < paso * 1e-9 ? 0 : Number(v.toFixed(10)));
  return out;
}
const fmtTick = (v) => { const a = Math.abs(v); return a >= 100 ? v.toFixed(0) : a >= 10 ? String(Number(v.toFixed(1))) : String(Number(v.toFixed(2))); };
function interp(pts, x) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (x >= a.x - 1e-12 && x <= b.x + 1e-12) {
      if (b.x - a.x < 1e-12) continue;
      return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    }
  }
  return null;
}

// ---------- gráfico XY general (espectros, diagrama P-M, acelerograma, fuerzas por piso) ----------
// def: { titulo, ejeX, ejeY, series: [{ nombre, puntos:[{x,y,etiqueta}], color, discontinua, marcadores, destacada, grupo }],
//        unidadX, unidadValorY, unidadY, invertirY, ceroMarcado, vertical, minX, nombreX, unidadTxtX, decimalesY, marcasX:[{x, texto}], alto }
export function grafXY(def, sis) {
  const W = 640, H = def.alto || 300, ml = 60, mr = 18, mt = 16, mb = 46;
  const cx = (x) => def.unidadX ? conv(x, def.unidadX, sis) : x;
  const cy = (y) => def.unidadValorY ? conv(y, def.unidadValorY, sis) : y;
  const series = (def.series || []).map((s, i) => ({ ...s, color: col(s.color ?? s.grupo ?? i), pts: (s.puntos || []).filter(p => ok(p.x) && ok(p.y)).map(p => ({ x: cx(p.x), y: cy(p.y), et: p.etiqueta })) })).filter(s => s.pts.length);
  if (!series.length) return invalido('No hay puntos para dibujar.');
  const todos = series.flatMap(s => s.pts);
  let xmin = Math.min(...todos.map(p => p.x)), xmax = Math.max(...todos.map(p => p.x));
  let ymin = Math.min(...todos.map(p => p.y)), ymax = Math.max(...todos.map(p => p.y));
  if (def.minX !== undefined) xmin = Math.min(xmin, def.minX); else if (!def.vertical) xmin = Math.min(xmin, 0);
  if (def.vertical) xmin = Math.min(xmin, 0);
  ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0);
  for (const m of def.marcasX || []) if (ok(m.x)) xmax = Math.max(xmax, cx(m.x));
  if (xmax - xmin < 1e-9) xmax = xmin + 1;
  if (ymax - ymin < 1e-9) ymax = ymin + 1;
  const tx_ = marcas(xmin, xmax, 6), ty = marcas(ymin, ymax, 5);
  xmin = Math.min(xmin, tx_[0]); xmax = Math.max(xmax, tx_[tx_.length - 1]);
  ymin = Math.min(ymin, ty[0]); ymax = Math.max(ymax, ty[ty.length - 1]);
  const X = (x) => ml + (x - xmin) / (xmax - xmin) * (W - ml - mr);
  const Y = def.invertirY ? (y) => mt + (y - ymin) / (ymax - ymin) * (H - mt - mb) : (y) => H - mb - (y - ymin) / (ymax - ymin) * (H - mt - mb);
  const ux = def.unidadX ? uni(def.unidadX, sis) : (def.unidadTxtX ?? '');
  const uy = def.unidadValorY ? uni(def.unidadValorY, sis) : (def.unidadY ?? '');
  const ejeX = def.unidadX ? String(def.ejeX || '').replace(`(${def.unidadX})`, `(${ux})`) : (def.ejeX || '');
  const ejeY = def.unidadValorY ? String(def.ejeY || '').replace(`(${def.unidadValorY})`, `(${uy})`) : (def.ejeY || '');
  const decY = def.decimalesY ?? 3;
  const id = registrar((px, py) => {
    if (px < ml || px > W - mr || py < mt || py > H - mb) return null;
    const lineas = [], puntos = [];
    // marcadores cercanos
    let cerca = null, dm = 16;
    for (const s of series) if (s.marcadores) for (const p of s.pts) { const d = Math.hypot(X(p.x) - px, Y(p.y) - py); if (d < dm) { dm = d; cerca = { s, p }; } }
    if (cerca) {
      puntos.push({ x: X(cerca.p.x), y: Y(cerca.p.y), c: cerca.s.color });
      return { html: `<div class="tip-titulo">${escS(cerca.p.et || cerca.s.nombre)}</div>${filaTip(cerca.s.color, `${def.nombreX || 'x'} = ${cerca.p.x.toFixed(2)} ${ux}`)}${filaTip(cerca.s.color, `${def.nombreY || 'y'} = ${cerca.p.y.toFixed(decY)} ${uy}`)}`, puntos };
    }
    if (def.vertical) {
      const yv = def.invertirY ? ymin + (py - mt) / (H - mt - mb) * (ymax - ymin) : ymin + (H - mb - py) / (H - mt - mb) * (ymax - ymin);
      for (const s of series) {
        if (s.marcadores) continue;
        const pts = s.pts.map(p => ({ x: p.y, y: p.x })).sort((a, b) => a.x - b.x);
        const v = interp(pts, yv);
        if (v === null) continue;
        lineas.push(filaTip(s.color, `${s.nombre}: ${v.toFixed(2)} ${ux}`)); puntos.push({ x: X(v), y: py, c: s.color });
      }
      if (!lineas.length) return null;
      return { html: `<div class="tip-titulo">h = ${yv.toFixed(2)} ${def.unidadY || 'm'}</div>${lineas.join('')}`, linea: [ml, py, W - mr, py], puntos };
    }
    const xv = xmin + (px - ml) / (W - ml - mr) * (xmax - xmin);
    for (const s of series) {
      if (s.marcadores) continue;
      const v = interp(s.pts, xv);
      if (v === null) continue;
      lineas.push(filaTip(s.color, `${s.nombre}: ${v.toFixed(Math.abs(v) < 0.1 && decY < 4 ? 4 : decY)} ${uy}`)); puntos.push({ x: px, y: Y(v), c: s.color });
    }
    if (!lineas.length) return null;
    return { html: `<div class="tip-titulo">${escS(def.nombreX || 'T')} = ${xv.toFixed(2)} ${escS(ux || (def.nombreX ? '' : 's'))}</div>${lineas.join('')}`, linea: [px, mt, px, H - mb], puntos };
  });
  let h = abrir(W, H, def.titulo || 'Gráfico', id);
  // rejilla y ejes
  for (const v of tx_) { const x = X(v); h += ln(x, mt, x, H - mb, { c: 'var(--rejilla)', w: 1 }) + tx(x, H - mb + 16, fmtTick(v), { tam: 11, c: 'var(--texto-2)', halo: false }); }
  for (const v of ty) { const y = Y(v); h += ln(ml, y, W - mr, y, { c: v === 0 && def.ceroMarcado ? 'var(--eje)' : 'var(--rejilla)', w: v === 0 ? 1.4 : 1 }) + tx(ml - 6, y + 4, fmtTick(v), { tam: 11, c: 'var(--texto-2)', a: 'end', halo: false }); }
  h += ln(ml, H - mb, W - mr, H - mb, { c: 'var(--eje)', w: 1.2 }) + ln(ml, mt, ml, H - mb, { c: 'var(--eje)', w: 1.2 });
  h += tx((ml + W - mr) / 2, H - 8, ejeX || (def.vertical ? '' : 'T (s)'), { tam: 12, c: 'var(--texto-2)', halo: false });
  h += tx(14, (mt + H - mb) / 2, ejeY || 'Sa (g)', { tam: 12, c: 'var(--texto-2)', rot: -90, halo: false });
  // marcas verticales (T0, Tc, TL, T de la estructura)
  for (const m of def.marcasX || []) {
    if (!ok(m.x)) continue;
    const x = X(cx(m.x));
    h += ln(x, mt, x, H - mb, { c: m.color || 'var(--texto-2)', w: 1, dash: '4 4' }) + tx(x + 3, mt + 12 + (m.fila || 0) * 13, m.texto, { tam: 11, a: 'start', c: m.color || 'var(--texto)' });
  }
  // series
  for (const s of series) {
    if (s.marcadores) continue;
    h += `<polyline points="${s.pts.map(p => `${f1(X(p.x))},${f1(Y(p.y))}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.destacada ? 3 : 2}" stroke-linejoin="round"${s.discontinua ? ' stroke-dasharray="7 5"' : ''}/>`;
  }
  for (const s of series) {
    if (!s.marcadores) continue;
    for (const p of s.pts) h += `<circle cx="${f1(X(p.x))}" cy="${f1(Y(p.y))}" r="${s.destacada ? 6 : 4}" fill="${s.color}" stroke="var(--superficie)" stroke-width="2"/>`;
    if (s.etiqueta) { const p = s.pts[0]; h += tx(X(p.x) + 9, Y(p.y) - 8, s.etiqueta, { a: 'start', tam: 11.5, peso: 600 }); }
  }
  h += cursorSVG() + '</svg>';
  return `<div class="fig-cuerpo">${h}</div>` + leyenda(series.map(s => ({ nombre: s.nombre, color: s.color, discontinua: s.discontinua, marcador: s.marcadores, destacada: s.destacada })));
}

// ---------- viga: datos del problema ----------
// o: { tramos:[L eje a eje (m)], libres:[ln (m)], bw (m), apoyos:[tipo por apoyo], cargas:[{ nombre, valor, unidad }],
//      puntuales:[{ x (m desde el apoyo 1), P, nombre }], invalido: 'texto', notaCarga }
export function vigaDatos(o, sis) {
  const W = 640, ml = 34, mr = 34;
  const tramos = (o.tramos || []).map(num);
  const validos = tramos.filter(L => ok(L) && L > 0);
  const Lref = validos.length ? validos.reduce((a, b) => a + b, 0) / validos.length : 5;
  const Ls = tramos.map(L => (ok(L) && L > 0) ? L : Lref);
  const malos = tramos.map(L => !(ok(L) && L > 0));
  if (!Ls.length) return invalido('Escriba al menos una luz.');
  const Lt = Ls.reduce((a, b) => a + b, 0);
  const sx = (W - ml - mr) / Lt;
  const xs = [ml]; Ls.forEach(L => xs.push(xs[xs.length - 1] + L * sx));
  const cargas = (o.cargas || []).filter(c => c);
  const banda = 30, yv = 22 + cargas.length * banda + (o.puntuales?.length ? 34 : 0) + 6;
  const H = yv + 120;
  const pts = [];
  let h = abrir(W, H, 'Viga: datos del problema', 'tmp');
  // cargas distribuidas (bloques de flechas)
  cargas.forEach((c, k) => {
    const y0 = 20 + k * banda, y1 = y0 + banda - 12;
    const color = c.color || col(k);
    const malo = !ok(num(c.valor));
    h += `<rect x="${f1(xs[0])}" y="${f1(y0)}" width="${f1(xs[xs.length - 1] - xs[0])}" height="${f1(y1 - y0)}" fill="${malo ? 'var(--error-suave)' : color}" opacity="${malo ? 1 : 0.12}"/>`;
    h += ln(xs[0], y0, xs[xs.length - 1], y0, { c: malo ? 'var(--error)' : color, w: 1.4 });
    const n = Math.max(6, Math.round((xs[xs.length - 1] - xs[0]) / 26));
    const yFin = (k === cargas.length - 1 && !o.puntuales?.length) ? yv - 6 : y1;
    for (let i = 0; i <= n; i++) { const x = xs[0] + (xs[xs.length - 1] - xs[0]) * i / n; h += flecha(x, y0, x, yFin, { c: malo ? 'var(--error)' : color, w: 1.1, cab: 5 }); }
    h += tx(xs[0] + 6, y0 + 12, `${c.nombre} = ${malo ? '?' : val(num(c.valor), c.unidad, sis, 2)}`, { a: 'start', tam: 12, peso: 600, c: malo ? 'var(--error)' : 'var(--texto)' });
    pts.push({ x: (xs[0] + xs[xs.length - 1]) / 2, y: y0 + 4, titulo: c.nombre, lineas: [malo ? 'Dato no válido' : val(num(c.valor), c.unidad, sis, 3)], c: color });
  });
  // cargas puntuales
  for (const p of o.puntuales || []) {
    const x = xs[0] + num(p.x) * sx, y0 = 20 + cargas.length * banda;
    h += flecha(x, y0, x, yv - 6, { c: 'var(--s2)', w: 2, cab: 8 }) + tx(x + 5, y0 + 10, `${p.nombre || 'P'} = ${val(num(p.P), p.unidad || 'T', sis, 2)}`, { a: 'start', tam: 12 });
  }
  // viga
  h += `<rect x="${f1(xs[0])}" y="${f1(yv - 5)}" width="${f1(xs[xs.length - 1] - xs[0])}" height="10" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="1.5"/>`;
  // apoyos con su ancho bw y símbolo
  const bw = num(o.bw);
  const apoyos = o.apoyos || xs.map((_, i) => (i === 0 || i === xs.length - 1) ? 'articulado' : 'rodillo');
  xs.forEach((x, i) => {
    const tipo = apoyos[i] || 'rodillo';
    if (ok(bw) && bw > 0 && tipo !== 'libre') {
      const wpx = Math.max(bw * sx, 4);
      h += `<rect x="${f1(x - wpx / 2)}" y="${f1(yv + 5)}" width="${f1(wpx)}" height="20" fill="var(--superficie-2)" stroke="var(--texto-2)"/>`;
    }
    const ys = yv + (ok(bw) && bw > 0 && tipo !== 'libre' ? 25 : 5);
    h += apoyo(tipo, x, tipo === 'empotrado' ? yv : ys, i === 0 ? -1 : 1);
    h += tx(x, yv + 62, String(i + 1), { tam: 12, peso: 600 });
    pts.push({ x, y: yv + 10, titulo: `Apoyo ${i + 1}`, lineas: [{ articulado: 'Articulado', rodillo: 'Rodillo (apoyo simple)', empotrado: 'Empotrado', libre: 'Extremo libre (voladizo)' }[tipo] || tipo, ok(bw) ? `Ancho del apoyo bw = ${m2(bw)}` : ''] });
  });
  // cotas: luz libre y luz entre ejes
  Ls.forEach((L, i) => {
    const a = xs[i], b = xs[i + 1];
    const lnv = o.libres ? num(o.libres[i]) : NaN;
    if (malos[i]) {
      h += `<rect x="${f1(a + 2)}" y="${f1(yv - 9)}" width="${f1(b - a - 4)}" height="18" fill="none" stroke="var(--error)" stroke-dasharray="5 3" stroke-width="1.5"/>` + tx((a + b) / 2, yv + 4, '?', { c: 'var(--error)', tam: 14, peso: 700 });
      h += cota(a, yv + 82, b, yv + 82, 'luz no válida', { tc: 'var(--error)' });
      return;
    }
    if (ok(lnv) && ok(bw) && bw > 0) h += cota(a + bw * sx / 2, yv + 80, b - bw * sx / 2, yv + 80, `ln = ${m2(lnv)}`);
    h += cota(a, yv + 104, b, yv + 104, `L = ${m2(L)}`, { tc: 'var(--texto-2)' });
    pts.push({ x: (a + b) / 2, y: yv, titulo: `Vano ${i + 1}`, lineas: [ok(lnv) ? `Luz libre ln = ${m2(lnv)}` : '', `Luz entre ejes L = ${m2(L)}`].filter(Boolean) });
  });
  if (o.invalido) h += tx(W / 2, H - 4, o.invalido, { c: 'var(--error)', tam: 12, peso: 600 });
  const id = registrar(consultaPuntos(pts, 30));
  h = h.replace('data-fig="tmp"', `data-fig="${id}"`) + cursorSVG() + '</svg>';
  return `<div class="fig-cuerpo">${h}</div>${o.notaCarga ? `<p class="fig-nota">${escS(o.notaCarga)}</p>` : ''}`;
}

// ---------- diagramas de cortante y momento alineados bajo la viga ----------
// o: { tramos:[L], apoyos:[...], bw, paneles:[{ titulo, unidad, invertir, series:[{ nombre, pts:[{x,y}] (x en m desde el apoyo 1),
//      color, destacada, discontinua, marcadores, relleno, ceros:'V'|'M', etiquetar }] }] }
export function diagramasViga(o, sis) {
  const W = 640, ml = 62, mr = 18, alto = 150, gap = 34, tope = 54;
  const Ls = (o.tramos || []).map(num);
  if (!Ls.length || Ls.some(L => !(ok(L) && L > 0))) return invalido('Hay una luz no válida: no se pueden construir los diagramas.');
  const Lt = Ls.reduce((a, b) => a + b, 0);
  const xs = [0]; Ls.forEach(L => xs.push(xs[xs.length - 1] + L));
  const X = (x) => ml + x / Lt * (W - ml - mr);
  const paneles = (o.paneles || []).map((p, k) => {
    const series = p.series.filter(s => s && s.pts && s.pts.length).map((s, i) => ({ ...s, color: s.color || col(i), pts: s.pts.filter(q => ok(q.x) && ok(q.y)).map(q => ({ x: q.x, y: conv(q.y, p.unidad, sis), et: q.etiqueta })) }));
    const ys = series.flatMap(s => s.pts.map(q => q.y));
    let ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys);
    if (ymax - ymin < 1e-9) { ymax += 1; ymin -= 1; }
    const pad = (ymax - ymin) * 0.16; ymin -= pad; ymax += pad;
    const top = tope + k * (alto + gap) + gap - 8;
    const Y = p.invertir ? (y) => top + (y - ymin) / (ymax - ymin) * alto : (y) => top + alto - (y - ymin) / (ymax - ymin) * alto;
    return { ...p, series, ymin, ymax, top, Y, u: uni(p.unidad, sis) };
  });
  const H = tope + paneles.length * (alto + gap) + 34;
  const id = registrar((px, py) => {
    if (px < ml || px > W - mr || py < tope - 10 || py > H - 20) return null;
    const xv = (px - ml) / (W - ml - mr) * Lt;
    let html = `<div class="tip-titulo">x = ${xv.toFixed(2)} m</div>`;
    const puntos = [];
    for (const p of paneles) {
      for (const s of p.series) {
        if (s.marcadores) continue;
        const v = interp(s.pts, xv);
        if (v === null) continue;
        const sim = p.simbolo ?? (String(p.titulo).split(' ').pop().length <= 2 ? String(p.titulo).split(' ').pop() : '');
        html += filaTip(s.color, `${sim ? sim + ' ' : ''}${s.nombre}: ${v.toFixed(2)} ${p.u}`);
        puntos.push({ x: px, y: p.Y(v), c: s.color });
      }
    }
    return { html, linea: [px, 18, px, H - 26], puntos };
  });
  let h = abrir(W, H, 'Diagramas de cortante y momento', id);
  // viga esquemática arriba
  const yv = 20;
  h += `<rect x="${f1(X(0))}" y="${yv - 4}" width="${f1(X(Lt) - X(0))}" height="8" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="1.3"/>`;
  const apoyos = o.apoyos || xs.map((_, i) => (i === 0 || i === xs.length - 1) ? 'articulado' : 'rodillo');
  xs.forEach((x, i) => { h += apoyo(apoyos[i] || 'rodillo', X(x), apoyos[i] === 'empotrado' ? yv : yv + 4, i === 0 ? -1 : 1) + tx(X(x), yv - 8, String(i + 1), { tam: 11, peso: 600 }); });
  // líneas verticales de apoyos a través de los paneles
  xs.forEach(x => { h += ln(X(x), tope, X(x), H - 30, { c: 'var(--rejilla)', w: 1, dash: '3 4' }); });
  for (const p of paneles) {
    h += tx(ml - 54, p.top - 10, `${p.titulo} (${p.u})${p.invertir ? ' · positivo hacia abajo' : ''}`, { a: 'start', tam: 12.5, peso: 600 });
    for (const v of marcas(p.ymin, p.ymax, 4)) { const y = p.Y(v); if (y < p.top - 1 || y > p.top + alto + 1) continue; h += ln(ml, y, W - mr, y, { c: v === 0 ? 'var(--eje)' : 'var(--rejilla)', w: v === 0 ? 1.5 : 0.8 }) + tx(ml - 6, y + 4, fmtTick(v), { tam: 10.5, c: 'var(--texto-2)', a: 'end', halo: false }); }
    h += ln(ml, p.top, ml, p.top + alto, { c: 'var(--eje)', w: 1 });
    const y0 = p.Y(0);
    // rellenos
    for (const s of p.series) {
      if (!s.relleno || s.marcadores) continue;
      h += `<polygon points="${f1(X(s.pts[0].x))},${f1(y0)} ${s.pts.map(q => `${f1(X(q.x))},${f1(p.Y(q.y))}`).join(' ')} ${f1(X(s.pts[s.pts.length - 1].x))},${f1(y0)}" fill="${s.color}" opacity="0.13"/>`;
    }
    for (const s of p.series) {
      if (s.marcadores) continue;
      h += `<polyline points="${s.pts.map(q => `${f1(X(q.x))},${f1(p.Y(q.y))}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.destacada ? 3 : 1.8}" stroke-linejoin="round"${s.discontinua ? ' stroke-dasharray="6 4"' : ''}/>`;
    }
    for (const s of p.series) {
      if (!s.marcadores) continue;
      for (const q of s.pts) h += `<circle cx="${f1(X(q.x))}" cy="${f1(p.Y(q.y))}" r="4" fill="${s.color}" stroke="var(--superficie)" stroke-width="2"/>`;
    }
    // puntos de V = 0 y de inflexión (M = 0)
    for (const s of p.series) {
      if (!s.ceros) continue;
      let alterna = 0;
      Ls.forEach((L, i) => {
        const a = xs[i], b = xs[i + 1];
        const q = s.pts.filter(r => r.x >= a - 1e-9 && r.x <= b + 1e-9);
        for (let k = 1; k < q.length; k++) {
          const u = q[k - 1], v = q[k];
          if (v.x - u.x < 1e-12) continue;
          if (u.y === 0 || u.y * v.y >= 0) continue;
          const xz = u.x + (v.x - u.x) * (0 - u.y) / (v.y - u.y);
          if (xz - a < 0.02 * L || b - xz < 0.02 * L) continue;
          const yy = y0 + (alterna++ % 2 ? -9 : 15);
          h += `<circle cx="${f1(X(xz))}" cy="${f1(y0)}" r="3.6" fill="var(--superficie)" stroke="${s.color}" stroke-width="1.8"/>`;
          h += tx(X(xz), yy, `${s.ceros === 'M' ? 'PI' : 'V=0'} ${(xz - a).toFixed(2)} m`, { tam: 10, c: 'var(--texto-2)' });
        }
      });
    }
    // valores máximos y negativos por tramo
    const rotulos = [];
    for (const s of p.series) {
      if (!s.etiquetar) continue;
      const rango = (p.ymax - p.ymin) || 1;
      Ls.forEach((L, i) => {
        const q = s.pts.filter(r => r.x >= xs[i] - 1e-9 && r.x <= xs[i + 1] + 1e-9);
        if (!q.length) return;
        const mx = q.reduce((a, b) => (b.y > a.y ? b : a)), mn = q.reduce((a, b) => (b.y < a.y ? b : a));
        for (const c of [mx, mn, q[0], q[q.length - 1]]) if (Math.abs(c.y) > 0.04 * rango && !rotulos.some(z => z.s === s && Math.abs(z.q.x - c.x) < 1e-9 && Math.abs(z.q.y - c.y) < 1e-9)) rotulos.push({ q: c, s });
      });
    }
    rotulos.sort((a, b) => Math.abs(b.q.y) - Math.abs(a.q.y));
    const puestos = [];
    for (const r of rotulos) {
      const x = X(r.q.x), yc = p.Y(r.q.y);
      const lejos = (r.q.y >= 0) !== !!p.invertir ? -7 : 15;
      let yt = yc + lejos;
      yt = Math.max(p.top + 10, Math.min(p.top + alto + 12, yt));
      if (puestos.some(z => Math.abs(z.x - x) < 46 && Math.abs(z.y - yt) < 13)) continue;
      puestos.push({ x, y: yt });
      const xt = Math.max(ml + 22, Math.min(W - mr - 22, x));
      h += tx(xt, yt, r.q.y.toFixed(2), { tam: 11, peso: 600, c: 'var(--texto)' });
    }
  }
  // eje x con las posiciones de los apoyos
  const yb = H - 26;
  h += ln(ml, yb, W - mr, yb, { c: 'var(--eje)', w: 1 });
  xs.forEach((x, i) => { h += ln(X(x), yb - 3, X(x), yb + 3, { c: 'var(--eje)' }) + tx(X(x), yb + 15, `${x.toFixed(2)}`, { tam: 10.5, c: 'var(--texto-2)', halo: false }); });
  h += tx(W - mr, yb - 6, 'x (m)', { tam: 11, c: 'var(--texto-2)', a: 'end', halo: false });
  h += cursorSVG() + '</svg>';
  const items = [];
  for (const p of paneles) for (const s of p.series) if (!items.some(it => it.nombre === s.nombre)) items.push({ nombre: s.nombre, color: s.color, discontinua: s.discontinua, marcador: s.marcadores, destacada: s.destacada });
  return `<div class="fig-cuerpo">${h}</div>${leyenda(items)}`;
}

// ---------- sección transversal de viga (o nervio) ----------
// o: { b, h, r (recubrimiento libre), est (diámetro estribo, cm), d (cm), dLinea (texto), sup:[{ n, db (mm), tipo:'cont'|'ref' }], inf:[...],
//      ramas, estDb (mm), alas:{ ancho, ts } (sección T), textoSup, textoInf, sinEstribo }
export function seccionViga(o, sis) {
  const b = num(o.b), h = num(o.h), r = num(o.r ?? 4), est = num(o.est ?? 1);
  if (![b, h].every(v => ok(v) && v > 0)) return invalido('Falta el ancho o la altura de la sección.');
  const alas = o.alas && ok(num(o.alas.ancho)) ? { ancho: num(o.alas.ancho), ts: num(o.alas.ts) } : null;
  const bTot = alas ? Math.max(alas.ancho, b) : b;
  const W = 460, Hs = 330, cajaW = 220, cajaH = 250;
  const s = Math.min(cajaW / bTot, cajaH / h);
  const x0 = 70 + (cajaW - bTot * s) / 2, y0 = 26;
  const xb = x0 + (bTot - b) * s / 2;
  const pts = [];
  let g = '';
  if (alas) {
    g += `<path d="M${f1(x0)},${f1(y0)} h${f1(bTot * s)} v${f1(alas.ts * s)} h${f1(-(bTot - b) * s / 2)} V${f1(y0 + h * s)} h${f1(-b * s)} V${f1(y0 + alas.ts * s)} h${f1(-(bTot - b) * s / 2)} z" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="1.6"/>`;
    g += cota(x0, y0 - 12, x0 + bTot * s, y0 - 12, `${Number(alas.ancho)} cm`);
    g += cota(x0 + bTot * s + 14, y0, x0 + bTot * s + 14, y0 + alas.ts * s, `ts = ${alas.ts} cm`, { lado: 1 });
  } else {
    g += `<rect x="${f1(xb)}" y="${f1(y0)}" width="${f1(b * s)}" height="${f1(h * s)}" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="1.6"/>`;
  }
  // estribo
  if (!o.sinEstribo && ok(r)) {
    const ri = r * s, rr = Math.max(est * s, 2);
    g += `<rect x="${f1(xb + ri)}" y="${f1(y0 + ri)}" width="${f1(b * s - 2 * ri)}" height="${f1(h * s - 2 * ri)}" rx="${f1(rr * 1.5)}" fill="none" stroke="var(--s3)" stroke-width="${f1(Math.max(rr * 0.8, 1.6))}"/>`;
    g += ln(xb + ri + rr * 1.5, y0 + ri + 1, xb + ri + rr * 1.5 + 12, y0 + ri + 13, { c: 'var(--s3)', w: 1.8 }) + ln(xb + ri + 1, y0 + ri + rr * 1.5, xb + ri + 13, y0 + ri + rr * 1.5 + 12, { c: 'var(--s3)', w: 1.8 });
    const ramas = Math.round(num(o.ramas) || 2);
    for (let k = 1; k < ramas - 1; k++) { const x = xb + ri + (b * s - 2 * ri) * k / (ramas - 1); g += ln(x, y0 + ri, x, y0 + h * s - ri, { c: 'var(--s3)', w: 1.6 }); }
    pts.push({ x: xb + ri, y: y0 + h * s / 2, titulo: 'Estribo', lineas: [`${o.estDb ? `φ${o.estDb} mm` : `e = ${est} cm`}${ramas > 2 ? `, ${ramas} ramas` : ''}`, `Recubrimiento libre r = ${r} cm`], c: 'var(--s3)' });
  }
  // barras
  const capa = (lista, arriba) => {
    if (!lista || !lista.length) return;
    const barras = [];
    lista.forEach(gp => { for (let i = 0; i < Math.round(num(gp.n) || 0); i++) barras.push(gp); });
    if (!barras.length) return;
    // continuas en las esquinas, refuerzo entre ellas
    barras.sort((a, c) => (a.tipo === 'cont' ? 0 : 1) - (c.tipo === 'cont' ? 0 : 1));
    const db = Math.max(...barras.map(x => num(x.db) / 10));
    const xi = r + est + db / 2, xf = b - r - est - db / 2;
    const libre = Math.max(2.5, db);
    const porCapa = Math.max(2, Math.floor((xf - xi) / (db + libre)) + 1);
    const capas = [];
    for (let k = 0; k < barras.length; k += porCapa) capas.push(barras.slice(k, k + porCapa));
    capas.forEach((cb, j) => {
      const y = arriba ? r + est + db / 2 + j * (db + 2.5) : h - r - est - db / 2 - j * (db + 2.5);
      // orden: continuas a los extremos
      const orden = cb.filter(x => x.tipo === 'cont'), refs = cb.filter(x => x.tipo !== 'cont');
      const fila = orden.length >= 2 ? [orden[0], ...refs, ...orden.slice(1)] : [...orden, ...refs];
      fila.forEach((gp, i) => {
        const x = fila.length === 1 ? (xi + xf) / 2 : xi + (xf - xi) * i / (fila.length - 1);
        const rad = Math.max(num(gp.db) / 20 * s, 3.6);
        const cx = xb + x * s, cy = y0 + y * s;
        g += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rad)}" fill="${gp.tipo === 'cont' ? 'var(--texto)' : 'var(--s2)'}" stroke="var(--superficie)" stroke-width="1"/>`;
        pts.push({ x: cx, y: cy, titulo: `Barra ${arriba ? 'superior' : 'inferior'} ${gp.tipo === 'cont' ? 'continua' : 'de refuerzo'}`, lineas: [`φ ${gp.db} mm`], c: gp.tipo === 'cont' ? 'var(--texto)' : 'var(--s2)' });
      });
    });
  };
  capa(o.sup, true); capa(o.inf, false);
  // cotas
  g += cota(xb, y0 + h * s + 18, xb + b * s, y0 + h * s + 18, `bw = ${b} cm`, { lado: 1 });
  g += cota(x0 - 20, y0, x0 - 20, y0 + h * s, `h = ${h} cm`);
  const d = num(o.d);
  if (ok(d)) {
    const xd = Math.max(xb + b * s, x0 + bTot * s) + (alas ? 46 : 18);
    g += cota(xd, y0, xd, y0 + d * s, `d = ${Number(d.toFixed(1))} cm`, { lado: 1 });
    g += ln(xb, y0 + d * s, xd + 4, y0 + d * s, { c: 'var(--texto-2)', w: 1, dash: '4 3' });
  }
  if (ok(r) && !o.sinEstribo) g += tx(xb + b * s + 4, y0 + h * s - 4, `r = ${r} cm`, { a: 'start', tam: 10.5, c: 'var(--texto-2)' });
  const textos = [o.textoSup, o.textoInf, o.textoExtra].filter(Boolean);
  const yT = y0 + h * s + 50;
  textos.forEach((t, i) => { g += tx(14, yT + i * 17, t, { a: 'start', tam: 12.5, peso: i < 2 ? 600 : 400 }); });
  const id = registrar(consultaPuntos(pts, 18));
  const H = Math.max(Hs, yT + textos.length * 17);
  return `<div class="fig-cuerpo fig-media">${abrir(W, H, 'Sección transversal', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- vista longitudinal de una viga (un vano entre caras de columnas) ----------
// o: { ln (m), h (cm), bc (m, ancho de la columna), sup:{ cont:{n,db}, ref:{n,db,largo (m desde cada cara)} }, inf:{ cont, ref:{n,db,largo (m total, centrado)} },
//      estribos:{ db, zona (m), sConf (cm), sCentro (cm), primero (cm) } | null, cortesTeoricos:{ sup (m desde la cara), inf (m desde la cara) } }
export function vigaLongitudinal(o, sis) {
  const lnv = num(o.ln), hcm = num(o.h);
  if (!(ok(lnv) && lnv > 0 && ok(hcm) && hcm > 0)) return invalido('Falta la luz libre o la altura de la viga.');
  const bc = ok(num(o.bc)) ? num(o.bc) : 0.4;
  const W = 640, ml = 22, mr = 22;
  const sx = (W - ml - mr) / (lnv + 2 * bc);
  const xi = ml + bc * sx, xf = xi + lnv * sx;
  const yt = 62, hp = 64, yb = yt + hp;
  const pts = [];
  let g = '';
  // columnas y viga
  g += `<rect x="${f1(ml)}" y="${yt - 40}" width="${f1(bc * sx)}" height="${hp + 80}" fill="var(--superficie-2)" stroke="var(--texto-2)"/>` + sombreado(ml, yt - 40, bc * sx, hp + 80, 'var(--linea)', 8);
  g += `<rect x="${f1(xf)}" y="${yt - 40}" width="${f1(bc * sx)}" height="${hp + 80}" fill="var(--superficie-2)" stroke="var(--texto-2)"/>` + sombreado(xf, yt - 40, bc * sx, hp + 80, 'var(--linea)', 8);
  g += `<rect x="${f1(xi)}" y="${yt}" width="${f1(xf - xi)}" height="${hp}" fill="var(--superficie)" stroke="var(--texto)" stroke-width="1.5"/>`;
  const ySup = yt + 9, yInf = yb - 9;
  // estribos
  const E = o.estribos;
  if (E && ok(num(E.sConf)) && ok(num(E.sCentro))) {
    const zona = num(E.zona), sc = num(E.sConf) / 100, sm = num(E.sCentro) / 100, p0 = (ok(num(E.primero)) ? num(E.primero) : 5) / 100;
    const xsE = [];
    for (const lado of [0, 1]) {
      for (let x = p0; x <= zona + 1e-9 && x < lnv / 2; x += sc) xsE.push(lado ? lnv - x : x);
    }
    const ultimo = Math.min(zona, lnv / 2);
    for (let x = ultimo + sm; x < lnv - ultimo - sm * 0.5; x += sm) xsE.push(x);
    for (const x of xsE) g += ln(xi + x * sx, ySup - 4, xi + x * sx, yInf + 4, { c: 'var(--s3)', w: 1 });
    if (zona < lnv / 2) {
      g += cota(xi, yb + 22, xi + zona * sx, yb + 22, `${m2(zona)}`, { lado: 1 }) + cota(xf - zona * sx, yb + 22, xf, yb + 22, `${m2(zona)}`, { lado: 1 });
      g += tx(xi + zona * sx / 2, yb + 50, `φ${E.db} @ ${E.sConf} cm`, { tam: 11.5, c: 'var(--s3)', peso: 600 }) + tx(xf - zona * sx / 2, yb + 50, `φ${E.db} @ ${E.sConf} cm`, { tam: 11.5, c: 'var(--s3)', peso: 600 });
      g += tx((xi + xf) / 2, yb + 50, `φ${E.db} @ ${E.sCentro} cm`, { tam: 11.5, c: 'var(--s3)', peso: 600 });
      g += tx(xi + zona * sx / 2, yb + 64, 'zona confinada', { tam: 10.5, c: 'var(--texto-2)' }) + tx(xf - zona * sx / 2, yb + 64, 'zona confinada', { tam: 10.5, c: 'var(--texto-2)' });
    }
    pts.push({ x: xi + Math.min(zona, lnv / 2) * sx / 2, y: (yt + yb) / 2, titulo: 'Zona confinada', lineas: [`Longitud ${m2(zona)} desde la cara`, `Estribos φ${E.db} @ ${E.sConf} cm; el primero a ${E.primero ?? 5} cm`], c: 'var(--s3)' });
    pts.push({ x: (xi + xf) / 2, y: (yt + yb) / 2, titulo: 'Zona central', lineas: [`Estribos φ${E.db} @ ${E.sCentro} cm`], c: 'var(--s3)' });
  }
  // barras superiores
  const S = o.sup || {}, I = o.inf || {};
  const gancho = (x, y, dir, abajo) => ln(x, y, x, y + (abajo ? 18 : -18), { c: 'var(--texto)', w: 2.2 });
  if (S.cont) {
    g += ln(ml + 8, ySup, W - mr - 8, ySup, { c: 'var(--texto)', w: 2.2 }) + gancho(ml + 8, ySup, -1, true) + gancho(W - mr - 8, ySup, 1, true);
    g += tx((xi + xf) / 2, ySup - 14, `${S.cont.n} φ${S.cont.db} continuas`, { tam: 11.5, peso: 600 });
    pts.push({ x: (xi + xf) / 2, y: ySup, titulo: 'Barras superiores continuas', lineas: [`${S.cont.n} φ${S.cont.db} mm en toda la viga`] });
  }
  if (S.ref && num(S.ref.n) > 0 && ok(num(S.ref.largo))) {
    const Lr = Math.min(num(S.ref.largo), lnv / 2);
    for (const lado of [0, 1]) {
      const a = lado ? xf - Lr * sx : ml + 14, b = lado ? W - mr - 14 : xi + Lr * sx;
      g += ln(a, ySup + 6, b, ySup + 6, { c: 'var(--s2)', w: 2.6 });
      g += cota(lado ? xf - Lr * sx : xi, yt - 26, lado ? xf : xi + Lr * sx, yt - 26, `${m2(Lr)}`);
      pts.push({ x: lado ? xf - Lr * sx : xi + Lr * sx, y: ySup + 6, titulo: 'Refuerzo superior (negativo)', lineas: [`${S.ref.n} φ${S.ref.db} mm`, `Se corta a ${m2(Lr)} de la cara`], c: 'var(--s2)' });
    }
    g += tx(xi + Lr * sx + 6, ySup + 18, `${S.ref.n} φ${S.ref.db} ref.`, { a: 'start', tam: 11, c: 'var(--s2)', peso: 600 });
  }
  if (I.cont) {
    g += ln(ml + 8, yInf, W - mr - 8, yInf, { c: 'var(--texto)', w: 2.2 }) + gancho(ml + 8, yInf, -1, false) + gancho(W - mr - 8, yInf, 1, false);
    g += tx(xi + 8, yb + 15, `${I.cont.n} φ${I.cont.db} continuas`, { a: 'start', tam: 11.5, peso: 600 });
    pts.push({ x: xi + 30, y: yInf, titulo: 'Barras inferiores continuas', lineas: [`${I.cont.n} φ${I.cont.db} mm en toda la viga`] });
  }
  if (I.ref && num(I.ref.n) > 0 && ok(num(I.ref.largo))) {
    const Lr = Math.min(num(I.ref.largo), lnv);
    const a = (xi + xf) / 2 - Lr * sx / 2, b = (xi + xf) / 2 + Lr * sx / 2;
    g += ln(a, yInf - 6, b, yInf - 6, { c: 'var(--s2)', w: 2.6 });
    g += tx(b + 4, yInf - 10, `${I.ref.n} φ${I.ref.db} ref.`, { a: 'start', tam: 11, c: 'var(--s2)', peso: 600 });
    g += cota(a, yb + 84, b, yb + 84, `refuerzo inferior: ${m2(Lr)}`);
    pts.push({ x: a, y: yInf - 6, titulo: 'Refuerzo inferior (positivo)', lineas: [`${I.ref.n} φ${I.ref.db} mm`, `Largo total ${m2(Lr)}, centrado`], c: 'var(--s2)' });
  }
  const ct = o.cortesTeoricos || {};
  if (ok(num(ct.sup))) for (const x of [xi + num(ct.sup) * sx, xf - num(ct.sup) * sx]) g += `<path d="M${f1(x)},${yt - 4} l-4,-7 h8 z" fill="var(--texto-2)"/>`;
  if (ok(num(ct.inf))) for (const x of [xi + num(ct.inf) * sx, xf - num(ct.inf) * sx]) g += `<path d="M${f1(x)},${yb + 4} l-4,7 h8 z" fill="var(--texto-2)"/>`;
  g += cota(xi, yb + (o.inf?.ref ? 104 : 84), xf, yb + (o.inf?.ref ? 104 : 84), `ln = ${m2(lnv)}`);
  const H = yb + (o.inf?.ref ? 116 : 96);
  const id = registrar(consultaPuntos(pts, 28));
  const nota = 'Escala vertical ampliada.' + (ok(num(ct.sup)) || ok(num(ct.inf)) ? ' Triángulos: puntos de corte teóricos.' : '');
  return `<div class="fig-cuerpo">${abrir(W, H, 'Vista longitudinal de la viga', id)}${g}${cursorSVG()}</svg></div><p class="fig-nota">${nota}</p>`;
}

// ---------- columna: sección ----------
// o: { b, h (cm), dp (cm al centro de barras), N (barras), db (mm), estDb (mm), modo:'datos'|'resultado', texto }
export function seccionColumna(o, sis) {
  const b = num(o.b), h = num(o.h), dp = num(o.dp ?? 6);
  if (![b, h].every(v => ok(v) && v > 0)) return invalido('Faltan las dimensiones de la columna.');
  const W = 420, Hs = 330, caja = 230;
  const s = caja / Math.max(b, h);
  const x0 = 90 + (caja - h * s) / 2, y0 = 30 + (caja - b * s) / 2; // h horizontal (dirección del momento), b vertical
  const pts = [];
  let g = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(h * s)}" height="${f1(b * s)}" fill="var(--superficie-2)" stroke="var(--texto)" stroke-width="1.6"/>`;
  g += cota(x0, y0 + b * s + 20, x0 + h * s, y0 + b * s + 20, `h = ${h} cm`, { lado: 1 });
  g += cota(x0 - 20, y0, x0 - 20, y0 + b * s, `b = ${b} cm`);
  g += flecha(x0 + h * s / 2 - 40, y0 - 14, x0 + h * s / 2 + 40, y0 - 14, { c: 'var(--texto-2)', w: 1.2 }) + tx(x0 + h * s / 2, y0 - 19, 'dirección del momento', { tam: 10.5, c: 'var(--texto-2)' });
  if (o.modo === 'resultado' && num(o.N) >= 4) {
    const N = Math.round(num(o.N));
    let nh = Math.floor((N + 4) / 4), nb = nh; // barras por cara (en caras de largo h y de largo b)
    const resto = N - (2 * nh + 2 * nb - 4);
    if (resto > 0) nh += resto / 2;
    const db = num(o.db) / 10, rad = Math.max(db / 2 * s, 3);
    const posiciones = [];
    for (let i = 0; i < nh; i++) { const x = dp + (h - 2 * dp) * i / (nh - 1); posiciones.push([x, dp], [x, b - dp]); }
    for (let j = 1; j < nb - 1; j++) { const y = dp + (b - 2 * dp) * j / (nb - 1); posiciones.push([dp, y], [h - dp, y]); }
    // estribo perimetral y ganchos suplementarios en todas las barras intermedias
    const ri = (dp - db / 2 - 0.5) * s;
    g += `<rect x="${f1(x0 + ri)}" y="${f1(y0 + ri)}" width="${f1(h * s - 2 * ri)}" height="${f1(b * s - 2 * ri)}" rx="6" fill="none" stroke="var(--s3)" stroke-width="2.2"/>`;
    g += ln(x0 + ri + 8, y0 + ri + 1, x0 + ri + 20, y0 + ri + 13, { c: 'var(--s3)', w: 2 }) + ln(x0 + ri + 1, y0 + ri + 8, x0 + ri + 13, y0 + ri + 20, { c: 'var(--s3)', w: 2 });
    for (let i = 1; i < nh - 1; i++) { const x = x0 + (dp + (h - 2 * dp) * i / (nh - 1)) * s; g += ln(x, y0 + ri, x, y0 + b * s - ri, { c: 'var(--s3)', w: 1.6, dash: '' }); }
    for (let j = 1; j < nb - 1; j++) { const y = y0 + (dp + (b - 2 * dp) * j / (nb - 1)) * s; g += ln(x0 + ri, y, x0 + h * s - ri, y, { c: 'var(--s3)', w: 1.6 }); }
    for (const [x, y] of posiciones) { g += `<circle cx="${f1(x0 + x * s)}" cy="${f1(y0 + y * s)}" r="${f1(rad)}" fill="var(--texto)" stroke="var(--superficie)" stroke-width="1"/>`; }
    pts.push({ x: x0 + dp * s, y: y0 + dp * s, titulo: 'Barras longitudinales', lineas: [`${N} φ${o.db} mm`, `${nh} por cara de ${h} cm, ${nb} por cara de ${b} cm`] });
    pts.push({ x: x0 + ri, y: y0 + b * s / 2, titulo: 'Estribo y ganchos suplementarios', lineas: [`φ${o.estDb || 10} mm`, 'Un gancho en cada barra intermedia (soporte lateral de todas las barras)'], c: 'var(--s3)' });
  } else {
    g += `<rect x="${f1(x0 + dp * s)}" y="${f1(y0 + dp * s)}" width="${f1((h - 2 * dp) * s)}" height="${f1((b - 2 * dp) * s)}" fill="none" stroke="var(--texto-2)" stroke-dasharray="5 4"/>`;
    g += tx(x0 + h * s / 2, y0 + b * s / 2 + 4, 'acero por calcular', { tam: 11.5, c: 'var(--texto-2)' });
  }
  g += tx(x0 + h * s + 8, y0 + dp * s + 4, `d' = ${dp} cm`, { a: 'start', tam: 10.5, c: 'var(--texto-2)' });
  const textos = [o.texto, o.texto2].filter(Boolean);
  textos.forEach((t, i) => { g += tx(14, Hs - 10 - (textos.length - 1 - i) * 16, t, { a: 'start', tam: 12, peso: 600 }); });
  const id = registrar(consultaPuntos(pts, 22));
  return `<div class="fig-cuerpo fig-media">${abrir(W, Hs, 'Sección de la columna', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- columna: elevación ----------
// datos: { Hn (m), h (cm), estados:[{ nombre, P, Ms, Mi }] }   resultado: { Hn, h, lo (cm), so (cm), s (cm), estDb }
export function elevacionColumna(o, sis) {
  const Hn = num(o.Hn), h = num(o.h);
  if (!(ok(Hn) && Hn > 0)) return invalido('Falta la altura libre de la columna.');
  const W = 640, Hs = o.modo === 'resultado' ? 340 : 330;
  const y0 = 40, y1 = Hs - 50, sy = (y1 - y0) / Hn;
  const xc = o.modo === 'resultado' ? 200 : 170, wc = 46;
  const pts = [];
  let g = '';
  // losas/vigas arriba y abajo
  g += `<rect x="${xc - 110}" y="${y0 - 24}" width="${220 + wc}" height="24" fill="var(--superficie-2)" stroke="var(--texto-2)"/>` + `<rect x="${xc - 110}" y="${y1}" width="${220 + wc}" height="24" fill="var(--superficie-2)" stroke="var(--texto-2)"/>`;
  g += `<rect x="${xc}" y="${y0}" width="${wc}" height="${f1(y1 - y0)}" fill="var(--superficie)" stroke="var(--texto)" stroke-width="1.6"/>`;
  g += cota(xc - 24, y0, xc - 24, y1, `Hn = ${m2(Hn)}`);
  if (o.modo === 'resultado') {
    const lo = num(o.lo) / 100, so = num(o.so) / 100, s = num(o.s) / 100;
    g += ln(xc + 8, y0 - 20, xc + 8, y1 + 20, { c: 'var(--texto)', w: 2 }) + ln(xc + wc - 8, y0 - 20, xc + wc - 8, y1 + 20, { c: 'var(--texto)', w: 2 });
    const ys = [];
    if (ok(lo) && ok(so) && ok(s) && so > 0 && s > 0) {
      const p0 = Math.min(0.05, so / 2);
      for (let x = p0; x <= lo + 1e-9 && x < Hn / 2; x += so) { ys.push(x); ys.push(Hn - x); }
      for (let x = lo + s; x < Hn - lo - s * 0.5; x += s) ys.push(x);
      for (const y of ys) g += ln(xc + 4, y0 + y * sy, xc + wc - 4, y0 + y * sy, { c: 'var(--s3)', w: 1.3 });
      g += cota(xc + wc + 22, y0, xc + wc + 22, y0 + Math.min(lo, Hn / 2) * sy, `lo = ${Number((lo * 100).toFixed(0))} cm`, { lado: 1 });
      g += cota(xc + wc + 22, y1 - Math.min(lo, Hn / 2) * sy, xc + wc + 22, y1, `lo = ${Number((lo * 100).toFixed(0))} cm`, { lado: 1 });
      g += tx(xc + wc + 46, y0 + Math.min(lo, Hn / 2) * sy / 2 + 4, `estribos @ ${Number((so * 100).toFixed(1))} cm`, { a: 'start', tam: 11.5, c: 'var(--s3)', peso: 600 });
      g += tx(xc + wc + 46, y1 - Math.min(lo, Hn / 2) * sy / 2 + 4, `estribos @ ${Number((so * 100).toFixed(1))} cm`, { a: 'start', tam: 11.5, c: 'var(--s3)', peso: 600 });
      g += tx(xc + wc + 46, (y0 + y1) / 2 + 4, `estribos @ ${Number((s * 100).toFixed(1))} cm`, { a: 'start', tam: 11.5, c: 'var(--s3)', peso: 600 });
      pts.push({ x: xc + wc / 2, y: y0 + 10, titulo: 'Zona confinada superior', lineas: [`lo = ${Number((lo * 100).toFixed(0))} cm`, `Separación so = ${Number((so * 100).toFixed(1))} cm`], c: 'var(--s3)' });
      pts.push({ x: xc + wc / 2, y: (y0 + y1) / 2, titulo: 'Zona central', lineas: [`Separación s = ${Number((s * 100).toFixed(1))} cm`], c: 'var(--s3)' });
      pts.push({ x: xc + wc / 2, y: y1 - 10, titulo: 'Zona confinada inferior', lineas: [`lo = ${Number((lo * 100).toFixed(0))} cm`, `Separación so = ${Number((so * 100).toFixed(1))} cm`], c: 'var(--s3)' });
    }
  } else {
    // cargas por estado: P arriba y momentos en los extremos
    g += flecha(xc + wc / 2, y0 - 70, xc + wc / 2, y0 - 26, { c: 'var(--s2)', w: 2.2, cab: 9 }) + tx(xc + wc / 2 + 8, y0 - 56, 'P', { a: 'start', tam: 13, peso: 700, c: 'var(--s2)' });
    const arco = (y, arriba) => `<path d="M${xc + wc + 14},${y - 16} A 20 20 0 0 1 ${xc + wc + 14},${y + 16}" fill="none" stroke="var(--s1)" stroke-width="2"/>` + `<path d="M${xc + wc + 14},${y + 16} l-3,-8 l8,3 z" fill="var(--s1)"/>` + tx(xc + wc + 40, y + 4, arriba ? 'Ms' : 'Mi', { a: 'start', tam: 13, peso: 700, c: 'var(--s1)' });
    g += arco(y0 + 22, true) + arco(y1 - 22, false);
    const est = (o.estados || []).filter(x => x);
    let yy = y0 + 6;
    const xt = xc + wc + 96;
    g += tx(xt, yy, 'Estado', { a: 'start', tam: 11.5, peso: 600 }) + tx(xt + 120, yy, `P (${uni('T', sis)})`, { a: 'end', tam: 11.5, peso: 600 }) + tx(xt + 210, yy, `Ms (${uni('T·m', sis)})`, { a: 'end', tam: 11.5, peso: 600 }) + tx(xt + 300, yy, `Mi (${uni('T·m', sis)})`, { a: 'end', tam: 11.5, peso: 600 });
    for (const s of est) {
      yy += 19;
      const v = (x, u) => ok(num(x)) ? Number(conv(num(x), u, sis)).toFixed(2) : '?';
      g += tx(xt, yy, s.nombre, { a: 'start', tam: 12 }) + tx(xt + 120, yy, v(s.P, 'T'), { a: 'end', tam: 12, c: ok(num(s.P)) ? 'var(--texto)' : 'var(--error)' }) + tx(xt + 210, yy, v(s.Ms, 'T·m'), { a: 'end', tam: 12, c: ok(num(s.Ms)) ? 'var(--texto)' : 'var(--error)' }) + tx(xt + 300, yy, v(s.Mi, 'T·m'), { a: 'end', tam: 12, c: ok(num(s.Mi)) ? 'var(--texto)' : 'var(--error)' });
    }
    if (est.length) g += tx(xt, yy + 22, 'P negativo = compresión (convención de clase).', { a: 'start', tam: 10.5, c: 'var(--texto-2)' });
    if (ok(h)) g += tx(xc + wc / 2, y1 + 40, `columna de h = ${h} cm`, { tam: 11, c: 'var(--texto-2)' });
  }
  const id = registrar(consultaPuntos(pts, 30));
  return `<div class="fig-cuerpo">${abrir(W, Hs, 'Elevación de la columna', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- pórtico plano ----------
// o: { vanos:[m], alturas:[m], fuerzas:[F por piso], qD, qL, patronL:[vanos cargados], resaltar:{ tipo:'viga'|'columna', piso, vano|eje },
//      momentos:{ columnas:[[M por eje] por entrepiso], vigas:[[M eje izq por vano] por nivel] } (resultado del portal), cortantes:{ ext:[], int:[] } }
export function portico(o, sis) {
  const vanos = (o.vanos || []).map(num), alturas = (o.alturas || []).map(num);
  if (!vanos.length || !alturas.length || vanos.some(x => !(x > 0)) || alturas.some(x => !(x > 0))) return invalido('Revise las luces y las alturas del pórtico.');
  const nv = vanos.length, np = alturas.length;
  const Lt = vanos.reduce((a, b) => a + b, 0), Ht = alturas.reduce((a, b) => a + b, 0);
  const W = 640, ml = o.fuerzas ? 96 : 50, mr = 60, mt = 34, mb = 46;
  const disp = Math.min((W - ml - mr) / Lt, (Math.min(520, 70 * np + 90) - mt - mb) / Ht);
  const H = mt + mb + Ht * disp;
  const xs = [ml]; vanos.forEach(L => xs.push(xs[xs.length - 1] + L * disp));
  const ys = [H - mb]; alturas.forEach(a => ys.push(ys[ys.length - 1] - a * disp));
  const pts = [];
  let g = '';
  // apoyos
  xs.forEach(x => { g += ln(x - 12, ys[0], x + 12, ys[0], { c: 'var(--texto-2)', w: 2 }) + sombreado(x - 12, ys[0], 24, 6, 'var(--texto-2)', 5); });
  // elementos
  const res = o.resaltar || {};
  for (let p = 0; p < np; p++) for (let j = 0; j <= nv; j++) {
    const r = res.tipo === 'columna' && res.piso === p + 1 && res.eje === j + 1;
    g += ln(xs[j], ys[p], xs[j], ys[p + 1], { c: r ? 'var(--s2)' : 'var(--texto)', w: r ? 4 : 2.4 });
  }
  for (let p = 1; p <= np; p++) for (let j = 0; j < nv; j++) {
    const r = res.tipo === 'viga' && res.piso === p && res.vano === j + 1;
    g += ln(xs[j], ys[p], xs[j + 1], ys[p], { c: r ? 'var(--s2)' : 'var(--texto)', w: r ? 4 : 2.4 });
  }
  // cargas de gravedad (patrón)
  if (ok(num(o.qD)) || ok(num(o.qL))) {
    for (let p = 1; p <= np; p++) for (let j = 0; j < nv; j++) {
      const conL = !o.patronL || o.patronL.includes(j + 1);
      const y = ys[p];
      const n = Math.max(3, Math.round((xs[j + 1] - xs[j]) / 18));
      for (let k = 1; k < n; k++) { const x = xs[j] + (xs[j + 1] - xs[j]) * k / n; g += flecha(x, y - 14, x, y - 2, { c: conL ? 'var(--s1)' : 'var(--texto-2)', w: 1, cab: 4 }); }
      g += ln(xs[j] + 3, y - 14, xs[j + 1] - 3, y - 14, { c: conL ? 'var(--s1)' : 'var(--texto-2)', w: 1 });
    }
    const txt = [ok(num(o.qD)) ? `qD = ${val(num(o.qD), 'T/m', sis)}` : '', ok(num(o.qL)) ? `qL = ${val(num(o.qL), 'T/m', sis)}` : ''].filter(Boolean).join(' · ');
    g += tx(xs[0], 14, `${txt} en todas las vigas${o.patronL ? ' (L se alterna)' : ''}`, { a: 'start', tam: 11.5 });
  }
  // fuerzas laterales
  (o.fuerzas || []).forEach((F, i) => {
    if (i >= np) return;
    const y = ys[i + 1], v = num(F);
    g += flecha(xs[0] - 58, y, xs[0] - 4, y, { c: ok(v) ? 'var(--s2)' : 'var(--error)', w: 2.2, cab: 8 });
    g += tx(xs[0] - 60, y - 6, ok(v) ? val(v, 'T', sis, 2) : '?', { a: 'start', tam: 11.5, peso: 600, c: ok(v) ? 'var(--texto)' : 'var(--error)' });
    pts.push({ x: xs[0] - 30, y, titulo: `Fuerza del piso ${i + 1}`, lineas: [ok(v) ? val(v, 'T', sis, 3) : 'Dato no válido'], c: 'var(--s2)' });
  });
  // momentos (resultado del portal): diagramas lineales sobre cada elemento
  const M = o.momentos;
  if (M) {
    const todos = [...(M.columnas || []).flat(), ...(M.vigas || []).flat()].map(Math.abs).filter(ok);
    const Mmax = Math.max(...todos, 1e-9);
    const k = Math.min(alturas.reduce((a, b) => Math.min(a, b)), ...vanos) * disp * 0.32 / Mmax;
    for (let p = 0; p < np; p++) for (let j = 0; j <= nv; j++) {
      const m = M.columnas?.[p]?.[j];
      if (!ok(m)) continue;
      const x = xs[j], ya = ys[p], yb = ys[p + 1];
      g += `<polygon points="${f1(x)},${f1(ya)} ${f1(x + m * k)},${f1(ya)} ${f1(x - m * k)},${f1(yb)} ${f1(x)},${f1(yb)}" fill="var(--s1)" opacity="0.22" stroke="var(--s1)" stroke-width="1"/>`;
      pts.push({ x: x + m * k, y: ya, titulo: `Columna eje ${j + 1}, entrepiso ${p + 1}`, lineas: [`M en los extremos = ±${val(m, 'T·m', sis)}`, o.cortantes ? `V = ${val(o.cortantes[p]?.[j], 'T', sis)}` : ''].filter(Boolean), c: 'var(--s1)' });
      if (p === 0 || nv < 5) g += tx(x + Math.abs(m) * k + 3, ya - 4, Math.abs(conv(m, 'T·m', sis)).toFixed(2), { a: 'start', tam: 10, c: 'var(--texto-2)' });
    }
    for (let p = 1; p <= np; p++) for (let j = 0; j < nv; j++) {
      const m = M.vigas?.[p - 1]?.[j];
      if (!ok(m)) continue;
      const y = ys[p], xa = xs[j], xb = xs[j + 1];
      g += `<polygon points="${f1(xa)},${f1(y)} ${f1(xa)},${f1(y - m * k)} ${f1(xb)},${f1(y + m * k)} ${f1(xb)},${f1(y)}" fill="var(--s2)" opacity="0.22" stroke="var(--s2)" stroke-width="1"/>`;
      g += `<circle cx="${f1((xa + xb) / 2)}" cy="${f1(y)}" r="3" fill="var(--superficie)" stroke="var(--s2)" stroke-width="1.5"/>`;
      pts.push({ x: xa + 6, y: y - m * k, titulo: `Viga del nivel ${p}, vano ${j + 1}`, lineas: [`M en el eje = ±${val(m, 'T·m', sis)}`, 'M = 0 a media luz (punto de inflexión)'], c: 'var(--s2)' });
    }
  }
  // cotas
  vanos.forEach((L, j) => { g += cota(xs[j], H - 16, xs[j + 1], H - 16, m2(L), { lado: -1 }); });
  alturas.forEach((a, p) => { g += cota(xs[nv] + 22, ys[p], xs[nv] + 22, ys[p + 1], m2(a), { lado: 1 }); g += tx(xs[nv] + 46, ys[p + 1] + 4, `N${p + 1}`, { a: 'start', tam: 10.5, c: 'var(--texto-2)' }); });
  const id = registrar(consultaPuntos(pts, 26));
  return `<div class="fig-cuerpo">${abrir(W, H, 'Pórtico', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- edificio en elevación: pesos, fuerzas por piso, cortante de piso, derivas ----------
// o: { alturas:[m], pesos:[T], fuerzas:[T], cortantes:[T], derivas:[], limite, desplaz:[cm], etiquetaPeso }
export function elevacionEdificio(o, sis) {
  const alt = (o.alturas || []).map(num);
  if (!alt.length || alt.some(x => !(x > 0))) return invalido('Revise las alturas de los entrepisos.');
  const N = alt.length, Ht = alt.reduce((a, b) => a + b, 0);
  const W = 640, mt = 26, mb = 40;
  const H = Math.min(560, Math.max(260, 46 * N + 80));
  const sy = (H - mt - mb) / Ht;
  const ys = [H - mb]; alt.forEach(a => ys.push(ys[ys.length - 1] - a * sy));
  const x0 = 176, x1 = 280;
  const pts = [];
  let g = ln(x0 - 30, ys[0], x1 + 30, ys[0], { c: 'var(--texto-2)', w: 2 }) + sombreado(x0 - 30, ys[0], x1 - x0 + 60, 7, 'var(--texto-2)', 6);
  for (let i = 0; i < N; i++) {
    g += ln(x0, ys[i], x0, ys[i + 1], { c: 'var(--texto)', w: 2.2 }) + ln(x1, ys[i], x1, ys[i + 1], { c: 'var(--texto)', w: 2.2 }) + ln(x0, ys[i + 1], x1, ys[i + 1], { c: 'var(--texto)', w: 2.6 });
    g += cota(x0 - 22, ys[i], x0 - 22, ys[i + 1], `${alt[i]}`, {}) ;
    g += tx(x1 - 4, ys[i + 1] + 14, `Piso ${i + 1}`, { a: 'end', tam: 10.5, c: 'var(--texto-2)' });
    const w = num(o.pesos?.[i]);
    if (ok(w)) { g += tx((x0 + x1) / 2, ys[i + 1] - 5, `W${i + 1} = ${val(w, 'T', sis, 1)}`, { tam: 11.5, peso: 600 }); pts.push({ x: (x0 + x1) / 2, y: ys[i + 1], titulo: `Piso ${i + 1}`, lineas: [`Peso W = ${val(w, 'T', sis, 2)}`, `Altura del entrepiso ${m2(alt[i])}`] }); }
  }
  g += tx(x0 - 40, mt - 8, 'h (m)', { tam: 10.5, c: 'var(--texto-2)' });
  // fuerzas Fx como flechas (a la izquierda) y cortante de piso (diagrama a la derecha)
  const F = (o.fuerzas || []).map(num);
  if (F.length && F.every(ok)) {
    const Fm = Math.max(...F.map(Math.abs), 1e-9);
    F.forEach((f, i) => {
      if (i >= N) return;
      const L = 14 + 56 * Math.abs(f) / Fm, y = ys[i + 1];
      g += flecha(x0 - 40 - L, y, x0 - 2, y, { c: 'var(--s2)', w: 2.2, cab: 8 });
      g += tx(x0 - 44 - L, y + 4, val(f, 'T', sis, 1), { a: 'end', tam: 11, peso: 600 });
      pts.push({ x: x0 - 20 - L / 2, y, titulo: `Fuerza sísmica del piso ${i + 1}`, lineas: [`Fx = ${val(f, 'T', sis, 2)}`], c: 'var(--s2)' });
    });
  }
  const V = (o.cortantes || []).map(num);
  if (V.length && V.every(ok)) {
    const xv = 340, ancho = 120, Vm = Math.max(...V, 1e-9);
    g += tx(xv, mt - 8, `Cortante de piso (${uni('T', sis)})`, { a: 'start', tam: 11.5, peso: 600 });
    g += ln(xv, ys[0], xv, ys[N], { c: 'var(--eje)' });
    let d = `M${xv},${f1(ys[N])}`;
    for (let i = N - 1; i >= 0; i--) { const x = xv + ancho * V[i] / Vm; d += ` L${f1(x)},${f1(ys[i + 1])} L${f1(x)},${f1(ys[i])}`; }
    d += ` L${xv},${f1(ys[0])} z`;
    g += `<path d="${d}" fill="var(--s1)" opacity="0.18" stroke="var(--s1)" stroke-width="2"/>`;
    V.forEach((v, i) => { const x = xv + ancho * v / Vm; g += tx(x + 4, (ys[i] + ys[i + 1]) / 2 + 4, Number(conv(v, 'T', sis)).toFixed(1), { a: 'start', tam: 10.5 }); pts.push({ x, y: (ys[i] + ys[i + 1]) / 2, titulo: `Entrepiso ${i + 1}`, lineas: [`V = ${val(v, 'T', sis, 2)}`], c: 'var(--s1)' }); });
  }
  const D = (o.derivas || []).map(num);
  if (D.length && D.every(ok)) {
    const xd = V.length ? 505 : 350, ancho = V.length ? 80 : 110, lim = num(o.limite);
    const Dm = Math.max(...D, ok(lim) ? lim : 0, 1e-9) * 1.1;
    g += tx(xd, mt - 8, 'Deriva por piso', { a: 'start', tam: 11.5, peso: 600 });
    g += ln(xd, ys[0], xd, ys[N], { c: 'var(--eje)' });
    D.forEach((dv, i) => {
      const w = ancho * dv / Dm, y = (ys[i] + ys[i + 1]) / 2, mal = ok(lim) && dv > lim;
      g += `<rect x="${xd}" y="${f1(y - 7)}" width="${f1(Math.max(w, 1))}" height="14" rx="3" fill="${mal ? 'var(--error)' : 'var(--s3)'}"/>`;
      g += tx(xd + w + 4, y + 4, dv.toFixed(4), { a: 'start', tam: 10.5, c: mal ? 'var(--error)' : 'var(--texto)' });
      pts.push({ x: xd + w, y, titulo: `Deriva del entrepiso ${i + 1}`, lineas: [`θ = ${dv.toFixed(4)}`, ok(lim) ? `Límite = ${lim} → ${mal ? 'NO cumple' : 'cumple'}` : ''].filter(Boolean), c: mal ? 'var(--error)' : 'var(--s3)' });
    });
    if (ok(lim)) { const x = xd + ancho * lim / Dm; g += ln(x, ys[N] - 6, x, ys[0], { c: 'var(--error)', w: 1.5, dash: '5 4' }) + tx(x, ys[0] + 14, `límite ${lim}`, { tam: 10.5, c: 'var(--error)' }); }
  }
  const dsp = (o.desplaz || []).map(num);
  if (dsp.length && dsp.every(ok) && !V.length && !D.length) {
    const dm = Math.max(...dsp, 1e-9), k = 60 / dm;
    let d = `M${x1},${f1(ys[0])}`;
    dsp.forEach((v, i) => { d += ` L${f1(x1 + v * k)},${f1(ys[i + 1])}`; });
    g += `<path d="${d}" fill="none" stroke="var(--s1)" stroke-width="2.2" stroke-dasharray="6 4"/>`;
    dsp.forEach((v, i) => { g += `<circle cx="${f1(x1 + v * k)}" cy="${f1(ys[i + 1])}" r="3.5" fill="var(--s1)"/>` + tx(x1 + v * k + 8, ys[i + 1] + 4, `δ${i + 1} = ${v} cm`, { a: 'start', tam: 11 }); pts.push({ x: x1 + v * k, y: ys[i + 1], titulo: `Piso ${i + 1}`, lineas: [`δxe = ${v} cm`], c: 'var(--s1)' }); });
    g += tx(x1 + 70, ys[N] - 14, 'deformada elástica (escala ampliada)', { a: 'start', tam: 10.5, c: 'var(--texto-2)' });
  }
  const id = registrar(consultaPuntos(pts, 26));
  return `<div class="fig-cuerpo">${abrir(W, H, 'Elevación del edificio', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- planta: ejes, luces, columnas, vigas, área tributaria ----------
// o: { lx:[m], ly:[m], tributaria:{ x0, x1, y0, y1 } (m), resaltarEje:{ dir:'x', indice }, franjaY:{ y0, y1, texto }, columna:{ i, j }, nervios:'x'|'y'|'ambas',
//      bordesDiscontinuos:['izq','der','sup','inf'], franjas:true, textos:[{ x, y, t }], etiquetasMomento:[{ x, y, t }] }
export function planta(o, sis) {
  const lx = (o.lx || []).map(num), ly = (o.ly || []).map(num);
  if (!lx.length || !ly.length || lx.some(x => !(x > 0)) || ly.some(x => !(x > 0))) return invalido('Revise las luces de la planta.');
  const Lx = lx.reduce((a, b) => a + b, 0), Ly = ly.reduce((a, b) => a + b, 0);
  const W = 640, ml = 46, mr = 54, mt = o.nervios === 'x' ? 56 : 34, mb = (o.bordesDiscontinuos || []).length ? 58 : 46;
  const s = Math.min((W - ml - mr) / Lx, 360 / Ly);
  const H = mt + mb + Ly * s;
  const X = (x) => ml + x * s, Y = (y) => H - mb - y * s;
  const xs = [0]; lx.forEach(v => xs.push(xs[xs.length - 1] + v));
  const ys = [0]; ly.forEach(v => ys.push(ys[ys.length - 1] + v));
  const pts = [];
  let g = '';
  // área tributaria / franja
  const T = o.tributaria;
  if (T) {
    g += `<rect x="${f1(X(T.x0))}" y="${f1(Y(T.y1))}" width="${f1((T.x1 - T.x0) * s)}" height="${f1((T.y1 - T.y0) * s)}" fill="var(--s4)" opacity="0.25" stroke="var(--s4)" stroke-dasharray="5 3"/>`;
    pts.push({ x: X((T.x0 + T.x1) / 2), y: Y((T.y0 + T.y1) / 2), titulo: T.titulo || 'Área tributaria', lineas: [`${((T.x1 - T.x0)).toFixed(2)} × ${((T.y1 - T.y0)).toFixed(2)} m = ${((T.x1 - T.x0) * (T.y1 - T.y0)).toFixed(2)} m²`, ...(T.lineas || [])], c: 'var(--s4)' });
    if (T.texto) g += tx(X((T.x0 + T.x1) / 2), Y((T.y0 + T.y1) / 2) + 26, T.texto, { tam: 11.5, peso: 600 });
  }
  // polígonos (p. ej. áreas tributarias a 45°): { pts:[[x,y],...] (m), c, texto, titulo, lineas }
  for (const P of o.poligonos || []) {
    const c = P.c || 'var(--s4)';
    g += `<polygon points="${P.pts.map(([x, y]) => `${f1(X(x))},${f1(Y(y))}`).join(' ')}" fill="${c}" opacity="${P.op ?? 0.22}" stroke="${c}" stroke-dasharray="5 3"/>`;
    const cx = P.pts.reduce((a, p) => a + p[0], 0) / P.pts.length, cy = P.pts.reduce((a, p) => a + p[1], 0) / P.pts.length;
    if (P.texto) g += tx(X(cx), Y(cy) + 4, P.texto, { tam: 11, peso: 600 });
    if (P.titulo) pts.push({ x: X(cx), y: Y(cy), titulo: P.titulo, lineas: P.lineas || [], c });
  }
  // franjas de una losa en dos direcciones (franja de columna = cuarto de la luz corta a cada lado)
  if (o.franjas && lx.length === 1 && ly.length === 1) {
    const S = Math.min(Lx, Ly), q = S / 4;
    g += `<rect x="${f1(X(0))}" y="${f1(Y(Ly))}" width="${f1(Lx * s)}" height="${f1(q * s)}" fill="var(--s1)" opacity="0.10"/><rect x="${f1(X(0))}" y="${f1(Y(q))}" width="${f1(Lx * s)}" height="${f1(q * s)}" fill="var(--s1)" opacity="0.10"/>`;
    g += `<rect x="${f1(X(0))}" y="${f1(Y(Ly))}" width="${f1(q * s)}" height="${f1(Ly * s)}" fill="var(--s2)" opacity="0.08"/><rect x="${f1(X(Lx - q))}" y="${f1(Y(Ly))}" width="${f1(q * s)}" height="${f1(Ly * s)}" fill="var(--s2)" opacity="0.08"/>`;
    g += ln(X(0), Y(q), X(Lx), Y(q), { c: 'var(--texto-2)', w: 0.8, dash: '3 3' }) + ln(X(0), Y(Ly - q), X(Lx), Y(Ly - q), { c: 'var(--texto-2)', w: 0.8, dash: '3 3' });
    g += ln(X(q), Y(0), X(q), Y(Ly), { c: 'var(--texto-2)', w: 0.8, dash: '3 3' }) + ln(X(Lx - q), Y(0), X(Lx - q), Y(Ly), { c: 'var(--texto-2)', w: 0.8, dash: '3 3' });
    g += tx(X(Lx) - 4, Y(Ly - q / 2) + 4, 'franja de columna', { a: 'end', tam: 10.5, c: 'var(--texto-2)' }) + tx(X(Lx) - 4, Y(Ly / 2) - 18, 'franja central', { a: 'end', tam: 10.5, c: 'var(--texto-2)' });
    pts.push({ x: X(Lx / 2), y: Y(Ly - q / 2), titulo: 'Franja de columna', lineas: [`Ancho = S/4 = ${q.toFixed(2)} m a cada lado del eje`, 'Momento = 2/3 del de la franja central (Método 2)'] });
    pts.push({ x: X(Lx / 2), y: Y(Ly / 2), titulo: 'Franja central', lineas: [`Ancho = S/2 = ${(2 * q).toFixed(2)} m`] });
  }
  // nervios
  const dibNervios = (dir) => {
    const paso = 0.5;
    if (dir === 'x') for (let y = paso; y < Ly - 1e-9; y += paso) g += ln(X(0), Y(y), X(Lx), Y(y), { c: 'var(--s3)', w: 0.8, op: 0.55 });
    else for (let x = paso; x < Lx - 1e-9; x += paso) g += ln(X(x), Y(0), X(x), Y(Ly), { c: 'var(--s3)', w: 0.8, op: 0.55 });
  };
  if (o.nervios === 'x' || o.nervios === 'ambas') dibNervios('x');
  if (o.nervios === 'y' || o.nervios === 'ambas') dibNervios('y');
  if (o.nervios === 'x') g += flecha(X(Lx / 2) - 40, Y(Ly) - 36, X(Lx / 2) + 40, Y(Ly) - 36, { c: 'var(--s3)', w: 1.6 }) + flecha(X(Lx / 2) + 40, Y(Ly) - 36, X(Lx / 2) - 40, Y(Ly) - 36, { c: 'var(--s3)', w: 1.6 }) + tx(X(Lx / 2) + 48, Y(Ly) - 32, 'dirección de los nervios', { a: 'start', tam: 10.5, c: 'var(--s3)' });
  // vigas (ejes) y columnas
  const disc = o.bordesDiscontinuos || [];
  xs.forEach((x, i) => {
    const borde = (i === 0 && disc.includes('izq')) || (i === xs.length - 1 && disc.includes('der'));
    g += ln(X(x), Y(0), X(x), Y(Ly), { c: borde ? 'var(--texto-2)' : 'var(--texto)', w: borde ? 2 : 3.2, dash: borde ? '7 4' : '' });
  });
  ys.forEach((y, j) => {
    const borde = (j === 0 && disc.includes('inf')) || (j === ys.length - 1 && disc.includes('sup'));
    g += ln(X(0), Y(y), X(Lx), Y(y), { c: borde ? 'var(--texto-2)' : 'var(--texto)', w: borde ? 2 : 3.2, dash: borde ? '7 4' : '' });
  });
  const R = o.resaltarEje;
  if (R && R.dir === 'x' && ys[R.indice] !== undefined) g += ln(X(0), Y(ys[R.indice]), X(Lx), Y(ys[R.indice]), { c: 'var(--s2)', w: 4.5 });
  xs.forEach((x, i) => ys.forEach((y, j) => {
    const c = o.columna && o.columna.i === i && o.columna.j === j;
    g += `<rect x="${f1(X(x) - 6)}" y="${f1(Y(y) - 6)}" width="12" height="12" fill="${c ? 'var(--s2)' : 'var(--texto)'}"/>`;
  }));
  if (disc.length) g += tx(X(Lx) + 6, H - 3, '- - - borde discontinuo', { a: 'end', tam: 10.5, c: 'var(--texto-2)' });
  // ejes y cotas
  xs.forEach((x, i) => { g += `<circle cx="${f1(X(x))}" cy="${f1(Y(Ly) - 18)}" r="8" fill="var(--superficie)" stroke="var(--texto-2)"/>` + tx(X(x), Y(Ly) - 14, String(i + 1), { tam: 10, halo: false }); });
  ys.forEach((y, j) => { g += `<circle cx="${f1(X(0) - 22)}" cy="${f1(Y(y))}" r="8" fill="var(--superficie)" stroke="var(--texto-2)"/>` + tx(X(0) - 22, Y(y) + 4, String.fromCharCode(65 + j), { tam: 10, halo: false }); });
  lx.forEach((L, i) => { g += cota(X(xs[i]), H - 18, X(xs[i + 1]), H - 18, m2(L)); });
  if (!o.sinCotaY) ly.forEach((L, j) => { g += cota(X(Lx) + 24, Y(ys[j]), X(Lx) + 24, Y(ys[j + 1]), m2(L), { lado: 1 }); });
  for (const t of o.textos || []) g += tx(X(t.x), Y(t.y), t.t, { tam: t.tam || 11.5, peso: t.peso || 600, c: t.c || 'var(--texto)' });
  for (const t of o.puntos || []) pts.push({ ...t, x: X(t.x), y: Y(t.y) });
  const id = registrar(consultaPuntos(pts, 30));
  return `<div class="fig-cuerpo">${abrir(W, H, 'Planta', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- sección de losa nervada (loseta, nervios, bloques) ----------
// o: { h, ts, bw, s (cm), rec (cm, borde inferior al centro del acero), inf:'texto', sup:'texto', textos:[...], dos:true }
export function seccionNervada(o, sis) {
  const h = num(o.h), ts = num(o.ts), bw = num(o.bw), s = num(o.s);
  if (![h, ts, bw, s].every(v => ok(v) && v > 0)) return invalido('Falta una dimensión de la losa (h, ts, bw o s).');
  if (bw >= s) return invalido('El nervio es más ancho que la separación entre nervios.');
  if (h <= ts) return invalido('La altura total debe ser mayor que la loseta.');
  const W = 640, ml = 70, mr = 70, mt = 40;
  const ancho = 2 * s + bw;
  const k = Math.min((W - ml - mr) / ancho, 190 / h);
  const x0 = (W - ancho * k) / 2, yTop = mt, yBot = mt + h * k;
  const X = (x) => x0 + x * k, Y = (y) => yTop + y * k;
  const nTx = (o.textos || []).length + (o.inf ? 1 : 0) + (o.sup ? 1 : 0);
  const H = yBot + 70 + nTx * 18;
  const pts = [];
  let g = '';
  // bloques
  for (let i = 0; i < 2; i++) {
    const xa = X(i * s + bw), wb = (s - bw) * k;
    g += `<rect x="${f1(xa)}" y="${f1(Y(ts))}" width="${f1(wb)}" height="${f1((h - ts) * k)}" fill="var(--superficie-2)" stroke="var(--texto-2)" stroke-dasharray="4 3"/>`;
    g += tx(xa + wb / 2, Y(ts + (h - ts) / 2) + 4, 'bloque', { tam: 11, c: 'var(--texto-2)' });
  }
  // hormigón: loseta + nervios
  let d = `M${f1(X(0))},${f1(Y(0))} H${f1(X(ancho))} V${f1(Y(ts))}`;
  for (let i = 2; i >= 0; i--) { const xa = i * s; d += ` H${f1(X(xa + bw))} V${f1(Y(h))} H${f1(X(xa))} V${f1(Y(ts))}`; }
  d += ` H${f1(X(0))} Z`;
  g += `<path d="${d}" fill="var(--s1)" fill-opacity="0.16" stroke="var(--texto)" stroke-width="1.6"/>`;
  // acero
  const rec = num(o.rec);
  for (let i = 0; i < 3; i++) {
    const cx = X(i * s + bw / 2);
    if (o.inf && ok(rec)) g += `<circle cx="${f1(cx)}" cy="${f1(Y(h - rec))}" r="4" fill="var(--s2)" stroke="var(--superficie)"/>`;
    if (o.sup && ok(rec)) g += `<circle cx="${f1(cx)}" cy="${f1(Y(Math.min(rec, ts / 2)))}" r="4" fill="var(--s3)" stroke="var(--superficie)"/>`;
  }
  // cotas
  const cm = (v) => `${Number(v.toFixed(1))} cm`;
  g += cota(X(0) - 26, Y(0), X(0) - 26, Y(h), `h = ${cm(h)}`);
  g += cota(X(ancho) + 22, Y(0), X(ancho) + 22, Y(ts), `ts = ${cm(ts)}`, { lado: 1 });
  g += cota(X(bw / 2), Y(0) - 16, X(s + bw / 2), Y(0) - 16, `s = ${cm(s)}`);
  g += cota(X(0), Y(h) + 18, X(bw), Y(h) + 18, `bw = ${cm(bw)}`, { lado: 1 });
  g += cota(X(bw), Y(h) + 18, X(s), Y(h) + 18, `${cm(s - bw)}`, { lado: 1 });
  if (ok(rec) && o.inf) g += cota(X(2 * s + bw) + 22, Y(h - rec), X(2 * s + bw) + 22, Y(h), cm(rec), { lado: 1 });
  let yt = Y(h) + 58;
  const linea = (t, c) => { g += tx(W / 2, yt, t, { tam: 12, c: c || 'var(--texto)', peso: c ? 600 : '' }); yt += 18; };
  if (o.sup) linea(o.sup, 'var(--s3)');
  if (o.inf) linea(o.inf, 'var(--s2)');
  for (const t of o.textos || []) linea(t);
  pts.push({ x: X(bw / 2), y: Y((ts + h) / 2), titulo: 'Nervio', lineas: [`bw = ${cm(bw)}, altura bajo la loseta = ${cm(h - ts)}`] });
  pts.push({ x: X(s + bw / 2 + (s - bw) / 2), y: Y(ts / 2), titulo: 'Loseta', lineas: [`ts = ${cm(ts)}`] });
  const id = registrar(consultaPuntos(pts, 30));
  return `<div class="fig-cuerpo">${abrir(W, H, 'Sección de la losa nervada', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- ficha de datos: parámetros sin geometría (sismo, suelo, factores) ----------
// o: { filas:[[nombre, valor, norma]], titulo }; un valor null/NaN se marca como dato no válido.
export function fichaDatos(o, sis) {
  const filas = (o.filas || []).filter(Boolean);
  if (!filas.length) return invalido('No hay datos.');
  const W = 640, fila = 28, H = 20 + filas.length * fila;
  let g = '';
  filas.forEach(([nombre, valor, norma], i) => {
    const y = 14 + i * fila, malo = valor === null || valor === undefined || valor === '' || (typeof valor === 'number' && !Number.isFinite(valor));
    g += `<rect x="8" y="${y - 2}" width="${W - 16}" height="${fila - 4}" rx="6" fill="${malo ? 'var(--error-suave)' : (i % 2 ? 'transparent' : 'var(--superficie-2)')}"${malo ? ' stroke="var(--error)" stroke-dasharray="4 3"' : ''}/>`;
    g += tx(20, y + 15, nombre, { a: 'start', tam: 12.5, halo: false });
    g += tx(380, y + 15, malo ? 'dato no válido' : String(valor), { a: 'end', tam: 12.5, peso: 600, c: malo ? 'var(--error)' : 'var(--texto)', halo: false });
    if (norma) g += tx(396, y + 15, norma, { a: 'start', tam: 11, c: 'var(--texto-2)', halo: false });
  });
  return `<div class="fig-cuerpo">${abrir(W, H, o.titulo || 'Datos del problema')}${g}</svg></div>`;
}

// ---------- oscilador de 1 GDL ----------
export function oscilador(o, sis) {
  const W = 640, H = 240;
  const pts = [];
  let g = ln(150, 200, 470, 200, { c: 'var(--texto-2)', w: 2 }) + sombreado(150, 200, 320, 8, 'var(--texto-2)', 7);
  g += ln(250, 200, 250, 72, { c: 'var(--texto)', w: 3 }) + ln(370, 200, 370, 72, { c: 'var(--texto)', w: 3 });
  g += `<rect x="225" y="44" width="170" height="30" rx="5" fill="var(--s1)" opacity="0.35" stroke="var(--texto)"/>` + tx(310, 64, o.masa || 'masa m', { tam: 12.5, peso: 600 });
  g += tx(240, 140, o.rigidez || 'k', { a: 'end', tam: 12.5 }) + tx(382, 140, o.amort || 'β', { a: 'start', tam: 12.5 });
  g += flecha(405, 58, 470, 58, { c: 'var(--s2)', w: 2 }) + tx(476, 62, 'u(t)', { a: 'start', tam: 12.5 });
  if (o.F) g += flecha(130, 58, 222, 58, { c: 'var(--s2)', w: 2.4 }) + tx(126, 52, o.F, { a: 'end', tam: 12, peso: 600 });
  if (o.H) g += cota(510, 59, 510, 200, o.H, { lado: 1 });
  g += flecha(270, 224, 350, 224, { c: 'var(--s4)', w: 2 }) + tx(262, 228, 'üg(t)', { a: 'end', tam: 12 });
  for (const [i, t] of (o.textos || []).entries()) g += tx(14, 22 + i * 18, t, { a: 'start', tam: 12 });
  return `<div class="fig-cuerpo">${abrir(W, H, 'Oscilador de un grado de libertad')}${g}</svg></div>`;
}

// ---------- barras horizontales (comparar valores, p. ej. combinaciones de carga o factores φ) ----------
// o: { items:[{ nombre, valor, destacado, nota }], unidad, titulo, limite:{ valor, texto } }
export function barras(o, sis) {
  const it = (o.items || []).filter(x => ok(num(x.valor)));
  if (!it.length) return invalido('No hay valores para comparar.');
  const W = 640, ml = 210, mr = 90, fila = 30, mt = 16;
  const H = mt + it.length * fila + 30;
  const vals = it.map(x => conv(num(x.valor), o.unidad, sis));
  const vmax = Math.max(...vals, 0, o.limite ? conv(num(o.limite.valor), o.unidad, sis) : 0), vmin = Math.min(...vals, 0);
  const X = (v) => ml + (v - vmin) / ((vmax - vmin) || 1) * (W - ml - mr);
  const pts = [];
  let g = ln(X(0), mt - 4, X(0), H - 24, { c: 'var(--eje)' });
  it.forEach((x, i) => {
    const y = mt + i * fila, v = vals[i];
    g += tx(ml - 8, y + 15, x.nombre, { a: 'end', tam: 12, peso: x.destacado ? 700 : 400 });
    g += `<rect x="${f1(Math.min(X(0), X(v)))}" y="${f1(y + 4)}" width="${f1(Math.max(Math.abs(X(v) - X(0)), 1.5))}" height="${fila - 10}" rx="4" fill="${x.destacado ? 'var(--s2)' : 'var(--s1)'}" opacity="${x.destacado ? 1 : 0.75}"/>`;
    g += tx(Math.max(X(v), X(0)) + 5, y + 15, `${v.toFixed(o.decimales ?? 2)} ${uni(o.unidad, sis)}${x.destacado ? '  gobierna' : ''}`, { a: 'start', tam: 11.5, peso: x.destacado ? 700 : 400 });
    pts.push({ x: X(v), y: y + fila / 2, titulo: x.nombre, lineas: [`${v.toFixed(3)} ${uni(o.unidad, sis)}`, x.nota || ''].filter(Boolean), c: x.destacado ? 'var(--s2)' : 'var(--s1)' });
  });
  if (o.limite && ok(num(o.limite.valor))) { const x = X(conv(num(o.limite.valor), o.unidad, sis)); g += ln(x, mt - 4, x, H - 24, { c: 'var(--error)', w: 1.5, dash: '5 4' }) + tx(x, H - 8, o.limite.texto, { tam: 11, c: 'var(--error)' }); }
  const id = registrar(consultaPuntos(pts, 24));
  return `<div class="fig-cuerpo">${abrir(W, H, o.titulo || 'Comparación', id)}${g}${cursorSVG()}</svg></div>`;
}

// ---------- bloque de cargas por m² (datos de cargas) ----------
// o: { capas:[{ nombre, valor, unidad, color }], titulo }
export function bloqueCargas(o, sis) {
  const capas = (o.capas || []).filter(c => c);
  const W = 640, H = 70 + capas.length * 26;
  let g = `<rect x="150" y="${H - 34}" width="340" height="16" fill="var(--superficie-2)" stroke="var(--texto)"/>` + tx(320, H - 6, o.base || 'losa / elemento', { tam: 11, c: 'var(--texto-2)' });
  capas.forEach((c, i) => {
    const y = 18 + i * 26, v = num(c.valor), malo = !ok(v);
    const color = c.color || col(i);
    for (let k = 0; k <= 12; k++) { const x = 160 + k * 26.5; g += flecha(x, y + 4, x, H - 36, { c: malo ? 'var(--error)' : color, w: 0.9, cab: 4 }); }
    g += `<rect x="150" y="${y - 2}" width="340" height="8" fill="${malo ? 'var(--error-suave)' : color}" opacity="0.5"/>`;
    g += tx(140, y + 6, c.nombre, { a: 'end', tam: 12, peso: 600 }) + tx(500, y + 6, malo ? '?' : val(v, c.unidad, sis, 3), { a: 'start', tam: 12, c: malo ? 'var(--error)' : 'var(--texto)' });
  });
  return `<div class="fig-cuerpo">${abrir(W, H, 'Cargas del problema')}${g}</svg></div>`;
}
