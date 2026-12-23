/** Capturas en paralelo: node pruebas/capturas.mjs <salida> <url> [caso...]. Casos: ruta@ancho[xalto][:scroll|.selector|bN]; bN pulsa el holograma N; hSEL#N pasa el ratón; tN.NN se para en ese avance del vuelo (ver src/escena/vuelo.ts) */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [salida, base, ...casos] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const uno = async (caso) => {
  const [ruta, resto = '1440'] = caso.split('@'), [ancho, ...sc] = resto.split(':'), [w, alto] = ancho.split('x').map(Number), movil = w < 760;
  const p = await nav.newPage({ viewport: { width: w, height: alto ?? (movil ? 844 : 900) }, deviceScaleFactor: movil ? 2 : 1, hasTouch: movil, isMobile: movil });
  const ruido = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && ruido.push(m.text().slice(0, 600)));
  p.on('pageerror', (e) => ruido.push('EXC ' + e.message));
  p.on('requestfailed', (r) => ruido.push('RED ' + r.url()));
  await p.goto(base + ruta, { waitUntil: 'load' });
  await p.waitForSelector('html.con-escena, html.sin-escena', { state: 'attached', timeout: 30000 }).catch(() => ruido.push('la escena no terminó en 30 s'));
  await p.waitForTimeout(3600);
  for (const s of sc.length ? sc : ['0']) {
    if (s[0] === 'b') { await p.evaluate(() => scrollTo(0, 0)); await p.locator('.selector button').nth(+s[1]).click(); }
    else if (s[0] === 'h') { const [sel, n] = s.slice(1).split('#'); await p.locator(sel).nth(+n).hover({ force: true }); }
    else if (s[0] === 't') await p.evaluate((t) => {
      const arriba = (q) => document.querySelector(q).getBoundingClientRect().top + scrollY, S = arriba('.superficie'), V = arriba('.vuelta') - innerHeight * 0.25, N = arriba('.siguiente');
      scrollTo(0, t <= 1 ? S * t : t <= 2 ? S + (V - S) * (t - 1) : V + (N - V) * (t - 2));
    }, +s.slice(1));
    else await p.evaluate((y) => { const q = y.startsWith('.') ? document.querySelector(y).getBoundingClientRect().top + scrollY : +y * innerHeight; scrollTo(0, q); }, s);
    await p.waitForTimeout(s === '0' ? 200 : 2300);
    await p.screenshot({ path: `${salida}/${(ruta.replaceAll('/', '') || 'mapa')}-${ancho}-${s.replace(/[^\w]/g, '')}.png` });
  }
  const ancho2 = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(caso, ruido.length ? [...new Set(ruido)].join('\n   ') : 'consola limpia', ancho2 > 0 ? `DESBORDA ${ancho2}px` : '');
  await p.close();
};
// De a tres: más que eso compite por la GPU y falsea las esperas.
const cola = [...casos];
await Promise.all([0, 1, 2].map(async () => { while (cola.length) { const c = cola.shift(); await uno(c).catch((e) => console.log(c, 'FALLÓ', e.message.slice(0, 300))); } }));
await nav.close();
