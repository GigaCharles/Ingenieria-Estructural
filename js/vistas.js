// Páginas del sitio. Cada función recibe (contenedor, D, parametros) donde D es todo el contenido cargado.
import { esc, tex, markdown, desplegables, dibujarEsquemas, pasosHTML, tablaHTML, tablaNormaHTML, textoMath, figurasModulo, bloqueDatos, bloqueResultado, activarFiguras } from './render.js';
import { figura, grafXY } from './dibujo.js';
import { mostrarPregunta, sesionPreguntas, barajar } from './preguntas.js';
import { colaDeRepaso, resumen, registrarRespuesta } from './repeticion.js';
import { obtener, ajuste, marcarVisto, racha, exportar, importar, reiniciar, registrarSimulacro } from './estado.js';
import { calculadora, practicaGuiada, leerTemporal } from './calculadora.js';
import { cargarModulo, completarEntradas } from './motor.js';
import { iconos } from './iconos.js';
import { modoEdificio } from './edificio.js';

// ---------- utilidades ----------
const enParcial = (x) => { const p = ajuste('parcial'); return p === 'todos' || x == null || x.parcial == null || String(x.parcial) === String(p); };
const temaDe = (D, id) => D.teoria.find(t => t.meta.id === id);
const preguntasFiltradas = (D) => D.preguntas.filter(enParcial);
const encabezado = (titulo, sub = '', migas = '') => `<div class="encabezado">${migas ? `<div class="migas">${migas}</div>` : ''}<h1>${esc(titulo)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;
const nombreParcial = () => ({ todos: 'todo el curso', 1: 'el primer parcial', 2: 'el segundo parcial' }[ajuste('parcial')]);
const barra = (v, t) => `<div class="progreso" title="${v} de ${t}"><span style="width:${t ? Math.round(v / t * 100) : 0}%"></span></div>`;
const vacio = (txt) => `<div class="tarjeta vacio">${txt}</div>`;

function entradasDeCaso(item, casoId) {
  if (!casoId || !item.casos) return item.entradas;
  const c = item.casos.find(x => x.id === casoId);
  return c ? { ...(item.entradasBase || {}), ...c.entradas } : item.entradas;
}
function buscarFuente(D, id) { return D.ejemplos.find(x => x.id === id) || D.tareas.find(x => x.id === id); }

// ---------- Inicio ----------
export function inicio(cont, D) {
  const ps = preguntasFiltradas(D);
  const cola = colaDeRepaso(ps);
  const n = D.config.practicaDiaria?.preguntas || 8;
  const deHoy = Math.min(n, cola.vencidas.length + cola.nuevas.length);
  const temas = D.teoria.filter(t => enParcial(t.meta));
  const nov = (D.novedades.split(/\n(?=## )/)[1] || '').trim();
  let html = encabezado('Práctica de hoy', `Estudiando ${nombreParcial()}. Unos ${D.config.practicaDiaria?.minutos || 12} minutos: preguntas de repaso y un ejercicio.`);
  if (D.errores.length) html += `<div class="mensaje error"><strong>Hay contenido con errores:</strong><ul class="lista-simple">${D.errores.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  html += `<div class="rejilla">
    <div class="tarjeta"><div class="suave peq">Para hoy</div><div class="numero-grande">${deHoy}</div><div class="suave peq">${cola.vencidas.length} de repaso · ${Math.max(0, deHoy - cola.vencidas.length)} nuevas · 1 ejercicio</div>
      <div class="acciones"><a class="boton primario" href="#/hoy">${deHoy ? 'Empezar' : 'Hacer un ejercicio'}</a></div></div>
    <div class="tarjeta"><div class="suave peq">Días seguidos practicando</div><div class="numero-grande">${racha()}</div><div class="suave peq">Repaso a 1, 3 y 7 días</div>
      <div class="acciones"><a class="boton" href="#/practica">Más práctica</a></div></div>
  </div>`;
  html += `<div class="tarjeta"><h2>Progreso por tema</h2>`;
  if (!temas.length) html += '<p class="suave">No hay temas para este parcial todavía.</p>';
  for (const t of temas) {
    const r = resumen(ps.filter(p => p.tema === t.meta.id));
    html += `<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:8px"><a href="#/tema/${esc(t.meta.id)}">${esc(t.meta.titulo)}</a><span class="peq suave">${r.dominadas}/${r.total} dominadas</span></div>${barra(r.dominadas, r.total)}</div>`;
  }
  html += `</div>`;
  if (nov) html += `<div class="tarjeta"><h2>Novedades</h2><div class="prosa">${markdown(nov.replace(/^## /, '### '))}</div></div>`;
  cont.innerHTML = html;
}

export async function hoy(cont, D) {
  const ps = preguntasFiltradas(D);
  const cola = colaDeRepaso(ps);
  const n = D.config.practicaDiaria?.preguntas || 8;
  const lista = [...cola.vencidas, ...barajar(cola.nuevas)].slice(0, n);
  const modulos = await modulosDelParcial(D);
  const ejercicio = modulos.length ? modulos[Math.floor(Math.random() * modulos.length)] : null;
  cont.innerHTML = encabezado('Práctica de hoy', 'Primero teoría, luego un ejercicio.', '<a href="#/">Inicio</a>') + '<div class="sesion"></div>';
  const fin = (acc) => {
    acc.innerHTML = ejercicio ? `<a class="boton primario" href="#/practica/ejercicio?aleatorio=${esc(ejercicio.id)}">Ejercicio del día: ${esc(ejercicio.nombre)}</a><a class="boton" href="#/">Inicio</a>` : '<a class="boton" href="#/">Inicio</a>';
  };
  if (!lista.length) { const s = cont.querySelector('.sesion'); s.innerHTML = `<div class="tarjeta"><p>No hay preguntas pendientes para hoy. Buen trabajo.</p><div class="acciones"></div></div>`; fin(s.querySelector('.acciones')); return; }
  sesionPreguntas(cont.querySelector('.sesion'), lista, { titulo: 'Práctica de hoy', alTerminar: fin });
}

