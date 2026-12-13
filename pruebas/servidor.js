// Partidas de verdad contra un servidor aparte, por WebSocket.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { WebSocket } from 'ws';
import { FLOTAS, celdasDe, flotaAlAzar } from '../web/reglas.js';

const carpeta = mkdtempSync(join(tmpdir(), 'flota-')), PUERTO = 3905;
let proceso;
const servidor = import.meta.dirname + '/../servidor/servidor.js';

async function arrancar(extra = {}) {
  proceso = spawn(process.execPath, [servidor], { env: { ...process.env, PORT: PUERTO, FLOTA_SALAS: join(carpeta, 'salas.json'), FLOTA_MS_MAQUINA: 5, FLOTA_MS_TURNO: 400, ...extra }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, mal) => { proceso.stdout.once('data', ok); proceso.once('exit', () => mal(new Error('el servidor no arranca'))); });
}
const parar = () => new Promise((ok) => { proceso.once('exit', ok); proceso.kill('SIGTERM'); });
before(() => arrancar());
after(async () => { await parar(); rmSync(carpeta, { recursive: true }); });

let serie = 0;
async function jugador(nombre = 'Ana', token = `llave-de-prueba-${++serie}`) {
  const ws = new WebSocket(`ws://127.0.0.1:${PUERTO}/ws`), cola = [], espera = [];
  ws.on('message', (d) => {
    cola.push(JSON.parse(d));
    for (const e of [...espera]) e();
  });
  await new Promise((ok, mal) => { ws.once('open', ok); ws.once('error', mal); });
  const j = {
    ws, token, nombre, todo: cola,
    manda: (m) => ws.send(JSON.stringify({ nombre, token, ...m })),
    // Espera al primer mensaje (desde la última marca) que cumpla la condición
    hasta: (cumple, ms = 4000) => new Promise((ok, mal) => {
      const mira = () => {
        const i = cola.findIndex((m, n) => n >= (j.marca ?? 0) && cumple(m));
        if (i < 0) return;
        j.marca = i + 1;
        clearTimeout(reloj);
        espera.splice(espera.indexOf(mira), 1);
        ok(cola[i]);
      };
      const reloj = setTimeout(() => mal(new Error(`${nombre}: no llega; último: ${JSON.stringify(cola.at(-1))}`)), ms);
      espera.push(mira);
      mira();
    }),
  };
  return j;
}
const fase = (f) => (m) => m.t === 'sala' && m.fase === f;

async function duelo(opciones) {
  const a = await jugador('Ana'), b = await jugador('Berto');
  a.manda({ t: 'crear', modo: 'amigo', opciones });
  const { codigo } = await a.hasta(fase('espera'));
  b.manda({ t: 'entrar', sala: codigo });
  await Promise.all([a.hasta(fase('colocar')), b.hasta(fase('colocar'))]);
  const tipos = FLOTAS[opciones?.flota ?? 'clasica'];
  a.flota = flotaAlAzar(tipos); b.flota = flotaAlAzar(tipos);
  a.manda({ t: 'colocar', barcos: a.flota });
  b.manda({ t: 'colocar', barcos: b.flota });
  const [va, vb] = await Promise.all([a.hasta(fase('combate')), b.hasta(fase('combate'))]);
  return { a, b, va, vb, codigo, primero: va.miTurno ? a : b, segundo: va.miTurno ? b : a };
}

test('partida entera entre dos, sin filtrar nunca barcos a flote', async () => {
  const { a, b, primero, segundo, va, vb } = await duelo();
  assert.notEqual(va.miTurno, vb.miTurno);
  // Quien acierta repite: el primero hunde todo de una vez
  for (const k of segundo.flota.flatMap(celdasDe)) {
    primero.manda({ t: 'disparar', k });
    await primero.hasta((m) => m.ultimo?.k === k);
  }
  const fin = primero.todo.at(-1);
  assert.equal(fin.fase, 'fin');
  assert.equal(fin.gano, true);
  assert.equal((await segundo.hasta(fase('fin'))).gano, false);
  for (const j of [a, b]) for (const m of j.todo) {
    if (m.t !== 'sala' || m.fase === 'fin' || !m.rival) continue;
    for (const barco of m.rival.barcos) assert.ok(celdasDe(barco).every((k) => m.rival.tiros[k] === 'tocado'), 'se ha filtrado un barco a flote');
    assert.ok(!JSON.stringify(m).includes('llave-de-prueba'), 'se ha filtrado una llave');
  }
  // Revancha: solo cuando la piden los dos, y empieza quien perdió
  primero.manda({ t: 'revancha' });
  assert.equal((await segundo.hasta((m) => m.rival?.revancha)).fase, 'fin');
  segundo.manda({ t: 'revancha' });
  await segundo.hasta(fase('colocar'));
  for (const j of [a, b]) j.manda({ t: 'colocar', barcos: j.flota });
  assert.equal((await segundo.hasta(fase('combate'))).miTurno, true);
  a.ws.close(); b.ws.close();
});

