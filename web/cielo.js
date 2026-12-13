// Qué luz y qué tiempo hace, según cómo va la partida.
import { BARCOS, FLOTAS, hundido } from './reglas.js';

/**
 * tarde: 0 mediodía, 1 puesta de sol. Avanza con los impactos de quien va ganando.
 * tormenta: a alguien le queda un solo barco. Al acabar, escampa.
 */
export function cielo(v) {
  if (v?.fase === 'fin') return { tarde: 1, tormenta: false };
  if (v?.fase !== 'combate') return { tarde: 0, tormenta: false };
  const flota = FLOTAS[v.opciones.flota], casillas = flota.reduce((s, tipo) => s + BARCOS[tipo].n, 0);
  const danos = (t) => Object.values(t.tiros).filter((r) => r === 'tocado').length / casillas;
  const vivos = (t) => flota.length - t.barcos.filter((b) => hundido(t, b)).length;
  return {
    tarde: Math.min(1, Math.max(danos(v.yo), danos(v.rival)) * 1.15),
    tormenta: Math.min(vivos(v.yo), vivos(v.rival)) === 1,
  };
}
