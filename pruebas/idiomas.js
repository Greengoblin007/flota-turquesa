import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { IDIOMAS, TABLAS, armaEn, barcoEn, elegirIdioma, enLista, preferido, t } from '../web/idiomas.js';
import { ARMAS, BARCOS, FRASES } from '../web/reglas.js';

const leer = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const DATOS = { quien: 'Ana', sitio: 'B4', arma: 'ARMA', como: 'COMO', barco: 'BARCO', tuyo: 'TUYO', n: 3, vertical: true, mal: true, yo: 45, el: 30, a: 2, b: 1 };
const huecos = (l, k) => { elegirIdioma(l); const s = [t(k, DATOS)].flat(2).join(' '); return Object.values(DATOS).filter((v) => typeof v === 'string' && s.includes(v)).map((v) => (v === 'TUYO' ? 'BARCO' : v)).sort().join(); };

test('todos los idiomas tienen los mismos textos, con los mismos datos', () => {
  assert.deepEqual(Object.keys(IDIOMAS), Object.keys(TABLAS));
  for (const [l, tabla] of Object.entries(TABLAS)) {
    assert.deepEqual(Object.keys(tabla).sort(), Object.keys(TABLAS.es).sort(), l);
    for (const k of Object.keys(tabla)) {
      if (['barcos', 'posesivos', 'armas'].includes(k)) continue;
      assert.equal(huecos(l, k), huecos('es', k), `${l}.${k}`);
      elegirIdioma(l);
      const s = [t(k, DATOS)].flat(2);
      assert.equal(s.length, [TABLAS.es[k]].flat(2).length, `${l}.${k}`);
      for (const x of s) assert.ok(x && !/[{}]|undefined/.test(x), `${l}.${k}: ${x}`);
    }
  }
});

test('cada barco tiene nombre propio y posesivo', () => {
  for (const l of Object.keys(TABLAS)) {
    elegirIdioma(l);
    for (const epoca of ['moderna', 'vela']) {
      const nombres = Object.keys(BARCOS).map((tipo) => barcoEn(epoca, tipo));
      assert.equal(new Set(nombres.map((x) => x.etiqueta)).size, 6, `${l} ${epoca}`);
      for (const x of nombres) assert.ok(x.tuyo !== x.barco && /^\p{Lu}/u.test(x.etiqueta), `${l}: ${JSON.stringify(x)}`);
    }
  }
  elegirIdioma('de');
  assert.deepEqual(barcoEn('moderna', 'portaaviones'), { barco: 'den Flugzeugträger', tuyo: 'deinen Flugzeugträger', etiqueta: 'Flugzeugträger' });
  elegirIdioma('it');
  assert.equal(barcoEn('moderna', 'crucero').tuyo, 'il tuo incrociatore');
  elegirIdioma('fr');
  assert.equal(t('aguasDe', { quien: 'Élodie' }), 'Eaux d’Élodie');
});

test('cada arma tiene su nombre, distinto en cada flota', () => {
  for (const l of Object.keys(TABLAS)) {
    elegirIdioma(l);
    const nombres = ['moderna', 'vela'].flatMap((e) => Object.keys(ARMAS).map((a) => armaEn(e, a)));
    assert.equal(nombres.filter(Boolean).length, 6, l);
    assert.equal(new Set(nombres).size, 6, `${l}: ${nombres}`);
  }
  elegirIdioma('es');
  assert.equal(enLista(['el crucero', 'la lancha']), 'el crucero y la lancha');
});

test('la página y el juego solo piden textos que existen', () => {
  const claves = new Set(Array.from({ length: FRASES }, (_, i) => `frase${i}`));
  for (const m of leer('index.html').matchAll(/data-t(?:-[a-z-]+)?="(\w+)"/g)) claves.add(m[1]);
  for (const m of leer('juego.js').matchAll(/\bt\('(\w+)'[,)]/g)) claves.add(m[1]);
  assert.ok(claves.size > 70);
  for (const k of claves) assert.ok(k in TABLAS.es, k);
});

test('elige el idioma guardado, el del navegador o inglés', () => {
  assert.equal(preferido('de', ['es-ES']), 'de');
  assert.equal(preferido('xx', ['ca-ES', 'pt-BR', 'en']), 'pt');
  assert.equal(preferido(null, ['ja']), 'en');
  assert.equal(preferido('constructor', []), 'en');
});
