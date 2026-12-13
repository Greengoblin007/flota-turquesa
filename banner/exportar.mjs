// Exporta banner.html a flota-turquesa-234x60.png y @2x. Uso: node banner/exportar.mjs
// (necesita @playwright/test, como la prueba del navegador)
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const RAIZ = new URL('../', import.meta.url);
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', woff2: 'font/woff2' };
const nav = await chromium.launch({ channel: 'chrome' });
for (const escala of [1, 2]) {
  const p = await nav.newPage({ deviceScaleFactor: escala, viewport: { width: 300, height: 100 } });
  // Los módulos no se cargan desde file://: se sirve la carpeta sin abrir ningún puerto
  await p.route('http://banner.test/**', async (r) => {
    const ruta = new URL(r.request().url()).pathname.slice(1);
    try { await r.fulfill({ contentType: TIPOS[ruta.split('.').pop()], body: await readFile(new URL(ruta, RAIZ)) }); } catch { await r.fulfill({ status: 404 }); }
  });
  await p.goto('http://banner.test/banner/banner.html');
  await p.waitForSelector('body[data-listo]');
  await p.waitForTimeout(400);
  const nombre = `flota-turquesa-234x60${escala === 2 ? '@2x' : ''}.png`;
  await writeFile(new URL(nombre, import.meta.url), await p.locator('#banner').screenshot({ omitBackground: true }));
  console.log(fileURLToPath(new URL(nombre, import.meta.url)));
}
await nav.close();
