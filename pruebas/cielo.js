import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cielo } from '../web/cielo.js';
import { FLOTAS, celdasDe, disparar, flotaAlAzar, nuevoTablero } from '../web/reglas.js';

test('fuera del combate luce el sol, y al acabar escampa', () => {
  for (const v of [null, { fase: 'espera' }, { fase: 'colocar' }]) assert.deepEqual(cielo(v), { tarde: 0, tormenta: false });
  assert.deepEqual(cielo({ fase: 'fin' }), { tarde: 1, tormenta: false });
});

for (const flota of Object.keys(FLOTAS)) test(`${flota}: el sol baja con cada impacto y la tormenta llega con el último barco`, () => {
  const barcos = flotaAlAzar(FLOTAS[flota]), rival = nuevoTablero(barcos);
  // Como lo cuenta el servidor: del rival solo se ven los barcos hundidos
  const vista = () => ({ fase: 'combate', opciones: { flota }, yo: nuevoTablero(flotaAlAzar(FLOTAS[flota])),
    rival: { tiros: rival.tiros, barcos: barcos.filter((b) => celdasDe(b).every((k) => rival.tiros[k] === 'tocado')) } });
  assert.deepEqual(cielo(vista()), { tarde: 0, tormenta: false });
  let antes = 0;
  barcos.slice(0, -1).forEach((b, i) => {
    for (const k of celdasDe(b)) {
      disparar(rival, k);
      const { tarde } = cielo(vista());
      assert.ok(tarde >= antes && tarde <= 1);
      antes = tarde;
    }
    assert.equal(cielo(vista()).tormenta, i === barcos.length - 2);
  });
  assert.ok(antes > 0.7);
});
