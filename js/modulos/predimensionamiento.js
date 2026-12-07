// Módulo 10: Predimensionamiento de columnas por área tributaria.
// Procedimiento: CAPITULO 5 Parte 1 IE 2024.pdf, pp. 25-27 (Ej. 5.3 a) y Tarea 8.
// Unidades base: T, m, kgf/cm² (como en clase).

import { figura, invalido, planta, barras, seccionColumna, val } from '../dibujo.js';

const n = (x, d = 3) => (x === null || x === undefined || Number.isNaN(x)) ? '—' : Number(x).toFixed(d);
const r4 = (x) => String(Number(Number(x).toFixed(4)));

function calcular(e) {
  const ax = (Number(e.Lx1) + Number(e.Lx2)) / 2;
  const ay = (Number(e.Ly1) + Number(e.Ly2)) / 2;
  const A = ax * ay;
  const KLL = Number(e.KLL);
  const KA = KLL * A;
  const Lo = Number(e.wL);
  const N = Math.round(Number(e.pisos));
  let L = Lo, factor = 1, limite = null, reduce = false;
  if (e.reduccion === 'asce' && KA > 37.16) {
    reduce = true;
    factor = 0.25 + 4.57 / Math.sqrt(KA);
    limite = N >= 2 ? 0.40 : 0.50;
    factor = Math.max(factor, limite);
    L = Lo * factor;
  }
  const Pcub = (Number(e.wDcub) + Number(e.wLcub)) * A;
  const Ppiso = (Number(e.wD) + L) * A;
  const P = Pcub + N * Ppiso;
  const fc = Number(e.fc) / 1000; // T/cm²
  const alfa = Number(e.alfa);
  const Ac = P / (alfa * fc); // cm²
  const b = Number(e.b);
  const hReq = Ac / b;
  const hAdop = Math.max(b, Math.ceil(hReq / 5 - 1e-9) * 5);
  return { ax, ay, A, KLL, KA, Lo, L, factor, limite, reduce, Pcub, Ppiso, P, fc, alfa, Ac, b, hReq, hAdop, N };
}

