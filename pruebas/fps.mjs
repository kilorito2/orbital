/** Fluidez con ventana real (headless limita mal los cuadros). node pruebas/fps.mjs <url>. Correr solo: comparte GPU. */
import { chromium } from 'playwright';
const nav = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1440,1000', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const p = await nav.newPage({ viewport: { width: 1440, height: 900 } });
const medir = (s) => p.evaluate((s) => new Promise((listo) => { const t = []; const t0 = performance.now(); let a = t0; const f = (n) => { t.push(n - a); a = n; if (n - t0 < s * 1000) return requestAnimationFrame(f); t.shift(); const o = [...t].sort((x, y) => x - y); const c = document.querySelector('#universo'); listo(`${Math.round((1000 * t.length) / t.reduce((x, y) => x + y, 0))} fps, p95 ${o[Math.floor(o.length * 0.95)].toFixed(1)} ms, largos(>34 ms) ${t.filter((x) => x > 34).length}, lienzo ${c.width}×${c.height}`); }; requestAnimationFrame(f); }), s);
const va = async (r) => { await p.goto(process.argv[2] + r); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(2500); };
await va('/'); console.log('mapa quieto      ', await medir(3));
let m = medir(3); await p.mouse.move(900, 700); await p.mouse.down(); for (let i = 0; i < 40; i++) { await p.mouse.move(900 - i * 8, 700 - i, { steps: 1 }); await p.waitForTimeout(30); } await p.mouse.up(); console.log('mapa arrastrando ', await m);
m = medir(3); await p.locator('.astro b').nth(2).click({ force: true }); console.log('caída a Marea    ', await m);
m = medir(3); await p.locator('.riel a').nth(4).click(); console.log('Marea → Coloso   ', await m);
await p.locator('.selector button').nth(2).click(); console.log('interior Coloso  ', await medir(2.5));
for (const r of ['/herrumbre/', '/marea/']) { // la página entera, de la llegada al mundo siguiente
  await va(r); await p.waitForTimeout(1500); m = medir(9); for (let i = 0; i < 125; i++) { await p.mouse.wheel(0, 130); await p.waitForTimeout(55); } console.log('vuelo', r.padEnd(12), await m);
}
await va('/gravedad/'); await p.locator('#enjambre').click(); console.log('300 sondas       ', await medir(4));
await nav.close();