async function modulosDelParcial(D) {
  const out = [];
  for (const id of D.indice.modulos || []) {
    try { const { modulo } = await cargarModulo(id); if (enParcial(modulo)) out.push(modulo); } catch (e) { /* módulo con error */ }
  }
  return out;
}

// ---------- Teoría ----------
export function teoria(cont, D) {
  const caps = D.indice.capitulos.filter(enParcial);
  let html = encabezado('Teoría', 'Resúmenes por capítulo, enlazados a ejemplos, tareas, práctica y calculadora.');
  for (const c of caps) {
    const temas = D.teoria.filter(t => String(t.meta.capitulo) === String(c.numero)).sort((a, b) => (a.meta.orden || 99) - (b.meta.orden || 99));
    const nombreCap = c.nombre ? esc(c.nombre) : `Capítulo ${c.numero}${c.titulo && !c.titulo.startsWith('Capítulo') ? ` · ${esc(c.titulo)}` : ''}`;
    html += `<details class="seccion" ${temas.length ? 'open' : ''}><summary><span>${nombreCap} <span class="chip">Parcial ${c.parcial}</span></span></summary><div class="cuerpo">`;
    if (!temas.length) html += '<p class="suave">Contenido en preparación.</p>';
    for (const t of temas) {
      const nq = D.preguntas.filter(p => p.tema === t.meta.id).length;
      html += `<a class="tarjeta" href="#/tema/${esc(t.meta.id)}" style="margin-bottom:8px"><strong>${esc(t.meta.titulo)}</strong><div class="chips"><span class="chip">${nq} preguntas</span>${t.meta.relacionados?.modulo ? '<span class="chip acento">Con calculadora</span>' : ''}</div></a>`;
    }
    html += `</div></details>`;
  }
  if (!caps.length) html += vacio('No hay capítulos para este parcial.');
  cont.innerHTML = html;
}

export function tema(cont, D, { id }) {
  const t = temaDe(D, id);
  if (!t) { cont.innerHTML = vacio('Tema no encontrado.'); return; }
  marcarVisto(id);
  const rel = t.meta.relacionados || {};
  const ejs = (rel.ejemplos || []).map(x => D.ejemplos.find(e => e.id === x)).filter(Boolean);
  const tas = (rel.tareas || []).map(x => D.tareas.find(e => e.id === x)).filter(Boolean);
  const nq = D.preguntas.filter(p => p.tema === id).length;
  cont.innerHTML = encabezado(t.meta.titulo, '', `<a href="#/teoria">Teoría</a> · ${isNaN(Number(t.meta.capitulo)) ? esc(D.indice.capitulos.find(c => String(c.numero) === String(t.meta.capitulo))?.nombre || t.meta.capitulo) : `Capítulo ${esc(t.meta.capitulo)}`}`) +
    `<div class="chips"><span class="chip">Parcial ${esc(t.meta.parcial)}</span><span class="chip">Fuente: ${esc(t.meta.fuente || '—')}</span></div>
     <div class="prosa cuerpo-tema">${markdown(t.cuerpo)}</div>
     <div class="tarjeta"><h2>Seguir con este tema</h2><div class="acciones">
       ${nq ? `<a class="boton primario" href="#/practica/tema/${esc(id)}">Practicar (${nq} preguntas)</a>` : ''}
       ${rel.modulo ? `<a class="boton" href="#/calculadora/${esc(rel.modulo)}">Calculadora</a>` : ''}
       ${ejs.map(e => `<a class="boton" href="#/ejemplo/${esc(e.id)}">${esc(e.titulo.split('·')[0].trim())}</a>`).join('')}
       ${tas.map(e => `<a class="boton" href="#/tarea/${esc(e.id)}">${esc(e.titulo.split('·')[0].trim())}</a>`).join('')}
     </div></div>`;
  const cuerpo = cont.querySelector('.cuerpo-tema');
  desplegables(cuerpo, 99);
  dibujarEsquemas(cuerpo);
  // Figuras de teoría hechas con los mismos componentes de la calculadora (bloque :::figura módulo {entradas}).
  const sistema = ajuste('unidades');
  cuerpo.querySelectorAll('.figura-modulo').forEach(async el => {
    try {
      const { modulo: m, tablas } = await cargarModulo(el.dataset.modulo);
      const e = completarEntradas(m, JSON.parse(el.dataset.entradas || '{}'));
      const r = m.resolver(e, tablas);
      const f = figurasModulo(m, e, r, sistema);
      const q = encodeURIComponent(JSON.stringify(JSON.parse(el.dataset.entradas || '{}')));
      el.innerHTML = `${f.datos.length ? `<h4 class="fig-grupo">Datos del problema</h4><div class="figs">${f.datos.join('')}</div>` : ''}${f.resultado.length ? `<h4 class="fig-grupo">Resultado</h4><div class="figs">${f.resultado.join('')}</div>` : ''}<p class="peq"><a href="#/calculadora/${esc(el.dataset.modulo)}?datos=${q}">Cambiar los datos en la calculadora</a></p>`;
      activarFiguras(el);
    } catch (err) { console.error(err); el.innerHTML = '<p class="suave peq">No se pudo dibujar esta figura.</p>'; }
  });
}

