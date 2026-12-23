/** Contraste AA de cada pareja de colores que se usa de verdad. */
import { mundos } from '../src/datos.mjs';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (c) => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, mez = (a, b, t) => a.map((x, i) => x * t + b[i] * (1 - t));
const C = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let mal = 0; const v = (n, a, b, min = 4.5) => { const c = C(a, b); if (c < min) mal++; console.log(c >= min ? '✓' : '✗', c.toFixed(1), n); };
const P = rgb('#0c2443');
v('papel / prusia', rgb('#e9f0ee'), P); v('nota / prusia', rgb('#b9d0e2'), P); v('botón señal', rgb('#2a0d03'), rgb('#ff7a4d')); v('señal / prusia', rgb('#ff7a4d'), P, 3); v('foco áncora / prusia', rgb('#ffe2a3'), P, 3);
for (const m of mundos) { const f = rgb(m.color.cielo), t = rgb(m.color.tinta), h = rgb(m.color.holo); v(`${m.nombre}: tinta / cielo`, t, f); v(`${m.nombre}: holograma / su panel`, h, mez(h, f, 0.22)); v(`${m.nombre}: botón encendido`, f, h); v(`${m.nombre}: color en ficha y lista`, rgb(m.color.punto), mez(rgb(m.color.punto), P, 0.17)); }
// Las láminas del vuelo pasan por encima del terreno: se mide con lo peor que puede quedar detrás.
for (const m of mundos) for (const [n, b] of [['negro', [0, 0, 0]], ['blanco', [1, 1, 1]]]) { const f = rgb(m.color.cielo), h = rgb(m.color.holo); v(`${m.nombre}: dato del vuelo sobre ${n}`, h, mez(h, mez(f, b, 0.91), 0.11)); v(`${m.nombre}: lámina sobre ${n}`, rgb(m.color.tinta), mez(f, b, 0.88)); }
process.exit(mal ? 1 : 0);
