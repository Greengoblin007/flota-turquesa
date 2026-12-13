// Servidor de Flota Turquesa: sirve web/ y arbitra las partidas por WebSocket.
//   npm start            (PORT=3005, HOST=127.0.0.1)
//
// El navegador solo manda intenciones («coloco esto», «disparo aquí»). El servidor decide el
// resultado y a cada jugador le cuenta solo lo que puede saber: los barcos del rival que
// siguen a flote no salen nunca de aquí hasta que acaba la partida.

import { randomInt } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { ARMAS, FLOTAS, FRASES, NOMBRE_MAX, disparar, estadoArma, flotaAlAzar, hundido, nuevoTablero, revisarFlota, todosHundidos, usarArma } from '../web/reglas.js';
import { NIVELES, elegir, elegirJugada } from './maquina.js';

const env = process.env;
const PORT = Number(env.PORT ?? 3005);
const HOST = env.HOST ?? '127.0.0.1';
const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const FICHERO = resolve(fileURLToPath(new URL('../data/', import.meta.url)), env.FLOTA_SALAS ?? 'salas.json');

const MS = {
  colocar: Number(env.FLOTA_MS_COLOCAR ?? 120_000),
  turno: Number(env.FLOTA_MS_TURNO ?? 40_000),
  maquina: Number(env.FLOTA_MS_MAQUINA ?? 1300), // lo que «piensa», más hasta un 60 % al azar
  vacia: 30 * 60_000, // sala sin nadie conectado
};
const ANIMACION = 900;         // lo que tarda en verse un disparo: no cuenta en el plazo
const ANIMACION_ARMA = 2200;
const FALLOS = 3;              // turnos seguidos sin jugar para perder la partida
const FALLOS_DESCONECTADO = 2;
const MAX_SALAS = 500;
const SALAS_POR_IP_Y_HORA = 40;
const RAFAGA = 30, POR_SEGUNDO = 10;
const NO_IMPRIMIBLES = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

const azar = () => randomInt(2 ** 32) / 2 ** 32;
const salas = new Map();

// --- Salas --------------------------------------------------------------------------

function codigoNuevo() {
  const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do c = Array.from({ length: 5 }, () => ABC[randomInt(ABC.length)]).join(''); while (salas.has(c));
  return c;
}

const nuevaPlaza = (nombre, token, socket, nivel = null) =>
  ({ nombre, token, socket, nivel, tablero: null, lista: false, fallos: 0, disparos: 0, aciertos: 0, usadas: [], victorias: 0, revancha: false, ido: false });

const enVivo = (p) => !!p?.socket && p.socket.readyState === WebSocket.OPEN;
const alguien = (s) => s.plazas.some(enVivo);
const contraMaquina = (s) => s.plazas.some((p) => p.nivel);
const enJuego = (s) => s.fase === 'colocar' || s.fase === 'combate';

function nuevaRonda(s) {
  // Empieza quien perdió la anterior; la primera vez, a suertes
  s.turno = s.ganador === null ? randomInt(2) : 1 - s.ganador;
  Object.assign(s, { fase: 'colocar', ganador: null, motivo: null, ultimo: null });
  for (const p of s.plazas) {
    Object.assign(p, { tablero: null, lista: false, fallos: 0, disparos: 0, aciertos: 0, usadas: [], revancha: false });
    if (p.nivel) colocar(s, p, flotaAlAzar(FLOTAS[s.opciones.flota], azar));
  }
  rearmar(s);
}

function colocar(s, p, barcos) {
  p.tablero = nuevoTablero(barcos);
  p.lista = true;
  if (s.plazas.length === 2 && s.plazas.every((x) => x.lista)) { s.fase = 'combate'; rearmar(s, 0); }
}

function terminar(s, ganador, motivo) {
  Object.assign(s, { fase: 'fin', ganador, motivo });
  s.plazas[ganador].victorias++;
  rearmar(s);
}

const ACIERTOS = ['tocado', 'hundido'];
const armasDe = (s, p) => (s.opciones.armas && p.tablero ? Object.fromEntries(Object.keys(ARMAS).map((a) => [a, estadoArma(p.tablero, a, p.usadas)])) : null);

