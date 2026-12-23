/** Recorrido real sobre el build. node pruebas/recorrido.mjs <salida> <url> [grupo…] */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [sal, base, ...pide] = process.argv.slice(2); mkdirSync(sal, { recursive: true });
const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const nav = await chromium.launch({ channel: 'chrome', headless: true, args });
let mal = 0; const ok = (n, c, d = '') => { console.log(c ? '✓' : '✗', n, d); if (!c) mal++; };
const abrir = async (ruta, o = {}, listo = true) => {
  const cx = await nav.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await cx.newPage(); p.ruido = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && p.ruido.push(m.text().slice(0, 300))); p.on('pageerror', (e) => p.ruido.push('EXC ' + e.stack.slice(0, 400)));
  if (o.sinGL) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await p.goto(base + ruta); if (listo) await p.waitForSelector('html.con-escena, html.sin-escena', { state: 'attached', timeout: 20000 }); return p;
};
const grupos = {
  async caida() {
    const p = await abrir('/'); await p.waitForTimeout(1500);
    await p.locator('.astro b').nth(2).hover({ force: true }); await p.waitForTimeout(900); await p.screenshot({ path: `${sal}/caida-0.png` });
    await p.locator('.astro b').nth(2).click({ force: true });
    for (const k of [1, 2, 3, 4]) { await p.waitForTimeout(330); await p.screenshot({ path: `${sal}/caida-${k}.png` }); }
    await p.waitForTimeout(2600); await p.screenshot({ path: `${sal}/caida-5.png` });
    ok('clic en Marea lleva a /marea/', p.url().endsWith('/marea/') && (await p.title()).startsWith('Marea'));
    ok('el foco pasa al contenido', await p.evaluate(() => document.activeElement.id === 'contenido'));
    ok('el holograma se enciende solo', await p.locator('.panel.encendido').count() === 1);
    await p.locator('.riel a').nth(4).click(); await p.waitForTimeout(700); await p.screenshot({ path: `${sal}/caida-6.png` }); await p.waitForTimeout(3000); await p.screenshot({ path: `${sal}/caida-7.png` });
    ok('de Marea a Coloso por el riel', p.url().endsWith('/coloso/'));
    await p.goBack(); await p.waitForTimeout(2600); ok('atrás vuelve a Marea', (await p.locator('h1').innerText()) === 'Marea' && await p.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(10, 69, 73)');
    await p.goBack(); await p.waitForTimeout(2600); ok('atrás vuelve al mapa', new URL(p.url()).pathname === '/' && await p.locator('.astro').count() === 6); await p.screenshot({ path: `${sal}/caida-8.png` });
    // Impaciencia: tres navegaciones seguidas sin esperar
    await p.evaluate(() => { for (const id of ['brasa', 'salina', 'escarcha']) document.querySelector(`.astro[href="/${id}/"]`)?.click(); }); await p.waitForTimeout(3200);
    ok('clics seguidos: gana el último', p.url().endsWith('/escarcha/') && (await p.locator('h1').innerText()) === 'Escarcha', p.url());
    ok('caída: consola limpia', !p.ruido.length, p.ruido.join(' | '));
  },
  async sonda() {
    const p = await abrir('/gravedad/'); await p.waitForTimeout(3200); await p.screenshot({ path: `${sal}/sonda-0.png` });
    await p.locator('#lanzador button[type=submit]').click(); await p.waitForTimeout(2500); await p.screenshot({ path: `${sal}/sonda-1.png` });
    const t = await p.waitForFunction(() => /Llegaste|se quedó|dejó/.test(document.querySelector('#parte').textContent), null, { timeout: 16000 }).then(() => p.locator('#parte').innerText()).catch(() => 'sin final en 16 s');
    ok('la primera sonda sugerida llega a un mundo', t.startsWith('Llegaste'), t); await p.screenshot({ path: `${sal}/sonda-2.png` });
    await p.locator('#enjambre').click(); await p.waitForTimeout(11000); await p.screenshot({ path: `${sal}/sonda-3.png` });
    ok('el enjambre informa', /sigue[n]? cayendo|en abanico/.test(await p.locator('#parte').innerText()), await p.locator('#parte').innerText());
    await p.locator('#rumbo').focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400);
    // Arrastre desde la sonda naranja
    const q = await p.evaluate(() => { const c = document.querySelector('#trazos'), g = c.getContext('2d').getImageData(0, 0, c.width, c.height), k = c.width / c.clientWidth; let n = 0, x = 0, y = 0; for (let j = 0; j < g.height; j++) for (let i = 0; i < g.width; i++) { const o = (j * g.width + i) * 4; if (g.data[o] === 255 && g.data[o + 1] === 122 && g.data[o + 3] === 255) { let lleno = true; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) { const r = ((j + b) * g.width + i + a) * 4; if (g.data[r + 3] < 250 || g.data[r + 1] !== 122) lleno = false; } if (lleno) { n++; x += i; y += j; } } } return { x: x / n / k, y: y / n / k, n }; });
    await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(q.x + 60, q.y + 40, { steps: 6 }); await p.waitForTimeout(250); await p.screenshot({ path: `${sal}/sonda-4.png` });
    ok('al tirar de la sonda se marca que apuntas', await p.locator('.mesa.apuntando').count() === 1, JSON.stringify(q)); await p.mouse.up(); await p.waitForTimeout(700);
    ok('al soltarla vuela', /caída libre|Llegaste|se quedó/.test(await p.locator('#parte').innerText()));
    ok('sonda: consola limpia', !p.ruido.length, p.ruido.join(' | '));
  },
  async extremos() {
    const a = await abrir('/coloso/', { javaScriptEnabled: false }, false); await a.waitForTimeout(500); await a.screenshot({ path: `${sal}/sin-js.png`, fullPage: true });
    ok('sin JS: están el nombre, los 3 hologramas y los datos', await a.locator('h1').isVisible() && await a.locator('.panel').nth(2).isVisible() && await a.evaluate(() => getComputedStyle(document.querySelector('.panel')).getPropertyValue('--alto')) === '100%' && await a.locator('.cifras dd').first().isVisible());
    const m = await abrir('/', { javaScriptEnabled: false }, false); await m.waitForTimeout(400); await m.screenshot({ path: `${sal}/sin-js-mapa.png` }); ok('sin JS: el mapa es una lista de enlaces', await m.locator('.astro b').first().isVisible());
    const g = await abrir('/marea/', { sinGL: true }); await g.waitForTimeout(600); await g.screenshot({ path: `${sal}/sin-webgl.png` }); ok('sin WebGL: se lee y no revienta', await g.locator('.panel.encendido').isVisible() && !g.ruido.some((x) => x.startsWith('EXC')), g.ruido.join(' | ').slice(0, 200));
    const g2 = await abrir('/gravedad/', { sinGL: true }); ok('sin WebGL: la simulación lo explica', /necesita WebGL/.test(await g2.locator('#parte').innerText()));
    const r = await abrir('/', { reducedMotion: 'reduce' }); await r.waitForTimeout(900); await r.screenshot({ path: `${sal}/quieto-mapa.png` }); ok('movimiento reducido: ORBITAL ocupa todo el ancho', await r.evaluate(() => { const l = document.querySelectorAll('.gigante span'); return (l[6].getBoundingClientRect().right - l[0].getBoundingClientRect().left) / innerWidth; }) > 0.9); await r.locator('.astro b').nth(0).click({ force: true }); await r.waitForTimeout(700); await r.screenshot({ path: `${sal}/quieto-mundo.png` });
    ok('movimiento reducido: corte directo a Brasa', (await r.locator('h1').innerText()) === 'Brasa' && await r.locator('.panel.encendido').count() === 1);
  },
  async vuelo() {
    const p = await abrir('/marea/'); await p.waitForTimeout(3200);
    const ir = async (t, espera = 1500) => { await p.evaluate((t) => { const a = (q) => document.querySelector(q).getBoundingClientRect().top + scrollY, S = a('.superficie'), V = a('.vuelta') - innerHeight * 0.25, N = a('.siguiente'); scrollTo(0, t <= 1 ? S * t : t <= 2 ? S + (V - S) * (t - 1) : V + (N - V) * (t - 2)); }, t); await p.waitForFunction((t) => Math.abs(document.querySelector('#universo').universo.vuelo.t - t) < 0.004, t, { timeout: 8000 }); await p.waitForTimeout(espera); };
    const vivos = () => p.evaluate(() => [...document.querySelectorAll('.dato.vivo')].map((e) => e.dataset.dato).join());
    const visto = [];
    for (const t of [0.2, 0.5, 0.8, 1.1, 2.2, 2.45, 2.68, 2.8]) { await ir(t); visto.push(await vivos() || (await p.locator('.suelo.vivo').count() ? 'foto' : '-')); }
    ok('vuelo: cada tramo enciende un dato y solo uno', visto.join(' ') === 'g radio temp foto dia escape anio ua', visto.join(' '));
    ok('vuelo: el siguiente no se ve hasta que este se achicó', await p.evaluate(() => getComputedStyle(document.querySelector('.siguiente a')).opacity) === '0');
    await ir(3, 2000); ok('vuelo: al final aparece el siguiente con su cielo', await p.evaluate(() => getComputedStyle(document.querySelector('.siguiente a')).opacity === '1' && getComputedStyle(document.body).backgroundColor === getComputedStyle(document.querySelector('.siguiente')).backgroundColor || document.querySelector('.siguiente').classList.contains('a-la-vista')));
    await ir(0, 2500); ok('vuelo: al volver arriba todo queda como al llegar', await vivos() === '' && await p.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(10, 69, 73)' && await p.locator('.panel.encendido').isVisible());
    const f = await p.evaluate(() => { const r = document.querySelector('.suelo').getBoundingClientRect(); return r.width / innerWidth; }); ok('vuelo: la foto es una lámina, no llena la pantalla', f < 0.6, f.toFixed(2));
    await ir(3, 1500); await p.locator('.siguiente a').click(); await p.waitForTimeout(2800); ok('vuelo: el enlace sigue a Herrumbre y arranca arriba', p.url().endsWith('/herrumbre/') && await p.evaluate(() => scrollY) === 0);
    await p.goBack(); await p.waitForTimeout(2500); ok('vuelo: atrás devuelve al final de Marea', p.url().endsWith('/marea/') && await p.evaluate(() => scrollY) > 5000, String(await p.evaluate(() => scrollY)));
    ok('vuelo: consola limpia', !p.ruido.length, p.ruido.join(' | '));
  },
  async teclado() {
    const p = await abrir('/marea/'); await p.waitForTimeout(2600); const orden = [], fuera = [];
    for (let k = 0; k < 22; k++) { await p.keyboard.press('Tab'); await p.waitForTimeout(60); const e = await p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), s = getComputedStyle(a); return { n: (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 24), v: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, o: s.outlineStyle, body: a === document.body }; }); if (e.body) break; orden.push(e.n); if (!e.v || e.o === 'none') fuera.push(e.n); }
    ok('teclado en un mundo: todo visible y con foco', !fuera.length, `${orden.join(' › ')} ${fuera.length ? '· MAL: ' + fuera : ''}`);
    const m = await abrir('/'); await m.waitForTimeout(1500); for (let k = 0; k < 6; k++) await m.keyboard.press('Tab'); await m.waitForTimeout(900); await m.screenshot({ path: `${sal}/teclado-mapa.png` });
    ok('teclado en el mapa: enfoca un mundo y proyecta su ficha', await m.evaluate(() => document.activeElement.classList.contains('astro')) && await m.locator('#ficha.encendido').count() === 1);
    await m.keyboard.press('Enter'); await m.waitForTimeout(2800); ok('Enter cae en el mundo', new URL(m.url()).pathname !== '/', m.url());
  },
};
await Promise.all((pide.length ? pide : Object.keys(grupos)).map((g) => grupos[g]().catch((e) => ok(g, false, e.message.slice(0, 400)))));
await nav.close(); process.exit(mal ? 1 : 0);
