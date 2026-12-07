// Repetición espaciada a 1, 3 y 7 días.
// Acierto: la pregunta sube de caja y vuelve en 1, 3 o 7 días. Caja 3 = dominada (vuelve cada 7 días).
// Error: vuelve a la caja 0 y se repasa al día siguiente.
import { obtener, guardar, hoy, sumarDias, registrarDia } from './estado.js';

const INTERVALOS = [1, 3, 7];

export function registrarRespuesta(id, correcto) {
  const e = obtener();
  const s = e.preguntas[id] ||= { caja: 0, proxima: null, aciertos: 0, fallos: 0, ultima: null };
  if (correcto) {
    s.aciertos++;
    s.proxima = sumarDias(hoy(), INTERVALOS[Math.min(s.caja, 2)]);
    s.caja = Math.min(s.caja + 1, 3);
  } else {
    s.fallos++;
    s.caja = 0;
    s.proxima = sumarDias(hoy(), 1);
  }
  s.ultima = hoy();
  registrarDia();
  guardar();
}

export function estadoPregunta(id) { return obtener().preguntas[id] || null; }

// Devuelve las preguntas que tocan hoy (vencidas) y las nuevas, en ese orden.
export function colaDeRepaso(preguntas) {
  const h = hoy();
  const vencidas = [], nuevas = [];
  for (const p of preguntas) {
    const s = estadoPregunta(p.id);
    if (!s) nuevas.push(p);
    else if (s.proxima <= h) vencidas.push({ p, prox: s.proxima, caja: s.caja });
  }
  vencidas.sort((a, b) => a.prox.localeCompare(b.prox) || a.caja - b.caja);
  return { vencidas: vencidas.map(x => x.p), nuevas };
}

export function resumen(preguntas) {
  let vistas = 0, dominadas = 0, pendientes = 0;
  const h = hoy();
  for (const p of preguntas) {
    const s = estadoPregunta(p.id);
    if (!s) { pendientes++; continue; }
    vistas++;
    if (s.caja >= 3) dominadas++;
    if (s.proxima <= h) pendientes++;
  }
  return { total: preguntas.length, vistas, dominadas, pendientes };
}