/** El disparo del turno: normal, o con un arma especial. */
function tirar(s, quien, k, arma = null) {
  const yo = s.plazas[quien], rival = s.plazas[1 - quien];
  let res;
  if (arma === null) {
    res = disparar(rival.tablero, k);
    if (res) res = { k, r: res.r, celdas: [{ k, r: res.r }], hundidos: res.barco ? [res.barco] : [] };
  } else {
    if (!s.opciones.armas || !Object.hasOwn(ARMAS, arma) || armasDe(s, yo)[arma] !== 'lista') return false;
    res = usarArma(rival.tablero, arma, k);
    if (res) yo.usadas.push(arma);
  }
  if (!res) return false;
  // Puntería: el avión no dispara y el torpedo es uno solo
  yo.disparos += arma === 'avion' ? 0 : arma === 'torpedo' ? 1 : res.celdas.length;
  yo.aciertos += res.celdas.filter((c) => ACIERTOS.includes(c.r)).length;
  s.ultimo = { n: ++s.n, quien, arma, ...res };
  if (todosHundidos(rival.tablero)) terminar(s, quien, 'hundida');
  else {
    if (!ACIERTOS.includes(res.r) || !s.opciones.repetir) s.turno = 1 - quien;
    rearmar(s, arma ? ANIMACION_ARMA : ANIMACION);
  }
  return true;
}

/** Lo que sabe un jugador del tablero del otro. */
const vistaDe = (s, rival) => ({
  tiros: rival.tablero.tiros,
  hundidos: rival.tablero.barcos.filter((b) => hundido(rival.tablero, b)),
  tipos: FLOTAS[s.opciones.flota],
});

/** Pone en marcha el plazo (o a la máquina) para la situación actual. */
function rearmar(s, margen = ANIMACION) {
  clearTimeout(s.reloj);
  s.reloj = null;
  s.hasta = null;
  if (!enJuego(s)) return;
  if (contraMaquina(s)) {
    const m = s.plazas.findIndex((p) => p.nivel);
    if (s.fase !== 'combate' || s.turno !== m || !alguien(s)) return; // contra la máquina no hay prisa
    s.reloj = setTimeout(() => {
      const listas = Object.entries(armasDe(s, s.plazas[m]) ?? {}).filter(([, e]) => e === 'lista').map(([a]) => a);
      const { k, arma } = elegirJugada(vistaDe(s, s.plazas[1 - m]), s.plazas[m].nivel, listas, azar);
      tirar(s, m, k, arma);
      repartir(s);
    }, MS.maquina * (1 + azar() * 0.6));
    return;
  }
  const ms = s.fase === 'colocar' ? MS.colocar : MS.turno + margen;
  s.hasta = Date.now() + ms;
  s.reloj = setTimeout(() => { vencer(s); repartir(s); }, ms);
}

/** Se acabó el tiempo: el servidor juega por quien no lo ha hecho. */
function vencer(s) {
  if (s.fase === 'colocar') {
    for (const p of s.plazas) if (!p.lista) colocar(s, p, flotaAlAzar(FLOTAS[s.opciones.flota], azar));
    return;
  }
  const quien = s.turno, p = s.plazas[quien];
  p.fallos++;
  if (p.fallos >= (enVivo(p) ? FALLOS : FALLOS_DESCONECTADO)) return terminar(s, 1 - quien, 'ausente');
  tirar(s, quien, elegir(vistaDe(s, s.plazas[1 - quien]), 'facil', azar));
}

function vista(s, i) {
  const yo = s.plazas[i], el = s.plazas[1 - i];
  const ficha = (p) => ({ nombre: p.nombre, nivel: p.nivel, lista: p.lista, disparos: p.disparos, aciertos: p.aciertos, victorias: p.victorias, revancha: p.revancha });
  return {
    t: 'sala', codigo: s.codigo, publica: s.publica, opciones: s.opciones, fase: s.fase,
    yo: { ...ficha(yo), barcos: yo.tablero?.barcos ?? [], tiros: yo.tablero?.tiros ?? {}, armas: armasDe(s, yo) },
    rival: el ? {
      ...ficha(el), conectado: !!el.nivel || enVivo(el), ido: el.ido,
      barcos: !el.tablero ? [] : s.fase === 'fin' ? el.tablero.barcos : el.tablero.barcos.filter((b) => hundido(el.tablero, b)),
      tiros: el.tablero?.tiros ?? {},
    } : null,
    miTurno: s.fase === 'combate' && s.turno === i,
    ultimo: s.ultimo && { n: s.ultimo.n, mio: s.ultimo.quien === i, k: s.ultimo.k, r: s.ultimo.r, arma: s.ultimo.arma, celdas: s.ultimo.celdas, hundidos: s.ultimo.hundidos, desde: s.ultimo.desde },
    gano: s.fase === 'fin' ? s.ganador === i : null, motivo: s.motivo,
    plazo: s.hasta ? Math.max(0, s.hasta - Date.now()) : null,
    plazoTotal: s.fase === 'colocar' ? MS.colocar : MS.turno,
  };
}

