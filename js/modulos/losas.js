// Módulo 14: Losas nervadas en una y dos direcciones.
// Procedimiento: Tarea 7 (enunciado del profesor y material de apoyo «Cargas de gravedad»: coeficientes ACI y Método 2)
// y resolución de la Tarea 7 (no es del profesor). Ku = 0.145 f'c como en el Ej. 5.4 (Ku = 40.6 para 280 kgf/cm²).
// Unidades base: T, m, cm, kgf/cm².

import { figura, invalido, planta, vigaDatos, diagramasViga, seccionNervada, val } from '../dibujo.js';

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));
const vacio = (x) => x === '' || x === null || x === undefined || Number.isNaN(Number(x));
const arriba = (x, paso) => Math.ceil(x / paso - 1e-9) * paso;

function tablaM2(t) {
  const tb = t.metodo2?.tablas.find(x => x.id === 'coeficientes');
  if (!tb) throw new Error('Falta la tabla del Método 2 (contenido/tablas/metodo2.json)');
  return tb;
}
// Coeficiente C del Método 2 para m (interpolando entre columnas 1.0 … 0.5) o para la luz larga.
function coefM2(t, fila, m, larga = false) {
  const tb = tablaM2(t), v = tb.filas[fila];
  if (!v) return null;
  if (larga) return v[6];
  const cols = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5];
  if (m >= 1) return v[0];
  if (m <= 0.5) return v[5];
  for (let i = 0; i < 5; i++) {
    const a = cols[i], b = cols[i + 1];
    if (m <= a && m >= b) return v[i] + (v[i + 1] - v[i]) * (a - m) / (a - b);
  }
  return null;
}

function cargas(e, dos) {
  const ts = Number(e.ts) / 100, bw = Number(e.bw) / 100, s = Number(e.sep) / 100;
  const h = Number(e.h) / 100, hc = h - ts;
  const fBloque = dos ? Math.pow((s - bw) / s, 2) : (s - bw) / s;
  const fNervio = 1 - fBloque;
  const wLoseta = ts * Number(e.gc);
  const wNervio = fNervio * hc * Number(e.gc);
  const wBloque = fBloque * hc * Number(e.gb);
  const wD = wLoseta + wNervio + wBloque + Number(e.wAdic);
  const wu0 = 1.2 * wD + 1.6 * Number(e.wL);
  const wu = e.redondeo === 'si' ? arriba(wu0, 0.05) : wu0;
  return { ts, bw, s, h, hc, fBloque, fNervio, wLoseta, wNervio, wBloque, wD, wu0, wu };
}

function inerciaT(e) {
  const b = Number(e.sep), ts = Number(e.ts), bw = Number(e.bw), h = Number(e.h);
  const A1 = b * ts, A2 = bw * (h - ts);
  const y = (A1 * ts / 2 + A2 * (ts + (h - ts) / 2)) / (A1 + A2);
  const I = b * ts ** 3 / 12 + A1 * (y - ts / 2) ** 2 + bw * (h - ts) ** 3 / 12 + A2 * (ts + (h - ts) / 2 - y) ** 2;
  return { I, heq: Math.cbrt(12 * I / b) };
}

