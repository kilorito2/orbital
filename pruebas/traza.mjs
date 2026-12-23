/** El recorrido de la cámara, sin navegador: crece, gira más de una vuelta, se achica y recién entonces cambia de mundo. node pruebas/traza.mjs */
import { mundos } from '../src/datos.mjs';
import { CIELOS, DATOS, trazar } from '../src/escena/vuelo.ts';
let mal = 0; const ok = (n, c, d = '') => { if (!c) mal++; console.log(c ? '✓' : '✗', n, d); };
for (const alto of [false, true]) for (const m of mundos) {
  const r = m.carta.r, a = m.id === 'coloso' ? 1.5 : 1, llegada = { dist: r * (alto ? 7.6 : 4.5) * a, inc: 82, ox: 0.17, oy: 0.02 };
  const s = { r, alto, anillo: m.id === 'coloso', llegada, lejos: Math.max(15, m.carta.a * 2.5) * (alto ? 1.7 : 1), siguiente: { dist: 4, ox: 0.24, oy: 0 } };
  const q = Array.from({ length: 3001 }, (_, k) => trazar(k / 1000, s)), d = q.map((c) => Math.exp(c.d) / r), nom = `${m.nombre} ${alto ? 'vertical' : 'apaisado'}:`;
  const cerca = d.indexOf(Math.min(...d.slice(0, 2600)));
  ok(`${nom} crece sin retroceder`, d.slice(0, cerca).every((x, k) => d[k + 1] <= x + 1e-9), `${d[0].toFixed(1)} → ${d[cerca].toFixed(2)} radios`);
  ok(`${nom} después solo se achica`, d.slice(cerca, 2870).every((x, k) => d[cerca + k + 1] >= x - 1e-9));
  ok(`${nom} gira siempre para el mismo lado, más de una vuelta`, q.every((c, k) => !k || c.giro <= q[k - 1].giro + 1e-9) && q[2600].giro < -360, `${Math.round(-q[2600].giro)}°`);
  ok(`${nom} el otro no aparece hasta que este es un punto`, q.slice(0, 2870).every((c) => c.foco === 0) && d[2870] > 18);
  ok(`${nom} sin saltos`, q.every((c, k) => !k || (Math.abs(c.d - q[k - 1].d) < 0.06 && Math.abs(c.giro - q[k - 1].giro) < 0.6 && Math.abs(c.ox - q[k - 1].ox) < 0.01)));
}
const l = Object.values(DATOS).sort((a, b) => a.de - b.de); ok('los datos no se pisan', l.every((x, k) => !k || x.de >= l[k - 1].a - 0.001)); ok('el cielo cambia después del último dato', CIELOS.siguiente > Math.max(...l.map((x) => x.a)));
process.exit(mal ? 1 : 0);