const enviar = (ws, m) => ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m));

function repartir(s) {
  s.plazas.forEach((p, i) => enviar(p.socket, vista(s, i)));
  guardar();
}

function borrar(s) {
  clearTimeout(s.reloj);
  salas.delete(s.codigo);
  guardar();
}

/** Alguien se va a propósito (no es un corte de conexión). */
function salir(s, i) {
  const p = s.plazas[i];
  if (s.fase === 'espera') return borrar(s);
  if (enJuego(s)) terminar(s, 1 - i, 'abandono');
  Object.assign(p, { socket: null, ido: true, token: null });
  if (s.plazas.every((x) => x.ido || x.nivel)) return borrar(s);
  if (!alguien(s)) s.vacia = Date.now();
  repartir(s);
}

/** Se ha cortado la conexión: su plaza le espera. */
function soltar(s, ws) {
  const p = s.plazas.find((x) => x.socket === ws);
  if (!p) return;
  p.socket = null;
  if (!alguien(s)) { s.vacia = Date.now(); if (contraMaquina(s)) clearTimeout(s.reloj); }
  repartir(s);
}

// --- Guardado: un reinicio del servidor no corta las partidas --------------------------

let porGuardar = null;
function guardarYa() {
  clearTimeout(porGuardar);
  porGuardar = null;
  const datos = [...salas.values()].map(({ reloj, hasta, vacia, plazas, ...s }) => ({ ...s, plazas: plazas.map(({ socket, ...p }) => p) }));
  try {
    mkdirSync(dirname(FICHERO), { recursive: true });
    // Solo lo lee este usuario: lleva las llaves con las que cada jugador recupera su plaza
    writeFileSync(`${FICHERO}.tmp`, JSON.stringify(datos), { mode: 0o600 });
    renameSync(`${FICHERO}.tmp`, FICHERO);
  } catch (e) { console.error('No se pudieron guardar las salas:', e); }
}
function guardar() { porGuardar ??= setTimeout(guardarYa, 1000); }

function cargar() {
  if (!existsSync(FICHERO)) return;
  try {
    for (const s of JSON.parse(readFileSync(FICHERO, 'utf8'))) {
      salas.set(s.codigo, { ...s, ultimo: s.ultimo?.celdas ? s.ultimo : null, reloj: null, hasta: null, vacia: Date.now(), plazas: s.plazas.map((p) => ({ ...p, usadas: p.usadas ?? [], socket: null })) });
      rearmar(salas.get(s.codigo));
    }
  } catch (e) { console.error('No se pudieron leer las salas guardadas:', e); }
}

// --- Mensajes ------------------------------------------------------------------------

// Sin nombre se queda vacío: cada navegador lo llama «Marinero» en su idioma
const limpiar = (v) => (typeof v === 'string' ? v.normalize('NFKC').replace(NO_IMPRIMIBLES, '').replace(/\s+/g, ' ').trim().slice(0, NOMBRE_MAX) : '');
const tokenOk = (v) => typeof v === 'string' && /^[\w-]{16,64}$/.test(v);
const creadas = new Map(); // ip → momentos de creación en la última hora