const modulo = {
  id: 'losas',
  nombre: 'Losas nervadas (una y dos direcciones)',
  tema: 'losas-nervadas',
  parcial: 2,
  normas: ['ACI 318-19 (6.5, 8.3.1.2, 9.3.1.1, 9.6.1.2, 9.8.1.5, 24.4.3.2)', 'Método 2 (material de apoyo de la Tarea 7)'],
  tablas: ['metodo2'],
  fuente: 'Tarea # 7.pdf y su material de apoyo; resolución de la Tarea 7',

  situaciones: [
    { id: 'tipo', etiqueta: 'Tipo de losa', defecto: 'una', opciones: [{ valor: 'una', texto: 'Una dirección' }, { valor: 'dos', texto: 'Dos direcciones (Método 2)' }] }
  ],
  objetivos: [{ id: 'diseno', texto: 'Cargas, momentos, cortante y acero de cada nervio' }],

  entradas: [
    { id: 'L', etiqueta: 'Luz entre ejes (una dirección: dirección de los nervios)', simbolo: 'L', tipo: 'numero', defecto: 4.5, min: 2, max: 12, unidad: 'm', soloUna: true },
    { id: 'vanos', etiqueta: 'Número de vanos continuos', tipo: 'numero', defecto: 4, min: 2, max: 20, unidad: '', soloUna: true, norma: 'ACI 318-19 6.5.1' },
    { id: 'S', etiqueta: 'Luz corta del panel (entre ejes)', simbolo: 'S', tipo: 'numero', defecto: 8, min: 2, max: 12, unidad: 'm', soloDos: true },
    { id: 'Llarga', etiqueta: 'Luz larga del panel (entre ejes)', simbolo: 'L', tipo: 'numero', defecto: 8, min: 2, max: 12, unidad: 'm', soloDos: true },
    { id: 'caso', etiqueta: 'Caso de bordes del panel', tipo: 'opcion', defecto: 1, soloDos: true, norma: 'Método 2, Tabla 2.1',
      opciones: [1, 2, 3, 4, 5].map(c => ({ valor: c, texto: `Caso ${c}: ${['panel interior', 'un borde discontinuo', 'dos bordes discontinuos', 'tres bordes discontinuos', 'cuatro bordes discontinuos'][c - 1]}` })) },
    { id: 'bv', etiqueta: 'Ancho de las vigas de apoyo', simbolo: 'b_v', tipo: 'numero', defecto: 0.35, min: 0, max: 1.5, unidad: 'm', ayuda: 'Para la luz libre ln = L − bv.' },
    { id: 'h', etiqueta: 'Altura total de la losa (vacío = la mínima, redondeada a 5 cm)', simbolo: 'h', tipo: 'numero', defecto: '', min: 10, max: 60, unidad: 'cm', opcional: true },
    { id: 'ts', etiqueta: 'Espesor de la loseta', simbolo: 't_s', tipo: 'numero', defecto: 5, min: 4, max: 10, unidad: 'cm' },
    { id: 'bw', etiqueta: 'Ancho del nervio', simbolo: 'b_w', tipo: 'numero', defecto: 10, min: 8, max: 20, unidad: 'cm' },
    { id: 'sep', etiqueta: 'Separación de nervios (eje a eje)', simbolo: 's', tipo: 'numero', defecto: 50, min: 30, max: 100, unidad: 'cm', ayuda: 'Bloque de 40 cm + nervio de 10 cm = 50 cm.' },
    { id: 'gc', etiqueta: 'Peso del hormigón', simbolo: '\\gamma_c', tipo: 'numero', defecto: 2.4, min: 1.5, max: 2.6, unidad: 'T/m³' },
    { id: 'gb', etiqueta: 'Peso de los bloques', simbolo: '\\gamma_b', tipo: 'numero', defecto: 0.8, min: 0, max: 2, unidad: 'T/m³' },
    { id: 'wAdic', etiqueta: 'Cargas muertas adicionales (acabados, mampostería, instalaciones)', simbolo: 'w_{adic}', tipo: 'numero', defecto: 0.34, min: 0, max: 2, unidad: 'T/m²', ayuda: 'Resolución de la Tarea 7: 0.10 + 0.20 + 0.04 = 0.34 T/m².' },
    { id: 'wL', etiqueta: 'Carga viva', simbolo: 'w_L', tipo: 'numero', defecto: 0.25, min: 0, max: 2, unidad: 'T/m²', norma: 'NEC-SE-CG Tabla 9', ayuda: 'Oficinas: 0.25 T/m².' },
    { id: 'redondeo', etiqueta: 'Redondear wu hacia arriba a 0.05 T/m²', tipo: 'opcion', defecto: 'si', opciones: [{ valor: 'si', texto: 'Sí (Cap. 1, nota 1 de la tabla; múltiplos de 0.05, aproximado)' }, { valor: 'no', texto: 'No' }] },
    { id: 'fc', etiqueta: 'Resistencia del hormigón', simbolo: "f'_c", tipo: 'numero', defecto: 240, min: 180, max: 500, unidad: 'kgf/cm²' },
    { id: 'fy', etiqueta: 'Fluencia del acero', simbolo: 'f_y', tipo: 'numero', defecto: 4200, min: 2800, max: 5000, unidad: 'kgf/cm²' },
    { id: 'rec', etiqueta: 'Distancia del borde inferior al centro del acero', simbolo: 'h-d', tipo: 'numero', defecto: 3, min: 2, max: 8, unidad: 'cm' }
  ],

  visible(c, e) {
    if (c.soloUna && e.tipo !== 'una') return false;
    if (c.soloDos && e.tipo !== 'dos') return false;
    return true;
  },

  alturaMinima(e) {
    const fy = Number(e.fy);
    if (e.tipo === 'una') return { hmin: Number(e.L) * 100 / 18.5 * (fy === 4200 ? 1 : (0.4 + fy / 7000)) };
    const ln = (Math.max(Number(e.S), Number(e.Llarga)) - Number(e.bv)) * 100;
    const beta = Math.max(Number(e.S), Number(e.Llarga)) / Math.min(Number(e.S), Number(e.Llarga));
    return { hmin: ln * (0.8 + fy / 14000) / (36 + 9 * beta), ln, beta };
  },

  completar(e) {
    const f = { ...e };
    const hm = this.alturaMinima(e);
    if (vacio(e.h)) f.h = e.tipo === 'una' ? arriba(hm.hmin, 5) : arriba(hm.hmin, 5);
    return f;
  },

  verificar(e) {
    const m = [];
    if (Number(e.bw) >= Number(e.sep)) m.push({ tipo: 'error', mensaje: 'El nervio no puede ser más ancho que la separación.' });
    const f = this.completar(e);
    if (Number(f.h) <= Number(e.ts)) m.push({ tipo: 'error', mensaje: 'La altura total debe ser mayor que la loseta.' });
    if (e.tipo === 'una') {
      const c = cargas(f, false);
      if (Number(e.wL) > 3 * c.wD) m.push({ tipo: 'error', mensaje: 'L > 3D: no se pueden usar los coeficientes del ACI (6.5.1).' });
      m.push({ tipo: 'info', mensaje: 'Se supone luces iguales (cumple la condición de 20 % del ACI 6.5.1) y vigas de borde como apoyo exterior.' });
    } else {
      const S = Math.min(Number(e.S), Number(e.Llarga));
      if (S / Math.max(Number(e.S), Number(e.Llarga)) < 0.5) m.push({ tipo: 'aviso', mensaje: 'm < 0.5: la losa trabaja prácticamente en una dirección.' });
      if (vacio(e.h)) {
        const ti = inerciaT(f);
        const hm = this.alturaMinima(e);
        if (ti.heq < hm.hmin) m.push({ tipo: 'aviso', mensaje: `Con h = ${f.h} cm la altura equivalente es ${n(ti.heq, 1)} cm < hmín = ${n(hm.hmin, 1)} cm. Aumente h.` });
      }
      m.push({ tipo: 'info', mensaje: 'hmín con la fórmula para αfm > 2 (ACI 318-19 Tabla 8.3.1.2), como en la resolución de la Tarea 7 (vigas de 35 × 70 cm).' });
    }
    m.push({ tipo: 'info', mensaje: 'El acero se calcula con As = Mu/(φ·j·d·fy), φ = j = 0.9 (Cap. 1, ec. 1.4).' });
    return m;
  },

  enunciado(e) {
    const base = `Losa nervada con loseta de ${e.ts} cm, nervios de ${e.bw} cm cada ${e.sep} cm, f'c = ${e.fc} kgf/cm², fy = ${e.fy} kgf/cm², carga viva ${e.wL} T/m² y cargas muertas adicionales de ${e.wAdic} T/m².`;
    if (e.tipo === 'una') return `${base} Trabaja en una dirección: ${e.vanos} vanos de ${e.L} m entre ejes, vigas de ${e.bv} m. Diseñe un nervio con los coeficientes del ACI.`;
    return `${base} Panel de ${e.S} × ${e.Llarga} m (caso ${e.caso}), vigas de ${e.bv} m. Calcule los momentos con el Método 2 y diseñe un nervio.`;
  },

  resolver(e0, t) {
    const e = this.completar(e0);
    const pasos = [], resultados = {};
    const dos = e.tipo === 'dos';
    const hm = this.alturaMinima(e0);
    const fc = Number(e.fc), fy = Number(e.fy);
    const g1 = 'Espesor y cargas';
    if (!dos) pasos.push({ id: 'hmin', grupo: g1, titulo: 'Altura mínima (un extremo continuo)', formula: 'h_{mín} = \\dfrac{L}{18.5}', sustitucion: `h_{mín} = \\dfrac{${r4(Number(e.L) * 100)}}{18.5}`, valor: hm.hmin, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 Tabla 9.3.1.1', pedir: true, nota: `Se adopta h = ${e.h} cm.` });
    else {
      pasos.push({ id: 'hmin', grupo: g1, titulo: 'Altura mínima (losa en dos direcciones con vigas, αfm > 2)', formula: 'h_{mín} = \\dfrac{l_n\\left(0.8 + \\dfrac{f_y}{14000}\\right)}{36 + 9\\beta}', sustitucion: `h_{mín} = \\dfrac{${n(hm.ln, 0)}\\left(0.8 + \\dfrac{${fy}}{14000}\\right)}{36 + 9 \\times ${n(hm.beta, 2)}}`, valor: hm.hmin, decimales: 1, unidad: 'cm', norma: 'ACI 318-19 Tabla 8.3.1.2', pedir: true });
      const ti = inerciaT(e);
      pasos.push({ id: 'heq', grupo: g1, titulo: `Altura equivalente de la losa nervada (h = ${e.h} cm)`, formula: 'h_{eq} = \\sqrt[3]{\\dfrac{12\\,I}{b}}', sustitucion: `I = ${n(ti.I, 0)}\\ \\text{cm}^4\\ (\\text{sección T de } ${e.sep}\\ \\text{cm}) \\Rightarrow h_{eq} = \\sqrt[3]{\\dfrac{12 \\times ${n(ti.I, 0)}}{${e.sep}}}`, valor: ti.heq, decimales: 1, unidad: 'cm', pedir: true, nota: ti.heq >= hm.hmin ? 'heq ≥ hmín: cumple.' : 'heq < hmín: no cumple, aumente h.' });
      resultados.heq = ti.heq;
    }
    const c = cargas(e, dos);
    pasos.push({ id: 'wD', grupo: g1, titulo: 'Carga muerta', formula: 'w_D = t_s\\gamma_c + (\\text{fracción de nervios})\\,h_c\\,\\gamma_c + (\\text{fracción de bloques})\\,h_c\\,\\gamma_b + w_{adic}',
      sustitucion: `w_D = ${n(c.wLoseta, 3)} + ${n(c.fNervio, 2)} \\times ${n(c.hc, 2)} \\times ${e.gc} + ${n(c.fBloque, 2)} \\times ${n(c.hc, 2)} \\times ${e.gb} + ${e.wAdic}`, valor: c.wD, decimales: 3, unidad: 'T/m²', pedir: true,
      nota: dos ? 'En dos direcciones la fracción de bloques es ((s − bw)/s)².' : 'En una dirección la fracción de bloques es (s − bw)/s.' });
    pasos.push({ id: 'wu', grupo: g1, titulo: 'Carga mayorada', formula: 'w_u = 1.2\\,w_D + 1.6\\,w_L', sustitucion: `w_u = 1.2 \\times ${n(c.wD, 3)} + 1.6 \\times ${e.wL}`, valor: c.wu, decimales: 3, unidad: 'T/m²', norma: 'ACI 318-19 Tabla 5.3.1', pedir: true, nota: e.redondeo === 'si' ? `${n(c.wu0, 3)} se redondea hacia arriba a ${n(c.wu, 2)} T/m² (Cap. 1, nota 1 de la tabla; el múltiplo de 0.05 es una aproximación).` : '' });
    const d = Number(e.h) - Number(e.rec);
    const Ku = 0.145 * fc;
    const phiVc = 0.75 * 1.1 * 0.53 * Math.sqrt(fc) * Number(e.bw) * d / 1000;
    const As = (Mu) => Mu * 1e5 / (0.9 * fy * 0.9 * d);
    const Asmin = Math.max(0.8 * Math.sqrt(fc) / fy, 14 / fy) * Number(e.bw) * d;
    Object.assign(resultados, { h: Number(e.h), wD: c.wD, wu: c.wu, d, phiVc, Asmin });

    if (!dos) {
      const ln = Number(e.L) - Number(e.bv);
      const qu = c.wu * c.s;
      const q2 = qu * ln * ln;
      const vanos = Math.round(Number(e.vanos));
      const g2 = 'Momentos y cortantes por nervio (coeficientes ACI)';
      pasos.push({ id: 'qu', grupo: g2, titulo: 'Carga por nervio', formula: 'q_u = w_u\\,s', sustitucion: `q_u = ${n(c.wu, 3)} \\times ${r4(c.s)}`, valor: qu, decimales: 3, unidad: 'T/m', pedir: true });
      pasos.push({ id: 'qln2', grupo: g2, titulo: 'Producto q·ln²', formula: 'q_u\\,l_n^2', sustitucion: `${n(qu, 3)} \\times ${r4(ln)}^2`, valor: q2, decimales: 3, unidad: 'T·m', pedir: true, nota: `ln = ${r4(e.L)} − ${r4(e.bv)} = ${r4(ln)} m.` });
      const coefs = [
        { id: 'M1', nombre: 'Negativo en apoyo exterior', c: 1 / 24, txt: '1/24' },
        { id: 'M2', nombre: 'Positivo en vano extremo', c: 1 / 14, txt: '1/14' },
        { id: 'M3', nombre: 'Negativo en primer apoyo interior', c: vanos === 2 ? 1 / 9 : 1 / 10, txt: vanos === 2 ? '1/9' : '1/10' }
      ];
      if (vanos > 2) coefs.push({ id: 'M4', nombre: 'Positivo en vanos interiores', c: 1 / 16, txt: '1/16' }, { id: 'M5', nombre: 'Negativo en apoyos interiores', c: 1 / 11, txt: '1/11' });
      const filas = [];
      coefs.forEach(k => {
        const Mu = k.c * q2;
        const pos = k.nombre.startsWith('Positivo');
        const a = Math.max(As(Mu), Asmin);
        filas.push([k.nombre, k.txt, n(Mu, 3), n(As(Mu), 2), n(a, 2)]);
        resultados[k.id] = Mu; resultados['As' + k.id] = As(Mu);
        if (k.id === 'M3') pasos.push({ id: 'M3', grupo: g2, titulo: `Momento máximo: ${k.nombre.toLowerCase()}`, formula: `M_u = \\tfrac{${k.txt.split('/')[0]}}{${k.txt.split('/')[1]}}\\,q_u\\,l_n^2`, sustitucion: `M_u = ${n(q2, 3)}/${k.txt.split('/')[1]}`, valor: Mu, decimales: 3, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true });
        if (k.id === 'M2') pasos.push({ id: 'M2', grupo: g2, titulo: 'Momento positivo en el vano extremo', formula: 'M_u = \\tfrac{1}{14}\\,q_u\\,l_n^2', sustitucion: `M_u = ${n(q2, 3)}/14`, valor: Mu, decimales: 3, unidad: 'T·m', norma: 'ACI 318-19 Tabla 6.5.2', pedir: true, nota: pos ? 'En el positivo trabaja la loseta a compresión.' : '' });
      });
      const V1 = 1.15 * qu * ln / 2, V0 = qu * ln / 2;
      const Vd = V1 - qu * d / 100;
      pasos.push({ id: 'V1', grupo: g2, titulo: 'Cortante en el primer apoyo interior', formula: 'V_u = 1.15\\,\\dfrac{q_u\\,l_n}{2}', sustitucion: `V_u = 1.15 \\times \\dfrac{${n(qu, 3)} \\times ${r4(ln)}}{2}`, valor: V1, decimales: 3, unidad: 'T', norma: 'ACI 318-19 Tabla 6.5.4', pedir: true });
      pasos.push({ id: 'Vd', grupo: 'Cortante', titulo: 'Cortante a una distancia d de la cara', formula: 'V_{u,d} = V_u - q_u\\,d', sustitucion: `V_{u,d} = ${n(V1, 3)} - ${n(qu, 3)} \\times ${r4(d / 100)}`, valor: Vd, decimales: 3, unidad: 'T', norma: 'ACI 318-19 9.4.3.2', pedir: true });
      pasos.push({ id: 'phiVc', grupo: 'Cortante', titulo: 'Resistencia a cortante del nervio', formula: "\\phi V_c = 0.75 \\times 1.1 \\times 0.53\\sqrt{f'_c}\\,b_w\\,d", sustitucion: `\\phi V_c = 0.75 \\times 1.1 \\times 0.53\\sqrt{${fc}} \\times ${e.bw} \\times ${r4(d)}/1000`, valor: phiVc, decimales: 3, unidad: 'T', norma: 'ACI 318-19 9.8.1.5 y 22.5.5.1', pedir: true, nota: Vd <= phiVc ? 'Vu,d ≤ φVc: el nervio resiste sin estribos.' : 'Vu,d > φVc: hay que macizar junto a la viga o ensanchar el nervio.' });
      const Mmax = Math.max(...coefs.map(k => k.c)) * q2;
      const dreq = Math.sqrt(Mmax * 1e5 / (Ku * Number(e.bw)));
      pasos.push({ id: 'dreq', grupo: 'Flexión', titulo: 'Peralte requerido (momento negativo, ancho bw)', formula: 'd = \\sqrt{\\dfrac{M_u}{K_u\\,b_w}},\\quad K_u = 0.145\\,f\'_c', sustitucion: `d = \\sqrt{\\dfrac{${n(Mmax, 3)} \\times 10^5}{${n(Ku, 1)} \\times ${e.bw}}}`, valor: dreq, decimales: 1, unidad: 'cm', pedir: true, nota: `d disponible = ${r4(d)} cm: ${dreq <= d ? 'cumple' : 'no cumple'}. Ku = 0.145 f\'c (Ej. 5.4: 40.6 para 280 kgf/cm²).` });
      pasos.push({ id: 'Asmin', grupo: 'Flexión', titulo: 'Acero mínimo del nervio', formula: "A_{s,mín} = \\max\\left(\\dfrac{0.8\\sqrt{f'_c}}{f_y};\\ \\dfrac{14}{f_y}\\right) b_w\\,d", sustitucion: `A_{s,mín} = ${n(Math.max(0.8 * Math.sqrt(fc) / fy, 14 / fy), 5)} \\times ${e.bw} \\times ${r4(d)}`, valor: Asmin, decimales: 2, unidad: 'cm²', norma: 'ACI 318-19 9.6.1.2', pedir: true });
      pasos.push({ id: 'tablaM', grupo: 'Flexión', titulo: 'Momentos y acero por nervio', valor: null, pedir: false, tabla: { columnas: ['Ubicación', 'Coef.', 'Mu (T·m)', 'As calc. (cm²)', 'As diseño (cm²)'], filas, muestra: `As = Mu/(φ·j·d·fy) = Mu × 10⁵/(0.9 × 0.9 × ${r4(d)} × ${fy}) (Cap. 1, ec. 1.4); se toma el mayor entre As y As,mín.` } });
      const At = 0.0018 * 100 * Number(e.ts);
      pasos.push({ id: 'At', grupo: 'Loseta', titulo: 'Acero de temperatura en la loseta', formula: 'A_{s,t} = 0.0018\\,b\\,t_s', sustitucion: `A_{s,t} = 0.0018 \\times 100 \\times ${e.ts}`, valor: At, decimales: 2, unidad: 'cm²/m', norma: 'ACI 318-19 24.4.3.2', pedir: true });
      const R0 = c.wu * ln / 2, R1 = R0 + 1.15 * R0, R2 = 2 * R0;
      pasos.push({ id: 'reac', grupo: 'Cargas sobre las vigas', titulo: 'Carga que pasa a las vigas (por metro de viga)', formula: 'w_{viga} = \\sum C_v\\,\\dfrac{w_u\\,l_n}{2}', sustitucion: `\\text{borde: } ${n(R0, 2)};\\quad \\text{primer interior: } ${n(R1, 2)};\\quad \\text{interiores: } ${n(R2, 2)}`, valor: R1, decimales: 2, unidad: 'T/m', pedir: false, nota: 'Viga de borde = wu·ln/2; primera interior = (1 + 1.15)·wu·ln/2; demás = 2·wu·ln/2.' });
      Object.assign(resultados, { ln, qu, q2, V0, V1, Vd, dreq, At, R0, R1, R2 });
    } else {
      const S = Math.min(Number(e.S), Number(e.Llarga)), Lg = Math.max(Number(e.S), Number(e.Llarga));
      const m = S / Lg;
      const wS2 = c.wu * S * S;
      const caso = Number(e.caso);
      const g2 = 'Momentos (Método 2)';
      pasos.push({ id: 'm', grupo: g2, titulo: 'Relación de luces', formula: 'm = \\dfrac{S}{L}', sustitucion: `m = \\dfrac{${r4(S)}}{${r4(Lg)}}`, valor: m, decimales: 2, unidad: '', pedir: true });
      pasos.push({ id: 'wS2', grupo: g2, titulo: 'Producto w·S²', formula: 'w_u\\,S^2', sustitucion: `${n(c.wu, 3)} \\times ${r4(S)}^2`, valor: wS2, decimales: 2, unidad: 'T·m/m', pedir: true });
      const filasNombre = caso === 1 ? ['negativo en borde continuo', 'positivo'] : caso === 5 ? ['negativo en borde discontinuo', 'positivo'] : ['negativo en borde continuo', 'negativo en borde discontinuo', 'positivo'];
      const filas = [];
      filasNombre.forEach((fn, j) => {
        const Cc = coefM2(t, `${caso} · ${fn}`, m), Cl = coefM2(t, `${caso} · ${fn}`, m, true);
        const Mc = Cc * wS2, Ml = Cl * wS2;
        const nervio = Mc * c.s, col = nervio * 2 / 3;
        filas.push([fn, n(Cc, 3), n(Mc, 3), n(nervio, 3), n(col, 3), n(As(nervio), 2), n(Cl, 3), n(Ml, 3)]);
        const clave = ['Mneg', 'Mdisc', 'Mpos'][fn.startsWith('positivo') ? 2 : fn.includes('discontinuo') ? 1 : 0];
        resultados[clave] = Mc; resultados[clave + 'Nervio'] = nervio; resultados[clave + 'Larga'] = Ml;
        if (j === 0) pasos.push({ id: clave, grupo: g2, titulo: `Momento ${fn} (luz corta, franja central)`, formula: 'M = C\\,w_u\\,S^2\\quad(2.12)', sustitucion: `M = ${n(Cc, 3)} \\times ${n(wS2, 2)}`, valor: Mc, decimales: 3, unidad: 'T·m/m', norma: 'Método 2, Tabla 2.1', pedir: true, pista: `Tabla 2.1, caso ${caso}, columna m = ${n(m, 2)}.` });
        if (j === 0) pasos.push({ id: clave + 'Nervio', grupo: g2, titulo: 'Momento por nervio', formula: 'M_{nervio} = M\\,s', sustitucion: `M_{nervio} = ${n(Mc, 3)} \\times ${r4(c.s)}`, valor: nervio, decimales: 3, unidad: 'T·m', pedir: true, nota: 'Franja de columna: 2/3 de este valor.' });
      });
      pasos.push({ id: 'tablaM', grupo: g2, titulo: 'Momentos del panel', valor: null, pedir: false, tabla: { columnas: ['Momento', 'C corta', 'M corta (T·m/m)', 'Por nervio (T·m)', 'Franja columna (T·m)', 'As nervio (cm²)', 'C larga', 'M larga (T·m/m)'], filas, muestra: `M = C·wu·S² = C × ${n(wS2, 2)}; por nervio × ${r4(c.s)}; franja de columna × 2/3. As = M × 10⁵/(0.9 × ${fy} × 0.9 × ${r4(d)}).` } });
      const Vm = c.wu * S / 3, Vn = Vm * c.s;
      const lnc = S - Number(e.bv);
      const Vd = Vn * (1 - (d / 100) / (lnc / 2));
      pasos.push({ id: 'Vm', grupo: 'Cortante', titulo: 'Cortante por metro en el borde del panel', formula: 'V = \\dfrac{w_u\\,S}{3}\\quad(2.13)', sustitucion: `V = \\dfrac{${n(c.wu, 3)} \\times ${r4(S)}}{3}`, valor: Vm, decimales: 3, unidad: 'T/m', pedir: true });
      pasos.push({ id: 'Vd', grupo: 'Cortante', titulo: 'Cortante por nervio a una distancia d', formula: 'V_{u,d} = V\\,s\\left(1 - \\dfrac{d}{l_n/2}\\right)', sustitucion: `V_{u,d} = ${n(Vn, 3)}\\left(1 - \\dfrac{${r4(d / 100)}}{${r4(lnc / 2)}}\\right)`, valor: Vd, decimales: 3, unidad: 'T', pedir: true, nota: 'Como en la resolución de la Tarea 7.' });
      pasos.push({ id: 'phiVc', grupo: 'Cortante', titulo: 'Resistencia a cortante del nervio', formula: "\\phi V_c = 0.75 \\times 1.1 \\times 0.53\\sqrt{f'_c}\\,b_w\\,d", sustitucion: `\\phi V_c = 0.75 \\times 1.1 \\times 0.53\\sqrt{${fc}} \\times ${e.bw} \\times ${r4(d)}/1000`, valor: phiVc, decimales: 3, unidad: 'T', norma: 'ACI 318-19 9.8.1.5 y 22.5.5.1', pedir: true, nota: Vd <= phiVc ? 'Cumple, pero el margen es pequeño: es usual macizar una franja junto a las vigas.' : 'No cumple: macizar junto a las vigas.' });
      const Vlarga = Vm * (3 - m * m) / 2;
      pasos.push({ id: 'vigas', grupo: 'Cargas sobre las vigas', titulo: 'Carga del panel sobre las vigas', formula: 'w_{corta} = \\dfrac{w_u S}{3}\\ (2.13),\\qquad w_{larga} = \\dfrac{w_u S}{3}\\cdot\\dfrac{3-m^2}{2}\\ (2.14)', sustitucion: `w_{corta} = ${n(Vm, 2)},\\quad w_{larga} = ${n(Vlarga, 2)}`, valor: Vlarga, decimales: 2, unidad: 'T/m', pedir: false, nota: 'Una viga interior recibe la carga de los dos paneles que separa.' });
      Object.assign(resultados, { m, wS2, Vm, Vn, Vd, Vlarga });
    }
    return { pasos, graficos: [], resultados, series: {} };
  },

  aleatorio() {
    const el = (x) => x[Math.floor(Math.random() * x.length)];
    const tipo = el(['una', 'dos']);
    return { tipo, objetivo: 'diseno', L: el([4, 4.5, 5]), vanos: el([3, 4, 5]), S: el([6, 7, 8]), Llarga: el([7, 8, 9]), caso: el([1, 2, 3, 4]), bv: el([0.3, 0.35]), h: '', ts: 5, bw: 10, sep: 50, gc: 2.4, gb: 0.8, wAdic: el([0.3, 0.34, 0.4]), wL: el([0.2, 0.25]), redondeo: 'si', fc: el([210, 240, 280]), fy: 4200, rec: 3 };
  }
};

// ---------- Dibujos ----------
// Coeficientes ACI 318-19 Tabla 6.5.2 por apoyo (negativos) y por vano (positivos), para n vanos iguales.
function coefsUna(nv) {
  const ap = Array.from({ length: nv + 1 }, (_, k) => (k === 0 || k === nv) ? 1 / 24 : (k === 1 || k === nv - 1) ? (nv === 2 ? 1 / 9 : 1 / 10) : 1 / 11);
  const va = Array.from({ length: nv }, (_, i) => (i === 0 || i === nv - 1) ? 1 / 14 : 1 / 16);
  return { ap, va };
}
// Parábola que pasa por (a, ya), (m, ym), (b, yb).
function parabola(a, b, ya, ym, yb, k = 16) {
  const m = (a + b) / 2;
  return Array.from({ length: k + 1 }, (_, i) => {
    const x = a + (b - a) * i / k;
    const y = ya * (x - m) * (x - b) / ((a - m) * (a - b)) + ym * (x - a) * (x - b) / ((m - a) * (m - b)) + yb * (x - a) * (x - m) / ((b - a) * (b - m));
    return { x, y };
  });
}
function nervioDibujo(e, sis, conAcero, r) {
  const f = modulo.completar(e);
  const o = { h: f.h, ts: e.ts, bw: e.bw, s: e.sep, rec: e.rec };
  if (conAcero && r) {
    const R = r.resultados;
    const Asmin = R.Asmin;
    if (e.tipo === 'una') {
      const nv = Math.round(Number(e.vanos));
      const neg = Math.max(R.AsM3 ?? 0, R.AsM5 ?? 0, Asmin), pos = Math.max(R.AsM2 ?? 0, R.AsM4 ?? 0, Asmin);
      o.sup = `Superior (apoyos): As = ${neg.toFixed(2)} cm² por nervio (el mayor negativo${nv === 2 ? ', 1/9' : ', 1/10'})`;
      o.inf = `Inferior (vanos): As = ${pos.toFixed(2)} cm² por nervio (positivo 1/14)`;
    } else {
      const d = R.d, fy = Number(e.fy);
      const As = (M) => Math.max(M * 1e5 / (0.9 * fy * 0.9 * d), Asmin);
      if (ok(R.MnegNervio) || ok(R.MdiscNervio)) o.sup = `Superior (bordes): As = ${As(Math.max(R.MnegNervio ?? 0, R.MdiscNervio ?? 0)).toFixed(2)} cm² por nervio`;
      if (ok(R.MposNervio)) o.inf = `Inferior (centro): As = ${As(R.MposNervio).toFixed(2)} cm² por nervio`;
    }
    o.textos = [`d = ${R.d.toFixed(1)} cm; As,mín = ${Asmin.toFixed(2)} cm² (ACI 318-19 9.6.1.2). Varillas: elíjalas con estas áreas.`];
  } else {
    o.textos = [`f'c = ${e.fc} kgf/cm²; fy = ${e.fy} kgf/cm²${vacio(e.h) ? `; h = ${f.h} cm (la mínima redondeada)` : ''}`];
  }
  return seccionNervada(o, sis);
}
const ok = (x) => typeof x === 'number' && Number.isFinite(x);
const casoBordes = (caso) => [[], ['inf'], ['inf', 'izq'], ['inf', 'izq', 'der'], ['inf', 'izq', 'der', 'sup']][Number(caso) - 1] || [];

modulo.dibujarDatos = function (e, sis) {
  const figs = [];
  if (e.tipo === 'una') {
    const L = Number(e.L), nv = Math.round(Number(e.vanos)), bv = Number(e.bv), s = Number(e.sep) / 100;
    if (!(L > 0) || !(nv >= 1) || nv > 30) return [figura('Losa en una dirección', invalido('Revise la luz y el número de vanos.'))];
    const ancho = Math.min(L, 3);
    figs.push(figura('Planta: vanos, vigas y dirección de los nervios', planta({
      lx: Array(nv).fill(L), ly: [ancho], sinCotaY: true, nervios: 'x',
      tributaria: { x0: 0, x1: nv * L, y0: ancho / 2 - s / 2, y1: ancho / 2 + s / 2, titulo: 'Franja de un nervio', lineas: [`Ancho = s = ${(s * 100).toFixed(0)} cm`, 'qu = wu · s'] }
    }, sis), { nota: `Los nervios van de viga a viga (luz L = ${L} m entre ejes). Franja sombreada: la carga que toma un nervio (ancho s). El ancho de la planta es solo ilustrativo.` }));
    let qu = NaN;
    try { qu = cargas(modulo.completar(e), false).wu * s; } catch (_) {}
    figs.push(figura('Nervio como viga continua', vigaDatos({
      tramos: Array(nv).fill(L), libres: Array(nv).fill(L - bv), bw: bv,
      apoyos: Array.from({ length: nv + 1 }, (_, k) => (k === 0 || k === nv) ? 'articulado' : 'rodillo'),
      cargas: [{ nombre: 'qu', valor: qu, unidad: 'T/m', color: 'var(--s2)' }],
      notaCarga: ok(qu) ? `qu = wu · s = ${val(qu, 'T/m', sis, 3)} por nervio` : ''
    }, sis), { nota: 'Apoyos: vigas de ancho bv; el apoyo exterior es una viga de borde (coeficientes ACI 318-19 Tabla 6.5.2).' }));
  } else {
    const S = Math.min(Number(e.S), Number(e.Llarga)), Lg = Math.max(Number(e.S), Number(e.Llarga));
    if (!(S > 0) || !(Lg > 0)) return [figura('Panel en dos direcciones', invalido('Revise las luces del panel.'))];
    const disc = casoBordes(e.caso);
    figs.push(figura('Planta del panel: bordes, franjas y áreas tributarias', planta({
      lx: [Lg], ly: [S], franjas: true, nervios: 'ambas', bordesDiscontinuos: disc,
      poligonos: [
        { pts: [[0, 0], [Lg, 0], [Lg - S / 2, S / 2], [S / 2, S / 2]], c: 'var(--s4)', titulo: 'Área tributaria de la viga larga (trapecio a 45°)', lineas: [`Área = ${((Lg + (Lg - S)) / 2 * S / 2).toFixed(2)} m²`] },
        { pts: [[0, 0], [S / 2, S / 2], [0, S]], c: 'var(--s5)', titulo: 'Área tributaria de la viga corta (triángulo a 45°)', lineas: [`Área = ${(S * S / 4).toFixed(2)} m²`] }
      ]
    }, sis), { nota: `Panel S × L = ${S} × ${Lg} m, caso ${e.caso} (${disc.length} borde${disc.length === 1 ? '' : 's'} discontinuo${disc.length === 1 ? '' : 's'}; su ubicación en el dibujo es ilustrativa). Franja de columna = S/4 a cada lado del eje (Método 2). Áreas tributarias a 45°.` }));
  }
  figs.push(figura('Sección de la losa: loseta, nervios y bloques', nervioDibujo(e, sis, false)));
  return figs;
};

modulo.dibujarResultado = function (e, r, sis) {
  const R = r.resultados, figs = [];
  if (e.tipo === 'una') {
    const L = Number(e.L), nv = Math.round(Number(e.vanos)), bv = Number(e.bv);
    const { ap, va } = coefsUna(nv);
    const q2 = R.q2, qu = R.qu, ln = R.ln;
    const pm = [], pv = [], tabla = [];
    for (let i = 0; i < nv; i++) {
      const a = i * L + bv / 2, b = (i + 1) * L - bv / 2;
      pm.push(...parabola(a, b, -ap[i] * q2, va[i] * q2, -ap[i + 1] * q2));
      // 1.15 en la cara exterior del primer apoyo interior (ACI 318-19 Tabla 6.5.4).
      const fi = (nv >= 2 && i === nv - 1) ? 1.15 : 1, fd = (nv >= 2 && i === 0) ? 1.15 : 1;
      const Vi = fi * qu * ln / 2, Vd = fd * qu * ln / 2;
      pv.push({ x: a, y: 0 }, { x: a, y: Vi }, { x: b, y: -Vd }, { x: b, y: 0 });
      tabla.push({ x: a, y: -ap[i] * q2 }, { x: (a + b) / 2, y: va[i] * q2 }, { x: b, y: -ap[i + 1] * q2 });
    }
    figs.push(figura('Diagramas V y M del nervio (coeficientes ACI)', diagramasViga({
      tramos: Array(nv).fill(L), apoyos: Array.from({ length: nv + 1 }, (_, k) => (k === 0 || k === nv) ? 'articulado' : 'rodillo'),
      paneles: [
        { titulo: 'Cortante por nervio V', simbolo: 'V', unidad: 'T', series: [{ nombre: 'Vu (ACI Tabla 6.5.4)', pts: pv, color: 'var(--s1)', relleno: true, destacada: true, etiquetar: true }] },
        { titulo: 'Momento por nervio M', simbolo: 'M', unidad: 'T·m', invertir: true, series: [
          { nombre: 'Mu (curva por los valores ACI)', pts: pm, color: 'var(--s1)', relleno: true, destacada: true, ceros: 'M', etiquetar: true },
          { nombre: 'Valores de la tabla ACI', pts: tabla, color: 'var(--s2)', marcadores: true }
        ] }
      ]
    }, sis), { nota: 'Valores en las caras de las vigas y en el centro de cada vano (ACI 318-19 Tablas 6.5.2 y 6.5.4); la curva solo une esos puntos. V con 1.15 en la cara exterior del primer apoyo interior.' }));
  } else {
    const S = Math.min(Number(e.S), Number(e.Llarga)), Lg = Math.max(Number(e.S), Number(e.Llarga));
    const disc = casoBordes(e.caso);
    const tm = (v) => ok(v) ? val(v, 'T·m', sis, 3) : '';
    const textos = [];
    if (ok(R.Mpos)) textos.push({ x: Lg / 2, y: S / 2 - 0.05 * S, t: `M+ = ${tm(R.Mpos)}/m (corta)` }, { x: Lg / 2, y: S / 2 - 0.16 * S, t: ok(R.MposLarga) ? `M+ = ${tm(R.MposLarga)}/m (larga)` : '', c: 'var(--texto-2)' });
    if (ok(R.Mneg)) textos.push({ x: Lg / 2, y: S - 0.07 * S, t: `M− = ${tm(R.Mneg)}/m` });
    if (ok(R.Mdisc) && disc.includes('inf')) textos.push({ x: Lg / 2, y: 0.07 * S, t: `M− disc. = ${tm(R.Mdisc)}/m` });
    figs.push(figura('Planta: momentos del panel (Método 2)', planta({ lx: [Lg], ly: [S], franjas: true, bordesDiscontinuos: disc, textos: textos.filter(t => t.t) }, sis),
      { nota: 'Momentos por metro de ancho en la franja central de la luz corta; franja de columna = 2/3 de ese valor. En la luz larga se usa el coeficiente de la última columna de la tabla.' }));
    // Diagrama del nervio de la luz corta: borde inferior (discontinuo si el caso lo tiene) a borde superior.
    const Mi = disc.includes('inf') ? (R.MdiscNervio ?? 0) : (R.MnegNervio ?? 0);
    const Md = disc.includes('sup') ? (R.MdiscNervio ?? 0) : (R.MnegNervio ?? 0);
    const bv = Number(e.bv), a = bv / 2, b = S - bv / 2;
    const pm = parabola(a, b, -Mi, R.MposNervio ?? 0, -Md);
    const Vn = R.Vn;
    figs.push(figura('Nervio de la luz corta: V y M', diagramasViga({
      tramos: [S], apoyos: ['articulado', 'rodillo'],
      paneles: [
        { titulo: 'Cortante por nervio V', simbolo: 'V', unidad: 'T', series: [{ nombre: 'V = wu·S/3 · s (simplificado)', pts: [{ x: a, y: 0 }, { x: a, y: Vn }, { x: b, y: -Vn }, { x: b, y: 0 }], color: 'var(--s1)', relleno: true, destacada: true, etiquetar: true }] },
        { titulo: 'Momento por nervio M', simbolo: 'M', unidad: 'T·m', invertir: true, series: [
          { nombre: 'M por nervio (franja central)', pts: pm, color: 'var(--s1)', relleno: true, destacada: true, ceros: 'M', etiquetar: true },
          { nombre: 'Valores del Método 2', pts: [{ x: a, y: -Mi }, { x: S / 2, y: R.MposNervio ?? 0 }, { x: b, y: -Md }], color: 'var(--s2)', marcadores: true }
        ] }
      ]
    }, sis), { nota: 'La curva solo une los valores del Método 2 (bordes y centro); el cortante se dibuja lineal entre los valores de borde (ec. 2.13).' }));
  }
  figs.push(figura('Sección del nervio con el acero', nervioDibujo(e, sis, true, r)));
  return figs;
};

export default modulo;
