// El navegador: pinta lo que cuenta el servidor y le manda lo que quiere hacer la persona.
import { ARMAS, BARCOS, FLOTAS, FRASES, LADO, abierta, celdasDe, conflictos, flotaAlAzar, hundido, nombreCasilla, portador, zonaDe } from './reglas.js';
import { dibujoArma, nombreArma, sonidoArma } from './armas.js';
import { dibujoBarco, elegirEpoca, epocaActual, nombreBarco, nombresDe, situar } from './barcos.js';
import { cielo } from './cielo.js';
import { crearCosta } from './costa.js';
import { crearFauna } from './fauna.js';
import { IDIOMAS, elegirIdioma, enLista, idioma, t, traducirPagina } from './idiomas.js';
import { crearMusica } from './musica.js';
import { avisos, conAudio, estaMudo, silenciar, sonar } from './sonido.js';

const $ = (s) => document.querySelector(s);
const lienzo = $('#agua');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const agua = globalThis.crearAgua(lienzo, innerWidth < 760 ? { tiburones: 2, largoTiburon: 76 } : { tiburones: 3, largoTiburon: 115 });

const costa = crearCosta(lienzo, $('#costa'), agua);
const fauna = crearFauna(lienzo, $('#fauna'), agua, costa, sonar);

// ---------- Sesión ----------
// La llave de la plaza vive en la pestaña; una copia en localStorage permite volver si el
// navegador la cierra. Con latido, para que dos pestañas no se quiten la plaza una a otra.
const leer = (caja, k) => { try { return JSON.parse(caja().getItem(k)); } catch { return null; } };
const anotar = (caja, k, v) => { try { v === null ? caja().removeItem(k) : caja().setItem(k, JSON.stringify(v)); } catch {} };
const pestana = () => sessionStorage, casa = () => localStorage;

let sesion = leer(pestana, 'flota-sesion'); // { sala, token }
function recordar(s) {
  sesion = s;
  anotar(pestana, 'flota-sesion', s);
  anotar(casa, 'flota-sesion', s && { ...s, latido: Date.now() });
  const url = new URL(location.href);
  s ? url.searchParams.set('sala', s.sala) : url.searchParams.delete('sala');
  if (url.href !== location.href) history.replaceState(null, '', url);
}
setInterval(() => { if (sesion && vista) anotar(casa, 'flota-sesion', { ...sesion, latido: Date.now() }); }, 2000);

const pedida = (new URL(location.href).searchParams.get('sala') ?? '').toUpperCase();
if (!sesion) {
  const copia = leer(casa, 'flota-sesion');
  if (copia && Date.now() - copia.latido > 5000 && (!pedida || pedida === copia.sala)) sesion = { sala: copia.sala, token: copia.token };
} else if (pedida && pedida !== sesion.sala) sesion = null; // ha abierto otra invitación

// getRandomValues también funciona sin https (una partida en la red de casa); randomUUID no
const nuevaLlave = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

// ---------- Conexión ----------
let ws = null, vista = null, pendiente = null, reintento = 0, cerrada = false;

function conectar() {
  const yo = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  yo.onopen = () => {
    reintento = 0;
    avisar(null);
    if (pendiente) { yo.send(JSON.stringify(pendiente)); pendiente = null; }
    else if (sesion) yo.send(JSON.stringify({ t: 'entrar', volver: true, ...sesion }));
  };
  yo.onmessage = (e) => { if (ws === yo) llega(JSON.parse(e.data)); };
  yo.onclose = () => {
    if (ws !== yo) return;
    ws = null;
    if (cerrada || (!sesion && !pendiente)) return;
    avisar(t('reconectando'), true);
    setTimeout(() => { if (!ws) conectar(); }, Math.min(8000, 500 * 2 ** reintento++));
  };
}
function mandar(m) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  else if (['crear', 'entrar'].includes(m.t)) { pendiente = m; if (!ws) conectar(); }
}
addEventListener('online', () => { if (!ws && sesion) conectar(); });

const ERRORES = { noexiste: 'errorNoexiste', llena: 'errorLlena', lleno: 'errorLleno', muchas: 'errorMuchas', flota: 'errorFlota', servidor: 'errorServidor' };

function llega(m) {
  if (m.t === 'sala') return alaCola(m);
  if (m.t === 'frase') return decir(m);
  if (m.t === 'fuera') return aPortada();
  if (m.t === 'sustituido') { cerrada = true; return avisar(t('otraPestana'), true); }
  if (m.t === 'error') {
    if (ERRORES[m.error]) avisar(t(ERRORES[m.error]));
    if (!vista || m.error === 'noexiste') aPortada();
  }
}

let quitarAviso = 0;
function avisar(texto, fijo = false) {
  clearTimeout(quitarAviso);
  $('#aviso').hidden = !texto;
  $('#aviso').textContent = texto ?? '';
  if (texto && !fijo) quitarAviso = setTimeout(() => avisar(null), 4500);
}

