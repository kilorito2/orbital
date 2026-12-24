/** Flecha abajo apretada de punta a punta. node pruebas/flecha.mjs <url> <salida> [mundo…]
    Coloso no tiene suelo: lo suyo lo mide momento.mjs.
    La caída se tiene que ver entera, con las dos bolas en el suelo, antes de irse; la misión, el tiempo de leerla. */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { mundos } from '../src/datos.mjs';
const [base, sal, ...pide] = process.argv.slice(2); mkdirSync(sal, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let mal = 0;
const uno = async (id, vista = { width: 1280, height: 720 }) => {
  const p = await nav.newPage({ viewport: vista });
  await p.goto(`${base}/${id}/`); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(2500);
  await p.evaluate(() => {
    // Se empieza justo antes de la zona: el resto del viaje lo mide ritmo.mjs.
    scrollTo(0, document.querySelector('.caida').getBoundingClientRect().top + scrollY - innerHeight * 1.5);
    const m = (window.m = { tubos: 0, suelo: 0, viaje: 0 }); let t = performance.now();
    const entero = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; };
    (function f(a) { const dt = Math.max(0, a - t) / 1000; t = a; if (entero('.tubos')) { m.tubos += dt; if (document.querySelectorAll('.tubo.en-suelo').length === 2) m.suelo += dt; } if (entero('.viaje')) m.viaje += dt; requestAnimationFrame(f); })(t);
  });
  await p.waitForTimeout(1200);
  const hasta = Date.now() + 30000; let foto = 0, paso = false;
  while (Date.now() < hasta && !paso) {
    await p.keyboard.down('ArrowDown'); await p.waitForTimeout(25);
    const e = await p.evaluate(() => ({ s: window.m.suelo, v: window.m.viaje, fin: document.querySelector('.viaje').getBoundingClientRect().bottom < 0 }));
    if (!foto && e.s > 0.2) { foto = 1; await p.screenshot({ path: `${sal}/${id}-${vista.width}-caida.png` }); }
    if (foto < 2 && e.v > 0.5) { foto = 2; await p.screenshot({ path: `${sal}/${id}-${vista.width}-mision.png` }); }
    paso = e.fin;
  }
  await p.keyboard.up('ArrowDown');
  const m = await p.evaluate(() => window.m), bien = paso && m.suelo >= 0.8 && m.viaje >= 2; if (!bien) mal++;
  console.log(bien ? '✓' : '✗', `${id} ${vista.width}×${vista.height}: caída entera ${m.tubos.toFixed(1)} s, ${m.suelo.toFixed(1)} s ya en el suelo; misión ${m.viaje.toFixed(1)} s${paso ? '' : '; NO TERMINÓ DE PASAR'}`);
  await p.close();
};
const cola = (pide.length ? pide : mundos.map((m) => m.id).filter((id) => id !== 'coloso')).map((id) => [id]);
if (!pide.length) cola.push(['escarcha', { width: 390, height: 844 }]);
await Promise.all([0, 1].map(async () => { while (cola.length) await uno(...cola.shift()); }));
await nav.close(); process.exit(mal ? 1 : 0);