// ---------- Ejemplos y tareas ----------
function listaResueltos(cont, D, tipo) {
  const items = (tipo === 'ejemplo' ? D.ejemplos : D.tareas).filter(enParcial);
  const titulo = tipo === 'ejemplo' ? 'Ejemplos de clase' : 'Tareas resueltas';
  let html = encabezado(titulo, tipo === 'ejemplo' ? 'Resueltos paso a paso, como en el cuaderno.' : 'Resoluciones completas con tablas y gráficos.');
  html += items.length ? `<div class="rejilla">${items.map(x => `<a class="tarjeta" href="#/${tipo}/${esc(x.id)}"><strong>${esc(x.titulo)}</strong><p class="peq suave" style="margin:6px 0 0">${esc(x.fuente)}</p><div class="chips"><span class="chip">Parcial ${esc(x.parcial)}</span>${x.modulo ? '<span class="chip acento">Con calculadora</span>' : ''}</div></a>`).join('')}</div>` : vacio('Aún no hay elementos para este parcial.');
  cont.innerHTML = html;
}
export const ejemplos = (c, D) => listaResueltos(c, D, 'ejemplo');
export const tareas = (c, D) => listaResueltos(c, D, 'tarea');

async function detalleResuelto(cont, D, id, tipo) {
  const x = (tipo === 'ejemplo' ? D.ejemplos : D.tareas).find(e => e.id === id);
  if (!x) { cont.innerHTML = vacio('No encontrado.'); return; }
  marcarVisto(id);
  const t = x.tema ? temaDe(D, x.tema) : null;
  const sistema = ajuste('unidades');
  let html = encabezado(x.titulo, '', `<a href="#/${tipo === 'ejemplo' ? 'ejemplos' : 'tareas'}">${tipo === 'ejemplo' ? 'Ejemplos' : 'Tareas'}</a>${t ? ` · <a href="#/tema/${esc(t.meta.id)}">${esc(t.meta.titulo)}</a>` : ''}`);
  html += `<div class="chips"><span class="chip">Parcial ${esc(x.parcial)}</span><span class="chip">Fuente: ${esc(x.fuente)}</span></div>`;
  html += `<div class="tarjeta"><h2>Enunciado</h2><p>${textoMath(x.enunciado)}</p>`;
  if (x.datos?.length) html += tablaHTML({ columnas: ['Dato', 'Valor'], filas: x.datos.map(d => [d.nombre, d.valor]) });
  html += `</div><div class="zona-datos"></div><div class="tarjeta"><h2>Resolución</h2>${pasosHTML(x.pasos || [], { sistema })}</div><div class="zona-resultado"></div>`;
  if (x.comentario) html += `<div class="mensaje info">${textoMath(x.comentario)}</div>`;
  if (x.modulo) {
    html += `<div class="tarjeta"><h2>Practicar</h2>`;
    if (x.casos) html += `<p class="suave">Elija un caso para resolverlo paso a paso o abrirlo en la calculadora.</p>${tablaHTML({ columnas: ['Caso', '', ''], filas: [] }).replace('<tbody></tbody>', `<tbody>${x.casos.map(c => `<tr><td>${esc(c.nombre)}</td><td><a href="#/practica/ejercicio?desde=${esc(x.id)}&caso=${esc(c.id)}">Practicar</a></td><td><a href="#/calculadora/${esc(x.modulo)}?desde=${esc(x.id)}&caso=${esc(c.id)}">Calculadora</a></td></tr>`).join('')}</tbody>`)}`;
    else html += `<div class="acciones"><a class="boton primario" href="#/practica/ejercicio?desde=${esc(x.id)}">Resolverlo yo, paso a paso</a><a class="boton" href="#/calculadora/${esc(x.modulo)}?desde=${esc(x.id)}">Abrir en la calculadora</a></div>`;
    html += `</div>`;
  }
  cont.innerHTML = html;

  // Figuras declaradas en el archivo (sirven también para ejemplos y tareas sin calculadora):
  // figuras: [{ modulo, entradas | caso, objetivo, seccion: 'datos' | 'resultado' | 'ambas', titulo }]
  const figsDatos = [], figsRes = [];
  for (const fg of x.figuras || []) {
    try {
      const { modulo: mf, tablas: tf } = await cargarModulo(fg.modulo);
      const ef = completarEntradas(mf, { ...(fg.caso ? entradasDeCaso(x, fg.caso) : fg.entradas || {}), ...(fg.objetivo ? { objetivo: fg.objetivo } : {}) });
      const sec = fg.seccion || 'ambas';
      const rf = sec === 'datos' ? null : mf.resolver(ef, tf);
      const f = figurasModulo(mf, ef, rf, sistema);
      if (sec !== 'resultado') figsDatos.push(...f.datos);
      if (rf) figsRes.push(...f.resultado);
    } catch (err) { console.error(err); }
  }
  const pintarFiguras = () => {
    cont.querySelector('.zona-datos').innerHTML = bloqueDatos(figsDatos);
    cont.querySelector('.zona-resultado').innerHTML = bloqueResultado(figsRes);
    activarFiguras(cont);
  };
  if (!x.modulo) {
    // Sin calculadora: gráficos con series fijas escritas en el archivo.
    for (const g of x.graficos || []) if (g.series) { try { figsRes.push(figura(g.titulo || '', grafXY(g, sistema), { nota: g.nota || '' })); } catch (err) { console.error(err); } }
    pintarFiguras(); return;
  }
  const { modulo: m, tablas } = await cargarModulo(x.modulo);
  const correr = (entradas, objetivo) => m.resolver(completarEntradas(m, { ...entradas, ...(objetivo ? { objetivo } : {}) }), tablas);
  const entradasPrincipales = x.entradas || (x.casos ? entradasDeCaso(x, x.casos[0].id) : {});
  // tablas generadas por el módulo dentro de los pasos
  (x.pasos || []).forEach((p, k) => {
    if (!p.tablasModulo) return;
    const zona = cont.querySelector(`.tablas-modulo[data-indice="${k + 1}"]`);
    if (!zona) return;
    zona.innerHTML = p.tablasModulo.map(tm => {
      const caso = x.casos?.find(c => c.id === tm.caso);
      const r = correr(entradasDeCaso(x, tm.caso), tm.objetivo);
      const paso = r.pasos.find(q => q.id === tm.paso);
      return `<details class="seccion"><summary>${esc(caso ? caso.nombre : tm.caso)}</summary><div class="cuerpo">${paso?.tabla ? tablaHTML(paso.tabla) : '<p class="suave">Sin tabla.</p>'}</div></details>`;
    }).join('');
  });
  // Figuras con los MISMOS componentes de la calculadora, con los datos de este ejercicio.
  const graf = (x.graficos && x.graficos.length) ? x.graficos : [{ tipo: 'modulo' }];
  const casosDatos = [...new Set(graf.filter(g => g.tipo === 'modulo' && g.caso).map(g => g.caso))];
  if (!(x.figuras || []).some(f => (f.seccion || 'ambas') !== 'resultado')) {
    if (casosDatos.length > 1) {
      const vistos = new Set();
      for (const c of casosDatos) {
        const ec = completarEntradas(m, entradasDeCaso(x, c));
        const clave = JSON.stringify(m.dibujarDatos ? m.dibujarDatos.length : 0) + JSON.stringify(ec);
        if (vistos.has(clave)) continue; vistos.add(clave);
        figsDatos.push(...figurasModulo(m, ec, null, sistema).datos);
      }
    } else figsDatos.push(...figurasModulo(m, completarEntradas(m, casosDatos.length ? entradasDeCaso(x, casosDatos[0]) : entradasPrincipales), null, sistema).datos);
  }
  for (const g of graf) {
    try {
      if (g.tipo === 'modulo') {
        const e2 = completarEntradas(m, { ...(g.caso ? entradasDeCaso(x, g.caso) : entradasPrincipales), ...(g.objetivo ? { objetivo: g.objetivo } : {}) });
        const r = m.resolver(e2, tablas);
        if (g.indices) {
          const lista = g.indices.map(k => r.graficos[k]).filter(Boolean).map(gr => ({ ...gr, titulo: g.titulo && g.indices.length === 1 ? g.titulo : gr.titulo }));
          figsRes.push(...figurasModulo({ ...m, dibujarResultado: null }, e2, { ...r, graficos: lista }, sistema).resultado);
        } else figsRes.push(...figurasModulo(m, e2, r, sistema).resultado);
      } else if (g.tipo === 'casos') {
        const series = g.series.map(s => {
          const r = correr(entradasDeCaso(x, s.caso), g.objetivo || 'inelastico');
          return { nombre: s.nombre, puntos: r.series[s.serie] || [], color: s.color, discontinua: s.discontinua };
        });
        figsRes.push(figura(g.titulo || '', grafXY({ ...g, series }, sistema)));
      } else if (g.series) figsRes.push(figura(g.titulo || '', grafXY(g, sistema)));
    } catch (err) { console.error(err); }
  }
  pintarFiguras();
}
export const ejemplo = (c, D, p) => detalleResuelto(c, D, p.id, 'ejemplo');
export const tarea = (c, D, p) => detalleResuelto(c, D, p.id, 'tarea');