// ---------- Tableros ----------
function crearTablero(donde, alTocar) {
  const el = document.createElement('div');
  el.className = 'rejilla';
  el.innerHTML = `<div class="rotulo col" aria-hidden="true">${Array.from({ length: LADO }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
    <div class="rotulo fil" aria-hidden="true">${[...'ABCDEFGHIJ'].map((l) => `<span>${l}</span>`).join('')}</div>
    <div class="tablero"><div class="barcos"></div>${alTocar === undefined ? '' : `<div class="casillas">${Array.from({ length: LADO * LADO }, (_, k) =>
      (alTocar ? `<button type="button" class="casilla" data-k="${k}" tabindex="${k ? -1 : 0}"></button>` : '<span class="casilla"></span>')).join('')}</div>`}</div>`;
  donde.append(el);
  const tablero = el.querySelector('.tablero'), barcos = el.querySelector('.barcos'), casillas = [...el.querySelectorAll('.casilla')];
  let pintados = '';

  if (alTocar) {
    el.addEventListener('click', (e) => { const b = e.target.closest('.casilla'); if (b) alTocar(+b.dataset.k); });
    el.addEventListener('focusin', (e) => {
      if (!e.target.dataset.k) return;
      el.querySelector('.casilla[tabindex="0"]').tabIndex = -1;
      e.target.tabIndex = 0;
    });
    el.addEventListener('keydown', (e) => {
      const d = FLECHAS[e.key];
      if (!d || !e.target.dataset.k) return;
      e.preventDefault();
      const k = +e.target.dataset.k, c = (k % LADO) + d[0], f = Math.floor(k / LADO) + d[1];
      if (c >= 0 && c < LADO && f >= 0 && f < LADO) casillas[f * LADO + c].focus();
    });
  }

  return {
    el, tablero, barcos, casillas,
    /** lista: [{ ...barco, clase }]. Solo rehace lo que cambia. */
    pintarBarcos(lista) {
      const firma = JSON.stringify([epocaActual(), ...lista.map(({ tipo, f, c, v }) => [tipo, f, c, v])]);
      if (firma !== pintados) {
        const antes = new Set(pintados ? JSON.parse(pintados).map(String) : []);
        barcos.replaceChildren(...lista.map((b, i) => {
          const d = document.createElement('div');
          d.innerHTML = `<i style="--desfase:${-i * 1.7}s">${dibujoBarco(b.tipo)}</i>`;
          situar(d, b);
          d.dataset.nuevo = antes.has(String([b.tipo, b.f, b.c, b.v])) ? '' : '1';
          return d;
        }));
        pintados = firma;
      }
      lista.forEach((b, i) => {
        const d = barcos.children[i];
        d.className = `barco ${b.clase ?? ''} ${d.dataset.nuevo && b.emerge ? 'emerge' : ''}`;
      });
    },
    pintarTiros(tiros, ultimas) {
      casillas.forEach((c, k) => {
        const r = tiros[k];
        if (r) c.dataset.r = r; else { delete c.dataset.r; c.classList.remove('nueva'); }
        c.classList.toggle('ultima', ultimas.includes(k));
        if (alTocar) c.setAttribute('aria-label', nombreCasilla(k) + (r ? `, ${t({ agua: 'casillaAgua', tocado: 'casillaTocado', libre: 'casillaLibre', visto: 'casillaVisto' }[r])}` : ''));
      });
    },
    /** Centro de una casilla, en píxeles del canvas del agua. */
    centro(k) {
      const t = tablero.getBoundingClientRect(), o = lienzo.getBoundingClientRect(), lado = t.width / LADO;
      return [t.left - o.left + ((k % LADO) + 0.5) * lado, t.top - o.top + (Math.floor(k / LADO) + 0.5) * lado];
    },
    /** Lleva un dibujo de una casilla a otra (en casillas: pueden caer fuera del tablero). */
    async volar(svg, clase, [x0, y0], [x1, y1], ms) {
      const d = document.createElement('div'), lado = tablero.clientWidth / LADO;
      d.className = `volador ${clase}`;
      d.innerHTML = svg;
      tablero.append(d);
      const sitio = (x, y) => `${(x + 0.5) * lado}px ${(y + 0.5) * lado}px`;
      const fuera = (x) => (x < 0 || x >= LADO ? 0 : 1);
      try {
        await d.animate([{ translate: sitio(x0, y0), opacity: fuera(x0) }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { translate: sitio(x1, y1), opacity: fuera(x1) }], { duration: ms, easing: 'linear', fill: 'both' }).finished;
      } catch {} finally { d.remove(); }
    },
    efecto(clase, k) {
      const d = document.createElement('div');
      d.className = clase;
      d.style.left = `${(k % LADO) * 10 + 5}%`;
      d.style.top = `${Math.floor(k / LADO) * 10 + 5}%`;
      tablero.append(d);
      d.addEventListener('animationend', () => d.remove());
      setTimeout(() => d.remove(), 900);
    },
  };
}
const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// ---------- Pantallas ----------
const PANTALLAS = ['portada', 'espera', 'colocar', 'combate'];
function mostrar(cual) {
  if (!$('#' + cual).hidden) return;
  for (const p of PANTALLAS) $('#' + p).hidden = p !== cual;
  fauna.irse(); // lo que era un claro puede ser ahora un tablero
  costa.situar();
  scrollTo(0, 0);
}

