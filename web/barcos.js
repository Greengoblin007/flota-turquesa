// La flota, vista desde arriba y con la proa a la derecha. Cada casilla mide 100 × 100.
import { BARCOS } from './reglas.js';
import { VELEROS } from './veleros.js';

const TINTA = '#0b4650', CREMA = '#fffaf0', ACERO = '#86a9b0', CLARO = '#b4ccd0', OSCURO = '#57808a', CRISTAL = '#7fb9c4';

const caja = (x, y, w, h, r, color, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"${extra}/>`;
const disco = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const sombra = (x, y, w, h, r) => caja(x + 4, y + 5, w, h, r, TINTA, ' opacity=".16"');
/** Casco: sombra en el agua, espuma, borda y cubierta. */
const casco = (borda, cubierta, color) =>
  `<path d="${borda}" transform="translate(7 10)" fill="${TINTA}" opacity=".2"/><path d="${borda}" fill="#fff" opacity=".75" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="${borda}" fill="${CREMA}"/><path d="${cubierta}" fill="${color}"/>`;
/** Torreta con uno o dos cañones; mira = 1 a proa, -1 a popa. */
const torreta = (x, mira, r = 14, dobles = false) =>
  (dobles ? [-6, 6] : [0]).map((d) => caja(mira > 0 ? x : x - r * 2.5, 50 + d - 3.5, r * 2.5, 7, 3.5, OSCURO)).join('') + disco(x, 50, r, ACERO) + disco(x - r * 0.2, 50 - r * 0.25, r * 0.5, CLARO);
const avion = (x, y, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M17 0Q17 -3 12 -3H5L-3 -14H-8L-4 -3H-11L-15 -8H-18L-16 0L-18 8H-15L-11 3H-4L-8 14H-3L5 3H12Q17 3 17 0Z" fill="${TINTA}" opacity=".16" transform="translate(3 4)"/><path d="M17 0Q17 -3 12 -3H5L-3 -14H-8L-4 -3H-11L-15 -8H-18L-16 0L-18 8H-15L-11 3H-4L-8 14H-3L5 3H12Q17 3 17 0Z" fill="#fff"/>${disco(7, 0, 2.4, CRISTAL)}</g>`;

const MODERNOS = {
  portaaviones: () => casco(
    'M24 22H150L172 10H300L322 20H440Q484 22 490 46Q488 66 452 72L410 76L330 92H110L86 84H24Q12 84 12 72V34Q12 22 24 22Z',
    'M26 30H152L174 18H298L320 28H438Q474 30 480 46Q478 60 450 64L408 68L328 84H112L88 76H26Q20 76 20 70V36Q20 30 26 30Z', '#f8b590')
    // Pista oblicua y pista de proa
    + '<path d="M28 72L356 46M28 72" stroke="#fff" stroke-width="30" opacity=".28"/><path d="M34 71.500L352 46.500" stroke="#fff" stroke-width="4" stroke-dasharray="20 13"/><path d="M372 45H462" stroke="#fff" stroke-width="4" stroke-dasharray="16 11"/>'
    + caja(330, 60, 40, 15, 4, '#fff', ' opacity=".4"')
    // Isla de mando
    + sombra(194, 21, 84, 20, 7) + caja(194, 21, 84, 20, 7, '#fff') + caja(246, 25, 24, 12, 4, CRISTAL) + disco(214, 31, 6, ACERO) + disco(230, 31, 4, CLARO)
    + avion(62, 44, -8) + avion(108, 42, -8) + avion(404, 45, 0) + avion(176, 68, -8),

  acorazado: () => casco(
    'M30 20H250Q340 22 390 50Q340 78 250 80H30Q10 78 10 50Q10 22 30 20Z',
    'M34 28H250Q326 30 370 50Q326 70 250 72H34Q18 70 18 50Q18 30 34 28Z', '#f8dd86')
    + torreta(62, -1, 17, true) + torreta(252, 1, 17, true) + torreta(306, 1, 14, true)
    + sombra(104, 30, 112, 40, 11) + caja(104, 30, 112, 40, 11, '#fff') + caja(182, 36, 22, 28, 6, CRISTAL)
    + disco(128, 50, 11, ACERO) + disco(128, 50, 6, OSCURO) + disco(156, 50, 9, ACERO) + disco(156, 50, 5, OSCURO)
    + [122, 152].map((x) => disco(x, 25.5, 4.5, OSCURO) + disco(x, 74.5, 4.5, OSCURO)).join(''),

  crucero: () => casco(
    'M28 24H180Q246 26 290 50Q246 74 180 76H28Q12 74 12 50Q12 26 28 24Z',
    'M32 32H180Q234 34 270 50Q234 66 180 68H32Q20 66 20 50Q20 34 32 32Z', '#f09bb8')
    + torreta(206, 1, 14)
    + sombra(96, 33, 76, 34, 10) + caja(96, 33, 76, 34, 10, '#fff') + caja(142, 38, 18, 24, 5, CRISTAL) + disco(116, 50, 9, ACERO) + disco(116, 50, 5, OSCURO)
    // Helipuerto a popa
    + '<circle cx="56" cy="50" r="15" fill="none" stroke="#fff" stroke-width="4"/><path d="M51 43V57M61 43V57M51 50H61" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',

  // Medio sumergido: el agua le cubre los costados
  submarino: () => `<path d="M30 50Q44 24 120 23H224Q290 25 293 50Q290 75 224 77H120Q44 76 30 50Z" transform="translate(6 9)" fill="${TINTA}" opacity=".2"/>`
    + '<path d="M22 50Q44 20 120 19H224Q296 21 298 50Q296 79 224 81H120Q44 80 22 50Z" fill="#fff" opacity=".45"/>'
    + '<g fill="#917ccb"><path d="M46 46L30 16H50L72 42Z"/><path d="M46 54L30 84H50L72 58Z"/><path d="M206 30L214 12H230L234 30Z"/><path d="M206 70L214 88H230L234 70Z"/></g>'
    + '<g fill="#8a9fb8"><ellipse cx="16" cy="41" rx="4.500" ry="10"/><ellipse cx="16" cy="59" rx="4.500" ry="10"/></g>' + caja(14, 47, 16, 6, 3, OSCURO)
    + '<path d="M26 50Q50 28 124 27H222Q286 29 289 50Q286 71 222 73H124Q50 72 26 50Z" fill="#c0abea"/><path d="M60 43Q84 35 126 35H222Q262 36 274 44Q240 40 200 40H120Q84 40 60 43Z" fill="#e6dcf7"/>'
    + '<path d="M130 50Q132 36 158 36H186Q204 38 206 50Q204 62 186 64H158Q132 64 130 50Z" transform="translate(4 5)" fill="#0b4650" opacity=".16"/><path d="M130 50Q132 36 158 36H186Q204 38 206 50Q204 62 186 64H158Q132 64 130 50Z" fill="#fff"/>'
    + caja(180, 42, 12, 16, 5, CRISTAL) + disco(162, 50, 5, OSCURO) + disco(146, 50, 3.5, ACERO)
    + '<g fill="none" stroke="#917ccb" stroke-width="3"><circle cx="98" cy="50" r="7"/><circle cx="240" cy="50" r="7"/></g>',

  patrullera: () => casco(
    'M26 26H112Q160 28 190 50Q160 72 112 74H26Q12 72 12 50Q12 28 26 26Z',
    'M30 34H112Q150 36 172 50Q150 64 112 66H30Q20 64 20 50Q20 36 30 34Z', '#acd98c')
    + sombra(56, 34, 48, 32, 9) + caja(56, 34, 48, 32, 9, '#fff') + caja(84, 39, 13, 22, 4, CRISTAL) + disco(68, 50, 5, '#f0806c') + torreta(126, 1, 10) + caja(28, 42, 14, 16, 4, ACERO),

  lancha: () => casco(
    'M22 30H50Q76 32 90 50Q76 68 50 70H22Q12 68 12 50Q12 32 22 30Z',
    'M26 37H50Q68 39 78 50Q68 61 50 63H26Q20 62 20 50Q20 38 26 37Z', '#ee705c')
    + caja(44, 40, 12, 20, 5, CRISTAL) + caja(28, 42, 10, 16, 4, '#fff') + caja(5, 44, 10, 12, 3, OSCURO),
};

// El estilo es cosa de cada jugador: las reglas y el servidor no se enteran
const EPOCAS = {
  moderna: { dibujos: MODERNOS, nombres: Object.fromEntries(Object.entries(BARCOS).map(([t, b]) => [t, b.el])) },
  vela: {
    dibujos: VELEROS,
    nombres: { portaaviones: 'el galeón', acorazado: 'el navío', crucero: 'la carabela', submarino: 'el barco pirata', patrullera: 'la goleta', lancha: 'el bote' },
  },
};
let epoca = 'moderna';
export const epocaActual = () => epoca;
export function elegirEpoca(e) { if (Object.hasOwn(EPOCAS, e)) epoca = e; }

/** «el galeón»; con mayúscula y sin artículo, para las etiquetas: «Galeón». */
export const elBarco = (tipo) => EPOCAS[epoca].nombres[tipo];
export const nombreBarco = (tipo) => { const s = elBarco(tipo).replace(/^(el|la) /, ''); return s[0].toUpperCase() + s.slice(1); };
export const dibujoBarco = (tipo) => `<svg viewBox="0 0 ${BARCOS[tipo].n * 100} 100" aria-hidden="true">${EPOCAS[epoca].dibujos[tipo]()}</svg>`;

/** Pone un elemento .barco en su sitio del tablero (en % de casilla). */
export function situar(el, { n, f, c, v }) {
  Object.assign(el.style, { left: `${c * 10}%`, top: `${f * 10}%`, width: `${(v ? 1 : n) * 10}%`, height: `${(v ? n : 1) * 10}%` });
  el.style.setProperty('--largo', v ? `${n * 100}%` : '100%');
  el.style.setProperty('--ancho', v ? `${100 / n}%` : '100%');
  el.style.setProperty('--giro', v ? '-90deg' : '0deg');
}