function recibir(ctx, ws, m) {
  const mal = (error) => enviar(ws, { t: 'error', error });
  const s = ctx.sala, i = s ? s.plazas.findIndex((p) => p.socket === ws) : -1, yo = i >= 0 ? s.plazas[i] : null;

  switch (m.t) {
    case 'crear': {
      if (!tokenOk(m.token) || !['amigo', 'rapida', 'maquina'].includes(m.modo)) return mal('mal');
      if (yo) salir(s, i);
      ctx.sala = null;
      const nombre = limpiar(m.nombre);
      if (m.modo === 'rapida') {
        const hueco = [...salas.values()].find((x) => x.publica && x.fase === 'espera' && enVivo(x.plazas[0]) && x.plazas[0].token !== m.token);
        if (hueco) return sentar(ctx, ws, hueco, nombre, m.token);
      }
      if (salas.size >= MAX_SALAS) return mal('lleno');
      const ahora = Date.now(), hechas = (creadas.get(ctx.ip) ?? []).filter((t) => ahora - t < 3600_000);
      if (hechas.length >= SALAS_POR_IP_Y_HORA) return mal('muchas');
      creadas.set(ctx.ip, [...hechas, ahora]);
      const o = m.modo === 'rapida' ? {} : m.opciones ?? {};
      const sala = {
        codigo: codigoNuevo(), publica: m.modo === 'rapida', fase: 'espera', turno: 0, n: 0,
        opciones: { flota: o.flota === 'cuaderno' ? 'cuaderno' : 'clasica', repetir: o.repetir !== false, armas: o.armas === true },
        plazas: [nuevaPlaza(nombre, m.token, ws)], ultimo: null, ganador: null, motivo: null, vacia: null, reloj: null, hasta: null,
      };
      salas.set(sala.codigo, sala);
      ctx.sala = sala;
      if (m.modo === 'maquina') {
        sala.plazas.push(nuevaPlaza('', null, null, NIVELES.includes(m.nivel) ? m.nivel : 'normal'));
        nuevaRonda(sala);
      }
      return repartir(sala);
    }
    case 'entrar': {
      const sala = salas.get(String(m.sala ?? '').toUpperCase());
      if (!tokenOk(m.token)) return mal('mal');
      if (!sala) return mal('noexiste');
      if (yo && s !== sala) salir(s, i);
      const p = sala.plazas.find((x) => x.token === m.token);
      if (p) {
        // Vuelve quien ya estaba (recarga o corte). La otra pestaña se entera y no insiste.
        if (p.socket && p.socket !== ws) { const vieja = p.socket; p.socket = null; enviar(vieja, { t: 'sustituido' }); vieja.close(); }
        p.socket = ws;
        sala.vacia = null;
        ctx.sala = sala;
        if (contraMaquina(sala)) rearmar(sala);
        return repartir(sala);
      }
      if (m.volver) return mal('noexiste'); // quería recuperar una plaza que ya no es suya
      if (sala.fase !== 'espera') return mal('llena');
      return sentar(ctx, ws, sala, limpiar(m.nombre), m.token);
    }
    case 'colocar': {
      if (!yo || s.fase !== 'colocar' || yo.lista) return mal('ahorano');
      const barcos = revisarFlota(m.barcos, FLOTAS[s.opciones.flota]);
      if (!barcos) return mal('flota');
      colocar(s, yo, barcos);
      return repartir(s);
    }
    case 'disparar': {
      if (!yo || s.fase !== 'combate' || s.turno !== i || !tirar(s, i, m.k, m.arma ?? null)) return yo ? enviar(ws, vista(s, i)) : mal('ahorano');
      yo.fallos = 0;
      return repartir(s);
    }
    case 'frase': {
      if (!yo || !Number.isInteger(m.id) || m.id < 0 || m.id >= FRASES || Date.now() - (ctx.frase ?? 0) < 1500) return;
      ctx.frase = Date.now();
      for (const p of s.plazas) enviar(p.socket, { t: 'frase', mia: p === yo, id: m.id });
      return;
    }
    case 'revancha': {
      if (!yo || s.fase !== 'fin' || s.plazas.some((p) => p.ido)) return mal('ahorano');
      yo.revancha = true;
      if (s.plazas.every((p) => p.revancha || p.nivel)) nuevaRonda(s);
      return repartir(s);
    }
    case 'salir': {
      if (yo) salir(s, i);
      ctx.sala = null;
      return enviar(ws, { t: 'fuera' });
    }
    default: return mal('mal');
  }
}