const modulo = {
  id: 'predimensionamiento',
  nombre: 'Predimensionamiento de columnas',
  tema: 'cap5-predimensionamiento',
  parcial: 2,
  normas: ['ASCE 7-16 (4.7.2, Tabla 4.7-1)', 'Cap. 5 ec. (5.26)'],
  fuente: 'CAPITULO 5 Parte 1 IE 2024.pdf, pp. 25-27',

  situaciones: [
    { id: 'reduccion', etiqueta: 'Reducción de carga viva', defecto: 'asce', opciones: [{ valor: 'asce', texto: 'ASCE 7-16 4.7.2' }, { valor: 'ninguna', texto: 'Sin reducción' }] }
  ],
  objetivos: [{ id: 'seccion', texto: 'Carga axial de servicio y sección de la columna' }],

  entradas: [
    { id: 'Lx1', etiqueta: 'Vano a un lado, dirección X', simbolo: 'L_{x1}', tipo: 'numero', defecto: 7, min: 0, max: 15, unidad: 'm', ayuda: '0 si la columna está en el borde.' },
    { id: 'Lx2', etiqueta: 'Vano al otro lado, dirección X', simbolo: 'L_{x2}', tipo: 'numero', defecto: 6, min: 0, max: 15, unidad: 'm' },
    { id: 'Ly1', etiqueta: 'Vano a un lado, dirección Y', simbolo: 'L_{y1}', tipo: 'numero', defecto: 5, min: 0, max: 15, unidad: 'm', ayuda: '0 si la columna está en el borde.' },
    { id: 'Ly2', etiqueta: 'Vano al otro lado, dirección Y', simbolo: 'L_{y2}', tipo: 'numero', defecto: 4, min: 0, max: 15, unidad: 'm' },
    { id: 'pisos', etiqueta: 'Pisos típicos sobre la columna (sin contar la cubierta)', simbolo: 'N', tipo: 'numero', defecto: 4, min: 0, max: 40, unidad: '' },
    { id: 'wD', etiqueta: 'Carga muerta de piso (wD + wPP)', simbolo: 'w_D', tipo: 'numero', defecto: 0.79, min: 0.05, max: 3, unidad: 'T/m²' },
    { id: 'wL', etiqueta: 'Carga viva de piso', simbolo: 'L_o', tipo: 'numero', defecto: 0.25, min: 0, max: 3, unidad: 'T/m²', norma: 'NEC-SE-CG Tabla 9', ayuda: 'Oficinas: 0.25 T/m² (2.4 kN/m²).' },
    { id: 'wDcub', etiqueta: 'Carga muerta de cubierta', simbolo: 'w_{D,cub}', tipo: 'numero', defecto: 0.64, min: 0, max: 3, unidad: 'T/m²' },
    { id: 'wLcub', etiqueta: 'Carga viva de cubierta', simbolo: 'L_{r}', tipo: 'numero', defecto: 0.07, min: 0, max: 1, unidad: 'T/m²', ayuda: 'No se reduce.' },
    { id: 'KLL', etiqueta: 'Factor de elemento KLL', simbolo: 'K_{LL}', tipo: 'opcion', defecto: 4, norma: 'ASCE 7-16 Tabla 4.7-1', soloReduccion: true,
      opciones: [{ valor: 4, texto: 'Columnas interiores o exteriores sin volado (4)' }, { valor: 3, texto: 'Columnas de borde con losa en volado (3)' }, { valor: 2, texto: 'Columnas de esquina con losa en volado (2)' }] },
    { id: 'alfa', etiqueta: 'Factor α según la posición', simbolo: '\\alpha', tipo: 'opcion', defecto: 0.21, norma: 'Cap. 5 Parte 1, pp. 25-27',
      opciones: [{ valor: 0.25, texto: 'Interior (0.25)' }, { valor: 0.20, texto: 'Exterior o de borde (0.20)' }, { valor: 0.17, texto: 'Esquinera (0.17)' }, { valor: 0.21, texto: 'Promedio usado en clase (0.21)' }] },
    { id: 'fc', etiqueta: 'Resistencia del hormigón', simbolo: "f'_c", tipo: 'numero', defecto: 280, min: 140, max: 700, unidad: 'kgf/cm²' },
    { id: 'b', etiqueta: 'Lado b adoptado', simbolo: 'b', tipo: 'numero', defecto: 40, min: 20, max: 150, unidad: 'cm', ayuda: 'Se despeja el otro lado h.' }
  ],

  visible(c, e) { return !(c.soloReduccion && e.reduccion !== 'asce'); },

  verificar(e) {
    const m = [];
    if (Number(e.Lx1) + Number(e.Lx2) <= 0 || Number(e.Ly1) + Number(e.Ly2) <= 0) m.push({ tipo: 'error', mensaje: 'La columna necesita al menos un vano en cada dirección.' });
    const c = calcular(e);
    if (e.reduccion === 'asce' && !c.reduce) m.push({ tipo: 'info', mensaje: `KLL·AT = ${n(c.KA, 1)} m² ≤ 37.16 m²: no se reduce la carga viva (ASCE 7-16 4.7.2).` });
    if (e.reduccion === 'asce' && Number(e.wL) > 0.49) m.push({ tipo: 'aviso', mensaje: 'Cargas vivas mayores a 4.79 kN/m² (≈ 0.49 T/m²) no se reducen, salvo excepciones (ASCE 7-16 4.7.3).' });
    return m;
  },

  enunciado(e) {
    return `Columna con vanos de ${e.Lx1} y ${e.Lx2} m en X y de ${e.Ly1} y ${e.Ly2} m en Y. ${e.pisos} pisos con wD = ${e.wD} T/m² y L = ${e.wL} T/m², más una cubierta con wD = ${e.wDcub} T/m² y L = ${e.wLcub} T/m². f'c = ${e.fc} kgf/cm², α = ${e.alfa}. Predimensione la columna con b = ${e.b} cm.`;
  },

  resolver(e) {
    const c = calcular(e);
    const pasos = [];
    pasos.push({ id: 'A', grupo: 'Área tributaria', titulo: 'Área tributaria de la columna', formula: 'A_i = \\dfrac{L_{x1}+L_{x2}}{2}\\cdot\\dfrac{L_{y1}+L_{y2}}{2}', sustitucion: `A_i = ${r4(c.ax)} \\times ${r4(c.ay)}`, valor: c.A, decimales: 2, unidad: 'm²', pedir: true, pista: 'Mitad de cada vano que llega a la columna.' });
    if (e.reduccion === 'asce') {
      pasos.push({ id: 'KA', grupo: 'Carga viva reducida', titulo: 'Área de influencia KLL·AT', formula: 'K_{LL}\\,A_T', sustitucion: `${c.KLL} \\times ${n(c.A, 2)}`, valor: c.KA, decimales: 1, unidad: 'm²', norma: 'ASCE 7-16 Tabla 4.7-1', pedir: true, nota: c.reduce ? 'Mayor que 37.16 m²: se puede reducir.' : 'No supera 37.16 m²: no se reduce.' });
      if (c.reduce) {
        pasos.push({ id: 'L', grupo: 'Carga viva reducida', titulo: 'Carga viva reducida de piso', formula: 'L = L_o\\left(0.25 + \\dfrac{4.57}{\\sqrt{K_{LL}\\,A_T}}\\right)', sustitucion: `L = ${r4(c.Lo)}\\left(0.25 + \\dfrac{4.57}{\\sqrt{${n(c.KA, 1)}}}\\right)`, valor: c.L, decimales: 3, unidad: 'T/m²', norma: 'ASCE 7-16 ec. 4.7-1', pedir: true, nota: `Reducción de ${n((1 - c.factor) * 100, 0)} %. Límite: L ≥ ${c.limite === 0.4 ? '0.40' : '0.50'}·Lo (${c.N >= 2 ? 'dos o más pisos' : 'un piso'}). La cubierta no se reduce.` });
      }
    }
    pasos.push({ id: 'Pcub', grupo: 'Carga axial de servicio', titulo: 'Carga de la cubierta', formula: 'P_{cub} = (w_{D} + L_r)_{cub}\\,A_i', sustitucion: `P_{cub} = (${r4(e.wDcub)} + ${r4(e.wLcub)}) \\times ${n(c.A, 2)}`, valor: c.Pcub, decimales: 2, unidad: 'T', pedir: true });
    pasos.push({ id: 'Ppiso', grupo: 'Carga axial de servicio', titulo: 'Carga de un piso típico', formula: 'P_{piso} = (w_D + L)\\,A_i', sustitucion: `P_{piso} = (${r4(e.wD)} + ${n(c.L, 3)}) \\times ${n(c.A, 2)}`, valor: c.Ppiso, decimales: 2, unidad: 'T', pedir: true });
    pasos.push({ id: 'P', grupo: 'Carga axial de servicio', titulo: 'Carga total en la columna del piso 1', formula: 'P = P_{cub} + N\\,P_{piso}', sustitucion: `P = ${n(c.Pcub, 2)} + ${c.N} \\times ${n(c.Ppiso, 2)}`, valor: c.P, decimales: 2, unidad: 'T', pedir: true });
    pasos.push({ id: 'Ac', grupo: 'Sección', titulo: 'Área de columna requerida', formula: "A_c = \\dfrac{P}{\\alpha\\,f'_c}\\quad(5.26)", sustitucion: `A_c = \\dfrac{${n(c.P, 2)}}{${c.alfa} \\times ${r4(c.fc)}}`, valor: c.Ac, decimales: 0, unidad: 'cm²', norma: 'Cap. 5 Parte 1, pp. 25-27', pedir: true, pista: "f'c en T/cm²: 280 kgf/cm² = 0.28 T/cm²." });
    pasos.push({ id: 'h', grupo: 'Sección', titulo: 'Lado h requerido', formula: 'h = \\dfrac{A_c}{b}', sustitucion: `h = \\dfrac{${n(c.Ac, 0)}}{${c.b}}`, valor: c.hReq, decimales: 1, unidad: 'cm', pedir: true });
    pasos.push({ id: 'hAdop', grupo: 'Sección', titulo: 'Sección adoptada', formula: 'b \\times h', sustitucion: `${c.b} \\times ${c.hAdop}\\ \\text{cm}`, valor: c.hAdop, decimales: 0, unidad: 'cm', pedir: false, nota: 'h se redondea hacia arriba a múltiplo de 5 cm.' });
    return { pasos, graficos: [], resultados: { A: c.A, KA: c.KA, L: c.L, Pcub: c.Pcub, Ppiso: c.Ppiso, P: c.P, Ac: c.Ac, hReq: c.hReq, hAdop: c.hAdop }, series: {} };
  },

  aleatorio() {
    const el = (a) => a[Math.floor(Math.random() * a.length)];
    return { reduccion: el(['asce', 'asce', 'ninguna']), objetivo: 'seccion', Lx1: el([5, 6, 7]), Lx2: el([5, 6, 7]), Ly1: el([4, 4.5, 5]), Ly2: el([4, 5, 6]),
      pisos: el([2, 3, 4, 5, 6]), wD: el([0.7, 0.75, 0.79, 0.85]), wL: el([0.2, 0.25]), wDcub: el([0.55, 0.6, 0.64]), wLcub: el([0.07, 0.1]), KLL: 4, alfa: el([0.21, 0.25]), fc: el([210, 240, 280]), b: el([30, 35, 40]) };
  }
};

