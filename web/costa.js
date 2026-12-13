// Islas con palmeras y arrecifes en las esquinas que deja libres cada pantalla. La arena, las
// olas y el coral los pinta agua.js; aquí se decide dónde van y se dibuja lo que crece encima.

const TINTA = '#0b4650';

function palmera(semilla) {
  const hojas = 9, azar = (i) => { const x = Math.sin(semilla * 91.7 + i * 47.3) * 9973; return x - Math.floor(x); };
  const giro = (i) => (i * 360) / hojas + (azar(i) - 0.5) * 22;
  const hoja = 'M0 0C9 -14 32 -17 54 -2C50 1 46 1 43 -1C41 4 36 5 32 2C29 7 23 7 20 3C16 7 8 6 0 0Z';
  const abanico = (dibujar) => Array.from({ length: hojas }, (_, i) => `<g transform="rotate(${giro(i).toFixed(1)}) scale(${(0.84 + azar(i + 20) * 0.26).toFixed(2)})">${dibujar(i)}</g>`).join('');
  return `<g fill="${TINTA}" opacity=".17" transform="translate(11 15)">${abanico(() => `<path d="${hoja}"/>`)}</g>`
    + abanico((i) => `<path d="${hoja}" fill="${['#86cc8c', '#6dbd87', '#a3d991'][i % 3]}"/><path d="M3 -1C18 -8 34 -9 50 -3" fill="none" stroke="#d5f0bf" stroke-width="1.6" stroke-linecap="round"/>`)
    + '<circle cx="-4" cy="3" r="5" fill="#a8744f"/><circle cx="5" cy="4" r="5" fill="#b98560"/><circle cx="1" cy="-4" r="5" fill="#c99871"/>';
}
const gajos = Array.from({ length: 8 }, (_, i) => {
  const p = (k) => `${(40 * Math.cos((k * Math.PI) / 4)).toFixed(1)} ${(40 * Math.sin((k * Math.PI) / 4)).toFixed(1)}`;
  return `<path d="M0 0L${p(i)}A40 40 0 0 1 ${p(i + 1)}Z" fill="${i % 2 ? '#fffaf0' : '#f2897a'}"/>`;
}).join('');
const DIBUJOS = {
  palmera,
  sombrilla: () => `<g transform="rotate(18)"><rect x="30" y="-12" width="52" height="26" rx="3" fill="${TINTA}" opacity=".14" transform="translate(3 4)"/><rect x="30" y="-12" width="52" height="26" rx="3" fill="#c0abea"/><path d="M42 -12V14M54 -12V14M66 -12V14" stroke="#fffaf0" stroke-width="4"/></g><circle cx="8" cy="11" r="40" fill="${TINTA}" opacity=".16"/>${gajos}<circle r="4" fill="#fff"/>`,
  estrella: () => `<path d="M0 -40Q7 -13 38 -12Q15 5 24 33Q0 18 -24 33Q-15 5 -38 -12Q-7 -13 0 -40Z" fill="#f2897a" stroke="#f2897a" stroke-width="9" stroke-linejoin="round"/><g fill="#fbd3b8"><circle r="4"/><circle cy="-20" r="3"/><circle cx="19" cy="-6" r="3"/><circle cx="-19" cy="-6" r="3"/><circle cx="12" cy="17" r="3"/><circle cx="-12" cy="17" r="3"/></g>`,
  rocas: () => `<g transform="translate(5 7)" fill="${TINTA}" opacity=".16"><circle cx="-14" cy="4" r="26"/><circle cx="22" cy="-8" r="17"/></g><path d="M-40 6Q-40 -20 -16 -22Q10 -22 12 2Q12 28 -14 30Q-38 28 -40 6Z" fill="#b9c8c6"/><path d="M-33 2Q-32 -15 -16 -16Q0 -16 3 -2Q-14 -10 -33 2Z" fill="#dbe5e1"/><path d="M6 -8Q8 -25 23 -25Q39 -22 39 -6Q37 9 22 9Q8 8 6 -8Z" fill="#a7b9b8"/><path d="M11 -11Q14 -20 23 -20Q31 -19 34 -12Q22 -17 11 -11Z" fill="#cfdcd9"/>`,
};

