/** Dónde se va el hilo principal al cargar en un móvil lento (CPU ×4). node pruebas/perfil.mjs <url> */
import { chromium } from 'playwright';
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
const c = await p.context().newCDPSession(p);
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 });
await p.addInitScript(() => { window.__l = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => __l.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); });
await c.send('Profiler.start'); await p.goto(process.argv[2]); await p.waitForTimeout(8000);
const { profile: f } = await c.send('Profiler.stop'); const L = await p.evaluate(() => __l);
console.log('tareas largas [inicio, ms]:', JSON.stringify(L), '→ bloqueo', L.reduce((s, [, d]) => s + Math.max(0, d - 50), 0), 'ms');
const N = new Map(f.nodes.map((n) => [n.id, n])), self = new Map(), padre = new Map(); f.nodes.forEach((n) => (n.children || []).forEach((h) => padre.set(h, n.id)));
f.samples.forEach((id, k) => self.set(id, (self.get(id) || 0) + f.timeDeltas[k] / 1000));
const tot = new Map(), own = new Map(), nom = (n) => `${n.callFrame.functionName || '(anónima)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
for (const [id, ms] of self) { const v = new Set(); own.set(nom(N.get(id)), (own.get(nom(N.get(id))) || 0) + ms); for (let q = id; q; q = padre.get(q)) { const k = nom(N.get(q)); if (!v.has(k)) { v.add(k); tot.set(k, (tot.get(k) || 0) + ms); } } }
const top = (m, n) => [...m].filter(([k]) => !/^\((root|idle|program)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(String(Math.round(v)).padStart(6), k));
console.log('— propio'); top(own, 16); console.log('— total'); top(tot, 26);
await nav.close();
