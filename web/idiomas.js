// Los idiomas, los mismos que en Oro Negro. Cada uno es una tabla en idiomas/; un texto puede ser una
// plantilla («Turno de {quien}») o una función, cuando la gramática lo pide.
import de from './idiomas/de.js';
import en from './idiomas/en.js';
import es from './idiomas/es.js';
import fr from './idiomas/fr.js';
import it from './idiomas/it.js';
import pt from './idiomas/pt.js';

export const TABLAS = { es, en, fr, de, it, pt };
export const IDIOMAS = { es: 'Español', en: 'English', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português' };
const CLAVE = 'flota-idioma';
const vale = (l) => Object.hasOwn(TABLAS, l);

/** El guardado; si no, el primero que tengamos de los que prefiere el navegador; si ninguno, inglés. */
export function preferido(guardado, preferencias = []) {
  if (vale(guardado)) return guardado;
  return preferencias.map((p) => String(p).slice(0, 2).toLowerCase()).find(vale) ?? 'en';
}
let actual = 'es';
if (typeof document !== 'undefined') {
  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch {}
  actual = preferido(guardado, navigator.languages?.length ? navigator.languages : [navigator.language]);
}
export const idioma = () => actual;
export function elegirIdioma(l) {
  if (!vale(l)) return;
  actual = l;
  try { localStorage.setItem(CLAVE, l); } catch {}
}

const rellenar = (s, d) => s.replace(/\{(\w+)\}/g, (m, k) => (k in d ? String(d[k]) : m));
/** El texto de esa clave en el idioma elegido (o la lista, que va tal cual). */
export function t(clave, datos = {}) {
  const m = TABLAS[actual][clave];
  return typeof m === 'function' ? m(datos) : typeof m === 'string' ? rellenar(m, datos) : m;
}

/** Cómo se dice un barco: con su artículo («el galeón»), tuyo («tu galeón») y como etiqueta («Galeón»). */
export function barcoEn(epoca, tipo) {
  const tabla = TABLAS[actual], con = tabla.barcos[epoca][tipo];
  const articulo = Object.keys(tabla.posesivos).find((a) => con.startsWith(a)), solo = con.slice(articulo.length);
  return { barco: con, tuyo: tabla.posesivos[articulo] + solo, etiqueta: solo[0].toUpperCase() + solo.slice(1) };
}

/** «Avión», «Loro»… según la flota de cada jugador. */
export const armaEn = (epoca, arma) => TABLAS[actual].armas[epoca][arma];
/** «el crucero y la lancha». */
export const enLista = (v) => new Intl.ListFormat(actual, { type: 'conjunction' }).format(v);

/** Traduce lo que está escrito en la página: data-t (texto) y data-t-atributo. */
export function traducirPagina() {
  document.documentElement.lang = actual;
  document.querySelector('meta[name=description]').content = t('descripcion');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const a of ['placeholder', 'aria-label', 'alt']) for (const e of document.querySelectorAll(`[data-t-${a}]`)) e.setAttribute(a, t(e.getAttribute(`data-t-${a}`)));
}
