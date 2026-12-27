// Una partida entera entre dos navegadores (usa el Chrome instalado).
// node pruebas/navegador.mjs [carpeta de capturas]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const fotos = process.argv[2] ?? 'capturas', PUERTO = 3906, URL_BASE = `http://localhost:${PUERTO}/`;
mkdirSync(fotos, { recursive: true });
const proceso = spawn(process.execPath, [import.meta.dirname + '/../servidor/servidor.js'], { env: { ...process.env, PORT: PUERTO, FLOTA_SALAS: `pruebas-${process.pid}.json`, FLOTA_MS_MAQUINA: 200 }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => proceso.stdout.once('data', ok));
const nav = await chromium.launch({ channel: 'chrome', headless: true });
const fallos = [];
async function abrir(opciones, quien) {
  const ctx = await nav.newContext({ locale: 'es-ES', permissions: ['clipboard-read', 'clipboard-write'], ...opciones });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fallos.push(`${quien}: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && fallos.push(`${quien}: ${m.text()}`));
  return p;
}
const foto = (p, n, o) => p.screenshot({ path: `${fotos}/${n}.png`, ...o });
const ancho = async (p, n) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} se sale a lo ancho`);

try {
  const a = await abrir({ viewport: { width: 1280, height: 800 } }, 'Ana');
  const b = await abrir({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'Berto');

  await a.goto(URL_BASE);
  await a.waitForTimeout(2500);
  await foto(a, '01-portada'); await ancho(a, 'portada');
  await a.fill('#nombre', 'Ana');
  await a.click('[data-ir=amigo]');
  await a.waitForSelector('#espera:not([hidden])');
  await foto(a, '02-espera');
  await a.click('#copiar');
  const enlace = await a.evaluate(() => navigator.clipboard.readText());
  assert.match(enlace, /\?sala=[A-Z]{5}$/);

  await b.goto(enlace);
  await b.waitForTimeout(600);
  assert.equal(await b.textContent('#invitacion'), 'Ana te reta a hundir la flota');
  await foto(b, '03-invitacion-movil', { fullPage: true }); await ancho(b, 'invitación');
  await b.locator('input[value=vela]').check(); // cada uno ve la flota a su manera
  await b.fill('#nombre', 'Berto');
  await b.tap('[data-ir=aceptar]');
  for (const p of [a, b]) await p.waitForSelector('#colocar:not([hidden])');

  assert.match(await b.locator('#mar-colocar .barco').first().getAttribute('aria-label'), /^Galeón/);
  assert.match(await a.locator('#mar-colocar .barco').first().getAttribute('aria-label'), /^Portaaviones/);

  // Girar con un toque y arrastrar
  const de = (p, n) => p.locator('#mar-colocar .barco').nth(n);
  const nombreDe = (p, n) => de(p, n).getAttribute('aria-label');
  const antes = await nombreDe(a, 4);
  await de(a, 4).click();
  assert.notEqual(await nombreDe(a, 4), antes);
  const t = await a.locator('#mar-colocar .tablero').boundingBox(), c = await de(a, 0).boundingBox();
  await a.mouse.move(c.x + 20, c.y + 20); await a.mouse.down();
  await a.mouse.move(t.x + 20, t.y + 20, { steps: 6 });
  await foto(a, '04-arrastrando');
  await a.mouse.up();
  assert.match(await nombreDe(a, 0), /en A1/);
  // Dos barcos encima: no deja seguir
  await de(a, 1).focus();
  for (let i = 0; i < 9; i++) { await a.keyboard.press('ArrowLeft'); await a.keyboard.press('ArrowUp'); }
  assert.equal(await a.locator('#lista').isDisabled(), true);
  await a.waitForTimeout(250);
  await foto(a, '05-conflicto');
  await a.click('#azar');
  await foto(b, '06-colocar-movil', { fullPage: true }); await ancho(b, 'colocar');
  await a.click('#lista');
  await a.waitForTimeout(200);
  assert.match(await a.textContent('#colocar-texto'), /Esperando a Berto/);
  await b.tap('#lista');
  for (const p of [a, b]) await p.waitForSelector('#combate:not([hidden])');

  // Se dispara por orden hasta que alguien gana; a media partida, recarga y frase
  let n = 0, captura = false;
  while (!(await a.locator('#final').isVisible())) {
    for (const p of [a, b]) {
      if ((await p.textContent('#turno')) !== 'Tu turno') continue;
      const casilla = p.locator('#mar-rival .casilla:not([data-r])');
      const k = Math.floor(Math.random() * (await casilla.count()));
      const total = await p.locator('#mar-rival .casilla[data-r]').count();
      await casilla.nth(k).click();
      if (n === 1) { await p.waitForTimeout(430); await foto(p, '07-impacto'); }
      await p.waitForFunction((x) => document.querySelectorAll('#mar-rival .casilla[data-r]').length > x, total);
      n++;
    }
    if (n >= 14 && !captura) {
      captura = true;
      await a.click('#frases [data-f="1"]');
      await b.waitForSelector('.bocadillo');
      await foto(a, '08-combate'); await foto(b, '09-combate-movil', { fullPage: true });
      await ancho(a, 'combate'); await ancho(b, 'combate móvil');
      const tiros = await b.locator('#mar-rival .casilla[data-r]').count();
      await b.reload();
      await b.waitForSelector('#combate:not([hidden])');
      assert.ok(await b.locator('#mar-rival .casilla[data-r]').count() >= tiros, 'al recargar se pierde la partida');
    }
    assert.ok(n < 250);
    await a.waitForTimeout(20);
  }
  await b.waitForSelector('#final:not([hidden])');
  await a.waitForTimeout(1500);
  await foto(a, '10-final'); await foto(b, '11-final-movil', { fullPage: true });
  const titulos = [await a.textContent('#turno'), await b.textContent('#turno')].sort();
  assert.deepEqual(titulos, ['Has perdido', '¡Victoria!']);
  assert.equal(await a.locator('#mar-rival .barco').count(), 5);

  await a.click('#revancha');
  await b.waitForFunction(() => document.querySelector('#revancha').textContent === 'Aceptar revancha');
  await b.tap('#revancha');
  for (const p of [a, b]) await p.waitForSelector('#colocar:not([hidden])');
  // Se va en plena colocación: pregunta, y gana el otro
  await a.click('#colocar [data-salir]');
  await a.click('#seguro [value=si]');
  await a.waitForSelector('#portada:not([hidden])');
  await b.waitForSelector('#final:not([hidden])');
  assert.match(await b.textContent('#parte'), /Ana ha abandonado/);
  await foto(b, '12-abandono-movil');

  // Contra la máquina, con la flota de cuaderno
  await a.locator('input[value=vela]').check();
  const alto = () => a.evaluate(() => document.documentElement.scrollHeight), antesDeAbrir = await alto();
  await a.click('#ver-reglas');
  await a.click('input[value=cuaderno]');
  await a.check('#con-armas');
  await foto(a, '13-reglas');
  assert.equal(await alto(), antesDeAbrir, 'las reglas cambian el tamaño de la portada');
  await a.click('#reglas .boton');
  assert.equal(await a.textContent('#resumen-reglas'), 'De cuaderno · Armas especiales · La máquina: normal');
  await a.click('[data-ir=maquina]');
  await a.waitForSelector('#colocar:not([hidden])');
  assert.equal(await a.locator('#mar-colocar .barco').count(), 10);
  await a.waitForTimeout(300);
  await foto(a, '14-cuaderno');
  await a.click('#lista');
  await a.waitForSelector('#combate:not([hidden])');
  // Una de cada arma; la segunda vez que se toca, se suelta
  await a.waitForSelector('.apuntable', { timeout: 20_000 });
  for (const arma of ['avion', 'torpedo', 'andanada']) {
    const boton = a.locator(`#armas [data-arma=${arma}]`);
    await a.waitForFunction((x) => document.querySelector('.apuntable') || document.querySelector(`#armas [data-arma=${x}]`).className === 'perdida', arma, { timeout: 60_000 });
    if ((await boton.getAttribute('class')) !== 'lista') continue;
    await boton.click(); await boton.click();
    assert.equal(await a.locator('.armada').count(), 0);
    await boton.click();
    await a.locator('#mar-rival .casilla').nth({ avion: 22, torpedo: 58, andanada: 75 }[arma]).click();
    await a.waitForFunction((x) => document.querySelector(`#armas [data-arma=${x}]`).className === 'usada', arma);
    await foto(a, `16-${arma}`);
  }
  assert.equal(await a.locator('.zona, .rumbo, .volador, .mira').count(), 0);
  for (let i = 0; i < 400 && !(await a.locator('#final').isVisible()); i++) {
    // Las que ha descubierto el avión también cuentan: sin ellas, la partida puede no acabar
    if ((await a.textContent('#turno')) === 'Tu turno') await a.locator('#mar-rival .casilla:is(:not([data-r]), [data-r=visto])').first().click({ timeout: 2000 }).catch(() => {});
    await a.waitForTimeout(150);
    if (i === 60) await foto(a, '15-maquina');
  }
  assert.ok(await a.locator('#final').isVisible(), 'la partida contra la máquina no acaba');
  console.log(`disparos: ${n}. Fallos de consola:`, fallos);
  assert.equal(fallos.length, 0);
  console.log('todo bien');
} finally {
  await nav.close();
  proceso.kill('SIGTERM');
}
