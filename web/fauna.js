// Visitas: una ballena (o un kraken, con los barcos de vela) que asoma muy de vez en cuando
// donde no estorba, y delfines que cruzan saltando cuando ganas.
import { epocaActual } from './barcos.js';

const TINTA = '#0b4650';
// Cuerpo y aletas van en piezas sueltas: en un solo trazado, donde se solapan queda un hueco
const piezas = (...d) => d.map((x) => `<path d="${x}"/>`).join('');
const DELFIN = piezas('M58 0C52 -3 46 -4 41 -6C31 -14 11 -15 -8 -11C-24 -8 -36 -4 -45 -2C-50 -6 -54 -14 -60 -17C-60 -9 -57 -4 -54 0C-57 4 -60 9 -60 17C-54 14 -50 6 -45 2C-36 4 -24 8 -8 11C11 15 31 14 41 6C46 4 52 3 58 0Z',
  'M20 -10C17 -20 8 -27 1 -28C2 -20 6 -14 10 -10Z', 'M20 10C17 20 8 27 1 28C2 20 6 14 10 10Z');
const BALLENA = piezas('M60 0C60 -17 48 -27 28 -27C2 -27 -18 -15 -36 -5C-42 -10 -46 -24 -58 -29C-62 -18 -58 -6 -50 0C-58 6 -62 18 -58 29C-46 24 -42 10 -36 5C-18 15 2 27 28 27C48 27 60 17 60 0Z',
  'M22 -24C16 -36 4 -44 -8 -44C-8 -34 0 -24 10 -19Z', 'M22 24C16 36 4 44 -8 44C-8 34 0 24 10 19Z');

const delfin = `<svg viewBox="-64 -32 128 64"><g class="sombra" fill="${TINTA}" opacity="0">${DELFIN}</g>
  <g class="cuerpo"><g fill="#8ab2cb">${DELFIN}</g><path d="M40 -4C28 -9 8 -10 -10 -7C-24 -5 -34 -2 -42 0C-34 2 -24 5 -10 7C8 10 28 9 40 4C44 2 44 -2 40 -4Z" fill="#5f8dac"/>
  <path d="M6 0C0 -3 -9 -3 -15 0C-9 3 0 3 6 0Z" fill="#4d7896"/><path d="M38 -5C30 -9 18 -11 8 -10" fill="none" stroke="#e2eff5" stroke-width="2.2" stroke-linecap="round"/></g></svg>`;
