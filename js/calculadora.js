// Calculadora y práctica guiada: el MISMO módulo sirve para ambas.
import { cargarModulo, completarEntradas, campoVisible, dentroDeTolerancia } from './motor.js';
import { esc, tex, pasosHTML, destruirGraficos, formatear, tablaHTML, figurasModulo, bloqueDatos, bloqueResultado, activarFiguras } from './render.js';
import { mostrar, aSI, etiqueta } from './unidades.js';
import { ajuste, registrarEjercicio } from './estado.js';

const temporal = { entradas: null }; // datos de "plantéalo tú"
export function guardarTemporal(e) { temporal.entradas = { ...e }; }
export function leerTemporal() { return temporal.entradas; }

export function campoHTML(c, valor, sistema) {
  const id = `campo-${c.id}`;
  const uni = c.unidad ? `<span class="unidad">${esc(etiqueta(c.unidad, sistema))}</span>` : '';
  let control;
  if (c.tipo === 'opcion') {
    control = `<select id="${id}" data-campo="${c.id}">${c.opciones.map(o => `<option value="${esc(o.valor)}" ${String(o.valor) === String(valor) ? 'selected' : ''}>${esc(o.texto)}</option>`).join('')}</select>`;
  } else if (c.tipo === 'texto') {
    // Texto largo (p. ej. un acelerograma). Se puede pegar o cargar desde un archivo del equipo (no se sube a ningún servidor).
    const lineas = String(valor || '').split('\n').length;
    control = `<div class="texto-largo"><textarea id="${id}" data-campo="${c.id}" rows="6" spellcheck="false" placeholder="${esc(c.placeholder || '')}">${esc(valor || '')}</textarea>
      <label class="boton chico cargar-archivo">Cargar archivo .txt<input type="file" accept=".txt,.csv,.dat,.at2" data-archivo-para="${id}" hidden></label>
      <span class="peq suave contador">${valor ? `${lineas} líneas` : ''}</span></div>`;
  } else if (c.tipo === 'lista') {
    const arr = Array.isArray(valor) ? valor : [];
    const vtxt = arr.map(x => String(Number(Number(mostrar(Number(x), c.unidad, sistema).valor).toFixed(6)))).join('; ');
    control = `<input id="${id}" data-campo="${c.id}" type="text" inputmode="decimal" autocomplete="off" value="${esc(vtxt)}" placeholder="p. ej. 4; 3; 3">`;
  } else {
    const v = (valor === '' || valor == null) ? '' : mostrar(Number(valor), c.unidad, sistema).valor;
    const vtxt = v === '' ? '' : String(Number(Number(v).toFixed(6)));
    control = `<input id="${id}" data-campo="${c.id}" type="number" inputmode="decimal" step="any" value="${esc(vtxt)}" ${c.opcional ? 'placeholder="(vacío)"' : ''}>`;
  }
  const rango = (c.tipo === 'numero' && c.min !== undefined) ? `Rango: ${c.min} a ${c.max}`
    : c.tipo === 'lista' ? 'Separe los valores con punto y coma o espacios' : '';
  const ayuda = [c.ayuda, c.norma, rango].filter(Boolean).join(' · ');
  return `<div class="campo"><label for="${id}">${esc(c.etiqueta)} ${c.simbolo ? tex(c.simbolo) : ''}</label><div class="entrada-unidad">${control}${uni}</div>${ayuda ? `<div class="ayuda">${esc(ayuda)}</div>` : ''}<div class="ayuda error-campo" style="color:var(--error)"></div></div>`;
}

