/** El cambio de idioma en el lugar. node pruebas/idioma.mjs <url> <salida> [casos separados por coma] [telefono]
 *  Mira que las palabras cambien de a poco, que nada se reinicie y que al final quede igual que la página en el otro idioma. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [base, sal, solo = '', movil] = process.argv.slice(2); mkdirSync(sal, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let mal = 0; const ok = (t, c, d = '') => { console.log(c ? '✓' : '✗', t, d); if (!c) mal++; };
const textos = (p) => p.evaluate(() => [...document.querySelectorAll('#cabecera, #contenido')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
const abrir = async (ruta, o = {}) => { const p = await (await nav.newContext({ ...(movil ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } }), ...o })).newPage(); p.ruido = []; p.on('console', (m) => ['error', 'warning'].includes(m.type()) && p.ruido.push(m.text().slice(0, 300))); p.on('pageerror', (e) => p.ruido.push('EXC ' + e.stack.slice(0, 400))); await p.goto(base + ruta); await p.waitForSelector('html.con-escena', { state: 'attached', timeout: 25000 }); return p; };
/** Aprieta el botón y toma muestras del texto cuadro a cuadro. */
const cambiar = (p) => p.evaluate(() => new Promise((listo) => {
  const main = document.querySelector('#contenido'), t0 = performance.now(), visto = new Set(), H = []; let opaco = 1, previo = t0, largo = 0;
  document.querySelector('.idioma').click();
  const f = (t) => { visto.add(document.querySelector('#cabecera').textContent + main.textContent); opaco = Math.min(opaco, +getComputedStyle(main).opacity); if (t - previo > largo && t > t0 + 40) largo = t - previo; previo = t; H.push(document.querySelectorAll('tra-duce').length); if (t - t0 > 2200) listo({ pasos: visto.size, opaco, largo: Math.round(largo), cajas: Math.max(...H), quedan: H.at(-1), dura: Math.round(H.lastIndexOf(H.findLast((x) => x > 0)) / H.length * 2200), lang: document.documentElement.lang }); else requestAnimationFrame(f); };
  requestAnimationFrame(f);
}));
const estado = (p) => p.evaluate(() => { const u = document.querySelector('#universo').universo; return { y: Math.round(scrollY), panel: [...document.querySelectorAll('.panel')].findIndex((e) => e.classList.contains('encendido')), foco: document.activeElement?.className ?? '', t: u.vuelo.t, escena: u.escenario?.p ?? 0, vivos: [...document.querySelectorAll('.vivo')].length }; });
const casos = {
  mapa: ['/', async () => {}], llegada: ['/marea/', async (p) => { await p.waitForTimeout(2400); }],
  dato: ['/salina/', async (p) => { await p.evaluate(() => scrollTo(0, innerHeight * 1.2)); await p.waitForTimeout(2500); }],
  momento: ['/coloso/', async (p) => { await p.evaluate(() => { const r = document.querySelector('.momento').getBoundingClientRect(); scrollTo(0, r.top + scrollY + (r.height - innerHeight) * 0.24); }); await p.waitForTimeout(3500); }],
  caida: ['/brasa/', async (p) => { await p.evaluate(() => { const r = document.querySelector('.caida').getBoundingClientRect(); scrollTo(0, r.top + scrollY); }); await p.waitForTimeout(5000); }],
  gravedad: ['/gravedad/', async (p) => { await p.waitForTimeout(800); await p.locator('#lanzador button[type=submit], #lanzador button').first().click(); await p.waitForTimeout(700); }],
};
await Promise.all(Object.entries(casos).filter(([id]) => !solo || solo.split(',').includes(id)).map(async ([id, [ruta, ir]], k) => {
  await new Promise((r) => setTimeout(r, Math.floor(k / 3) * 14000)); // de a tres: comparten la placa
  const p = await abrir(ruta); await ir(p); const antes = await textos(p), e0 = await estado(p); await p.locator('.idioma').focus();
  const [r] = await Promise.all([cambiar(p), (async () => { if (solo) return; for (const t of [250, 550, 850]) { await p.waitForTimeout(t === 250 ? 250 : 300); await p.screenshot({ path: `${sal}/${id}-${t}.png` }).catch(() => {}); } })()]); // las capturas frenan la página: al medir un caso solo, no se sacan
  const e1 = await estado(p); await p.screenshot({ path: `${sal}/${id}-fin.png` });
  ok(`${id}: cambia de a poco`, r.lang === 'es' && r.pasos >= 5 && r.dura > 400 && r.cajas > 0 && r.quedan === 0, JSON.stringify(r));
  ok(`${id}: nada se reinicia`, r.opaco === 1 && Math.abs(e1.y - e0.y) < 60 && e1.panel === e0.panel && Math.abs(e1.t - e0.t) < 0.02 && Math.abs(e1.escena - e0.escena) < 0.02 && e1.vivos === e0.vivos, JSON.stringify([e0, e1]));
  // Contra la página abierta directamente en español: el texto fijo tiene que ser el mismo.
  const fijo = (q) => q.evaluate(async (ruta) => { const d = new DOMParser().parseFromString(await (await fetch(ruta)).text(), 'text/html'), sobran = []; const v = (x, y) => { if (y.nodeType === 3) { if (y.data.trim() && x?.data !== y.data) sobran.push(`${x?.data} ≠ ${y.data}`); return; } if (!x || x.nodeName !== y.nodeName) { sobran.push(y.nodeName); return; } if (y.nodeType === 1) for (const a of ['href', 'aria-label', 'alt', 'lang']) if (x.getAttribute(a) !== y.getAttribute(a)) sobran.push(`${a}: ${x.getAttribute(a)} ≠ ${y.getAttribute(a)}`); if (x.childNodes.length === y.childNodes.length) y.childNodes.forEach((c, i) => v(x.childNodes[i], c)); }; for (const s of ['#cabecera', '#contenido']) v(document.querySelector(s), d.querySelector(s)); return sobran; }, `/es${ruta}`);
  const dif = await fijo(p); ok(`${id}: queda igual que la versión en español`, dif.filter((x) => !/^[\d.,\s−-]+ ?(kg|s|km\/s|km|°).* ≠ /.test(x)).length <= (id === 'gravedad' ? 3 : 0), dif.slice(0, 6).join(' · ').slice(0, 400));
  await cambiar(p); if (id !== 'gravedad') { const vuelta = await textos(p); ok(`${id}: y vuelve al inglés entero`, vuelta === antes, ((i) => (vuelta === antes ? '' : `${antes.slice(Math.max(0, i - 40), i + 60)} ⇒ ${vuelta.slice(Math.max(0, i - 40), i + 60)}`))([...antes].findIndex((c, i) => c !== vuelta[i]))); }
  ok(`${id}: consola limpia`, !p.ruido.length, p.ruido.join(' | ')); await p.close();
}));
// Dos clics seguidos, y atrás del navegador.
if (!solo) { const p = await abrir('/marea/'); await p.waitForTimeout(1200); await p.evaluate(async () => { const b = document.querySelector('.idioma'); b.click(); await new Promise((r) => setTimeout(r, 350)); b.click(); }); await p.waitForTimeout(2200); ok('dos clics seguidos: vuelve al inglés, sin restos', await p.evaluate(() => document.documentElement.lang === 'en' && !document.querySelector('tra-duce') && document.querySelector('.idioma').textContent.includes('Español') && location.pathname === '/marea/'));
  await p.locator('.idioma').click(); await p.waitForTimeout(2000); await p.goBack(); await p.waitForTimeout(2000); ok('atrás devuelve el idioma anterior', await p.evaluate(() => document.documentElement.lang === 'en' && location.pathname === '/marea/' && document.querySelector('.titular').textContent.length > 5)); await p.close(); }
if (!solo) { const p = await abrir('/marea/', { reducedMotion: 'reduce' }); await p.locator('.idioma').click(); await p.waitForFunction(() => document.documentElement.lang === 'es'); ok('movimiento reducido: cambia de una vez', await p.evaluate(() => !document.querySelector('tra-duce') && /[áéíóú]/.test(document.querySelector('#contenido').textContent))); await p.close(); }
await nav.close(); if (mal) process.exit(1);