test('no deja disparar fuera de turno, repetir casilla ni colocar trampas', async () => {
  const { primero, segundo } = await duelo();
  segundo.manda({ t: 'disparar', k: 0 });
  assert.equal((await segundo.hasta((m) => m.t === 'sala')).ultimo, null);
  const barcos = segundo.flota.flatMap(celdasDe);
  primero.manda({ t: 'disparar', k: barcos[0] });
  await primero.hasta((m) => m.ultimo?.n === 1);
  for (const k of [barcos[0], 100, -1, 'x', null]) {
    primero.manda({ t: 'disparar', k });
    assert.equal((await primero.hasta((m) => m.t === 'sala')).ultimo.n, 1);
  }
  primero.manda({ t: 'colocar', barcos: primero.flota });
  assert.equal((await primero.hasta((m) => m.t === 'error')).error, 'ahorano');
  primero.ws.close(); segundo.ws.close();
});

test('sin repetir, el turno cambia aunque aciertes', async () => {
  const { primero, segundo } = await duelo({ flota: 'cuaderno', repetir: false });
  primero.manda({ t: 'disparar', k: celdasDe(segundo.flota[0])[0] });
  const m = await primero.hasta((x) => x.ultimo);
  assert.equal(m.ultimo.r, 'tocado');
  assert.equal(m.miTurno, false);
  primero.ws.close(); segundo.ws.close();
});

test('armas especiales: una de cada, solo en tu turno, con su barco a flote y si la partida las lleva', async () => {
  const { primero, segundo, va } = await duelo({ armas: true, repetir: false });
  assert.deepEqual(va.yo.armas, { avion: 'lista', torpedo: 'lista', andanada: 'lista' });
  const juega = async (j, m) => { j.manda({ t: 'disparar', ...m }); return j.hasta((x) => x.t === 'sala'); };
  segundo.manda({ t: 'disparar', k: 5, arma: 'avion' });
  assert.equal((await segundo.hasta((x) => x.t === 'sala')).ultimo, null); // no le toca
  for (const arma of ['bomba', 'constructor', {}, 7]) assert.equal((await juega(primero, { k: 5, arma })).ultimo, null);
  let m = await juega(primero, { k: 55, arma: 'avion' });
  assert.deepEqual([m.ultimo.arma, m.ultimo.celdas.length, m.miTurno, m.yo.disparos, m.yo.armas.avion], ['avion', 9, false, 0, 'usada']);
  assert.equal(m.rival.barcos.length, 0); // ve casillas, no barcos
  assert.equal(m.rival.armas, undefined);
  // El segundo le hunde el submarino: se queda sin torpedo
  await segundo.hasta((x) => x.ultimo?.n === 1);
  const sub = celdasDe(primero.flota.find((b) => b.tipo === 'submarino'));
  let libre = 0;
  for (const k of sub) {
    segundo.marca = segundo.todo.length; primero.marca = primero.todo.length;
    segundo.manda({ t: 'disparar', k });
    m = await primero.hasta((x) => x.miTurno);
    if (k === sub.at(-1)) break;
    while (m.rival.tiros[libre]) libre++;
    primero.manda({ t: 'disparar', k: libre });
    await segundo.hasta((x) => x.miTurno);
  }
  assert.equal(m.yo.armas.torpedo, 'perdida');
  const n = m.ultimo.n;
  for (const arma of ['torpedo', 'avion']) assert.equal((await juega(primero, { k: 99, arma })).ultimo.n, n);
  primero.ws.close(); segundo.ws.close();

  const sin = await duelo();
  assert.equal(sin.va.yo.armas, null);
  sin.primero.manda({ t: 'disparar', k: 0, arma: 'avion' });
  assert.equal((await sin.primero.hasta((x) => x.t === 'sala')).ultimo, null);
  sin.primero.ws.close(); sin.segundo.ws.close();
});

test('partida rápida junta a dos desconocidos y un tercero no entra', async () => {
  const a = await jugador('Uno'), b = await jugador('uno'), c = await jugador('Tres');
  a.manda({ t: 'crear', modo: 'rapida' });
  const { codigo } = await a.hasta(fase('espera'));
  b.manda({ t: 'crear', modo: 'rapida' });
  const m = await b.hasta(fase('colocar'));
  assert.equal(m.codigo, codigo);
  assert.equal(m.yo.nombre, 'uno 2'); // dos con el mismo nombre se distinguen
  c.manda({ t: 'entrar', sala: codigo });
  assert.equal((await c.hasta((x) => x.t === 'error')).error, 'llena');
  // Abandonar da la partida al otro, y sin rival no hay revancha
  a.manda({ t: 'salir' });
  await a.hasta((x) => x.t === 'fuera');
  const fin = await b.hasta(fase('fin'));
  assert.deepEqual([fin.gano, fin.motivo, fin.rival.ido], [true, 'abandono', true]);
  b.manda({ t: 'revancha' });
  assert.equal((await b.hasta((x) => x.t === 'error')).error, 'ahorano');
  for (const j of [a, b, c]) j.ws.close();
});

