// Reglas de hundir la flota. Las usan el servidor (que manda) y el navegador (al colocar).
// Una casilla es un número de 0 a 99: fila * 10 + columna.

export const LADO = 10;
export const BARCOS = {
  portaaviones: { n: 5, nombre: 'Portaaviones', el: 'el portaaviones' },
  acorazado: { n: 4, nombre: 'Acorazado', el: 'el acorazado' },
  crucero: { n: 3, nombre: 'Crucero', el: 'el crucero' },
  submarino: { n: 3, nombre: 'Submarino', el: 'el submarino' },
  patrullera: { n: 2, nombre: 'Patrullera', el: 'la patrullera' },
  lancha: { n: 1, nombre: 'Lancha', el: 'la lancha' },
};
export const FLOTAS = {
  clasica: ['portaaviones', 'acorazado', 'crucero', 'submarino', 'patrullera'],
  cuaderno: ['acorazado', 'crucero', 'submarino', 'patrullera', 'patrullera', 'patrullera', 'lancha', 'lancha', 'lancha', 'lancha'],
};
export const NOMBRE_MAX = 16;
export const FRASES = ['¡Suerte!', '¡Buen tiro!', '¡Por los pelos!', '¡A toda máquina!', 'Glu, glu, glu…', '¡Buena partida!'];

export const nombreCasilla = (k) => 'ABCDEFGHIJ'[Math.floor(k / LADO)] + ((k % LADO) + 1);

/** Casillas de un barco { tipo, n, f, c, v }: largo, fila, columna y si está en vertical. */
export const celdasDe = ({ n, f, c, v }) => Array.from({ length: n }, (_, i) => (f + (v ? i : 0)) * LADO + c + (v ? 0 : i));

/** Las casillas de alrededor (hasta ocho). */
export function vecinas(k) {
  const f = Math.floor(k / LADO), c = k % LADO, out = [];
  for (let y = Math.max(0, f - 1); y <= Math.min(LADO - 1, f + 1); y++)
    for (let x = Math.max(0, c - 1); x <= Math.min(LADO - 1, c + 1); x++)
      if (y !== f || x !== c) out.push(y * LADO + x);
  return out;
}

export const dentro = ({ n, f, c, v }) => f >= 0 && c >= 0 && f + (v ? n - 1 : 0) < LADO && c + (v ? 0 : n - 1) < LADO;

/** Índices de los barcos que se pisan o se tocan (tampoco en diagonal). */
export function conflictos(barcos) {
  const malos = new Set(), de = new Map();
  barcos.forEach((b, i) => {
    for (const k of celdasDe(b)) {
      for (const j of [k, ...vecinas(k)]) {
        const otro = de.get(j);
        if (otro !== undefined && otro !== i) { malos.add(otro); malos.add(i); }
      }
    }
    for (const k of celdasDe(b)) de.set(k, i);
  });
  return malos;
}

/** Comprueba una flota que llega de fuera. Devuelve una copia limpia, o null si no vale. */
export function revisarFlota(barcos, tipos) {
  if (!Array.isArray(barcos) || barcos.length !== tipos.length) return null;
  const limpia = [];
  for (let i = 0; i < tipos.length; i++) {
    const b = barcos[i];
    if (!b || !Number.isInteger(b.f) || !Number.isInteger(b.c) || typeof b.v !== 'boolean') return null;
    const barco = { tipo: tipos[i], n: BARCOS[tipos[i]].n, f: b.f, c: b.c, v: b.v };
    if (!dentro(barco)) return null;
    limpia.push(barco);
  }
  return conflictos(limpia).size ? null : limpia;
}

export function flotaAlAzar(tipos, azar = Math.random) {
  for (;;) {
    const barcos = [], ocupadas = new Set();
    for (const tipo of tipos) {
      const { n } = BARCOS[tipo], sitios = [];
      for (const v of n === 1 ? [false] : [false, true])
        for (let f = 0; f < LADO; f++)
          for (let c = 0; c < LADO; c++) {
            const b = { tipo, n, f, c, v };
            if (dentro(b) && celdasDe(b).every((k) => !ocupadas.has(k))) sitios.push(b);
          }
      if (!sitios.length) break; // sin hueco: se empieza de nuevo
      const b = sitios[Math.floor(azar() * sitios.length)];
      barcos.push(b);
      for (const k of celdasDe(b)) { ocupadas.add(k); for (const j of vecinas(k)) ocupadas.add(j); }
    }
    if (barcos.length === tipos.length) return barcos;
  }
}

// Un tablero es { barcos, tiros }. En tiros, por casilla: 'agua', 'tocado' o 'libre' (no se ha
// disparado, pero ahí no puede haber nada: rodea a un barco hundido).
export const nuevoTablero = (barcos) => ({ barcos, tiros: {} });
export const hundido = (t, b) => celdasDe(b).every((k) => t.tiros[k] === 'tocado');
export const todosHundidos = (t) => t.barcos.every((b) => hundido(t, b));

/** Dispara a una casilla y lo anota. Devuelve { r, barco } o null si no se puede. */
export function disparar(t, k) {
  if (!Number.isInteger(k) || k < 0 || k >= LADO * LADO || t.tiros[k]) return null;
  const barco = t.barcos.find((b) => celdasDe(b).includes(k));
  if (!barco) { t.tiros[k] = 'agua'; return { r: 'agua' }; }
  t.tiros[k] = 'tocado';
  if (!hundido(t, barco)) return { r: 'tocado' };
  for (const c of celdasDe(barco)) for (const j of vecinas(c)) t.tiros[j] ??= 'libre';
  return { r: 'hundido', barco };
}
