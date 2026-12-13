import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARMAS, FLOTAS, celdasDe, conflictos, disparar, estadoArma, flotaAlAzar, hundido, nuevoTablero, portador, revisarFlota, todosHundidos, usarArma, vecinas, zonaDe } from '../web/reglas.js';
import { NIVELES, elegir, elegirJugada } from '../servidor/maquina.js';

test('las flotas al azar siempre son válidas', () => {
  for (const tipos of Object.values(FLOTAS))
    for (let i = 0; i < 300; i++) assert.ok(revisarFlota(flotaAlAzar(tipos), tipos));
});

test('rechaza flotas fuera del tablero, pegadas, incompletas o mal formadas', () => {
  const tipos = ['submarino', 'patrullera'];
  const bien = [{ f: 0, c: 0, v: false }, { f: 2, c: 0, v: false }];
  assert.ok(revisarFlota(bien, tipos));
  assert.equal(revisarFlota([bien[0], { f: 1, c: 3, v: false }], tipos), null); // en diagonal
  assert.equal(revisarFlota([bien[0], { f: 0, c: 1, v: true }], tipos), null); // encima
  assert.equal(revisarFlota([{ f: 0, c: 8, v: false }, bien[1]], tipos), null); // se sale
  assert.equal(revisarFlota([{ f: -1, c: 0, v: false }, bien[1]], tipos), null);
  assert.equal(revisarFlota([{ f: 0.5, c: 0, v: false }, bien[1]], tipos), null);
  assert.equal(revisarFlota([bien[0]], tipos), null);
  assert.equal(revisarFlota([null, bien[1]], tipos), null);
  assert.equal(revisarFlota('hola', tipos), null);
  // El largo lo pone el servidor, no quien envía la flota
  assert.equal(revisarFlota([{ n: 1, tipo: 'lancha', f: 0, c: 0, v: false }, bien[1]], tipos)[0].n, 3);
});

test('los conflictos señalan a los dos barcos', () => {
  assert.deepEqual([...conflictos([{ n: 2, f: 0, c: 0, v: false }, { n: 2, f: 5, c: 5, v: false }, { n: 2, f: 1, c: 2, v: false }])].sort(), [0, 2]);
});

test('las casillas de los bordes no dan la vuelta al tablero', () => {
  assert.deepEqual(vecinas(9).sort((a, b) => a - b), [8, 18, 19]);
  assert.deepEqual(vecinas(90).sort((a, b) => a - b), [80, 81, 91]);
});

test('agua, tocado, hundido y fin', () => {
  const t = nuevoTablero([{ n: 2, f: 0, c: 0, v: false }]);
  assert.deepEqual(disparar(t, 50), { r: 'agua' });
  assert.equal(disparar(t, 50), null); // repetida
  for (const k of [-1, 100, 1.5, '3', null, undefined]) assert.equal(disparar(t, k), null);
  assert.deepEqual(disparar(t, 0), { r: 'tocado' });
  assert.equal(todosHundidos(t), false);
  assert.equal(disparar(t, 1).r, 'hundido');
  assert.equal(t.tiros[12], 'libre');
  assert.equal(disparar(t, 12), null); // ahí ya se sabe que no hay nada
  assert.equal(todosHundidos(t), true);
});

test('la máquina acaba siempre y cada nivel juega mejor que el anterior', () => {
  for (const tipos of Object.values(FLOTAS)) {
    const medias = NIVELES.map((nivel) => {
      let total = 0;
      for (let i = 0; i < 60; i++) {
        const t = nuevoTablero(flotaAlAzar(tipos)), hundidos = [];
        let n = 0;
        while (!todosHundidos(t)) {
          const res = disparar(t, elegir({ tiros: t.tiros, hundidos, tipos: tipos }, nivel));
          assert.ok(res, 'ha disparado a una casilla que no toca');
          if (res.barco) hundidos.push(res.barco);
          n++;
        }
        total += n;
      }
      return total / 60;
    });
    console.log('disparos de media por nivel:', medias.map((m) => m.toFixed(1)).join(' / '));
    assert.ok(medias[0] > medias[1] && medias[1] > medias[2]);
  }
});

const con = (...barcos) => nuevoTablero(barcos);
const ks = (res) => res.celdas.map((c) => c.k);