export function leerFormulario(form, m, e, sistema) {
  let valido = true;
  form.querySelectorAll('[data-campo]').forEach(el => {
    const c = m.entradas.find(x => x.id === el.dataset.campo);
    const err = el.closest('.campo').querySelector('.error-campo');
    err.textContent = '';
    el.closest('.entrada-unidad').classList.remove('invalida');
    if (c.tipo === 'opcion') {
      const o = c.opciones.find(x => String(x.valor) === el.value);
      e[c.id] = o ? o.valor : el.value;
      return;
    }
    if (c.tipo === 'texto') {
      if (!el.value.trim() && !c.opcional) { err.textContent = 'Falta este dato.'; valido = false; return; }
      e[c.id] = el.value;
      return;
    }
    if (c.tipo === 'lista') {
      const partes = el.value.replace(/,(\s)/g, ';$1').split(/[;\s]+/).filter(Boolean).map(x => Number(x.replace(',', '.')));
      const marcar = (txt) => { err.textContent = txt; el.closest('.entrada-unidad').classList.add('invalida'); valido = false; };
      if (!partes.length && c.opcional) { e[c.id] = []; return; }
      if (!partes.length) { marcar('Falta este dato.'); return; }
      if (partes.some(Number.isNaN)) { marcar('Hay un valor que no es número.'); return; }
      const vals = partes.map(x => aSI(x, c.unidad, sistema));
      if (c.min !== undefined && vals.some(v => v < c.min || v > c.max)) marcar(`Cada valor debe estar entre ${c.min} y ${c.max}.`);
      if (c.largoMax && vals.length > c.largoMax) marcar(`Máximo ${c.largoMax} valores.`);
      e[c.id] = vals;
      return;
    }
    if (el.value === '') {
      if (c.opcional) { e[c.id] = ''; return; }
      err.textContent = 'Falta este dato.'; el.closest('.entrada-unidad').classList.add('invalida'); valido = false; return;
    }
    const v = aSI(Number(el.value), c.unidad, sistema);
    if (c.min !== undefined && (v < c.min || v > c.max)) {
      err.textContent = `Fuera del rango válido (${c.min} a ${c.max}).`; el.closest('.entrada-unidad').classList.add('invalida'); valido = false;
    }
    e[c.id] = v;
  });
  return valido;
}

function mensajesHTML(ms) {
  return ms.map(x => `<div class="mensaje ${x.tipo === 'error' ? 'error' : x.tipo === 'aviso' ? 'aviso' : 'info'}">${esc(x.mensaje)}</div>`).join('');
}

/**
 * Calculadora completa: formulario + todos los pasos + gráficos.
 */
