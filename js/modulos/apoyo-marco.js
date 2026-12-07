// Apoyo de cálculo (no es un módulo): análisis de pórticos planos por el método directo de la rigidez.
// Lo usan los módulos de envolvente (Ej. 2.1, Tarea 3) y de columnas (Ej. 2.3, Tarea 4).
// Hipótesis: nudos rígidos, bases empotradas, deformación axial y por flexión (sin deformación por corte),
// sin zonas rígidas en los nudos. Es el mismo modelo que un pórtico de SAP2000 con las opciones por defecto,
// salvo la deformación por corte (que SAP sí incluye) y el peso propio (que aquí solo se incluye si se pide).
// Unidades: T, m.

// Resuelve K·d = F con eliminación de Gauss (matriz simétrica pequeña).
function resolverSistema(K, F) {
  const n = F.length, A = K.map((f, i) => [...f, F[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = A[r][n];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;
}

/**
 * Pórtico regular: vanos (m), alturas de entrepiso (m), secciones de vigas y columnas (m), E (T/m²).
 * Devuelve la geometría (nudos, barras) para analizar varios estados de carga.
 */
export function crearPortico({ vanos, alturas, bViga, hViga, bCol, hCol, E, conCorte = false, fIViga = 1, fICol = 1, base = 'empotrada' }) {
  const nv = vanos.length, np = alturas.length;
  const xs = [0]; vanos.forEach(L => xs.push(xs[xs.length - 1] + L));
  const ys = [0]; alturas.forEach(h => ys.push(ys[ys.length - 1] + h));
  const nudos = [];
  const id = (piso, eje) => piso * (nv + 1) + eje;
  for (let p = 0; p <= np; p++) for (let j = 0; j <= nv; j++) nudos.push({ x: xs[j], y: ys[p], fijo: p === 0, articulado: p === 0 && base === 'articulada' });
  const barras = [];
  for (let p = 0; p < np; p++) for (let j = 0; j <= nv; j++) barras.push({ tipo: 'columna', piso: p + 1, eje: j + 1, i: id(p, j), j: id(p + 1, j), A: bCol * hCol, I: fICol * bCol * hCol ** 3 / 12 });
  for (let p = 1; p <= np; p++) for (let j = 0; j < nv; j++) barras.push({ tipo: 'viga', piso: p, vano: j + 1, i: id(p, j), j: id(p, j + 1), A: bViga * hViga, I: fIViga * bViga * hViga ** 3 / 12 });
  barras.forEach(b => {
    const a = nudos[b.i], c = nudos[b.j];
    b.L = Math.hypot(c.x - a.x, c.y - a.y); b.c = (c.x - a.x) / b.L; b.s = (c.y - a.y) / b.L;
  });
  return { nudos, barras, E, nv, np, vanos, alturas, xs, ys, id, conCorte };
}

// phi = 12·E·I/(G·As·L²): deformación por corte (0 = sin corte). As = 5/6 A, G = E/(2(1+ν)), ν = 0.2.
function rigidezLocal(E, A, I, L, conCorte = false) {
  const phi = conCorte ? 12 * E * I / ((E / 2.4) * (5 / 6) * A * L * L) : 0;
  const a = E * A / L, b = 12 * E * I / (L ** 3 * (1 + phi)), c = 6 * E * I / (L ** 2 * (1 + phi)),
    d = (4 + phi) * E * I / (L * (1 + phi)), f = (2 - phi) * E * I / (L * (1 + phi));
  return [
    [a, 0, 0, -a, 0, 0], [0, b, c, 0, -b, c], [0, c, d, 0, -c, f],
    [-a, 0, 0, a, 0, 0], [0, -b, -c, 0, b, -c], [0, c, f, 0, -c, d]
  ];
}
function transformacion(c, s) {
  return [[c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]];
}
const mult = (A, B) => A.map(f => B[0].map((_, j) => f.reduce((s, x, k) => s + x * B[k][j], 0)));
const multV = (A, v) => A.map(f => f.reduce((s, x, k) => s + x * v[k], 0));
const trasp = (A) => A[0].map((_, j) => A.map(f => f[j]));

/**
 * Analiza un estado de carga.
 * cargas: { vigas: { 'piso-vano': w (T/m, hacia abajo) }, laterales: [{ piso, F (T, hacia la derecha) }] }
 * Devuelve, por barra, las fuerzas en los extremos y funciones M(x), V(x), N.
 */
export function analizar(m, cargas) {
  const nd = m.nudos.length * 3;
  const K = Array.from({ length: nd }, () => new Array(nd).fill(0));
  const F = new Array(nd).fill(0);
  const w = (b) => b.tipo === 'viga' ? (cargas.vigas?.[`${b.piso}-${b.vano}`] || 0) : 0;
  for (const b of m.barras) {
    const T = transformacion(b.c, b.s);
    const k = mult(mult(trasp(T), rigidezLocal(m.E, b.A, b.I, b.L, m.conCorte)), T);
    const g = [b.i * 3, b.i * 3 + 1, b.i * 3 + 2, b.j * 3, b.j * 3 + 1, b.j * 3 + 2];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) K[g[r]][g[c]] += k[r][c];
    const q = w(b);
    if (q) { // cargas nodales equivalentes (viga horizontal, carga hacia abajo)
      const eq = multV(trasp(T), [0, -q * b.L / 2, -q * b.L ** 2 / 12, 0, -q * b.L / 2, q * b.L ** 2 / 12]);
      g.forEach((gi, r) => { F[gi] += eq[r]; });
    }
  }
  for (const l of cargas.laterales || []) F[m.id(l.piso, 0) * 3] += l.F; // en el nudo izquierdo del piso
  const libres = [];
  m.nudos.forEach((n, i) => { if (!n.fijo) libres.push(i * 3, i * 3 + 1, i * 3 + 2); else if (n.articulado) libres.push(i * 3 + 2); });
  const Kr = libres.map(r => libres.map(c => K[r][c]));
  const dr = resolverSistema(Kr, libres.map(r => F[r]));
  const d = new Array(nd).fill(0);
  libres.forEach((g, k) => { d[g] = dr[k]; });
  return m.barras.map(b => {
    const T = transformacion(b.c, b.s);
    const g = [b.i * 3, b.i * 3 + 1, b.i * 3 + 2, b.j * 3, b.j * 3 + 1, b.j * 3 + 2];
    const q = w(b);
    const fl = multV(rigidezLocal(m.E, b.A, b.I, b.L, m.conCorte), multV(T, g.map(x => d[x])));
    const fijo = [0, q * b.L / 2, q * b.L ** 2 / 12, 0, q * b.L / 2, -q * b.L ** 2 / 12];
    const f = fl.map((x, r) => x + fijo[r]);
    // Convención: M positivo = tracción abajo en vigas (y en columnas, tracción en la cara derecha, mirando de abajo hacia arriba).
    const M = (x) => -f[2] + f[1] * x - q * x * x / 2;
    const V = (x) => f[1] - q * x;
    return { ...b, f, q, M, V, N: -f[0] };
  });
}

// Suma de resultados con factores: [{ r: resultados de analizar, k: factor }]
export function combinar(lista) {
  return lista[0].r.map((b, i) => ({
    ...b,
    M: (x) => lista.reduce((s, it) => s + it.k * it.r[i].M(x), 0),
    V: (x) => lista.reduce((s, it) => s + it.k * it.r[i].V(x), 0),
    N: lista.reduce((s, it) => s + it.k * it.r[i].N, 0)
  }));
}

// Patrones de carga viva para un vano (Cap. 2, Ej. 2.1): L+ = vano y alternos; L- = vano, el de la derecha y alternos.
export function patronesViva(nv, vano, lado = 'derecha') {
  const mas = [], menos = [];
  for (let j = 1; j <= nv; j++) if ((j - vano) % 2 === 0) mas.push(j);
  const otro = lado === 'derecha' ? vano + 1 : vano - 1;
  if (otro >= 1 && otro <= nv) {
    for (let j = 1; j <= nv; j++) {
      const dj = j - vano, dk = j - otro;
      if ((dj <= 0 && dj % 2 === 0 && lado === 'derecha') || (dk >= 0 && dk % 2 === 0 && lado === 'derecha')) menos.push(j);
      if ((dj >= 0 && dj % 2 === 0 && lado === 'izquierda') || (dk <= 0 && dk % 2 === 0 && lado === 'izquierda')) menos.push(j);
    }
  } else menos.push(...mas);
  return { mas, menos: [...new Set(menos)].sort((a, b) => a - b) };
}