// ---------- Práctica ----------
export async function practica(cont, D) {
  const ps = preguntasFiltradas(D);
  const cola = colaDeRepaso(ps);
  const temas = D.teoria.filter(t => enParcial(t.meta));
  let html = encabezado('Práctica', `Teoría con repaso espaciado y ejercicios con la calculadora. Mostrando ${nombreParcial()}.`);
  html += `<h2>Teoría</h2><div class="rejilla">
    <a class="tarjeta" href="#/practica/repaso"><strong>Repaso pendiente</strong><div class="numero-grande">${cola.vencidas.length}</div><p class="peq suave" style="margin:0">Preguntas que tocan hoy</p></a>
    <a class="tarjeta" href="#/practica/tarjetas"><strong>Tarjetas</strong><p class="peq suave">Pregunta al frente, respuesta atrás. Usted califica si la sabía.</p></a>
    <a class="tarjeta" href="#/practica/simulacro"><strong>Simulacro de examen</strong><p class="peq suave">Con tiempo, al estilo del profesor. Corrección al entregar.</p></a>
  </div>`;
  html += `<div class="tarjeta"><h3>Por tema</h3>${temas.map(t => { const q = ps.filter(p => p.tema === t.meta.id); const r = resumen(q); return q.length ? `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><a href="#/practica/tema/${esc(t.meta.id)}">${esc(t.meta.titulo)}</a><span class="peq suave">${q.length} preguntas · ${r.dominadas} dominadas</span></div>${barra(r.dominadas, r.total)}</div>` : ''; }).join('') || '<p class="suave">Sin preguntas para este parcial.</p>'}</div>`;
  html += `<h2>Ejercicios</h2><div class="rejilla"><a class="tarjeta" href="#/practica/ejercicios"><strong>Banco de ejercicios</strong><p class="peq suave" style="margin:0">De clase, de tarea, aleatorios y planteados por usted.</p></a></div>`;
  cont.innerHTML = html;
}