// --- Portada
elegirEpoca(leer(casa, 'flota-epoca'));
function pintarEpoca() {
  $('.desfile').innerHTML = [['portaaviones', 2, 10, 52], ['submarino', 60, 2, 31], ['acorazado', 50, 42, 42], ['crucero', 8, 48, 31], ['patrullera', 34, 78, 21]]
    .map(([tipo, x, y, w], i) => `<span style="--x:${x}%;--y:${y}%;--w:${w}%;--d:${-i * 1.3}s">${dibujoBarco(tipo)}</span>`).join('');
  $(`input[name=epoca][value=${epocaActual()}]`).checked = true;
  document.documentElement.dataset.epoca = epocaActual(); // mirilla o catalejo
}
pintarEpoca();
$('#epocas').addEventListener('change', (e) => {
  elegirEpoca(e.target.value);
  anotar(casa, 'flota-epoca', epocaActual());
  musica?.elegir(epocaActual());
  costa.situar();
  pintarEpoca();
});

const nombre = $('#nombre');
nombre.value = leer(casa, 'flota-nombre') ?? '';
nombre.addEventListener('change', () => anotar(casa, 'flota-nombre', nombre.value.trim()));
$('#entrada').addEventListener('submit', (e) => e.preventDefault());
const marcado = (n) => $(`input[name=${n}]:checked`).value;
let invitado = null;

function crear(modo) {
  cerrada = false;
  mandar({ t: 'crear', modo, nombre: nombre.value, token: (llave = nuevaLlave()), nivel: marcado('nivel'), opciones: { flota: marcado('flota'), repetir: $('#repetir').checked, armas: $('#con-armas').checked } });
}
let llave = null; // la de la petición en curso; pasa a la sesión cuando el servidor la acepta

$('#portada').addEventListener('click', (e) => {
  const ir = e.target.closest('[data-ir]')?.dataset.ir;
  if (!ir) return;
  anotar(casa, 'flota-nombre', nombre.value.trim());
  if (ir === 'otra') { invitado = null; history.replaceState(null, '', location.pathname); return pintarPortada(); }
  if (ir === 'aceptar') { cerrada = false; return mandar({ t: 'entrar', sala: invitado.codigo, nombre: nombre.value, token: (llave = nuevaLlave()) }); }
  crear(ir);
});

// Las reglas se eligen en una ventana; el botón resume lo elegido
function resumirReglas() {
  $('#resumen-reglas').textContent = [t(marcado('flota')), !$('#repetir').checked && t('sinRepetir'), $('#con-armas').checked && t('armasEspeciales'), `${t('laMaquina')}: ${t(marcado('nivel')).toLowerCase()}`].filter(Boolean).join(' · ');
}
$('#ver-reglas').addEventListener('click', () => $('#reglas').showModal());
$('#reglas').addEventListener('change', resumirReglas);

function aPortada() {
  recordar(null);
  vista = null;
  llave = null;
  cola.length = 0;
  visto = null;
  document.title = 'Flota Turquesa';
  if ($('#seguro').open) $('#seguro').close();
  ambientar(null);
  pintarPortada();
}
async function pintarPortada() {
  mostrar('portada');
  $('#invitacion').hidden = $('#aceptar').hidden = !invitado;
  $('#modos').hidden = !!invitado;
  if (invitado) $('#invitacion').textContent = t('reto', { quien: invitado.anfitrion || t('marinero') }) + (invitado.opciones?.armas ? ` · ${t('armasEspeciales')}` : '');
  try {
    const a = await (await fetch('/api/ahora')).json();
    $('#ahora').textContent = a.buscando ? t('hayAlguien') : a.partidas ? t('enJuego', { n: a.partidas }) : '';
  } catch {}
}
setInterval(() => { if (!$('#portada').hidden && !document.hidden) pintarPortada(); }, 10_000);

