import { cargarModulo, completarEntradas, comparar, leerRuta, rutaSitio } from '../js/motor.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const etiqueta = { ok: 'Coincide', aprox: 'Dentro de ±2 %', falla: 'No coincide' };

async function ejecutarArchivo(id) {
  const r = await fetch(`${id}.json`);
  if (!r.ok) return null;
  const def = await r.json();
  const { modulo, tablas } = await cargarModulo(def.modulo);
  const salida = [];
  for (const caso of def.casos) {
    const variantes = caso.variantes || [{}];
    const filas = [];
    for (const v of variantes) {
      const e = completarEntradas(modulo, { ...caso.entradas, ...(v.entradas || {}) });
      const etiquetaVar = v.entradas ? Object.entries(v.entradas).map(([k, x]) => `${k} = ${x}`).join(', ') : '';
      let res;
      try { res = modulo.resolver(e, tablas); } catch (err) { filas.push({ variante: etiquetaVar, clave: 'resolver()', esperado: '', calculado: 'Error: ' + err.message, estado: 'falla' }); continue; }
      const esperados = { ...(v.resultados ? {} : caso.resultados), ...(v.resultados || {}) };
      for (const [clave, esp] of Object.entries(esperados)) {
        const calc = leerRuta(res.resultados, clave);
        const c = (typeof calc === 'number') ? comparar(calc, esp) : { estado: 'falla', relativa: NaN };
        filas.push({ variante: etiquetaVar, clave, esperado: esp, calculado: calc, ...c });
      }
      for (const p of [...(v.puntos ? [] : caso.puntos || []), ...(v.puntos || [])]) {
        const calc = modulo.evaluar(e, tablas, p.T)[p.serie];
        const c = (typeof calc === 'number') ? comparar(calc, p.esperado) : { estado: 'falla', relativa: NaN };
        filas.push({ variante: etiquetaVar, clave: `${p.serie} (T = ${p.T} s)`, esperado: p.esperado, calculado: calc, ...c });
      }
    }
    salida.push({ caso, filas });
  }
  return { def, salida };
}

async function principal() {
  const indice = await (await fetch(rutaSitio('contenido/indice.json'))).json();
  const cont = document.getElementById('resultado');
  let html = '';
  const total = { ok: 0, aprox: 0, falla: 0 };
  for (const id of indice.modulos || []) {
    const r = await ejecutarArchivo(id);
    if (!r) { html += `<h2>Módulo ${esc(id)}</h2><p class="falla">Sin archivo de pruebas (pruebas/${esc(id)}.json).</p>`; continue; }
    html += `<h2>Módulo ${esc(id)}</h2>`;
    for (const { caso, filas } of r.salida) {
      filas.forEach(f => total[f.estado]++);
      const peor = filas.some(f => f.estado === 'falla') ? 'falla' : filas.some(f => f.estado === 'aprox') ? 'aprox' : 'ok';
      html += `<h2 class="${peor}">${esc(caso.nombre)}</h2><p class="suave">Fuente: ${esc(caso.fuente)}</p>`;
      html += `<div class="tabla"><table><thead><tr><th>Caso</th><th>Valor</th><th>Esperado</th><th>Calculado</th><th>Diferencia</th><th>Estado</th></tr></thead><tbody>`;
      for (const f of filas) {
        const calc = typeof f.calculado === 'number' ? f.calculado.toFixed(4) : esc(f.calculado);
        const dif = Number.isFinite(f.relativa) ? (f.relativa * 100).toFixed(2) + ' %' : '—';
        html += `<tr><td>${esc(f.variante)}</td><td>${esc(f.clave)}</td><td>${esc(f.esperado)}</td><td>${calc}</td><td>${dif}</td><td class="${f.estado}">${etiqueta[f.estado]}</td></tr>`;
      }
      html += `</tbody></table></div>`;
      if (caso.explicacion) html += `<p class="nota">${esc(caso.explicacion)}</p>`;
    }
  }
  cont.innerHTML = `<div class="resumen"><span class="ok">Coinciden: ${total.ok}</span><span class="aprox">Dentro de ±2 %: ${total.aprox}</span><span class="falla">No coinciden: ${total.falla}</span></div>` + html;
  document.body.dataset.total = JSON.stringify(total);
}

principal().catch(err => { document.getElementById('resultado').innerHTML = `<p class="falla">Error: ${esc(err.message)}</p>`; });
