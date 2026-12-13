// Compone sin parar: ruedas de acordes y frases que vuelven, varían y callan. No toca nada
// (eso es cosa de musica.js), así que se puede probar sin sonido.
// Las notas son grados de la escala: 0 es la tónica, 7 la misma una octava más arriba.

export const ESTILOS = {
  // Calipso: 4/4 en semicorcheas, re mayor
  moderna: {
    pulso: 95, pasos: 16, porPulso: 4, tonica: 62, escala: [0, 2, 4, 5, 7, 9, 11], registro: [2, 12],
    ruedas: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 0, 4], [1, 4, 0, 0], [3, 4, 0, 5]],
    ritmos: [[0, 3, 6, 10, 12], [0, 3, 6, 8, 11, 14], [2, 4, 6, 10, 12], [0, 6, 8, 10, 14], [0, 2, 3, 6, 10]],
    cadencias: [[0, 3, 6], [0, 4], [0, 3, 8]],
    fuertes: (p) => p % 8 === 0 || p === 6,
  },
  // Vals marinero: 3/4 en corcheas, re dórico
  vela: {
    pulso: 118, pasos: 6, porPulso: 2, tonica: 62, escala: [0, 2, 3, 5, 7, 9, 10], registro: [4, 13],
    ruedas: [[0, 6, 0, 4], [0, 3, 6, 0], [0, 2, 6, 0], [0, 6, 3, 0], [2, 6, 0, 0]],
    ritmos: [[0, 2, 4], [0, 3, 4], [0, 2, 3, 4, 5], [0, 4], [0, 1, 2, 4]],
    cadencias: [[0], [0, 2], [0, 4]],
    fuertes: (p) => p === 0,
  },
};

export const aMidi = (e, grado) => e.tonica + 12 * Math.floor(grado / 7) + e.escala[((grado % 7) + 7) % 7];
export const acorde = (raiz) => [raiz, raiz + 2, raiz + 4];
const esDelAcorde = (g, raiz) => [0, 2, 4].includes((((g - raiz) % 7) + 7) % 7);

export function crearCompositor(estilo, azar = Math.random) {
  const e = ESTILOS[estilo], [bajo, alto] = e.registro;
  const uno = (lista) => lista[Math.floor(azar() * lista.length)];
  const acotar = (g) => Math.max(bajo, Math.min(alto, g));
  /** La nota del acorde más cercana, sin salirse del registro. */
  const apoyar = (g, raiz) => {
    for (let d = 0; d < 7; d++) for (const x of azar() < 0.5 ? [g + d, g - d] : [g - d, g + d]) if (x >= bajo && x <= alto && esDelAcorde(x, raiz)) return x;
    return g;
  };
  const conDuracion = (notas) => notas.map((n, i) => ({ ...n, d: (notas[i + 1]?.p ?? e.pasos) - n.p }));

  /** Un motivo: ritmo y dibujo (cuánto sube o baja cada nota), todavía sin altura. */
  const motivo = () => uno(e.ritmos).map((p, i) => ({ p, salto: i ? uno([-2, -1, -1, 1, 1, 2]) : 0 }));
  function realizar(m, raiz, desde) {
    let g = apoyar(desde, raiz);
    return conDuracion(m.map(({ p, salto }) => {
      g = acotar(g + salto);
      if (e.fuertes(p)) g = apoyar(g, raiz);
      return { p, g };
    }));
  }

  /** Frase de cuatro compases: idea, respuesta, la idea otra vez y reposo. */
  function frase() {
    const rueda = uno(e.ruedas), idea = motivo(), respuesta = motivo();
    const centro = (bajo + alto) / 2 + (azar() - 0.5) * 3;
    const ultima = (c) => c.at(-1).g;
    const c1 = realizar(idea, rueda[0], Math.round(centro));
    const c2 = realizar(respuesta, rueda[1], ultima(c1));
    const c3 = realizar(idea, rueda[2], Math.round((ultima(c2) + centro) / 2));
    let g = ultima(c3);
    const pasos = uno(e.cadencias);
    const c4 = conDuracion(pasos.map((p) => { g = apoyar(acotar(g + uno([-1, 0, -2])), rueda[3]); return { p, g }; }));
    return [c1, c2, c3, c4].map((melodia, i) => ({ raiz: rueda[i], melodia }));
  }

  /** La misma frase con algún adorno en las notas débiles. */
  const variar = (f) => f.map((c, i) => (i === 3 ? c : {
    ...c,
    melodia: conDuracion(c.melodia.filter((n, j) => !j || e.fuertes(n.p) || azar() > 0.15)
      .map(({ p, g }) => ({ p, g: !e.fuertes(p) && azar() < 0.3 ? acotar(g + uno([-1, 1])) : g }))),
  }));
  const callar = (f) => f.map((c) => ({ ...c, melodia: [] }));

  let cola = [], vueltas = 0, a = frase(), b = frase();
  return {
    /** El siguiente compás: { raiz, melodia: [{ p, g, d }] }. */
    compas() {
      if (!cola.length) {
        if (vueltas && vueltas % 2 === 0) { a = azar() < 0.5 ? b : frase(); b = frase(); }
        vueltas++;
        cola = [...a, ...variar(a), ...b, ...variar(a), ...callar(b)];
      }
      return cola.shift();
    },
  };
}
