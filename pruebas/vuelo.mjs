/** Cuadros de una caída entre mundos: node pruebas/vuelo.mjs <salida> <url> <desde> <hasta> */
import { chromium } from 'playwright';
const [sal, base, de, a] = process.argv.slice(2);
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(`${base}/${de}/`); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(2500);
await p.locator(`.riel a[href="/${a}/"]`).click();
for (let k = 0; k < 9; k++) { await p.waitForTimeout(150); await p.screenshot({ path: `${sal}/vuelo-${k}.png` }); }
await nav.close();