export function practicaTema(cont, D, { id }) {
  const t = temaDe(D, id);
  const q = D.preguntas.filter(p => p.tema === id);
  cont.innerHTML = encabezado(t ? t.meta.titulo : 'Tema', 'Todas las preguntas del tema, en orden aleatorio.', '<a href="#/practica">Práctica</a>') + '<div class="sesion"></div>';
  if (!q.length) { cont.querySelector('.sesion').innerHTML = vacio('Este tema aún no tiene preguntas.'); return; }
  sesionPreguntas(cont.querySelector('.sesion'), barajar(q), { titulo: 'Práctica del tema', alTerminar: (a) => { a.innerHTML = `<a class="boton primario" href="#/practica/tema/${esc(id)}">Otra vez</a><a class="boton" href="#/tema/${esc(id)}">Volver a la teoría</a>`; } });
}

export function repaso(cont, D) {
  const cola = colaDeRepaso(preguntasFiltradas(D));
  cont.innerHTML = encabezado('Repaso pendiente', 'Preguntas que tocan hoy según su calendario de repaso.', '<a href="#/practica">Práctica</a>') + '<div class="sesion"></div>';
  const s = cont.querySelector('.sesion');
  if (!cola.vencidas.length) { s.innerHTML = `<div class="tarjeta"><p>No hay repasos pendientes hoy.</p><div class="acciones">${cola.nuevas.length ? `<a class="boton primario" href="#/hoy">Ver preguntas nuevas</a>` : ''}<a class="boton" href="#/practica">Volver</a></div></div>`; return; }
  sesionPreguntas(s, cola.vencidas, { titulo: 'Repaso', alTerminar: (a) => { a.innerHTML = '<a class="boton" href="#/practica">Volver a práctica</a>'; } });
}

export function tarjetas(cont, D) {
  const lista = barajar(preguntasFiltradas(D));
  let i = 0, volteada = false;
  cont.innerHTML = encabezado('Tarjetas', 'Toque la tarjeta para ver la respuesta y luego califíquese.', '<a href="#/practica">Práctica</a>') + '<div class="zona"></div>';
  const zona = cont.querySelector('.zona');
  const letras = 'abcdefghij';
  const respuesta = (p) => {
    if (p.tipo === 'vf') return p.respuesta ? 'Verdadero' : 'Falso';
    if (p.tipo === 'completar') return p.respuesta?.valor ?? p.respuesta;
    if (p.tipo === 'ordenar') return p.respuesta.map((k, j) => `${j + 1}. ${p.opciones[k]}`).join('<br>');
    if (p.tipo === 'relacionar') return p.opciones.izquierda.map((iz, k) => `${esc(iz)} → ${esc(p.opciones.derecha[p.respuesta[k]])}`).join('<br>');
    return `${letras[p.respuesta]}) ${textoMath(p.opciones[p.respuesta])}`;
  };
  const dibujar = () => {
    if (!lista.length) { zona.innerHTML = vacio('No hay preguntas para este parcial.'); return; }
    if (i >= lista.length) { zona.innerHTML = `<div class="tarjeta vacio"><p>Terminó el mazo.</p><a class="boton primario" href="#/practica/tarjetas">Barajar otra vez</a></div>`; return; }
    const p = lista[i];
    const ops = Array.isArray(p.opciones) && p.tipo !== 'ordenar' ? `<div class="peq suave" style="text-align:left;margin-top:10px">${p.opciones.map((o, k) => `${letras[k]}) ${textoMath(o)}`).join('<br>')}</div>` : '';
    zona.innerHTML = `<div class="chips"><span class="chip acento">${i + 1} de ${lista.length}</span></div>
      <div class="tarjeta flashcard" tabindex="0" role="button" aria-label="Voltear tarjeta">${volteada ? `<div class="pregunta-tipo">Respuesta</div><div class="pregunta-enunciado">${respuesta(p)}</div><p class="suave">${textoMath(p.explicacion || '')}</p><p class="peq suave">${esc(p.fuente || '')}</p>` : `<div class="pregunta-tipo">Pregunta</div><div class="pregunta-enunciado">${textoMath(p.enunciado)}</div>${ops}<p class="peq suave" style="margin-top:12px">Toque para ver la respuesta</p>`}</div>
      ${volteada ? '<div class="acciones"><button class="boton primario si">La sabía</button><button class="boton no">No la sabía</button></div>' : ''}`;
    const fc = zona.querySelector('.flashcard');
    const voltear = () => { volteada = !volteada; dibujar(); };
    fc.addEventListener('click', voltear);
    fc.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); voltear(); } });
    zona.querySelector('.si')?.addEventListener('click', () => { registrarRespuesta(p.id, true); i++; volteada = false; dibujar(); });
    zona.querySelector('.no')?.addEventListener('click', () => { registrarRespuesta(p.id, false); i++; volteada = false; dibujar(); });
  };
  dibujar();
}