test('contra la máquina se juega hasta el final', async () => {
  const a = await jugador('Solo');
  a.manda({ t: 'crear', modo: 'maquina', nivel: 'facil' });
  await a.hasta(fase('colocar'));
  a.manda({ t: 'colocar', barcos: flotaAlAzar(FLOTAS.clasica) });
  let m = await a.hasta(fase('combate'));
  let k = 0;
  while (m.fase === 'combate') {
    if (m.miTurno) {
      while (m.rival.tiros[k]) k++;
      const n = m.ultimo?.n ?? 0;
      a.manda({ t: 'disparar', k });
      m = await a.hasta((x) => x.ultimo?.n > n);
    } else m = await a.hasta((x) => x.t === 'sala' && (x.miTurno || x.fase === 'fin'));
    await new Promise((ok) => setTimeout(ok, 100)); // por debajo del límite de ritmo
  }
  assert.equal(typeof m.gano, 'boolean');
  assert.equal(m.rival.barcos.length, 5); // al acabar se enseña la flota
  a.ws.close();
});

test('quien no juega pierde; antes, el servidor dispara por él', async () => {
  const { primero, segundo } = await duelo({ repetir: false });
  segundo.ws.close(); // se le va la conexión y no vuelve
  let m = await primero.hasta((x) => x.t === 'sala' && x.rival?.conectado === false);
  while (m.fase === 'combate') {
    if (m.miTurno) {
      const n = m.ultimo?.n ?? 0;
      primero.manda({ t: 'disparar', k: [...Array(100).keys()].find((k) => !m.rival.tiros[k]) });
      m = await primero.hasta((x) => x.ultimo?.n > n);
    } else m = await primero.hasta((x) => x.t === 'sala' && (x.miTurno || x.fase === 'fin'));
  }
  assert.deepEqual([m.gano, m.motivo], [true, 'ausente']);
  primero.ws.close();
});

test('se recupera la plaza tras un corte y tras reiniciar el servidor', async () => {
  const { primero, segundo, codigo } = await duelo();
  primero.manda({ t: 'disparar', k: celdasDe(segundo.flota[0])[0] });
  await primero.hasta((m) => m.ultimo);
  // Otra pestaña con la misma llave: la vieja se entera
  const otra = await jugador('Ana', primero.token);
  otra.manda({ t: 'entrar', sala: codigo, volver: true });
  assert.equal((await otra.hasta(fase('combate'))).yo.disparos, 1);
  await primero.hasta((m) => m.t === 'sustituido');
  await parar();
  await arrancar();
  const vuelta = await jugador('Ana', primero.token);
  vuelta.manda({ t: 'entrar', sala: codigo, volver: true });
  const m = await vuelta.hasta(fase('combate'));
  assert.equal(m.yo.disparos, 1);
  assert.deepEqual(m.yo.barcos.map((b) => b.tipo), FLOTAS.clasica);
  const intruso = await jugador('Eva');
  intruso.manda({ t: 'entrar', sala: codigo, volver: true });
  assert.equal((await intruso.hasta((x) => x.t === 'error')).error, 'noexiste');
  vuelta.ws.close(); intruso.ws.close();
});

test('mensajes basura, rutas raras y orígenes ajenos', async () => {
  const a = await jugador();
  for (const x of ['{', 'null', '[]', '{"t":"crear"}', '{"t":"entrar","sala":{}}', '{"t":"__proto__"}']) a.ws.send(x);
  a.manda({ t: 'crear', modo: 'amigo', nombre: '\u202e<b>x</b>\u200b' + 'y'.repeat(50), opciones: null });
  const m = await a.hasta(fase('espera'));
  assert.equal(m.yo.nombre, '<b>x</b>yyyyyyyy');
  const base = `http://127.0.0.1:${PUERTO}`;
  for (const r of ['/..%2fservidor/servidor.js', '/%2e%2e/package.json', '/%00', '/.git', '/data/salas.json', '/%']) assert.ok((await fetch(base + r)).status >= 400, r);
  await assert.rejects(new Promise((ok, mal) => { const w = new WebSocket(`ws://127.0.0.1:${PUERTO}/ws`, { origin: 'https://otra.example' }); w.on('open', ok); w.on('error', mal); }));
  a.ws.close();
});
