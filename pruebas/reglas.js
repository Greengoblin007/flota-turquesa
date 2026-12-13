import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOTAS, celdasDe, conflictos, disparar, flotaAlAzar, nuevoTablero, revisarFlota, todosHundidos, vecinas } from '../web/reglas.js';
import { NIVELES, elegir } from '../servidor/maquina.js';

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