let relojSimulacro = null;
export function detenerReloj() { if (relojSimulacro) { clearInterval(relojSimulacro); relojSimulacro = null; } }

export function simulacro(cont, D) {
  const cfg = D.config.simulacro || { preguntas: 10, minutos: 15 };
  const disponibles = preguntasFiltradas(D);
  cont.innerHTML = encabezado('Simulacro de examen', 'Responda todo y entregue. La corrección aparece al final, como en el examen.', '<a href="#/practica">Práctica</a>') +
    `<div class="tarjeta"><div class="campos">
      <div class="campo"><label for="sim-n">Preguntas</label><div class="entrada-unidad"><input id="sim-n" type="number" min="1" max="${disponibles.length}" value="${Math.min(cfg.preguntas, disponibles.length)}"></div><div class="ayuda">Disponibles: ${disponibles.length}</div></div>
      <div class="campo"><label for="sim-t">Tiempo</label><div class="entrada-unidad"><input id="sim-t" type="number" min="1" max="120" value="${cfg.minutos}"><span class="unidad">min</span></div></div>
    </div><div class="acciones"><button class="boton primario empezar" ${disponibles.length ? '' : 'disabled'}>Empezar</button></div></div><div class="examen"></div>`;
  cont.querySelector('.empezar').addEventListener('click', () => {
    const n = Math.max(1, Math.min(disponibles.length, Number(cont.querySelector('#sim-n').value) || 10));
    const minutos = Math.max(1, Number(cont.querySelector('#sim-t').value) || 15);
    const lista = barajar(disponibles).slice(0, n);
    const ex = cont.querySelector('.examen');
    cont.querySelector('.tarjeta').remove();
    ex.innerHTML = `<div class="tarjeta" style="position:sticky;top:64px;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Tiempo restante: <span class="cronometro"></span></span><button class="boton primario entregar">Entregar</button></div><div class="lista"></div><div class="acciones"><button class="boton primario entregar">Entregar</button></div>`;
    const controles = lista.map(p => mostrarPregunta(ex.querySelector('.lista'), p, { examen: true }));
    const inicioT = Date.now();
    let fin = inicioT + minutos * 60000, entregado = false;
    const crono = ex.querySelector('.cronometro');
    const tic = () => {
      const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
      crono.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (s <= 0) entregar();
    };
    const entregar = () => {
      if (entregado) return; entregado = true; detenerReloj();
      let bien = 0;
      controles.forEach((c, k) => { c.revelar(); const ok = c.correcto(); if (ok) bien++; registrarRespuesta(lista[k].id, ok); });
      const seg = Math.round((Date.now() - inicioT) / 1000);
      registrarSimulacro(bien, lista.length, seg);
      ex.querySelectorAll('.entregar').forEach(b => b.remove());
      ex.insertAdjacentHTML('afterbegin', `<div class="tarjeta"><h2>Resultado: ${bien} / ${lista.length}</h2><p>Nota sobre 10: <strong>${(bien / lista.length * 10).toFixed(1)}</strong> · Tiempo: ${Math.floor(seg / 60)} min ${seg % 60} s</p><p class="suave">Revise abajo la corrección de cada pregunta.</p><div class="acciones"><a class="boton primario" href="#/practica/simulacro">Otro simulacro</a><a class="boton" href="#/practica">Práctica</a></div></div>`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    ex.querySelectorAll('.entregar').forEach(b => b.addEventListener('click', () => {
      const sin = controles.filter(c => !c.respondida()).length;
      if (sin && !confirm(`Quedan ${sin} preguntas sin responder. ¿Entregar de todas formas?`)) return;
      entregar();
    }));
    detenerReloj();
    relojSimulacro = setInterval(tic, 1000); tic();
  });
}

// ---------- Banco de ejercicios ----------
export async function ejercicios(cont, D, { filtro = 'todos' }) {
  const items = [];
  for (const x of D.ejemplos.filter(enParcial)) if (x.modulo && x.entradas) items.push({ tipo: 'clase', titulo: x.titulo, enlace: `#/practica/ejercicio?desde=${x.id}`, fuente: x.fuente });
  for (const x of D.tareas.filter(enParcial)) {
    if (!x.modulo) continue;
    if (x.casos) x.casos.forEach(c => items.push({ tipo: 'tarea', titulo: `${x.titulo.split('·')[0].trim()} · ${c.nombre}`, enlace: `#/practica/ejercicio?desde=${x.id}&caso=${c.id}`, fuente: x.fuente }));
    else if (x.entradas) items.push({ tipo: 'tarea', titulo: x.titulo, enlace: `#/practica/ejercicio?desde=${x.id}`, fuente: x.fuente });
  }
  for (const m of await modulosDelParcial(D)) {
    items.push({ tipo: 'aleatorio', titulo: `Aleatorio · ${m.nombre}`, enlace: `#/practica/ejercicio?aleatorio=${m.id}`, fuente: 'Datos nuevos cada vez' });
    items.push({ tipo: 'propio', titulo: `Plantéalo tú · ${m.nombre}`, enlace: `#/calculadora/${m.id}`, fuente: 'Ingrese sus datos y pulse «Practicar con estos datos»' });
  }
  const nombres = { todos: 'Todos', clase: 'De clase', tarea: 'De tarea', aleatorio: 'Aleatorios', propio: 'Plantéalo tú' };
  const vis = items.filter(x => filtro === 'todos' || x.tipo === filtro);
  cont.innerHTML = encabezado('Banco de ejercicios', 'Se resuelven paso a paso: usted escribe cada valor y el sitio lo revisa (±2 %).', '<a href="#/practica">Práctica</a>') +
    `<div class="segmentado" style="flex-wrap:wrap;margin-bottom:14px">${Object.entries(nombres).map(([k, v]) => `<button aria-pressed="${k === filtro}" data-f="${k}">${v}</button>`).join('')}</div>` +
    (vis.length ? `<div class="rejilla">${vis.map(x => `<a class="tarjeta" href="${esc(x.enlace)}"><span class="chip">${nombres[x.tipo]}</span><p style="margin:8px 0 4px"><strong>${esc(x.titulo)}</strong></p><p class="peq suave" style="margin:0">${esc(x.fuente)}</p></a>`).join('')}</div>` : vacio('No hay ejercicios de este tipo para el parcial elegido.'));
  cont.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { location.hash = `#/practica/ejercicios?filtro=${b.dataset.f}`; }));
}