export async function calculadora(cont, moduloId, entradasIniciales, { alPracticar } = {}) {
  const { modulo: m, tablas } = await cargarModulo(moduloId);
  const e = completarEntradas(m, entradasIniciales);
  const sistema = ajuste('unidades');

  cont.innerHTML = `
    <div class="tarjeta">
      <div class="chips">${m.normas.map(n => `<span class="chip">${esc(n)}</span>`).join('')}</div>
      <div class="situaciones"></div>
      <h3 style="margin-top:12px">¿Qué quiere calcular?</h3>
      <div class="objetivos"></div>
      <h3 style="margin-top:16px">Datos</h3>
      <form class="campos" novalidate></form>
      <div class="acciones">
        <button class="boton primario calcular">Calcular</button>
        <button class="boton practicar">Practicar con estos datos</button>
        <button class="boton aleatorio">Datos aleatorios</button>
      </div>
    </div>
    <div class="zona-datos"></div>
    <div class="salida"></div>`;
  const form = cont.querySelector('form');
  const salida = cont.querySelector('.salida');

  const dibujarSituaciones = () => {
    cont.querySelector('.situaciones').innerHTML = (m.situaciones || []).map(s => `<div class="campo"><label>${esc(s.etiqueta)}</label><div class="segmentado" data-sit="${s.id}">${s.opciones.map(o => `<button type="button" data-v="${esc(o.valor)}" aria-pressed="${String(e[s.id]) === String(o.valor)}">${esc(o.texto)}</button>`).join('')}</div></div>`).join('');
    cont.querySelectorAll('[data-sit] button').forEach(b => b.addEventListener('click', () => {
      leerFormulario(form, m, e, sistema);
      e[b.parentElement.dataset.sit] = b.dataset.v;
      dibujarSituaciones(); dibujarCampos(); enVivo?.();
    }));
    cont.querySelector('.objetivos').innerHTML = m.objetivos.map(o => `<label><input type="radio" name="objetivo" value="${o.id}" ${e.objetivo === o.id ? 'checked' : ''}> ${esc(o.texto)}</label>`).join('');
    cont.querySelectorAll('input[name=objetivo]').forEach(r => r.addEventListener('change', (ev) => { ev.stopPropagation(); leerFormulario(form, m, e, sistema); e.objetivo = r.value; dibujarCampos(); enVivo?.(); }));
  };
  const dibujarCampos = () => {
    form.innerHTML = m.entradas.filter(c => campoVisible(m, c, e)).map(c => campoHTML(c, e[c.id], sistema)).join('');
  };
  dibujarSituaciones(); dibujarCampos();
  // Cargar un archivo de texto del equipo en un campo de tipo 'texto'.
  form.addEventListener('change', (ev) => {
    const inp = ev.target;
    if (!inp.dataset || !inp.dataset.archivoPara || !inp.files?.[0]) return;
    const lector = new FileReader();
    lector.onload = () => {
      const ta = form.querySelector(`#${inp.dataset.archivoPara}`);
      ta.value = String(lector.result);
      const cont2 = ta.closest('.texto-largo')?.querySelector('.contador');
      if (cont2) cont2.textContent = `${inp.files[0].name} · ${ta.value.split('\n').length} líneas`;
    };
    lector.readAsText(inp.files[0]);
  });

  // Dibujo "Datos del problema": se redibuja en tiempo real; si un dato no es válido, el dibujo lo marca.
  let calculado = false, espera = null;
  const zonaDatos = cont.querySelector('.zona-datos');
  const invalidosDe = () => [...form.querySelectorAll('.entrada-unidad.invalida [data-campo]')].map(el => m.entradas.find(c => c.id === el.dataset.campo)?.etiqueta || el.dataset.campo);
  const dibujarDatos = (e2, invalidos) => {
    const { datos } = figurasModulo(m, { ...e2, _invalidos: invalidos }, null, sistema);
    zonaDatos.innerHTML = bloqueDatos(datos, invalidos);
    activarFiguras(zonaDatos);
  };
  const calcular = (silencioso = false) => {
    destruirGraficos();
    const valido = leerFormulario(form, m, e, sistema);
    const invalidos = invalidosDe();
    dibujarDatos(e, invalidos);
    if (!valido) { salida.innerHTML = '<div class="mensaje error">Revise los datos marcados.</div>'; return null; }
    let msgs, r;
    try {
      msgs = m.verificar(e, tablas);
      if (msgs.some(x => x.tipo === 'error')) { salida.innerHTML = mensajesHTML(msgs); return null; }
      r = m.resolver(e, tablas);
    } catch (err) { console.error(err); salida.innerHTML = '<div class="mensaje error">Con estos datos no se puede resolver. Revise los valores.</div>'; return null; }
    const { resultado } = figurasModulo(m, e, r, sistema);
    salida.innerHTML = `${mensajesHTML(msgs)}<div class="tarjeta"><h2>Resolución paso a paso</h2>${pasosHTML(r.pasos, { sistema })}</div>${bloqueResultado(resultado)}`;
    activarFiguras(salida);
    calculado = true;
    void silencioso;
    return r;
  };
  const enVivo = () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (calculado) { calcular(true); return; }
      const e2 = { ...e };
      leerFormulario(form, m, e2, sistema);
      dibujarDatos(e2, invalidosDe());
    }, 250);
  };
  form.addEventListener('input', enVivo);
  form.addEventListener('change', enVivo);
  cont.querySelector('.calcular').addEventListener('click', (ev) => { ev.preventDefault(); calcular(); salida.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  form.addEventListener('submit', (ev) => { ev.preventDefault(); calcular(); });
  cont.querySelector('.practicar').addEventListener('click', () => {
    if (!leerFormulario(form, m, e, sistema)) return;
    guardarTemporal(e); alPracticar?.(e);
  });
  cont.querySelector('.aleatorio').addEventListener('click', () => {
    Object.assign(e, completarEntradas(m, m.aleatorio()));
    dibujarSituaciones(); dibujarCampos(); salida.innerHTML = ''; calculado = false; enVivo();
  });
  if (entradasIniciales) calcular();
  else dibujarDatos(e, []);
}

/**
 * Práctica guiada: oculta los pasos y pide cada valor (±2 %), con pista, ver paso y seguir con el valor correcto.
 */
export async function practicaGuiada(cont, moduloId, entradas, { titulo = 'Ejercicio', origen = '' } = {}) {
  const { modulo: m, tablas } = await cargarModulo(moduloId);
  const e = completarEntradas(m, entradas);
  const sistema = ajuste('unidades');
  const msgs = m.verificar(e, tablas);
  if (msgs.some(x => x.tipo === 'error')) { cont.innerHTML = mensajesHTML(msgs); return; }
  const r = m.resolver(e, tablas);
  const pasos = r.pasos;
  let bien = 0, total = pasos.filter(p => p.pedir).length, registrado = false;

  cont.innerHTML = `
    <div class="tarjeta">
      <div class="chips"><span class="chip acento">${esc(m.nombre)}</span>${origen ? `<span class="chip">${esc(origen)}</span>` : ''}<span class="chip">Tolerancia ±2 %</span></div>
      <h2>${esc(titulo)}</h2>
      <p>${esc(m.enunciado ? m.enunciado(e) : '')}</p>
      ${mensajesHTML(msgs.filter(x => x.tipo !== 'info'))}
    </div>
    ${bloqueDatos(figurasModulo(m, e, null, sistema).datos)}
    <div class="pasos-practica"></div>
    <div class="final"></div>`;
  activarFiguras(cont);
  const lista = cont.querySelector('.pasos-practica');
  let i = 0;

  const terminar = () => {
    if (!registrado) { registrarEjercicio(moduloId, bien, total); registrado = true; }
    const fin = cont.querySelector('.final');
    fin.innerHTML = `<div class="tarjeta"><h2>Puntaje</h2><p class="numero-grande">${bien} / ${total}</p><p class="suave">Pasos resueltos al primer intento.</p></div>${bloqueResultado(figurasModulo(m, e, r, sistema).resultado)}`;
    pasos.filter(p => p.tabla).forEach(p => fin.querySelector('.tarjeta').insertAdjacentHTML('beforeend', `<h3>${esc(p.titulo)}</h3>${tablaHTML(p.tabla)}`));
    activarFiguras(fin);
  };

  const siguiente = () => {
    while (i < pasos.length && !pasos[i].pedir) {
      const p = pasos[i];
      if (!p.tabla) lista.insertAdjacentHTML('beforeend', `<div class="paso-practica"><div class="paso-titulo">${esc(p.titulo)}</div>${p.sustitucion ? `<div class="sustitucion">${tex(p.sustitucion, true)}</div>` : ''}${p.resultado ? `<div class="resultado">${esc(p.resultado)}</div>` : ''}${p.valor !== null && p.valor !== undefined ? (() => { const mm = mostrar(p.valor, p.unidad, sistema); return `<div class="resultado">${esc(formatear(mm.valor, p.decimales))} ${esc(mm.unidad || '')}</div>`; })() : ''}<div class="peq suave">Dato o paso directo</div></div>`);
      i++;
    }
    if (i >= pasos.length) { terminar(); return; }
    const p = pasos[i];
    const k = i;
    const mv = mostrar(p.valor, p.unidad, sistema);
    const div = document.createElement('div');
    div.className = 'paso-practica';
    div.innerHTML = `
      ${p.grupo ? `<div class="grupo-titulo" style="margin-top:0">${esc(p.grupo)}</div>` : ''}
      <div class="paso-titulo">${esc(p.titulo)}</div>
      <div class="peq suave">${esc(p.norma || '')}</div>
      <div class="fila-respuesta">
        <div class="entrada-unidad"><input type="text" inputmode="decimal" aria-label="Su resultado" autocomplete="off">${mv.unidad ? `<span class="unidad">${esc(mv.unidad)}</span>` : ''}</div>
        <button class="boton primario chico comprobar">Comprobar</button>
        <button class="boton chico pista">Pista</button>
        <button class="boton chico ver">Ver paso</button>
      </div>
      <div class="retro"></div>`;
    lista.append(div);
    const inp = div.querySelector('input');
    inp.focus({ preventScroll: true });
    let intentos = 0;
    const retro = div.querySelector('.retro');
    const cerrar = (acierto) => {
      div.querySelectorAll('button, input').forEach(b => b.disabled = true);
      div.classList.add(acierto ? 'correcto' : 'revelado');
      retro.innerHTML = `${p.formula ? `<div class="formula">${tex(p.formula, true)}</div>` : ''}${p.sustitucion ? `<div class="sustitucion">${tex(p.sustitucion, true)}</div>` : ''}<div class="resultado">${esc(formatear(mv.valor, p.decimales))} ${esc(mv.unidad || '')}</div>${p.nota ? `<div class="peq suave">${esc(p.nota)}</div>` : ''}`;
      if (acierto && intentos === 1) bien++;
      i = k + 1;
      siguiente();
    };
    const comprobar = () => {
      const v = parseFloat(inp.value.replace(',', '.'));
      if (Number.isNaN(v)) { retro.innerHTML = '<div class="mensaje aviso">Escriba un número.</div>'; return; }
      intentos++;
      if (dentroDeTolerancia(v, mv.valor, p.decimales ?? 3)) cerrar(true);
      else {
        retro.innerHTML = `<div class="mensaje error">No coincide (tolerancia ±2 %). Revise el cálculo o pida una pista.</div><div class="acciones"><button class="boton chico seguir">Seguir con el valor correcto</button></div>`;
        retro.querySelector('.seguir').addEventListener('click', () => cerrar(false));
      }
    };
    div.querySelector('.comprobar').addEventListener('click', comprobar);
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') comprobar(); });
    div.querySelector('.pista').addEventListener('click', () => {
      const extra = retro.querySelector('.pista-texto') ? '' : `<div class="pista-texto mensaje info">${p.formula ? tex(p.formula) : ''} ${esc(p.pista || '')}</div>`;
      retro.insertAdjacentHTML('afterbegin', extra);
    });
    div.querySelector('.ver').addEventListener('click', () => { intentos = Math.max(intentos, 2); cerrar(false); });
  };
  siguiente();
}