const ballena = `<svg viewBox="-66 -50 132 100"><g fill="${TINTA}" opacity=".16" transform="translate(5 8)">${BALLENA}</g><g fill="#7f9fc4">${BALLENA}</g>
  <path d="M55 0C54 -11 44 -18 28 -18C4 -18 -14 -8 -32 0C-14 8 4 18 28 18C44 18 54 11 55 0Z" fill="#6887ae"/>
  <path d="M58 -8C50 -17 40 -21 28 -22M58 8C50 17 40 21 28 22" fill="none" stroke="#dbe7f1" stroke-width="3" stroke-linecap="round"/>
  <g fill="${TINTA}"><circle cx="38" cy="-21" r="2.6"/><circle cx="38" cy="21" r="2.6"/></g>
  <path d="M27 -5Q31 -2 27 -1M27 5Q31 2 27 1" fill="none" stroke="#3f5a80" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const tentaculo = 'M-8 0C-11 -22 -6 -40 7 -49C19 -57 31 -48 26 -38C22 -31 12 -34 15 -41C8 -36 5 -20 8 0Z';
const kraken = `<svg viewBox="-82 -82 164 164">${[8, 62, 118, 178, 238, 298].map((a, i) =>
  `<g transform="rotate(${a}) translate(0 -20) scale(${i % 2 ? -1 : 1} 1)"><g class="brazo" style="--d:${-i * 0.7}s"><path d="${tentaculo}" fill="${TINTA}" opacity=".16" transform="translate(5 6)"/><path d="${tentaculo}" fill="#5fa79d"/><g fill="#f7d9c0"><circle cx="0" cy="-12" r="2.8"/><circle cx="0" cy="-22" r="2.6"/><circle cx="3" cy="-32" r="2.3"/><circle cx="9" cy="-40" r="2"/></g></g></g>`).join('')}
  <ellipse cx="4" cy="6" rx="27" ry="27" fill="${TINTA}" opacity=".16"/><circle r="26" fill="#5fa79d"/><path d="M-17 -12Q-8 -22 5 -20" fill="none" stroke="#a5d6cb" stroke-width="4" stroke-linecap="round"/>
  <g fill="#fff"><circle cx="-9" cy="4" r="6.5"/><circle cx="9" cy="4" r="6.5"/></g><g fill="${TINTA}"><circle cx="-8" cy="5.5" r="3.2"/><circle cx="10" cy="5.5" r="3.2"/></g></svg>`;

const alAzar = (a, b) => a + Math.random() * (b - a);

export function crearFauna(lienzo, capa, agua, costa, suena = () => {}) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let reloj = null, visita = null;

  function poner(clase, dibujo, x, y, ancho, giro) {
    const d = document.createElement('div');
    d.className = clase;
    d.style.cssText = `left:${x}px;top:${y}px;width:${ancho}px;rotate:${giro}deg`;
    d.innerHTML = dibujo;
    capa.append(d);
    return d;
  }
  const centro = (e) => { const r = e.getBoundingClientRect(), o = lienzo.getBoundingClientRect(); return [(r.left + r.right) / 2 - o.left, (r.top + r.bottom) / 2 - o.top]; };

  /** Asoma la ballena o el kraken en un claro. Devuelve false si no hay sitio o no toca. */
  function asomar() {
    if (visita || quieto.matches || document.hidden) return false;
    const esKraken = epocaActual() === 'vela', claro = costa.claro(esKraken ? 80 : 96, 44);
    if (!claro) return false;
    const { x, y, r } = claro, seg = esKraken ? 8 : 10;
    const d = visita = poner(esKraken ? 'kraken' : 'ballena', esKraken ? kraken : ballena, x, y, r * (esKraken ? 1.9 : 1.75), esKraken ? alAzar(-12, 12) : alAzar(0, 360));
    const sopla = (en) => setTimeout(() => {
      if (!d.isConnected) return;
      const [cx, cy] = centro(d);
      agua.salpicar(cx, cy, esKraken ? 0.7 : 0.4);
      if (esKraken) return;
      const a = (parseFloat(d.style.rotate) * Math.PI) / 180, chorro = poner('chorro', '', cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.38, r * 0.6, 0);
      chorro.addEventListener('animationend', () => chorro.remove());
      suena('ballena');
    }, en * 1000);
    if (esKraken) { sopla(0.9); sopla(seg - 1.4); suena('kraken'); } else { sopla(3); sopla(6); }
    // La silueta sube del fondo, se queda un rato y se hunde
    const avanza = esKraken ? 0 : r * 0.24;
    d.animate([
      { opacity: 0, transform: `translateX(${-avanza}px) scale(.82)` },
      { opacity: 0.28, transform: `translateX(${-avanza * 0.7}px) scale(.86)`, offset: 0.12 },
      { opacity: 1, transform: `translateX(${-avanza * 0.3}px) scale(1)`, offset: 0.26 },
      { opacity: 1, transform: `translateX(${avanza * 0.5}px) scale(1)`, offset: 0.74 },
      { opacity: 0.28, transform: `translateX(${avanza * 0.8}px) scale(.86)`, offset: 0.88 },
      { opacity: 0, transform: `translateX(${avanza}px) scale(.82)` },
    ], { duration: seg * 1000, easing: 'linear', fill: 'both' }).finished.catch(() => {}).then(() => { d.remove(); visita = null; });
    return true;
  }

  /** Tres delfines cruzan la pantalla a saltos. */
  function delfines() {
    if (quieto.matches || document.hidden) return;
    capa.querySelectorAll('.delfin').forEach((d) => d.remove());
    const W = lienzo.clientWidth, arriba = Math.max(0, -lienzo.getBoundingClientRect().top), alto = Math.min(innerHeight, lienzo.clientHeight);
    const ancho = Math.max(84, Math.min(130, W * 0.1)), derecha = Math.random() < 0.5 ? 1 : -1;
    const y0 = arriba + alto * 0.66, y1 = arriba + alto * 0.4, giro = (Math.atan2(y1 - y0, W * derecha) * 180) / Math.PI;
    const SALTO = 1500, cruce = Math.max(3, Math.round(W / 330)) * SALTO;
    [[0, 0], [-0.62, 420], [0.66, 760]].forEach(([lado, espera]) => {
      const d = poner('delfin', delfin, 0, 0, ancho, giro);
      const x0 = derecha > 0 ? -ancho : W + ancho, x1 = W - x0, dy = lado * ancho;
      d.animate([{ translate: `${x0}px ${y0 + dy}px` }, { translate: `${x1}px ${y1 + dy}px` }], { duration: cruce, delay: espera, fill: 'both' }).finished.catch(() => {}).then(() => d.remove());
      // Bajo el agua se transparenta; en el aire crece y su sombra se separa
      const salto = { duration: SALTO, delay: espera, iterations: Infinity };
      d.querySelector('.cuerpo').animate([
        { opacity: 0.38, transform: 'scale(.84)', easing: 'ease-in' }, { opacity: 0.38, transform: 'scale(.84)', offset: 0.2, easing: 'ease-out' },
        { opacity: 1, transform: 'scale(.96)', offset: 0.28, easing: 'ease-out' }, { opacity: 1, transform: 'scale(1.16)', offset: 0.5, easing: 'ease-in' },
        { opacity: 1, transform: 'scale(.96)', offset: 0.72, easing: 'ease-in' }, { opacity: 0.38, transform: 'scale(.84)', offset: 0.8 }, { opacity: 0.38, transform: 'scale(.84)' },
      ], salto);
      const a = (-giro * Math.PI) / 180, lejos = 26, sx = (Math.cos(a) * 0.5 - Math.sin(a)) * lejos, sy = (Math.sin(a) * 0.5 + Math.cos(a)) * lejos;
      d.querySelector('.sombra').animate([
        { opacity: 0, transform: 'scale(.84)' }, { opacity: 0, transform: 'scale(.84)', offset: 0.24, easing: 'ease-out' },
        { opacity: 0.17, transform: `translate(${sx}px,${sy}px) scale(.92)`, offset: 0.5, easing: 'ease-in' }, { opacity: 0, transform: 'scale(.84)', offset: 0.76 }, { opacity: 0, transform: 'scale(.84)' },
      ], salto);
      for (let t = espera; t < espera + cruce - SALTO / 2; t += SALTO) for (const f of [0.25, 0.76]) setTimeout(() => { if (d.isConnected) agua.salpicar(...centro(d), f < 0.5 ? 0.35 : 0.6); }, t + f * SALTO);
    });
    suena('delfines');
  }

  function esperar(ms) {
    clearTimeout(reloj);
    reloj = setTimeout(() => esperar(asomar() ? alAzar(100, 220) * 1000 : 25e3), ms);
  }
  esperar(alAzar(35, 70) * 1000);
  return { asomar, delfines, pronto: () => esperar(5000), irse() { capa.replaceChildren(); visita = null; } };
}
