// La máquina. Solo recibe lo que vería una persona: sus tiros y los barcos ya hundidos.
import { BARCOS, LADO, abierta, celdasDe, dentro, vecinas, zonaDe } from '../web/reglas.js';

export const NIVELES = ['facil', 'normal', 'dificil'];

/** Cuántas formas hay de que un barco pase por cada casilla, según lo que se sabe. */
function mapa({ tiros, hundidos, tipos }) {
  const quedan = tipos.map((t) => BARCOS[t].n);
  for (const b of hundidos) quedan.splice(quedan.indexOf(b.n), 1);
  const caidas = new Set(hundidos.flatMap(celdasDe));
  // Barco seguro: tocado sin hundir, o visto desde el aire
  const vivas = new Set(Object.keys(tiros).map(Number).filter((k) => (tiros[k] === 'tocado' && !caidas.has(k)) || tiros[k] === 'visto'));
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
          for (const k of celdas) if (!tiros[k] || tiros[k] === 'visto') peso[k] += 20 ** dadas;
        }
  return { peso, vivas, persigue: vivas.size > 0 };
}

export function elegir(vista, nivel, azar = Math.random) {
  const libres = Array.from({ length: LADO * LADO }, (_, k) => k).filter((k) => abierta(vista, k));
  const cualquiera = () => libres[Math.floor(azar() * libres.length)];
  const { peso, persigue } = mapa(vista);
  if (nivel === 'facil' && (!persigue || azar() < 0.8)) return cualquiera();
  if (nivel === 'normal' && !persigue) return cualquiera();
  const tope = Math.max(...libres.map((k) => peso[k]));
  const mejores = libres.filter((k) => peso[k] === tope);
  return tope > 0 ? mejores[Math.floor(azar() * mejores.length)] : cualquiera();
}

const CASILLAS = Array.from({ length: LADO * LADO }, (_, k) => k);

/** Qué arma usar y dónde, o null si no es buen momento. */
function elegirArma(vista, nivel, armas, azar) {
  if (!armas.length) return null;
  const una = (v) => v[Math.floor(azar() * v.length)];
  if (nivel === 'facil') {
    // La gasta cuando se le ocurre, y donde caiga
    if (azar() > 0.12) return null;
    const arma = una(armas), sitios = CASILLAS.filter((k) => zonaDe(arma, k).some((j) => !vista.tiros[j]));
    return sitios.length ? { arma, k: una(sitios) } : null;
  }
  if (nivel === 'normal' && azar() > 0.35) return null;
  const { peso, vivas } = mapa(vista);
  if (vivas.size) return null; // con un barco localizado basta con rematarlo
  const arma = ['avion', 'andanada', 'torpedo'].find((a) => armas.includes(a));
  if (!arma) return null;
  const vale = CASILLAS.map((k) => zonaDe(arma, k).reduce((s, j) => s + peso[j], 0)), tope = Math.max(...vale);
  return tope > 0 ? { arma, k: una(CASILLAS.filter((k) => vale[k] === tope)) } : null;
}

/** La jugada entera: { k } o { k, arma }. */
export const elegirJugada = (vista, nivel, armas = [], azar = Math.random) => elegirArma(vista, nivel, armas, azar) ?? { k: elegir(vista, nivel, azar) };
