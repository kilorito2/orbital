/** El ritmo del viaje. node pruebas/ritmo.mjs <url> [mundo…]
    Rueda: cuántos segundos queda cada dato en pantalla bajando sin parar, para que no se pueda saltear ninguno.
    Giro: grados por segundo del mundo siguiente al presentarse, solo cuando ya se distingue (radio > 24 px). */
import { chromium } from 'playwright';
import { mundos } from '../src/datos.mjs';
const [base, ...pide] = process.argv.slice(2), TOPE = 75, MINIMO = 1.1;
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let mal = 0;
const uno = async (id) => {
  const p = await nav.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(`${base}/${id}/`); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(2500);
  // Rueda a fondo: 12 muescas por segundo, como alguien apurado.
  await p.mouse.move(640, 300);
  await p.evaluate(() => { const v = (window.vistos = {}); let t = performance.now(); (function f(a) { const dt = (a - t) / 1000; t = a; for (const e of document.querySelectorAll('.dato.vivo')) v[e.dataset.dato] = (v[e.dataset.dato] ?? 0) + Math.max(0, dt); window.pid = requestAnimationFrame(f); })(t); });
  const hasta = Date.now() + 45000; 
  while (Date.now() < hasta) { await p.mouse.wheel(0, 100); await p.waitForTimeout(80); const q = await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2); if (q) break; }
  const vistos = await p.evaluate(() => { cancelAnimationFrame(window.pid); return window.vistos; }), datos = await p.locator('.dato').count();
  const tiempos = Object.entries(vistos), corto = Math.min(...tiempos.map(([, s]) => s)), lee = tiempos.length === datos && corto >= MINIMO; if (!lee) mal++;
  console.log(lee ? '✓' : '✗', `${id}: ${tiempos.map(([d, s]) => `${d} ${s.toFixed(1)} s`).join(' · ')}`);
  const r = await p.evaluate(async () => {
    const u = document.querySelector('#universo').universo, sig = u.vuelo.sig, cuadro = () => new Promise((f) => requestAnimationFrame(f));
    const vuelta = (a) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    // Velocidad en ventanas de 80 ms: un cuadro suelto mide mal si la máquina está ocupada. Los saltos de un cuadro se cuentan aparte.
    let previo = null, antes = 0, fila = [], salto = 0;
    const leer = (ahora) => {
      const cara = u.longitudDeFrente(sig) * Math.PI / 180, d = previo === null ? 0 : vuelta(cara - previo) * 180 / Math.PI; previo = cara; const lapso = ahora - antes; antes = ahora;
      if (u.radioEnPantalla(sig) <= 24) { fila = []; return 0; }
      if (lapso > 0 && Math.abs(d) / (lapso / 1000) > 120) salto = Math.max(salto, Math.abs(d)); // un cuadro lento no es un salto: el mundo giró a su ritmo
      fila.push([ahora, d]);
      while (fila.length > 2 && ahora - fila[1][0] >= 80) fila.shift();
      const ms = ahora - fila[0][0]; return ms < 80 ? 0 : Math.abs(fila.slice(1).reduce((q, f) => q + f[1], 0)) / (ms / 1000);
    };
    const abajo = document.documentElement.scrollHeight - innerHeight, desde = abajo - innerHeight * 2.4;
    scrollTo(0, desde); for (let k = 0; k < 90; k++) await cuadro();
    // Ritmo de alguien que baja con ganas: una pantalla por segundo.
    let max = 0, total = 0, camara = 0, az = u.actual.az; const t1 = performance.now(); previo = null; fila = [];
    for (;;) { const a = await cuadro(), y = desde + ((a - t1) / 1000) * innerHeight; scrollTo(0, Math.min(abajo, y)); const v = leer(a); max = Math.max(max, v); total += v / 60; camara = Math.max(camara, Math.abs(vuelta(u.actual.az - az)) * 180 / Math.PI * 60); az = u.actual.az; if (y > abajo + innerHeight * 1.2) break; }
    // Y al entrar en él, hasta que se enciende el primer holograma.
    document.querySelector('.siguiente a').click(); let entra = 0; const t2 = performance.now(); previo = null; fila = [];
    while (performance.now() - t2 < 5000) entra = Math.max(entra, leer(await cuadro()));
    return { salto: +salto.toFixed(1), camara: Math.round(camara), max: Math.round(max), total: Math.round(total), entra: Math.round(entra), radio: Math.round(u.radioEnPantalla(sig)) };
  });
  const bien = r.max < TOPE && r.entra < TOPE && r.salto < 3.5; if (!bien) mal++;
  console.log(bien ? '✓' : '✗', `${id} → siguiente: hasta ${r.max}°/s al presentarse (${r.total}° en total), ${r.entra}°/s al entrar, ${r.salto ? `salto de ${r.salto}°` : 'sin saltos'}; la cámara, hasta ${r.camara}°/s`);
  await p.close();
};
const cola = pide.length ? pide : mundos.map((m) => m.id);
await Promise.all([0, 1].map(async () => { while (cola.length) await uno(cola.shift()); }));
await nav.close(); process.exit(mal ? 1 : 0);