test('el avión descubre 3 × 3 sin dañar, y lo visto se puede disparar', () => {
  const t = con({ tipo: 'patrullera', n: 2, f: 1, c: 1, v: false });
  const res = usarArma(t, 'avion', 0); // en la esquina solo hay cuatro
  assert.deepEqual([res.r, ks(res), t.tiros], ['visto', [0, 1, 10, 11], { 0: 'libre', 1: 'libre', 10: 'libre', 11: 'visto' }]);
  assert.equal(hundido(t, t.barcos[0]), false);
  assert.equal(usarArma(t, 'avion', 0), null); // ya no descubre nada: no se gasta
  assert.equal(disparar(t, 11).r, 'tocado');
  assert.equal(disparar(t, 12).r, 'hundido');
});

test('el torpedo entra por el lado más cercano y se para en el primer barco', () => {
  const t = con({ tipo: 'patrullera', n: 2, f: 0, c: 3, v: true }, { tipo: 'crucero', n: 3, f: 0, c: 6, v: false });
  assert.deepEqual(usarArma(t, 'torpedo', 4), { k: 3, r: 'tocado', celdas: [0, 1, 2].map((k) => ({ k, r: 'libre' })).concat({ k: 3, r: 'tocado' }), hundidos: [], desde: 0 });
  const otro = usarArma(t, 'torpedo', 5);
  assert.deepEqual([otro.k, otro.desde], [8, 9]);
  // Pasa de largo por lo que ya está tocado, y hunde si toca
  assert.deepEqual([usarArma(t, 'torpedo', 0).k, usarArma(t, 'torpedo', 0).k], [6, 7]);
  assert.equal(t.tiros[7], 'tocado');
  assert.equal(hundido(t, t.barcos[1]), true);
  assert.deepEqual([usarArma(t, 'torpedo', 97).r, usarArma(t, 'torpedo', 92)], ['agua', null]); // ya no queda nada que mirar
});

test('la andanada dispara en cruz y puede hundir dos barcos a la vez', () => {
  assert.deepEqual(zonaDe('andanada', 9).sort((a, b) => a - b), [8, 9, 19]);
  const t = con({ tipo: 'lancha', n: 1, f: 4, c: 5, v: false }, { tipo: 'lancha', n: 1, f: 6, c: 5, v: false });
  const res = usarArma(t, 'andanada', 55);
  assert.deepEqual([res.r, res.hundidos.length, todosHundidos(t)], ['hundido', 2, true]);
  assert.equal(usarArma(t, 'andanada', 55), null);
  for (const [arma, k] of [['andanada', 100], ['andanada', '5'], ['avion', null], ['constructor', 5], [undefined, 5]]) assert.equal(usarArma(t, arma, k), null);
});

test('cada arma se pierde con su barco, y todas las flotas las llevan', () => {
  for (const tipos of Object.values(FLOTAS)) assert.equal(new Set(Object.keys(ARMAS).map((a) => portador(a, tipos)).filter(Boolean)).size, 3);
  const t = nuevoTablero(flotaAlAzar(FLOTAS.clasica));
  assert.equal(estadoArma(t, 'torpedo', []), 'lista');
  assert.equal(estadoArma(t, 'torpedo', ['torpedo']), 'usada');
  for (const k of celdasDe(t.barcos.find((b) => b.tipo === 'submarino'))) disparar(t, k);
  assert.deepEqual(['torpedo', 'avion'].map((a) => estadoArma(t, a, [])), ['perdida', 'lista']);
});

test('la máquina usa bien las armas y con ellas tarda menos', () => {
  const turnos = (nivel, armas, veces = 80) => {
    let total = 0;
    for (let i = 0; i < veces; i++) {
      const t = nuevoTablero(flotaAlAzar(FLOTAS.clasica));
      let quedan = armas;
      while (!todosHundidos(t)) {
        const { k, arma } = elegirJugada({ tiros: t.tiros, hundidos: t.barcos.filter((b) => hundido(t, b)), tipos: FLOTAS.clasica }, nivel, quedan);
        if (arma) assert.ok(quedan.includes(arma));
        assert.ok(arma ? usarArma(t, arma, k) : disparar(t, k), `${nivel}: jugada que no vale`);
        quedan = quedan.filter((a) => a !== arma);
        total++;
      }
    }
    return total / veces;
  };
  turnos('facil', Object.keys(ARMAS));
  for (const nivel of ['normal', 'dificil']) assert.ok(turnos(nivel, Object.keys(ARMAS)) < turnos(nivel, []) - 2, nivel);
});
