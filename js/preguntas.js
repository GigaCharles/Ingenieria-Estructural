// Motor de preguntas: muestra y corrige los 8 tipos.
import { esc, textoMath } from './render.js';
import { registrarRespuesta } from './repeticion.js';
import { iconos } from './iconos.js';

export const nombresTipo = {
  multiple: 'Opción múltiple', vf: 'Verdadero o falso', completar: 'Completar', incorrecta: '¿Cuál es falso?',
  correcta: '¿Cuál es verdadero?', relacionar: 'Relacionar', ordenar: 'Ordenar', caso: 'Caso'
};
const letras = 'abcdefghij';

export function barajar(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const normalizar = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

function corregirCompletar(p, texto) {
  const r = p.respuesta;
  if (r && typeof r === 'object' && !Array.isArray(r) && 'valor' in r) {
    const v = parseFloat(String(texto).replace(',', '.'));
    if (Number.isNaN(v)) return false;
    const tol = r.tolerancia ?? 0.02;
    return Math.abs(v - r.valor) <= Math.abs(r.valor) * tol + 1e-12;
  }
  const lista = Array.isArray(r) ? r : [r];
  return lista.some(x => normalizar(x) === normalizar(texto));
}

function textoRespuesta(p) {
  const r = p.respuesta;
  switch (p.tipo) {
    case 'vf': return r ? 'Verdadero' : 'Falso';
    case 'completar': return (r && typeof r === 'object' && 'valor' in r) ? String(r.valor) : (Array.isArray(r) ? r[0] : String(r));
    case 'ordenar': return r.map((i, k) => `${k + 1}. ${p.opciones[i]}`).join(' · ');
    case 'relacionar': return p.opciones.izquierda.map((iz, k) => `${iz} → ${p.opciones.derecha[r[k]]}`).join(' · ');
    default: return `${letras[r]}) ${p.opciones[r]}`;
  }
}

/**
 * Dibuja una pregunta.
 * opciones.examen = true: guarda la respuesta sin corregir; revelar() muestra la corrección después.
 * opciones.alResponder(correcto): se llama al responder (en examen, cada vez que cambia la respuesta).
 * opciones.registrar = false: no cuenta para la repetición espaciada.
 */
export function mostrarPregunta(cont, p, opciones = {}) {
  const examen = !!opciones.examen;
  let correcto = null, respondida = false;
  const el = document.createElement('div');
  el.className = 'tarjeta pregunta';
  el.innerHTML = `<div class="pregunta-tipo">${esc(nombresTipo[p.tipo] || p.tipo)}</div><div class="pregunta-enunciado">${textoMath(p.enunciado)}</div><div class="zona"></div><div class="explicacion"></div>`;
  cont.append(el);
  const zona = el.querySelector('.zona');
  const expl = el.querySelector('.explicacion');

  const fijar = (ok) => {
    correcto = ok; respondida = true;
    opciones.alResponder?.(ok);
    if (!examen) { revelar(); if (opciones.registrar !== false) registrarRespuesta(p.id, ok); }
  };

  function revelar() {
    zona.querySelectorAll('button, input, select').forEach(b => { if (!b.classList.contains('libre')) b.disabled = true; });
    marcarCorreccion();
    const cabeza = !respondida ? '<div class="mensaje aviso">Sin responder.</div>' : correcto ? '<div class="mensaje ok">Correcto.</div>' : '<div class="mensaje error">Incorrecto.</div>';
    expl.innerHTML = `${cabeza}<p><strong>Respuesta:</strong> ${textoMath(textoRespuesta(p))}</p>${p.explicacion ? `<p>${textoMath(p.explicacion)}</p>` : ''}<p class="peq suave">Fuente: ${esc(p.fuente || '—')}</p>`;
  }
  let marcarCorreccion = () => {};

  switch (p.tipo) {
    case 'multiple': case 'incorrecta': case 'correcta': case 'caso': {
      zona.innerHTML = `<div class="opciones">${p.opciones.map((o, i) => `<button class="opcion" data-i="${i}"><span class="letra">${letras[i]})</span><span>${textoMath(o)}</span></button>`).join('')}</div>`;
      let elegida = null;
      zona.querySelectorAll('.opcion').forEach(b => b.addEventListener('click', () => {
        if (!examen && respondida) return;
        elegida = Number(b.dataset.i);
        zona.querySelectorAll('.opcion').forEach(x => x.classList.toggle('elegida', x === b));
        fijar(elegida === p.respuesta);
      }));
      marcarCorreccion = () => zona.querySelectorAll('.opcion').forEach(x => {
        const i = Number(x.dataset.i);
        x.classList.remove('elegida');
        if (i === p.respuesta) x.classList.add('correcta');
        else if (i === elegida) x.classList.add('incorrecta');
      });
      break;
    }
    case 'vf': {
      zona.innerHTML = `<div class="opciones" style="grid-template-columns:1fr 1fr"><button class="opcion" data-v="true"><span>Verdadero</span></button><button class="opcion" data-v="false"><span>Falso</span></button></div>`;
      let elegida = null;
      zona.querySelectorAll('.opcion').forEach(b => b.addEventListener('click', () => {
        if (!examen && respondida) return;
        elegida = b.dataset.v === 'true';
        zona.querySelectorAll('.opcion').forEach(x => x.classList.toggle('elegida', x === b));
        fijar(elegida === p.respuesta);
      }));
      marcarCorreccion = () => zona.querySelectorAll('.opcion').forEach(x => {
        const v = x.dataset.v === 'true'; x.classList.remove('elegida');
        if (v === p.respuesta) x.classList.add('correcta'); else if (v === elegida) x.classList.add('incorrecta');
      });
      break;
    }
    case 'completar': {
      zona.innerHTML = `<div class="fila-respuesta"><div class="entrada-unidad"><input type="text" inputmode="decimal" aria-label="Respuesta" autocomplete="off"></div>${examen ? '' : '<button class="boton primario chico">Comprobar</button>'}</div>`;
      const inp = zona.querySelector('input');
      const comprobar = () => { if (!inp.value.trim()) return; fijar(corregirCompletar(p, inp.value)); };
      if (examen) inp.addEventListener('input', () => { if (inp.value.trim()) fijar(corregirCompletar(p, inp.value)); });
      else { zona.querySelector('button').addEventListener('click', comprobar); inp.addEventListener('keydown', e => { if (e.key === 'Enter') comprobar(); }); }
      marcarCorreccion = () => zona.querySelector('.entrada-unidad').classList.toggle('invalida', respondida && !correcto);
      break;
    }
    case 'ordenar': {
      let orden = barajar(p.opciones.map((_, i) => i));
      if (orden.every((v, i) => v === p.respuesta[i]) && orden.length > 1) orden = [...orden.slice(1), orden[0]];
      const dibujar = () => {
        zona.innerHTML = `<div class="opciones">${orden.map((i, k) => `<div class="orden-item"><strong>${k + 1}.</strong><span>${textoMath(p.opciones[i])}</span><button class="boton-icono" data-k="${k}" data-d="-1" aria-label="Subir">${iconos.arriba}</button><button class="boton-icono" data-k="${k}" data-d="1" aria-label="Bajar">${iconos.abajo}</button></div>`).join('')}</div>${examen ? '' : '<div class="acciones"><button class="boton primario chico comprobar">Comprobar</button></div>'}`;
        zona.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
          const k = Number(b.dataset.k), d = Number(b.dataset.d), j = k + d;
          if (j < 0 || j >= orden.length) return;
          [orden[k], orden[j]] = [orden[j], orden[k]];
          dibujar();
          if (examen) fijar(orden.every((v, i) => v === p.respuesta[i]));
        }));
        zona.querySelector('.comprobar')?.addEventListener('click', () => fijar(orden.every((v, i) => v === p.respuesta[i])));
      };
      dibujar();
      marcarCorreccion = () => zona.querySelectorAll('.orden-item').forEach((x, k) => { x.style.borderColor = orden[k] === p.respuesta[k] ? 'var(--ok)' : 'var(--error)'; });
      break;
    }
    case 'relacionar': {
      const der = p.opciones.derecha;
      const orden = barajar(der.map((_, i) => i));
      zona.innerHTML = p.opciones.izquierda.map((iz, k) => `<div class="relacion"><strong>${textoMath(iz)}</strong><select data-k="${k}"><option value="">Elegir…</option>${orden.map(i => `<option value="${i}">${esc(der[i])}</option>`).join('')}</select></div>`).join('') + (examen ? '' : '<div class="acciones"><button class="boton primario chico comprobar">Comprobar</button></div>');
      const sels = [...zona.querySelectorAll('select')];
      const evaluar = () => sels.every((s, k) => Number(s.value) === p.respuesta[k] && s.value !== '');
      if (examen) sels.forEach(s => s.addEventListener('change', () => fijar(evaluar())));
      zona.querySelector('.comprobar')?.addEventListener('click', () => { if (sels.some(s => s.value === '')) { expl.innerHTML = '<div class="mensaje aviso">Complete todas las parejas.</div>'; return; } fijar(evaluar()); });
      marcarCorreccion = () => sels.forEach((s, k) => { s.style.borderColor = Number(s.value) === p.respuesta[k] && s.value !== '' ? 'var(--ok)' : 'var(--error)'; });
      break;
    }
    default:
      zona.innerHTML = `<div class="mensaje error">Tipo de pregunta desconocido: ${esc(p.tipo)}</div>`;
  }

  return { revelar, respondida: () => respondida, correcto: () => correcto === true, elemento: el };
}

