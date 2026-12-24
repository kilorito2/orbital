/**
 * El video de presentación, grabado del sitio andando y con su propio sonido. node scripts/video.mjs <url> <carpeta>
 * Necesita ffmpeg. Graba los planos de a uno para que ninguno le saque placa de video al otro.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [base, sal] = process.argv.slice(2), ANCHO = 1920, ALTO = 1080; mkdirSync(sal, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const plano = async (nombre, ruta, preparar, actuar) => {
  const p = await nav.newPage({ viewport: { width: ANCHO, height: ALTO } });
  // Lo que va al parlante va también a una grabadora.
  await p.addInitScript(() => {
    localStorage.setItem('orbital-sonido', '0'); const con = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode && !window.cinta) { window.cinta = this.context.createMediaStreamDestination(); con.call(this, window.cinta); } return con.call(this, d, ...r); };
    window.desliza = (y0, y1, ms) => new Promise((ok) => { const t0 = performance.now(); (function f() { const q = Math.min(1, (performance.now() - t0) / ms); scrollTo({ top: y0 + (y1 - y0) * q, behavior: 'instant' }); q < 1 ? requestAnimationFrame(f) : ok(); })(); });
    window.alto = (q, k = 0) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * k; };
  });
  await p.goto(base + ruta); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.locator('.sonido').click(); await p.waitForFunction(() => window.cinta);
  await p.waitForTimeout(1500); if (preparar) { await p.evaluate(preparar); await p.waitForTimeout(3500); }
  const cdp = await p.context().newCDPSession(p), cuadros = [];
  cdp.on('Page.screencastFrame', (f) => { cuadros.push([f.metadata.timestamp, f.data]); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
  const t0 = await p.evaluate(() => { const g = (window.g = new MediaRecorder(window.cinta.stream, { audioBitsPerSecond: 192000 })), d = []; g.ondataavailable = (e) => d.push(e.data); window.listo = new Promise((ok) => { g.onstop = async () => { const b = new Uint8Array(await new Blob(d).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); ok(btoa(s)); }; }); g.start(); return Date.now() / 1000; });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: ANCHO, maxHeight: ALTO });
  await actuar(p); await cdp.send('Page.stopScreencast');
  writeFileSync(`${sal}/${nombre}.webm`, Buffer.from(await p.evaluate(() => { window.g.stop(); return window.listo; }), 'base64')); await p.close();
  const dir = `${sal}/${nombre}`; mkdirSync(dir, { recursive: true }); let lista = '';
  cuadros.forEach(([t, d], i) => { writeFileSync(`${dir}/${i}.jpg`, Buffer.from(d, 'base64')); lista += `file '${nombre}/${i}.jpg'\nduration ${Math.max(0.001, (cuadros[i + 1]?.[0] ?? t + 0.02) - t).toFixed(5)}\n`; });
  writeFileSync(`${sal}/${nombre}.txt`, lista); const dura = cuadros.at(-1)[0] - cuadros[0][0];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${sal}/${nombre}.txt`, '-ss', String(Math.max(0, cuadros[0][0] - t0)), '-i', `${sal}/${nombre}.webm`, '-map', '0:v', '-map', '1:a', '-t', dura.toFixed(3), '-vf', `scale=${ANCHO}:${ALTO}:out_range=tv,fps=60,format=yuv420p`, '-af', `afade=in:d=0.25,afade=out:st=${(dura - 0.3).toFixed(2)}:d=0.3,apad`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', `${sal}/${nombre}.mp4`]);
  console.log(nombre, `${dura.toFixed(1)} s, ${(cuadros.length / dura).toFixed(0)} cuadros/s`); return `${nombre}.mp4`;
};
const planos = [
  await plano('1-portada', '/', null, async (p) => {
    await p.waitForTimeout(1600);
    await p.evaluate(async () => { await desliza(0, alto('.metodo', 0.02), 1300); await desliza(alto('.metodo', 0.02), alto('.metodo', 1), 8200); });
    for (let n = 1; n <= 6; n++) { await p.evaluate((n) => desliza(scrollY, alto(`.indice li:nth-child(${n})`), 420), n); await p.waitForTimeout(n === 6 ? 1500 : 1150); }
  }),
  await plano('2-caida', '/', null, async (p) => { await p.waitForTimeout(500); await p.locator('.astro b').nth(2).click({ force: true }); await p.waitForTimeout(3400); }),
  await plano('3-ola', '/marea/', "scrollTo(0, alto('.momento', 0.3))", (p) => p.evaluate(() => desliza(alto('.momento', 0.3), alto('.momento', 0.68), 6500))),
  await plano('4-sondas', '/gravedad/', null, async (p) => { await p.locator('#enjambre').click(); await p.waitForTimeout(5200); }),
];
await nav.close();
writeFileSync(`${sal}/planos.txt`, planos.map((f) => `file '${f}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${sal}/planos.txt`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', `${sal}/orbital.mp4`]);