// --- Espera
function pintarEspera(v) {
  mostrar('espera');
  $('#espera-titulo').textContent = t(v.publica ? 'buscando' : 'invita');
  $('#espera-texto').textContent = t(v.publica ? 'buscandoNota' : 'invitaNota');
  $('#espera-enlace').hidden = v.publica;
  $('#mientras').hidden = !v.publica;
  $('#codigo').textContent = v.codigo;
}
$('#copiar').addEventListener('click', async () => {
  const enlace = `${location.origin}/?sala=${vista.codigo}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: 'Flota Turquesa', text: t('compartir'), url: enlace }); } catch {}
    return;
  }
  try { await navigator.clipboard.writeText(enlace); $('#copiar').textContent = t('copiado'); setTimeout(() => { $('#copiar').textContent = t('copiar'); }, 1800); }
  catch { avisar(enlace, true); }
});
$('#mientras').addEventListener('click', () => crear('maquina'));

// --- Colocar: se arrastra para mover y se toca para girar
const marColocar = crearTablero($('#mar-colocar'));
let flota = null, partidaColocada = null;

function pintarColocar(v) {
  mostrar('colocar');
  // La misma ronda puede repintarse muchas veces (el rival se conecta…): no se pierde lo colocado
  const ronda = `${v.codigo}:${v.yo.victorias + v.rival.victorias}:${v.ultimo?.n ?? 0}`;
  if (partidaColocada !== ronda) {
    partidaColocada = ronda;
    flota = flotaAlAzar(FLOTAS[v.opciones.flota]);
    marColocar.barcos.replaceChildren(...flota.map((b, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'barco movil';
      el.innerHTML = `<i style="--desfase:${-i * 1.7}s">${dibujoBarco(b.tipo)}</i>`;
      hacerMovil(el, i);
      return el;
    }));
  }
  if (v.yo.lista && v.yo.barcos.length) flota = v.yo.barcos;
  $('#arsenal').hidden = !v.opciones.armas;
  if (v.opciones.armas) $('#arsenal').innerHTML = Object.keys(ARMAS).map((a) =>
    `<li data-arma="${a}">${dibujoArma(a)}<span><b>${nombreArma(a)}</b> · ${nombreBarco(portador(a, FLOTAS[v.opciones.flota]))}<small>${t(NOTAS[a])}</small></span></li>`).join('') + `<li class="aviso-armas">${t('armasPierdes')}</li>`;
  repintarFlota();
}
function repintarFlota() {
  const malos = conflictos(flota), lista = !!vista?.yo.lista;
  flota.forEach((b, i) => {
    const el = marColocar.barcos.children[i];
    situar(el, b);
    el.disabled = lista;
    el.classList.toggle('movil', !lista);
    el.classList.toggle('mal', malos.has(i));
    el.setAttribute('aria-label', t('barcoColocado', { barco: nombreBarco(b.tipo), n: b.n, vertical: b.v, sitio: nombreCasilla(b.f * LADO + b.c), mal: malos.has(i) }));
  });
  $('#lista').disabled = lista || malos.size > 0;
  $('#azar').disabled = lista;
  $('#lista').textContent = t(lista ? 'flotaLista' : 'listo');
  $('#colocar-texto').textContent = lista ? t('esperandoA', { quien: deNombre(vista.rival) }) : t(malos.size ? 'pegados' : 'arrastra');
}
const encajar = (b) => ({ ...b, f: Math.max(0, Math.min(LADO - (b.v ? b.n : 1), b.f)), c: Math.max(0, Math.min(LADO - (b.v ? 1 : b.n), b.c)) });

/** Gira alrededor de la casilla número `eje` del barco. */
function girar(i, eje = 0) {
  const b = flota[i];
  if (b.n === 1) return;
  flota[i] = encajar({ ...b, v: !b.v, f: b.f + (b.v ? eje : -eje), c: b.c + (b.v ? -eje : eje) });
  repintarFlota();
}

function hacerMovil(el, i) {
  let inicio = null;
  el.addEventListener('pointerdown', (e) => {
    if (e.button || el.disabled) return;
    const lado = marColocar.tablero.clientWidth / LADO, r = el.getBoundingClientRect();
    inicio = { x: e.clientX, y: e.clientY, lado, eje: Math.floor((flota[i].v ? e.clientY - r.top : e.clientX - r.left) / lado), movido: false, b: flota[i], huella: null };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (!inicio.movido) {
      if (Math.hypot(dx, dy) < 6) return;
      inicio.movido = true;
      el.classList.add('llevado');
      inicio.huella = document.createElement('div');
      inicio.huella.className = 'huella';
      marColocar.barcos.before(inicio.huella);
    }
    el.style.translate = `${dx}px ${dy}px`;
    inicio.destino = encajar({ ...inicio.b, f: inicio.b.f + Math.round(dy / inicio.lado), c: inicio.b.c + Math.round(dx / inicio.lado) });
    situar(inicio.huella, inicio.destino);
  });
  const soltar = (e) => {
    if (!inicio) return;
    const { movido, destino, eje, huella } = inicio;
    inicio = null;
    huella?.remove();
    el.classList.remove('llevado');
    const antes = el.getBoundingClientRect();
    el.style.translate = '';
    if (e.type === 'pointercancel') return;
    if (!movido) return girar(i, Math.max(0, Math.min(flota[i].n - 1, eje)));
    flota[i] = destino;
    repintarFlota();
    if (!quieto.matches) {
      const ya = el.getBoundingClientRect();
      el.animate([{ translate: `${antes.left - ya.left}px ${antes.top - ya.top}px` }, { translate: '0 0' }], { duration: 160, easing: 'cubic-bezier(.23,1,.32,1)' });
    }
  };
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) girar(i); return; }
    const d = FLECHAS[e.key];
    if (!d) return;
    e.preventDefault();
    flota[i] = encajar({ ...flota[i], c: flota[i].c + d[0], f: flota[i].f + d[1] });
    repintarFlota();
  });
}
$('#azar').addEventListener('click', () => { flota = flotaAlAzar(flota.map((b) => b.tipo)); repintarFlota(); });
$('#lista').addEventListener('click', () => mandar({ t: 'colocar', barcos: flota.map(({ f, c, v }) => ({ f, c, v })) }));

// --- Combate
const marRival = crearTablero($('#mar-rival'), apuntar);
const marMio = crearTablero($('#mar-mio'), null);
for (const mar of ['#mar-rival', '#mar-mio']) $(mar).insertAdjacentHTML('beforeend', '<ul class="recuento"></ul>');

function apuntar(k) {
  if (!vista?.miTurno || ocupado || marRival.el.querySelector('.mira')) return;
  if (armada) {
    const zona = zonaDe(armada, k);
    if (armada === 'andanada' ? !zona.some((j) => abierta(vista.rival, j)) : zona.every((j) => vista.rival.tiros[j] && !(armada === 'torpedo' && vista.rival.tiros[j] === 'visto'))) return;
    enfocar(k);
  } else if (!abierta(vista.rival, k)) return;
  marRival.casillas[k].classList.add('mira');
  sonar(armada ? sonidoArma(armada) : 'disparo');
  mandar({ t: 'disparar', k, arma: armada });
}

// --- Armas especiales: se elige una y el siguiente disparo sale con ella
const NOTAS = { avion: 'notaAvion', torpedo: 'notaTorpedo', andanada: 'notaAndanada' };
const APUNTA = { avion: 'apuntaAvion', torpedo: 'apuntaTorpedo', andanada: 'apuntaAndanada' };
let armada = null;
const comoApuntar = () => t('apuntaCon', { arma: nombreArma(armada), como: t(APUNTA[armada]) });

/** Marca las casillas a las que llegaría el arma elegida. */
function enfocar(k) {
  marRival.el.querySelector('.rumbo')?.remove();
  for (const c of marRival.el.querySelectorAll('.zona')) c.classList.remove('zona');
  if (!armada || k === null) return;
  const zona = zonaDe(armada, k);
  for (const j of zona) marRival.casillas[j].classList.add('zona');
  if (armada !== 'torpedo') return;
  const d = document.createElement('div'); // el torpedo, en la boca de la fila por la que entra
  d.className = 'rumbo';
  d.innerHTML = dibujoArma('torpedo');
  Object.assign(d.style, { left: `${(zona[0] % LADO) * 10}%`, top: `${Math.floor(k / LADO) * 10}%`, scale: zona[0] % LADO ? '-1 1' : '' });
  marRival.tablero.append(d);
}
for (const e of ['pointerover', 'focusin']) marRival.el.addEventListener(e, (x) => {
  if (armada && x.pointerType !== 'touch' && x.target.dataset.k && !marRival.el.querySelector('.mira')) enfocar(+x.target.dataset.k);
});
marRival.el.addEventListener('pointerleave', () => { if (!marRival.el.querySelector('.mira')) enfocar(null); });

function armar(a) {
  armada = a;
  enfocar(null);
  pintarArmas(vista);
  $('#parte').textContent = a ? comoApuntar() : parte(vista);
}
function pintarArmas(v) {
  const armas = v.fase === 'combate' ? v.yo.armas : null;
  if (!v.miTurno || armas?.[armada] !== 'lista') armada = null;
  $('#armas').hidden = !armas;
  marRival.el.classList.toggle('armada', !!armada);
  marRival.el.dataset.arma = armada ?? '';
  if (!armas) return;
  const firma = [epocaActual(), idioma()].join();
  if ($('#armas').dataset.firma !== firma) {
    $('#armas').dataset.firma = firma;
    $('#armas').innerHTML = Object.keys(ARMAS).map((a) => `<button type="button" data-arma="${a}">${dibujoArma(a)}<span>${nombreArma(a)}</span></button>`).join('');
  }
  for (const b of $('#armas').children) {
    const a = b.dataset.arma, estado = armas[a];
    b.className = estado;
    // aria-disabled y no disabled: así no se pierde el foco al cambiar el turno
    b.setAttribute('aria-disabled', estado !== 'lista' || !v.miTurno);
    b.setAttribute('aria-pressed', armada === a);
    b.title = t(NOTAS[a]);
    b.setAttribute('aria-label', [nombreArma(a), { usada: t('armaUsada'), perdida: t('armaPerdida') }[estado] ?? t(NOTAS[a])].join(', '));
  }
}
$('#armas').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.getAttribute('aria-disabled') === 'true' || ocupado || marRival.el.querySelector('.mira')) return;
  armar(armada === b.dataset.arma ? null : b.dataset.arma);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && armada && !marRival.el.querySelector('.mira')) armar(null); });

function recuento(donde, tipos, caidos) {
  const quedan = caidos.map((b) => b.tipo), html = tipos.map((tipo) => {
    const i = quedan.indexOf(tipo);
    if (i >= 0) quedan.splice(i, 1);
    return `<li style="--n:${BARCOS[tipo].n}" class="${i >= 0 ? 'caido' : ''}" aria-label="${nombreBarco(tipo)}${i >= 0 ? `, ${t('hundido')}` : ''}">${dibujoBarco(tipo)}</li>`;
  }).join('');
  if (donde.dataset.html !== html) { donde.innerHTML = html; donde.dataset.html = html; }
}

const deNombre = (r) => (r.nivel ? t('laMaquina') : r.nombre || t('marinero'));
function motivo(v) {
  if (v.motivo === 'hundida' && !v.gano && v.rival.nivel) return t('pierdeHundidaMaquina');
  return t((v.gano ? 'gana' : 'pierde') + { hundida: 'Hundida', abandono: 'Abandono', ausente: 'Ausente' }[v.motivo], { quien: deNombre(v.rival) });
}
const puntos = (p) => (p.disparos ? Math.round((p.aciertos / p.disparos) * 100) : 0);

function parte(v) {
  const u = v.ultimo;
  if (!u) return t(v.miTurno ? 'empiezas' : 'empieza');
  const sitio = (u.arma ? `${nombreArma(u.arma)} ` : '') + nombreCasilla(u.k);
  if (u.arma === 'avion') {
    const n = u.celdas.filter((c) => c.r === 'visto').length;
    return t(u.mio ? (n ? 'ves' : 'noVes') : n ? 'teVe' : 'noTeVe', { sitio, n });
  }
  const clave = u.mio ? { hundido: 'hundes', tocado: v.miTurno ? 'tocasRepites' : 'tocas', agua: 'fallas' } : { hundido: 'teHunde', tocado: 'teToca', agua: 'falla' };
  const nombres = u.hundidos.map((b) => nombresDe(b.tipo));
  return t(clave[u.r], { sitio, barco: enLista(nombres.map((x) => x.barco)), tuyo: enLista(nombres.map((x) => x.tuyo)) });
}

function pintarCombate(v, nuevo) {
  mostrar('combate');
  const fin = v.fase === 'fin', yo = v.yo, r = v.rival, u = v.ultimo;
  const cae = (t, b) => hundido(t, b);
  // Lo que se enmarca del último disparo: los aciertos o, si no hay, donde se apuntó
  const dados = u?.celdas.filter((c) => c.r !== 'agua' && c.r !== 'libre').map((c) => c.k) ?? [], marco = dados.length ? dados : u ? [u.k] : [];

  marMio.pintarBarcos(yo.barcos.map((b) => ({ ...b, clase: cae(yo, b) ? 'hundido' : '' })));
  marMio.pintarTiros(yo.tiros, u && !u.mio ? marco : []);
  marRival.pintarBarcos(r.barcos.map((b) => ({ ...b, emerge: true, clase: cae(r, b) ? 'hundido' : 'faltaba' })));
  marRival.pintarTiros(r.tiros, u?.mio ? marco : []);
  marRival.el.querySelector('.mira')?.classList.remove('mira');
  if (nuevo) { armada = null; enfocar(null); }
  pintarArmas(v);

  $('#mar-rival h3').textContent = r.nivel ? t('aguasMaquina') : t('aguasDe', { quien: deNombre(r) });
  $('#mar-mio h3').textContent = t('tuFlota');
  const tipos = FLOTAS[v.opciones.flota];
  recuento($('#mar-rival .recuento'), tipos, r.barcos.filter((b) => cae(r, b)));
  recuento($('#mar-mio .recuento'), tipos, yo.barcos.filter((b) => cae(yo, b)));

  marRival.el.classList.toggle('apuntable', v.miTurno);
  $('#mar-rival').classList.toggle('dormido', !v.miTurno && !fin);
  $('#turno').textContent = fin ? t(v.gano ? 'victoria' : 'derrota') : v.miTurno ? t('tuTurno') : r.nivel ? t('turnoMaquina') : t('turnoDe', { quien: deNombre(r) });
  $('#parte').textContent = fin
    ? `${motivo(v)} ${t('resumen', { yo: puntos(yo), el: puntos(r), a: yo.victorias, b: r.victorias })}`
    : !r.conectado ? t('sinConexion', { quien: deNombre(r) }) : armada ? comoApuntar() : parte(v);
  document.title = !fin && v.miTurno ? `${t('avisoTurno')} · Flota Turquesa` : 'Flota Turquesa';

  $('#final').hidden = !fin;
  const b = $('#revancha');
  b.disabled = r.ido || yo.revancha;
  b.textContent = t(r.ido ? 'seHaIdo' : yo.revancha ? 'esperando' : r.revancha ? 'aceptarRevancha' : 'revancha');
  $('#abandonar').hidden = fin;
  $('#frases').hidden = !!r.nivel || r.ido;
}

// Los mensajes se ven en orden: primero cae el disparo y después cambia el tablero
const cola = [];
let ocupado = false, visto = null;
async function alaCola(v) {
  cola.push(v);
  if (ocupado) return;
  ocupado = true;
  while (cola.length) {
    const m = cola.shift();
    try { await aplicar(m); } catch (e) { console.error(e); }
  }
  ocupado = false;
}

async function aplicar(v) {
  const antes = visto;
  if (llave) { recordar({ sala: v.codigo, token: llave }); llave = null; } else if (sesion && sesion.sala === v.codigo) recordar(sesion);
  const misma = antes?.codigo === v.codigo, nuevo = v.ultimo && misma && antes.fase === 'combate' && v.ultimo.n === (antes.ultimo?.n ?? v.ultimo.n - 1) + 1;
  plazo(null);
  if (nuevo && !document.hidden) await verDisparo(v);
  // Mientras se veía, puede haberse ido a la portada
  if (!sesion) return;
  visto = vista = v;
  plazo(v);
  ambientar(v);
  if (v.fase === 'espera') return pintarEspera(v);
  if (v.fase === 'colocar') {
    if (misma && antes.fase === 'espera') sonar('turno');
    return pintarColocar(v);
  }
  pintarCombate(v, nuevo);
  if (nuevo) {
    const t = v.ultimo.mio ? marRival : marMio;
    for (const c of v.ultimo.celdas) t.casillas[c.k].classList.add('nueva');
  }
  if (v.fase === 'combate' && v.miTurno && !(misma && antes.miTurno)) sonar('turno');
  if (v.fase === 'fin' && misma && antes.fase !== 'fin') {
    if ($('#seguro').open) $('#seguro').close();
    if (innerWidth < 760) scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' });
    setTimeout(() => sonar(v.gano ? 'gana' : 'pierde'), 500);
    if (v.gano) setTimeout(() => { if (vista?.fase === 'fin') fauna.delfines(); }, 900);
  }
}

async function verDisparo(v) {
  const { mio, k, r, arma, celdas, hundidos, desde } = v.ultimo, mar = mio ? marRival : marMio;
  const cae = (c) => {
    if (c.r === 'agua') return agua.salpicar(...mar.centro(c.k), 1);
    mar.efecto('fogonazo', c.k);
    agua.salpicar(...mar.centro(c.k), 0.7);
  };
  const f = Math.floor(k / LADO), c = k % LADO;
  if (arma && !mio) sonar(sonidoArma(arma));
  mar.el.querySelector('.rumbo')?.remove(); // ya ha salido

  if (arma === 'avion') {
    // Sale del lado de quien lo manda, y las casillas se descubren al pasar
    const de = mio ? -2 : LADO + 1, a = mio ? LADO + 1 : -2;
    if (!quieto.matches) {
      for (const x of celdas) if (x.r === 'visto') setTimeout(() => mar.efecto('destello', x.k), 1150 * ((Math.abs(de - (x.k % LADO)) + 0.6) / (LADO + 3)));
      await mar.volar(dibujoArma(arma), mio ? 'grande' : 'grande vuelto', [de, f], [a, f], 1150);
    }
    return sonar(r);
  }
  if (arma === 'torpedo') {
    const entra = desde % LADO === 0, dado = r !== 'agua';
    if (!quieto.matches) {
      const x0 = entra ? -1 : LADO, x1 = dado ? c : entra ? LADO : -1, pasos = Math.abs(x1 - x0), ms = 95 * pasos;
      for (let i = 1; i < pasos; i++) setTimeout(() => agua.salpicar(...mar.centro(f * LADO + x0 + (entra ? i : -i)), 0.28), 95 * i);
      await mar.volar(dibujoArma(arma), entra ? '' : 'vuelto', [x0, f], [x1, f], ms);
    }
    sonar(r);
    if (dado) cae({ k, r });
  } else {
    if (!quieto.matches) {
      celdas.forEach((x, i) => setTimeout(() => mar.efecto('obus', x.k), 85 * i));
      if (!mio && !arma) sonar('disparo');
      celdas.slice(0, -1).forEach((x, i) => setTimeout(() => cae(x), 330 + 85 * i));
      await dormir(330 + 85 * (celdas.length - 1));
    }
    sonar(r);
    cae(celdas.at(-1));
  }
  for (const barco of hundidos) celdasDe(barco).forEach((x, i) => setTimeout(() => { if (x !== k) mar.efecto('fogonazo', x); agua.salpicar(...mar.centro(x), 0.6); }, 90 * i));
}

// --- Reloj
let limite = null, total = 1;
function plazo(v) {
  limite = v?.plazo == null ? null : performance.now() + v.plazo;
  if (v) { total = v.plazoTotal; if (limite === null) for (const r of document.querySelectorAll('.reloj')) r.hidden = true; }
  pintarReloj();
}
function pintarReloj() {
  if (limite === null) return;
  const queda = Math.max(0, limite - performance.now()), s = Math.min(Math.ceil(total / 1000), Math.ceil(queda / 1000));
  for (const r of document.querySelectorAll('.reloj')) {
    r.hidden = false;
    r.classList.toggle('prisa', s <= 10);
    r.firstElementChild.style.setProperty('--queda', `${Math.min(100, (queda / total) * 100)}%`);
    r.lastElementChild.textContent = `${s} s`;
  }
}
setInterval(pintarReloj, 200);

// --- Frases, sonido y salida
$('#frases').innerHTML = Array.from({ length: FRASES }, (_, i) => `<button type="button" data-f="${i}" data-t="frase${i}"></button>`).join('');
$('#frases').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  mandar({ t: 'frase', id: +b.dataset.f });
  for (const x of $('#frases').children) x.disabled = true;
  setTimeout(() => { for (const x of $('#frases').children) x.disabled = false; }, 1600);
});
function decir({ mia, id }) {
  const mar = $(mia ? '#mar-mio' : '#mar-rival');
  mar.querySelector('.bocadillo')?.remove();
  const d = document.createElement('div');
  d.className = 'bocadillo';
  d.setAttribute('role', 'status');
  d.textContent = t(`frase${id}`);
  mar.append(d);
  setTimeout(() => d.remove(), 2600);
  if (!mia) sonar('frase');
}

// La música arranca con el primer toque (antes el navegador no deja) y calla con la pestaña oculta
let musica = null, conMusica = leer(casa, 'flota-musica') !== false;
const tocarMusica = () => { if (musica) conMusica && !document.hidden ? musica.empezar() : musica.parar(); };
let trueno = null;
function ambientar(v) {
  const { tarde, tormenta } = cielo(v);
  musica?.escena({ combate: v?.fase === 'combate', mio: !!v?.miTurno, tension: tormenta });
  agua.ajustar({ tarde, tormenta: +tormenta });
  // Las palmeras no las pinta el agua: se les da la misma luz
  $('#costa').style.setProperty('--luz', tormenta ? 'sepia(0) saturate(.6) brightness(.93)' : `sepia(${(0.22 * tarde).toFixed(2)}) saturate(1) brightness(1)`);
  if (!tormenta) { clearTimeout(trueno); trueno = null; } else if (!trueno) { tronar(6000); fauna.pronto(); }
}
function tronar(ms) {
  trueno = setTimeout(() => {
    tronar(13000 + Math.random() * 14000);
    if (document.hidden) return;
    agua.relampago();
    setTimeout(() => { if (trueno) sonar('trueno'); }, 500 + Math.random() * 900);
  }, ms);
}
conAudio((ctx) => {
  musica = crearMusica(ctx, ctx.destination);
  musica.elegir(epocaActual());
  ambientar(vista);
  tocarMusica();
});
avisos.suena = (e) => {
  if (['agua', 'tocado', 'hundido', 'andanada'].includes(e)) musica?.apartar(0.5, e === 'hundido' ? 1 : 0.4);
  if (['gana', 'pierde'].includes(e)) musica?.apartar(0.15, 1.6);
};
document.addEventListener('visibilitychange', tocarMusica);

const TACHA = '<path class="tacha" d="M4 4L20 20"/>';
for (const caja of document.querySelectorAll('.sonidos')) caja.innerHTML =
  `<button type="button" data-musica><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6L20 4V16"/>${TACHA}</svg><span data-t="musica"></span></button>
   <button type="button" data-efectos><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500V14.500H8L13 19V5L8 9.500ZM16.500 9Q18.500 12 16.500 15M19 6.500Q23 12 19 17.500"/>${TACHA}</svg><span data-t="efectos"></span></button>`;
function pintarSonido() {
  for (const b of document.querySelectorAll('[data-musica]')) b.setAttribute('aria-pressed', conMusica);
  for (const b of document.querySelectorAll('[data-efectos]')) b.setAttribute('aria-pressed', !estaMudo());
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-musica]')) { conMusica = !conMusica; anotar(casa, 'flota-musica', conMusica); tocarMusica(); }
  else if (e.target.closest('[data-efectos]')) silenciar(!estaMudo());
  else return;
  pintarSonido();
});
pintarSonido();