// ---------- Dibujos ----------
function plantaTributaria(e, sis, conResultado) {
  const Lx1 = Number(e.Lx1), Lx2 = Number(e.Lx2), Ly1 = Number(e.Ly1), Ly2 = Number(e.Ly2);
  if (![Lx1, Lx2, Ly1, Ly2].every(v => Number.isFinite(v) && v >= 0) || Lx1 + Lx2 <= 0 || Ly1 + Ly2 <= 0) return invalido('Revise los vanos: necesita al menos uno en cada dirección.');
  const lx = [Lx1, Lx2].filter(v => v > 0), ly = [Ly1, Ly2].filter(v => v > 0);
  const xc = Lx1 > 0 ? Lx1 : 0, yc = Ly1 > 0 ? Ly1 : 0;
  const c = calcular(e);
  return planta({ lx, ly, columna: { i: Lx1 > 0 ? 1 : 0, j: Ly1 > 0 ? 1 : 0 },
    tributaria: { x0: xc - Lx1 / 2, x1: xc + Lx2 / 2, y0: yc - Ly1 / 2, y1: yc + Ly2 / 2, texto: conResultado ? `A = ${c.A.toFixed(2)} m²` : 'Ai', titulo: 'Área tributaria',
      lineas: [`(${c.ax.toFixed(2)}) × (${c.ay.toFixed(2)}) m: mitad de cada vano`] } }, sis);
}
modulo.dibujarDatos = function (e, sis) {
  return [figura('Planta: vanos alrededor de la columna y área tributaria', plantaTributaria(e, sis, false),
    { nota: `Columna analizada resaltada en color. Sobre ella: ${e.pisos} pisos típicos y la cubierta.` })];
};
modulo.dibujarResultado = function (e, r, sis) {
  const c = calcular(e);
  return [
    figura('Área tributaria', plantaTributaria(e, sis, true)),
    figura('Carga axial de servicio en la columna del piso 1', barras({ items: [
      { nombre: 'Cubierta Pcub', valor: c.Pcub },
      { nombre: `${c.N} pisos × Ppiso`, valor: c.N * c.Ppiso, nota: `Ppiso = ${val(c.Ppiso, 'T', sis)}` },
      { nombre: 'Total P', valor: c.P, destacado: true }
    ], unidad: 'T' }, sis)),
    figura('Sección adoptada', seccionColumna({ b: c.b, h: c.hAdop, modo: 'datos' }, sis),
      { nota: `Ac requerida = ${c.Ac.toFixed(0)} cm²; adoptada ${c.b} × ${c.hAdop} = ${c.b * c.hAdop} cm². El armado se diseña después (módulo de columnas).` })
  ];
};

export default modulo;
export { calcular };