export async function ejercicio(cont, D, q) {
  cont.innerHTML = encabezado('Ejercicio guiado', '', '<a href="#/practica/ejercicios">Banco de ejercicios</a>') + '<div class="zona"></div>';
  const zona = cont.querySelector('.zona');
  let moduloId, entradas, titulo = 'Ejercicio', origen = '';
  if (q.desde) {
    const x = buscarFuente(D, q.desde);
    if (!x) { zona.innerHTML = vacio('Ejercicio no encontrado.'); return; }
    moduloId = x.modulo; entradas = entradasDeCaso(x, q.caso);
    const caso = x.casos?.find(c => c.id === q.caso);
    titulo = caso ? caso.nombre : x.titulo; origen = x.titulo.split('·')[0].trim();
  } else if (q.aleatorio) {
    moduloId = q.aleatorio;
    const { modulo } = await cargarModulo(moduloId);
    entradas = modulo.aleatorio(); titulo = 'Ejercicio aleatorio'; origen = 'Aleatorio';
  } else if (q.propio) {
    moduloId = q.propio; entradas = leerTemporal(); titulo = 'Su ejercicio'; origen = 'Plantéalo tú';
    if (!entradas) { location.hash = `#/calculadora/${moduloId}`; return; }
  } else { zona.innerHTML = vacio('Elija un ejercicio del banco.'); return; }
  await practicaGuiada(zona, moduloId, entradas, { titulo, origen });
  zona.insertAdjacentHTML('beforeend', `<div class="acciones">${q.aleatorio ? `<a class="boton primario" href="#/practica/ejercicio?aleatorio=${esc(moduloId)}&n=${Date.now()}">Otro aleatorio</a>` : ''}<a class="boton" href="#/practica/ejercicios">Banco de ejercicios</a></div>`);
}

// ---------- Calculadora ----------
export async function calculadoras(cont, D) {
  const ms = await modulosDelParcial(D);
  cont.innerHTML = encabezado('Calculadora', 'Cada calculadora muestra todos los pasos, con la norma y la sección.') +
    (ms.length ? `<div class="rejilla">${ms.map(m => `<a class="tarjeta" href="#/calculadora/${esc(m.id)}"><strong>${esc(m.nombre)}</strong><div class="chips">${m.normas.map(n => `<span class="chip">${esc(n)}</span>`).join('')}</div></a>`).join('')}</div>` : vacio('No hay calculadoras para este parcial todavía.')) +
    `<a class="tarjeta" href="#/edificio"><strong>Modo edificio</strong><p class="peq suave" style="margin:4px 0 0">Pesos → espectro → cortante basal → distribución vertical → portal → derivas → diseño preliminar.</p></a>`;
}

export async function calculadoraModulo(cont, D, q) {
  let entradas = null, titulo = '';
  if (q.desde) { const x = buscarFuente(D, q.desde); if (x) { entradas = entradasDeCaso(x, q.caso); titulo = x.titulo; } }
  else if (q.datos) { try { entradas = JSON.parse(decodeURIComponent(q.datos)); titulo = 'la figura de teoría'; } catch (e) { /* datos dañados */ } }
  let nombre = q.id;
  try { nombre = (await cargarModulo(q.id)).modulo.nombre; } catch (e) { cont.innerHTML = vacio('Calculadora no encontrada.'); return; }
  cont.innerHTML = encabezado(nombre, titulo ? `Datos cargados de: ${esc(titulo)}` : 'Elija la norma y lo que quiere calcular.', '<a href="#/calculadora">Calculadora</a>') + '<div class="zona"></div>';
  await calculadora(cont.querySelector('.zona'), q.id, entradas, { alPracticar: () => { location.hash = `#/practica/ejercicio?propio=${q.id}&n=${Date.now()}`; } });
}

export async function edificio(cont) {
  cont.innerHTML = encabezado('Modo edificio', 'Un edificio completo, de los pesos al diseño preliminar.', '<a href="#/calculadora">Calculadora</a>') + '<div class="zona"></div>';
  await modoEdificio(cont.querySelector('.zona'));
}

