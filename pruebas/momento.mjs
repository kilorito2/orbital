/** El momento propio de un mundo, con la flecha apretada. node pruebas/momento.mjs <url> <salida> <mundo> [ancho] [alto]
    Cada frase tiene que durar lo que se tarda en leerla; se guarda una captura de cada una y se mide el contraste detrás del texto. */
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const [base, sal, id, w = '1280', h = '720'] = process.argv.slice(2); mkdirSync(sal, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: +w, height: +h } }), ruido = [];
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && ruido.push(m.text().slice(0, 1500))); p.on('pageerror', (e) => ruido.push('EXC ' + e.message));
await p.goto(`${base}/${id}/`); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(3500);
let mal = 0; const ok = (c, t) => { console.log(c ? '✓' : '✗', t); if (!c) mal++; };
const tramo = await p.evaluate(() => { const r = document.querySelector('.momento').getBoundingClientRect(); return { de: r.top + scrollY, largo: r.height - innerHeight }; });
await p.evaluate((y) => scrollTo(0, y), tramo.de - h * 0.6); const pedida = Date.now();
const lista = await p.waitForFunction(() => document.querySelector('#universo').universo.escenario?.lista, null, { timeout: 12000 }).then(() => true, () => false);
ok(lista, `la escena está lista (${Date.now() - pedida} ms más tarde, nitidez ${await p.evaluate(() => document.querySelector('#universo').universo.escenario?.nitidez.toFixed(2))})`); await p.waitForTimeout(1200);
await p.evaluate(() => { const m = (window.m = {}); window.c = []; let t = performance.now(); (function f(a) { const dt = (a - t) / 1000; t = a; const d = document.querySelector('.dicho.vivo'); if (d) m[d.textContent] = (m[d.textContent] ?? 0) + Math.max(0, dt); if (document.querySelector('.midiendo')) window.c.push(dt * 1000); requestAnimationFrame(f); })(t); });
const t0 = Date.now(); while (Date.now() - t0 < 25000) { await p.keyboard.down('ArrowDown'); await p.waitForTimeout(25); if (await p.evaluate(() => document.querySelector('.momento').getBoundingClientRect().bottom < innerHeight * 0.9)) break; }
await p.keyboard.up('ArrowDown');
const { m, c } = await p.evaluate(() => ({ m: window.m, c: window.c.sort((a, b) => a - b) }));
for (const [t, s] of Object.entries(m)) ok(s >= 1, `${s.toFixed(1)} s · ${t}`);
const frases = await p.locator('.dicho').count(); ok(Object.keys(m).length === frases, `${frases} frases`); console.log(`  cuadros: mediana ${c[c.length >> 1].toFixed(1)} ms, p95 ${c[Math.floor(c.length * 0.95)].toFixed(1)} ms`);
// Detrás de cada frase, sin el texto: el 98 % de los píxeles tiene que dar 3:1 (es letra grande); en las lecturas, 4,5:1.
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), color = () => p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.querySelector('.mide')).color; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; });
const medios = await p.evaluate(() => [...document.querySelectorAll('.dicho')].map((e) => (+e.dataset.de + +e.dataset.a) / 2));
for (const x of [...new Set([...medios, 0.11, 0.24, 0.45, 0.62, 0.97])].sort((a, b) => a - b)) {
  await p.evaluate((y) => scrollTo(0, y), tramo.de + tramo.largo * x); await p.waitForTimeout(1900);
  await p.screenshot({ path: `${sal}/${id}${w}-${String(Math.round(x * 1000)).padStart(3, '0')}.png` }); const [R, G, B] = await color(), tinta = L(R, G, B);
  const cajas = await p.evaluate(() => { const q = [...document.querySelectorAll('.dicho.vivo, .midiendo .mide > div')].map((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { t: e.textContent, g: e.classList.contains('dicho'), left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; }); document.querySelectorAll('.dicho, .mide').forEach((e) => (e.style.visibility = 'hidden')); return q; });
  const limpia = await p.screenshot(); await p.evaluate(() => { document.querySelectorAll('.dicho, .mide').forEach((e) => (e.style.visibility = '')); });
  for (const { t, g, ...r } of cajas) { const b = await sharp(limpia).extract(r).removeAlpha().raw().toBuffer(), v = []; for (let k = 0; k < b.length; k += 3) { const l = L(b[k], b[k + 1], b[k + 2]); v.push((Math.max(tinta, l) + 0.05) / (Math.min(tinta, l) + 0.05)); } v.sort((a, b) => a - b); const q = v[Math.floor(v.length * 0.02)]; ok(q >= (g ? 3 : 4.5), `contraste ${q.toFixed(1)} en ${x.toFixed(2)} · ${t}`); }
}
// Irse a otro mundo en pleno momento: la escena se disipa y no queda nada pegado.
await p.evaluate((y) => scrollTo(0, y), tramo.de + tramo.largo * 0.5); await p.waitForTimeout(1500); await p.locator('.riel a').nth(id === 'marea' ? 0 : 2).click(); await p.waitForTimeout(3500);
ok(p.url().endsWith(id === 'marea' ? '/brasa/' : '/marea/') && await p.evaluate(() => { const u = document.querySelector('#universo').universo; return u.tapa === 0 && !document.body.classList.contains('en-escena'); }), 'al salir a la mitad se llega limpio al otro mundo'); await p.screenshot({ path: `${sal}/sale-${id}${w}.png` });
const q = await nav.newPage({ reducedMotion: 'reduce' }); await q.goto(`${base}/${id}/`); await q.waitForSelector('html.con-escena', { state: 'attached' });
ok(await q.evaluate(() => !document.querySelector('.momento').offsetHeight), 'con movimiento reducido el momento no aparece'); ok(await q.locator('.caida').isVisible(), 'y queda la prueba de los diez metros'); await q.close();
ok(!ruido.length, `consola limpia ${ruido.join(' | ')}`);
await nav.close(); process.exit(mal ? 1 : 0);