/**
 * Sesión de preguntas una por una, con resumen al final.
 */
export function sesionPreguntas(cont, lista, { titulo = 'Práctica', alTerminar } = {}) {
  let i = 0, bien = 0;
  const resultados = [];
  const paso = () => {
    cont.innerHTML = '';
    if (i >= lista.length) {
      cont.innerHTML = `<div class="tarjeta"><h2>${esc(titulo)}: terminado</h2><p class="numero-grande">${bien} / ${lista.length}</p><p class="suave">Las preguntas falladas vuelven mañana; las acertadas, en 1, 3 o 7 días.</p><div class="acciones fin"></div></div>`;
      alTerminar?.(cont.querySelector('.fin'), { bien, total: lista.length, resultados });
      return;
    }
    const cab = document.createElement('div');
    cab.className = 'chips';
    cab.innerHTML = `<span class="chip acento">${i + 1} de ${lista.length}</span><span class="chip">${bien} correctas</span>`;
    cont.append(cab);
    const barra = document.createElement('div');
    barra.className = 'progreso'; barra.style.marginBottom = '12px';
    barra.innerHTML = `<span style="width:${(i / lista.length) * 100}%"></span>`;
    cont.append(barra);
    const q = mostrarPregunta(cont, lista[i], {
      alResponder: (ok) => {
        if (ok) bien++;
        resultados.push({ id: lista[i].id, ok });
        const a = document.createElement('div');
        a.className = 'acciones';
        a.innerHTML = `<button class="boton primario">${i + 1 < lista.length ? 'Siguiente' : 'Ver resultado'}</button>`;
        a.querySelector('button').addEventListener('click', () => { i++; paso(); window.scrollTo({ top: 0 }); });
        q.elemento.append(a);
        a.querySelector('button').focus();
      }
    });
  };
  paso();
}