// ---------- Formulario y tablas ----------
export function formulario(cont, D, { q = '' }) {
  cont.innerHTML = encabezado('Formulario y tablas', 'Fórmulas y tablas de norma con su sección. Escriba para buscar.') +
    `<input class="buscador" type="search" placeholder="Buscar: Fa, Tc, Cs mínimo, importancia…" value="${esc(q)}" aria-label="Buscar en el formulario"><div class="res" style="margin-top:14px"></div>`;
  const inp = cont.querySelector('.buscador'), res = cont.querySelector('.res');
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const dibujar = () => {
    const t = norm(inp.value.trim());
    const coincide = (...xs) => !t || xs.some(x => norm(x).includes(t));
    let html = '';
    for (const f of D.formulario.filter(enParcial)) {
      const fs = f.formulas.filter(x => coincide(x.nombre, x.norma, x.formula, f.titulo));
      if (!fs.length) continue;
      html += `<h2>${esc(f.titulo)}</h2>` + fs.map(x => `<div class="tarjeta"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${esc(x.nombre)}</strong><span class="chip">${esc(x.norma)}</span></div><div class="formula" style="overflow-x:auto">${tex(x.formula, true)}</div>${x.tema ? `<a class="peq" href="#/tema/${esc(x.tema)}">Ver teoría</a>` : ''}</div>`).join('');
    }
    for (const archivo of D.tablas.filter(enParcial)) {
      const ts = archivo.tablas.filter(tb => coincide(tb.titulo, tb.norma, tb.id, archivo.nombre, JSON.stringify(tb.filas)));
      if (!ts.length) continue;
      html += `<h2>Tablas · ${esc(archivo.nombre)}</h2>` + ts.map(tb => `<div class="tarjeta"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${esc(tb.titulo)}</strong><span class="chip">${esc(tb.norma)}</span></div>${tablaNormaHTML(tb)}${(tb.notas || []).map(n => `<p class="peq suave">${esc(n)}</p>`).join('')}<p class="peq suave">Fuente: ${esc(tb.fuente)}</p></div>`).join('');
    }
    res.innerHTML = html || vacio('Sin resultados.');
  };
  inp.addEventListener('input', dibujar);
  dibujar();
}

export function guias(cont, D) {
  cont.innerHTML = encabezado('Guías SAP2000 y PRISM', 'Paso a paso de los programas usados en clase.') +
    (D.indice.guias?.length ? '' : vacio('Las guías de SAP2000 (Capítulo 5, Parte 2) y PRISM (Tarea 5) se agregarán en las próximas fases.'));
}

// ---------- Progreso ----------
export function progreso(cont, D) {
  const e = obtener();
  const filas = D.teoria.map(t => { const r = resumen(D.preguntas.filter(p => p.tema === t.meta.id)); return [t.meta.titulo, r.total, r.vistas, r.dominadas, r.pendientes]; });
  const ej = Object.entries(e.ejercicios).map(([m, r]) => [m, r.intentos, `${r.pasosBien}/${r.pasosTotal}`, r.ultima]);
  const sims = e.simulacros.slice(-5).reverse().map(s => [s.fecha, `${s.puntaje}/${s.total}`, `${Math.round(s.segundos / 60)} min`]);
  cont.innerHTML = encabezado('Mi progreso', 'Se guarda solo en este navegador. Exporte un respaldo para pasarlo a otro dispositivo.') +
    `<div class="tarjeta"><h2>Preguntas por tema</h2>${tablaHTML({ columnas: ['Tema', 'Total', 'Vistas', 'Dominadas', 'Pendientes'], filas })}</div>
     <div class="tarjeta"><h2>Ejercicios</h2>${ej.length ? tablaHTML({ columnas: ['Módulo', 'Ejercicios', 'Pasos al primer intento', 'Último'], filas: ej }) : '<p class="suave">Aún no hay ejercicios.</p>'}</div>
     <div class="tarjeta"><h2>Simulacros</h2>${sims.length ? tablaHTML({ columnas: ['Fecha', 'Puntaje', 'Tiempo'], filas: sims }) : '<p class="suave">Aún no hay simulacros.</p>'}</div>
     <div class="tarjeta"><h2>Respaldo</h2><div class="acciones"><button class="boton primario exportar">Exportar progreso</button><label class="boton">Importar progreso<input type="file" accept=".json,application/json" class="oculto importar"></label><button class="boton reiniciar">Borrar progreso</button></div><div class="msg"></div></div>`;
  cont.querySelector('.exportar').addEventListener('click', exportar);
  cont.querySelector('.importar').addEventListener('change', async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try { await importar(f); cont.querySelector('.msg').innerHTML = '<div class="mensaje ok">Progreso importado.</div>'; setTimeout(() => progreso(cont, D), 800); }
    catch (err) { cont.querySelector('.msg').innerHTML = `<div class="mensaje error">${esc(err.message)}</div>`; }
  });
  cont.querySelector('.reiniciar').addEventListener('click', () => { if (confirm('¿Borrar todo el progreso de este navegador? No se puede deshacer.')) { reiniciar(); progreso(cont, D); } });
}

export function reportar(cont, D) {
  const url = D.config.enlaceReporte;
  cont.innerHTML = encabezado('Reportar un error', 'Si encuentra un valor, fórmula o explicación incorrecta, avísenos.') +
    (url ? `<div class="tarjeta"><p>Indique la página, el valor que cree incorrecto y la fuente (archivo y página).</p><a class="boton primario" href="${esc(url)}" target="_blank" rel="noopener">Abrir formulario</a></div>` : vacio('El formulario de reportes aún no está configurado.'));
}

export const iconoDe = iconos;