function salir() {
  // Sin conexión no hay a quién avisar: la sala caduca sola
  if (ws?.readyState === WebSocket.OPEN) mandar({ t: 'salir' }); else aPortada();
}
const preguntar = () => { $('#seguro').returnValue = ''; $('#seguro').showModal(); };
for (const b of document.querySelectorAll('[data-salir]')) b.addEventListener('click', () => (vista?.fase === 'colocar' && !vista.rival.nivel ? preguntar() : salir()));
$('#abandonar').addEventListener('click', preguntar);
$('#revancha').addEventListener('click', () => mandar({ t: 'revancha' }));
$('#seguro').addEventListener('close', () => { if ($('#seguro').returnValue === 'si') salir(); });

// ---------- Pie ----------
$('#ano').textContent = `© ${new Date().getFullYear()} · `;
const HOJAS = { como: ['comoSeJuega', 'comoLista'], creditos: ['creditos', 'creditosLista'], privacidad: ['privacidad', 'privacidadLista'] };
$('#portada footer').addEventListener('click', async (e) => {
  const hoja = HOJAS[e.target.closest('[data-hoja]')?.dataset.hoja];
  if (hoja) {
    const lista = document.createElement(hoja[0] === 'creditos' ? 'dl' : 'ul');
    for (const x of t(hoja[1])) for (const [etiqueta, texto] of Array.isArray(x) ? [['dt', x[0]], ['dd', x[1]]] : [['li', x]])
      lista.append(Object.assign(document.createElement(etiqueta), { textContent: texto }));
    $('#hoja-titulo').textContent = t(hoja[0]);
    $('#hoja-texto').replaceChildren(lista);
    return $('#hoja').showModal();
  }
  if (e.target.id !== 'compartir') return;
  const url = `${location.origin}/`;
  if (navigator.share) { try { await navigator.share({ title: 'Flota Turquesa', text: t('invitacionWeb'), url }); } catch {} return; }
  try { await navigator.clipboard.writeText(url); avisar(t('copiado')); } catch { avisar(url, true); }
});
for (const d of ['#hoja', '#reglas']) $(d).addEventListener('click', (e) => {
  // Se cierra al tocar fuera, no en el margen de dentro
  const r = e.currentTarget.getBoundingClientRect();
  if (e.target === e.currentTarget && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) e.currentTarget.close();
});

// ---------- Idioma ----------
const cualIdioma = $('#idioma');
cualIdioma.innerHTML = Object.entries(IDIOMAS).map(([l, n]) => `<option value="${l}" lang="${l}">${n}</option>`).join('');
function ponerIdioma() {
  cualIdioma.value = idioma();
  cualIdioma.previousElementSibling.textContent = idioma().toUpperCase();
  traducirPagina();
  resumirReglas();
}
cualIdioma.addEventListener('change', () => { elegirIdioma(cualIdioma.value); ponerIdioma(); pintarPortada(); });
ponerIdioma();

// ---------- Arranque ----------
if (sesion) conectar();
else {
  if (/^[A-Z]{5}$/.test(pedida)) {
    try {
      const s = await (await fetch(`/api/sala/${pedida}`)).json();
      if (s.libre) invitado = { codigo: pedida, anfitrion: s.anfitrion };
      else avisar(t(ERRORES[s.existe ? 'llena' : 'noexiste']));
    } catch {}
  }
  if (!invitado) history.replaceState(null, '', location.pathname);
  pintarPortada();
}
