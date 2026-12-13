import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESTILOS, acorde, aMidi, crearCompositor } from '../web/compositor.js';

for (const [estilo, e] of Object.entries(ESTILOS)) {
  test(`${estilo}: todo en la escala, en el registro y dentro del compás`, () => {
    const c = crearCompositor(estilo);
    let notas = 0, silencios = 0, apoyos = 0, fuertes = 0;
    for (let i = 0; i < 2000; i++) {
      const { raiz, melodia } = c.compas();
      assert.ok(raiz >= 0 && raiz < 7);
      if (!melodia.length) silencios++;
      melodia.forEach((n, j) => {
        notas++;
        assert.ok(n.g >= e.registro[0] && n.g <= e.registro[1], `grado ${n.g}`);
        assert.ok(n.p >= 0 && n.d > 0 && n.p + n.d <= e.pasos);
        assert.ok(!j || n.p >= melodia[j - 1].p + melodia[j - 1].d, 'dos notas a la vez');
        assert.ok(e.escala.includes((((aMidi(e, n.g) - e.tonica) % 12) + 12) % 12));
        if (e.fuertes(n.p)) { fuertes++; if (acorde(raiz).some((g) => (g - n.g) % 7 === 0)) apoyos++; }
      });
    }
    assert.ok(notas > 4000 && silencios > 300);
    assert.equal(apoyos, fuertes, 'en los tiempos fuertes, notas del acorde');
  });
  test(`${estilo}: la idea vuelve, pero no se repite siempre lo mismo`, () => {
    const c = crearCompositor(estilo), vuelta = () => Array.from({ length: 20 }, () => JSON.stringify(c.compas().melodia));
    const uno = vuelta(), muchos = new Set(Array.from({ length: 20 }, vuelta).flat());
    assert.equal(uno[3], uno[7]); // misma cadencia en la frase y su variación
    assert.ok(muchos.size > 60, `solo ${muchos.size} compases distintos`);
  });
}
