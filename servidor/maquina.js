// La máquina. Solo recibe lo que vería una persona: sus tiros y los barcos ya hundidos.
import { BARCOS, LADO, celdasDe, dentro, vecinas } from '../web/reglas.js';

export const NIVELES = ['facil', 'normal', 'dificil'];

/** Cuántas formas hay de que un barco pase por cada casilla, según lo que se sabe. */
function mapa({ tiros, hundidos, tipos }) {
  const quedan = tipos.map((t) => BARCOS[t].n);
  for (const b of hundidos) quedan.splice(quedan.indexOf(b.n), 1);
  const caidas = new Set(hundidos.flatMap(celdasDe));
  const vivas = new Set(Object.keys(tiros).map(Number).filter((k) => tiros[k] === 'tocado' && !caidas.has(k)));
  const peso = new Array(LADO * LADO).fill(0);
  for (const n of quedan)
    for (const v of n === 1 ? [false] : [false, true])
      for (let f = 0; f < LADO; f++)
        for (let c = 0; c < LADO; c++) {
          const b = { n, f, c, v };
          if (!dentro(b)) continue;
          const celdas = celdasDe(b);
          if (celdas.some((k) => tiros[k] && !vivas.has(k))) continue;
          // Los barcos no se tocan: si roza una casilla tocada, tiene que ser ese mismo barco
          if (celdas.some((k) => vecinas(k).some((j) => vivas.has(j) && !celdas.includes(j)))) continue;
          const dadas = celdas.filter((k) => vivas.has(k)).length;
          if (vivas.size && !dadas) continue;
          for (const k of celdas) if (!tiros[k]) peso[k] += 20 ** dadas;
        }
  return { peso, persigue: vivas.size > 0 };
}

export function elegir(vista, nivel, azar = Math.random) {
  const libres = Array.from({ length: LADO * LADO }, (_, k) => k).filter((k) => !vista.tiros[k]);
  const cualquiera = () => libres[Math.floor(azar() * libres.length)];
  const { peso, persigue } = mapa(vista);
  if (nivel === 'facil' && (!persigue || azar() < 0.8)) return cualquiera();
  if (nivel === 'normal' && !persigue) return cualquiera();
  const tope = Math.max(...libres.map((k) => peso[k]));
  const mejores = libres.filter((k) => peso[k] === tope);
  return tope > 0 ? mejores[Math.floor(azar() * mejores.length)] : cualquiera();
}
