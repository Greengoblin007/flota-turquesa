// Las armas especiales, vistas desde arriba y mirando a la derecha (100 × 100). Como los barcos, cada
// jugador las ve a su manera; las reglas están en reglas.js.
import { epocaActual } from './barcos.js';
import { armaEn } from './idiomas.js';

const TINTA = '#0b4650', CRISTAL = '#7fb9c4';
/** Silueta con su sombra y un borde blanco, como los barcos. */
const pieza = (d, color) => `<path d="${d}" transform="translate(4 6)" fill="${TINTA}" opacity=".2"/><path d="${d}" fill="${color}" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>`;
const bala = (x, y, r, color, luz) => `<circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="${TINTA}" opacity=".2"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#fff" stroke-width="3"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="${luz}"/>`;
const cruz = (color, luz) => [[50, 50], [50, 19], [50, 81], [19, 50], [81, 50]].map(([x, y]) => bala(x, y, 12, color, luz)).join('');

const DIBUJOS = {
  moderna: {
    avion: () => pieza('M94 50Q93 43 80 42H62L40 8H27L38 42H20L11 30H4L9 50L4 70H11L20 58H38L27 92H40L62 58H80Q93 57 94 50Z', '#f8b590')
      + `<path d="M20 47H80Q86 48 88 50Q86 52 80 53H20Z" fill="#fff" opacity=".6"/><path d="M74 45Q84 45 86 50Q84 55 74 55Z" fill="${CRISTAL}"/>`,
    torpedo: () => pieza('M8 34H20L26 40H76Q94 42 96 50Q94 58 76 60H26L20 66H8L13 50Z', '#c0abea')
      + '<path d="M74 40Q94 42 96 50Q94 58 74 60Z" fill="#f0806c"/><path d="M28 46H70" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>',
    andanada: () => cruz('#57808a', '#dbe8ea'),
  },
  vela: {
    // Un loro con las alas abiertas
    avion: () => pieza('M40 44Q30 16 8 8Q10 4 22 5Q56 8 62 40L62 60Q56 92 22 95Q10 96 8 92Q30 84 40 56Z', '#6cc27a')
      + '<path d="M34 24Q46 30 52 42M34 76Q46 70 52 58" fill="none" stroke="#f8dd86" stroke-width="7" stroke-linecap="round"/>'
      + pieza('M44 50L14 42L2 46L10 50L2 54L14 58Z', '#5aa7d6')
      + pieza('M30 50Q38 37 60 38Q72 35 80 42Q84 46 84 50Q84 54 80 58Q72 65 60 62Q38 63 30 50Z', '#ee705c')
      + `<path d="M81 44Q95 46 93 52Q88 56 81 56Z" fill="#f8dd86"/><circle cx="74" cy="43" r="3" fill="${TINTA}"/><circle cx="74" cy="57" r="3" fill="${TINTA}"/>`,
    // Brulote: un bote ardiendo que se deja ir contra el enemigo
    torpedo: () => pieza('M8 34H56Q82 36 96 50Q82 64 56 66H8Q4 50 8 34Z', '#b98455')
      + '<path d="M14 41H54Q74 43 84 50Q74 57 54 59H14Q11 50 14 41Z" fill="#8f5f38"/>'
      + '<path d="M62 50Q56 72 34 68Q10 66 4 44Q16 50 20 42Q18 26 34 18Q34 32 44 32Q50 26 48 18Q66 32 62 50Z" fill="#f0806c" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M52 51Q48 63 34 61Q20 60 17 50Q28 50 30 38Q36 44 42 42Q52 42 52 51Z" fill="#ffd27a"/>',
    andanada: () => cruz('#3f4b52', '#aebbc0'),
  },
};
export const dibujoArma = (arma) => `<svg viewBox="0 0 100 100" aria-hidden="true">${DIBUJOS[epocaActual()][arma]()}</svg>`;
export const nombreArma = (arma) => armaEn(epocaActual(), arma);
/** El sonido con que sale: loro y brulote suenan distinto que avión y torpedo. */
export const sonidoArma = (arma) => (epocaActual() === 'vela' ? { avion: 'loro', torpedo: 'brulote' }[arma] : arma) ?? arma;