// Dónde puede haber algo. h y v: pegado a qué borde (0 izquierda o arriba, 1 derecha o abajo).
// u y v de cada cosa van del centro de la isla hacia dentro de la pantalla, en radios.
const SITIOS = [
  { h: 0, v: 1, semilla: 2.1, cosas: [['palmera', 0.2, 0.62, 0.66], ['palmera', 0.6, 0.16, 0.54], ['palmera', 0.26, 0.2, 0.74], ['estrella', 0.62, 0.52, 0.1], ['rocas', 1.1, 0.42, 0.26]] },
  { h: 1, v: 0, semilla: 4.4, cosas: [['sombrilla', 0.6, 0.46, 0.27], ['palmera', 0.6, 0.12, 0.5], ['palmera', 0.2, 0.5, 0.68]] },
  { h: 1, v: 1, semilla: 1.3, coral: true },
  { h: 0, v: 0, semilla: 3.2, coral: true },
  { h: 0.6, v: 1, semilla: 5.1, coral: true, tope: 130 },
];
const CENTRO = { isla: -0.05, coral: 0.2 }; // cuánto entra el centro en la pantalla, en radios
const ORILLA = { isla: 1.14, coral: 1.12 }; // hasta dónde puede llegar desde el centro
const MINIMO = { isla: 85, coral: 60 };
const OBSTACULOS = '.panel,.mar,h1,h2,header p,.desfile span,.fila,.frases';
const MAXIMO = 4; // los que admite agua.js

export function crearCosta(lienzo, capa, agua) {
  let puesto = '';

  function situar() {
    const o = lienzo.getBoundingClientRect(), W = lienzo.clientWidth, H = lienzo.clientHeight;
    const pantalla = document.querySelector('main:not([hidden])');
    if (!pantalla || !W) return;
    const obstaculos = [...pantalla.querySelectorAll(OBSTACULOS)].map((e) => e.getBoundingClientRect()).filter((r) => r.width)
      .map((r) => ({ a: r.left - o.left - 12, b: r.top - o.top - 12, c: r.right - o.left + 12, d: r.bottom - o.top + 12 }));
    const islas = [], cosas = [];
    for (const q of SITIOS) {
      if (islas.length === MAXIMO) break;
      const clase = q.coral ? 'coral' : 'isla';
      // El mayor radio cuyo recuadro no pisa nada
      let r = Math.min(q.tope ?? 210, W * 0.42, H * 0.38), x, y;
      const cabe = () => {
        const dentro = CENTRO[clase] * r, t = ORILLA[clase] * r;
        x = q.h === 0 ? dentro : q.h === 1 ? W - dentro : W * q.h;
        y = q.v ? H - dentro : dentro;
        return islas.every((i) => Math.hypot(i.x - x, i.y - y) > (i.r + r) * 1.12)
          && obstaculos.every((o) => o.c < x - t || o.a > x + t || o.d < y - t || o.b > y + t);
      };
      while (r >= MINIMO[clase] && !cabe()) r -= 5;
      if (r < MINIMO[clase]) continue;
      islas.push({ x, y, r, semilla: q.semilla, coral: q.coral });
      for (const [tipo, u, v, t] of q.cosas ?? []) cosas.push({ tipo, x: x + (q.h ? -u : u) * r, y: y + (q.v ? -v : v) * r, t: t * r });
    }
    const firma = JSON.stringify([islas, cosas]);
    if (firma === puesto) return;
    puesto = firma;
    agua.ajustar({ islas });
    capa.innerHTML = cosas.map((c, i) =>
      `<svg viewBox="-60 -60 120 120" style="left:${c.x.toFixed(1)}px;top:${c.y.toFixed(1)}px;--t:${c.t.toFixed(1)}px;--d:${-i * 1.7}s"${c.tipo === 'palmera' ? ' class="copa"' : ''}>${DIBUJOS[c.tipo](i + 1)}</svg>`).join('');
  }

  // También si cambia un tablero o un panel: puede moverse todo sin que cambie la página
  const vigia = new ResizeObserver(situar);
  for (const e of [lienzo, ...document.querySelectorAll('main,main .panel,main .mar,main .fila')]) vigia.observe(e);
  document.addEventListener('toggle', situar, true); // las reglas de la portada se abren y cierran
  document.fonts?.ready.then(situar);
  return { situar };
}
