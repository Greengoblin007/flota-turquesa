// La flota de vela, vista desde arriba y con la proa a la derecha. Mismas medidas y mismo
// color por barco que la moderna (barcos.js): 100 × 100 por casilla.
const TINTA = '#0b4650', CREMA = '#fffaf0', MADERA = '#b98560', MADERA_OSCURA = '#8a5f45', HIERRO = '#4a6a73';

const n = (v) => +v.toFixed(1);
const disco = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const caja = (x, y, w, h, r, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;

/** Casco de madera: popa plana en x0, proa en x1 y media manga a cada lado. */
function casco(x0, x1, manga, color) {
  const forma = (m) => {
    const a = x0 + m, b = x1 - m * 2.2, h = manga - m, codo = x1 - Math.min(95, (x1 - x0) * 0.42);
    return `M${a} ${n(50 - h * 0.72)}Q${a + 14} ${n(50 - h)} ${a + 34} ${n(50 - h)}H${n(codo)}Q${n(b - 22)} ${n(50 - h * 0.86)} ${n(b)} 50Q${n(b - 22)} ${n(50 + h * 0.86)} ${n(codo)} ${n(50 + h)}H${a + 34}Q${a + 14} ${n(50 + h)} ${a} ${n(50 + h * 0.72)}Z`;
  };
  return `<path d="${forma(0)}" transform="translate(7 10)" fill="${TINTA}" opacity=".2"/><path d="${forma(0)}" fill="#fff" opacity=".75" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`
    + `<path d="${forma(0)}" fill="${MADERA}"/><path d="${forma(5)}" fill="${color}"/>`;
}
/** Tablas de la cubierta. */
const tablas = (x0, x1, manga) => [-0.5, 0, 0.5].map((k) => `<path d="M${x0} ${50 + k * manga}H${x1}" stroke="${MADERA_OSCURA}" stroke-width="1.6" opacity=".28"/>`).join('');
/** Cañones asomando por las dos bandas. */
const canones = (xs, manga) => xs.map((x) => caja(x - 4.5, 50 - manga - 15, 9, 24, 3, HIERRO) + caja(x - 4.5, 50 + manga - 9, 9, 24, 3, HIERRO)).join('');
const baupres = (x, largo) => `<path d="M${x} 50H${x + largo}" stroke="${MADERA_OSCURA}" stroke-width="5" stroke-linecap="round"/>`;

/** Vela cuadra hinchada hacia proa, con su verga, su palo y un emblema si lo lleva. */
function vela(x, alto, panza, tela = CREMA, { raya = null, emblema = '' } = {}) {
  const d = (m) => `M${x} ${50 - alto}Q${x + panza * 1.05} ${50 - alto * 0.72} ${x + panza} 50Q${x + panza * 1.05} ${50 + alto * 0.72} ${x} ${50 + alto}Q${x + m} 50 ${x} ${50 - alto}Z`;
  // La costura sigue la curva de la vela, sin salirse
  const rayas = raya ? `<path d="M${n(x + panza * 0.42)} ${n(50 - alto * 0.68)}C${n(x + panza * 0.86)} ${n(50 - alto * 0.36)} ${n(x + panza * 0.86)} ${n(50 + alto * 0.36)} ${n(x + panza * 0.42)} ${n(50 + alto * 0.68)}" fill="none" stroke="${raya}" stroke-width="5" stroke-linecap="round"/>` : '';
  return `<path d="${d(9)}" transform="translate(5 7)" fill="${TINTA}" opacity=".2"/><path d="${d(9)}" fill="${tela}"/>${rayas}`
    + `<path d="M${x} ${50 - alto - 3}V${50 + alto + 3}" stroke="${MADERA_OSCURA}" stroke-width="4.5" stroke-linecap="round"/>${disco(x, 50, 5.5, MADERA)}${emblema}`;
}
/** Vela latina: un triángulo en diagonal, colgado de una entena. */
function latina(x0, y0, x1, y1, px, py, tela = CREMA, emblema = '') {
  const d = `M${x0} ${y0}L${x1} ${y1}Q${px} ${py} ${x0} ${y0}Z`;
  return `<path d="${d}" transform="translate(5 7)" fill="${TINTA}" opacity=".2"/><path d="${d}" fill="${tela}"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="${MADERA_OSCURA}" stroke-width="4.5" stroke-linecap="round"/>${emblema}`;
}
const cruz = (x, y, r, color) => `<path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}" stroke="${color}" stroke-width="${n(r * 0.62)}"/>`;
const calavera = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-12 8L12 -6M-12 -6L12 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-8.500 -3Q-8.500 -12 0 -12Q8.500 -12 8.500 -3Q8.500 2 5 4V8H-5V4Q-8.500 2 -8.500 -3Z" fill="#fff"/><circle cx="-3.400" cy="-3" r="2.400" fill="${TINTA}"/><circle cx="3.400" cy="-3" r="2.400" fill="${TINTA}"/></g>`;
const farol = (x, y) => disco(x, y, 5, '#f8dd86') + disco(x, y, 2.2, '#fff');

export const VELEROS = {
  // Galeón: castillo a popa, tres palos y la cruz en la vela mayor
  portaaviones: () => canones([142, 178, 226, 262, 336], 31) + baupres(430, 52) + casco(12, 446, 33, '#f8b590') + tablas(120, 400, 28)
    + caja(22, 25, 74, 50, 8, MADERA) + caja(28, 30, 62, 40, 6, '#fbd3b8') + caja(34, 36, 26, 28, 5, MADERA) + farol(20, 34) + farol(20, 66)
    + caja(384, 37, 24, 26, 6, MADERA) + caja(389, 41, 14, 18, 4, '#fbd3b8')
    + vela(112, 36, 46, CREMA, { raya: '#ee705c' }) + vela(196, 45, 68, CREMA, { emblema: cruz(234, 50, 17, '#ee705c') }) + vela(304, 39, 54, CREMA, { raya: '#ee705c' }),

  // Navío de línea: el que más cañones lleva
  acorazado: () => canones([64, 108, 134, 180, 212, 268], 29) + baupres(344, 42) + casco(12, 360, 31, '#f8dd86') + tablas(80, 320, 26)
    + caja(22, 28, 48, 44, 8, MADERA) + caja(28, 33, 36, 34, 5, '#fdeeb9') + farol(20, 50)
    + vela(84, 35, 42, '#fff', { raya: '#e5b93f' }) + vela(156, 43, 58, '#fff', { raya: '#e5b93f' }) + vela(246, 38, 48, '#fff', { raya: '#e5b93f' }),

  // Carabela: pequeña, con dos velas latinas y una cuadra
  crucero: () => baupres(256, 32) + casco(12, 272, 29, '#f09bb8') + tablas(70, 236, 24)
    + caja(20, 30, 38, 40, 8, MADERA) + caja(25, 35, 28, 30, 5, '#f9cbdb')
    + latina(44, 22, 112, 84, 120, 34) + vela(184, 41, 38, CREMA, { emblema: cruz(204, 50, 13, '#ee705c') })
    + latina(112, 16, 172, 86, 184, 32) + disco(80, 54, 5, MADERA) + disco(144, 53, 5, MADERA),

  // Barco pirata: velas negras con calavera
  submarino: () => canones([70, 106, 154, 190], 27) + baupres(258, 34) + casco(12, 274, 29, '#c0abea') + tablas(70, 238, 24)
    + caja(20, 30, 40, 40, 8, MADERA_OSCURA) + caja(26, 35, 28, 30, 5, '#917ccb') + farol(19, 50)
    + vela(82, 43, 62, '#51477a', { emblema: calavera(116, 50, 1.25) }) + vela(180, 37, 46, '#51477a', { raya: '#a994e0' }),

  // Goleta: dos velas de cuchillo
  patrullera: () => canones([66, 98], 24) + baupres(164, 28) + casco(12, 178, 26, '#acd98c') + tablas(52, 146, 22)
    + caja(20, 34, 24, 32, 7, MADERA) + caja(24, 38, 16, 24, 4, '#d3ecc0')
    + latina(46, 50, 98, 50, 62, 104) + latina(102, 50, 154, 50, 116, 98) + disco(98, 50, 5, MADERA) + disco(152, 50, 4.5, MADERA),

  // Bote de remos
  lancha: () => ['M40 50L28 14M58 50L46 14', 'M40 50L28 86M58 50L46 86'].map((d) => `<path d="${d}" stroke="${MADERA_OSCURA}" stroke-width="4" stroke-linecap="round"/>`).join('')
    + [[26, 13], [44, 13], [26, 87], [44, 87]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.500" ry="8" fill="${MADERA}"/>`).join('')
    + casco(10, 92, 20, '#ee705c') + caja(32, 34, 8, 32, 2, MADERA) + caja(52, 35, 8, 30, 2, MADERA),
};