function sentar(ctx, ws, sala, nombre, token) {
  if (nombre && sala.plazas[0].nombre.toLowerCase() === nombre.toLowerCase()) nombre = `${nombre.slice(0, NOMBRE_MAX - 2)} 2`;
  sala.plazas.push(nuevaPlaza(nombre, token, ws));
  sala.vacia = null;
  ctx.sala = sala;
  nuevaRonda(sala);
  repartir(sala);
}

// --- HTTP ----------------------------------------------------------------------------

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const CABECERAS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const http = createServer((req, res) => {
  for (const [k, v] of Object.entries(CABECERAS)) res.setHeader(k, v);
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  let ruta;
  try { ruta = decodeURIComponent((req.url ?? '/').split('?')[0]); } catch { return res.writeHead(400).end(); }
  const json = (d) => res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(d));
  if (ruta === '/api/ahora') {
    const v = [...salas.values()];
    return json({ buscando: v.some((s) => s.publica && s.fase === 'espera' && enVivo(s.plazas[0])), partidas: v.filter((s) => enJuego(s) && !contraMaquina(s) && alguien(s)).length });
  }
  const pide = /^\/api\/sala\/([A-Za-z]{5})$/.exec(ruta);
  if (pide) {
    const s = salas.get(pide[1].toUpperCase());
    return json(s ? { existe: true, libre: s.fase === 'espera', anfitrion: s.plazas[0].nombre, opciones: s.opciones } : { existe: false });
  }
  if (ruta.includes('\0') || ruta.split('/').some((x) => x.startsWith('.'))) return res.writeHead(404).end();
  const fichero = join(WEB, ruta === '/' ? 'index.html' : normalize(ruta));
  if (!fichero.startsWith(WEB.endsWith(sep) ? WEB : WEB + sep) || !existsSync(fichero) || !statSync(fichero).isFile()) return res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No está');
  res.writeHead(200, { 'Content-Type': TIPOS[extname(fichero)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(fichero).pipe(res);
});

/** Por el túnel de Cloudflare todas las conexiones llegan desde este equipo: la IP va en la cabecera. */
function ipDe(req) {
  const directa = (req.socket.remoteAddress ?? '?').replace(/^::ffff:/, ''), cf = req.headers['cf-connecting-ip'];
  return ['127.0.0.1', '::1'].includes(directa) && typeof cf === 'string' && cf.length < 64 ? cf : directa;
}
/** Solo desde la propia web: una página ajena no puede jugar en nombre de quien la visita. */
function origenOk({ req }) {
  const { origin, host } = req.headers;
  if (!origin) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 4096, verifyClient: origenOk });

wss.on('connection', (ws, req) => {
  const ctx = { sala: null, ip: ipDe(req) };
  let fichas = RAFAGA, antes = Date.now();
  ws.vivo = true;
  ws.on('pong', () => { ws.vivo = true; });
  ws.on('error', () => ws.terminate());
  ws.on('message', (datos) => {
    const ahora = Date.now();
    fichas = Math.min(RAFAGA, fichas + ((ahora - antes) / 1000) * POR_SEGUNDO);
    antes = ahora;
    if (--fichas < 0) return ws.close(1008, 'ritmo');
    let m;
    try { m = JSON.parse(String(datos)); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try { recibir(ctx, ws, m); } catch (e) { console.error('Mensaje que ha fallado:', m.t, e); enviar(ws, { t: 'error', error: 'servidor' }); }
  });
  ws.on('close', () => { if (ctx.sala) soltar(ctx.sala, ws); });
});

// Un móvil que pierde la cobertura no avisa: si no contesta, se da por desconectado
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.vivo) { ws.terminate(); continue; }
    ws.vivo = false;
    ws.ping();
  }
}, 15_000).unref();

setInterval(() => {
  const ahora = Date.now();
  for (const s of salas.values()) if (s.vacia && ahora - s.vacia > MS.vacia) borrar(s);
  for (const [ip, v] of creadas) if (v.every((t) => ahora - t > 3600_000)) creadas.delete(ip);
}, 60_000).unref();

for (const aviso of ['SIGINT', 'SIGTERM']) process.on(aviso, () => { guardarYa(); process.exit(0); });

cargar();
http.listen(PORT, HOST, () => console.log(`Flota Turquesa: http://localhost:${http.address().port}`));
