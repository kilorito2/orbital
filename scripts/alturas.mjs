/**
 * Hornea el mapa de alturas de cada mundo (public/mundos/<id>-altura-*.avif) y anota su escala en src/escena/relieve.ts.
 *   node scripts/alturas.mjs
 * La malla, las sombras del relieve y las normales usan la misma escala: 0,085 radios por unidad de altura.
 */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fragAltura } from './superficies.mjs';

const W = 4096, H = 2048, B = 512, ids = ['brasa', 'salina', 'marea', 'herrumbre', 'coloso', 'escarcha'];
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const escala = {};
const uno = async (id) => {
  const p = await nav.newPage(), t0 = Date.now();
  await p.evaluate(({ frag, W, H, B }) => {
    const g = Object.assign(document.createElement('canvas'), { width: B, height: B }).getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, `#version 300 es
      uniform vec4 uCaja; out vec2 vUv; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vUv=uCaja.xy+q*uCaja.zw; gl_Position=vec4(q*2.-1.,0.,1.); }`));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(pr); g.useProgram(pr); g.viewport(0, 0, B, B);
    window.baldosa = (x, y) => {
      g.uniform4f(g.getUniformLocation(pr, 'uCaja'), x / W, y / H, B / W, B / H); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      const d = new Uint8Array(B * B * 4); g.readPixels(0, 0, B, B, g.RGBA, g.UNSIGNED_BYTE, d);
      let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s);
    };
  }, { frag: fragAltura(id), W, H, B });
  const h = new Float32Array(W * H);
  for (let y = 0; y < H; y += B) for (let x = 0; x < W; x += B) {
    const a = Buffer.from(await p.evaluate(([x, y]) => window.baldosa(x, y), [x, y]), 'base64');
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const o = (j * B + i) * 4; h[(H - 1 - y - j) * W + x + i] = ((a[o] * 256 + a[o + 1]) / 65535) * 4 - 2; }
  }
  await p.close();
  // Se recorta el 0,02 % de los extremos para no gastar los 256 niveles en picos sueltos.
  const orden = Float32Array.from({ length: 200000 }, (_, k) => h[(k * 41.7) | 0]).sort(), en = (q) => orden[Math.floor(q * (orden.length - 1))];
  const min = en(0.0002), max = en(0.9998), nivel = en(0.5), rango = Math.max(0.001, max - min);
  const gris = Buffer.alloc(W * H); for (let k = 0; k < gris.length; k++) gris[k] = Math.max(0, Math.min(255, Math.round(((h[k] - min) / rango) * 255)));
  const r = await Promise.all([[4096, 82], [2048, 78]].map(([w, quality]) => sharp(gris, { raw: { width: W, height: H, channels: 1 } }).resize(w, w / 2).avif({ quality, effort: 3 }).toFile(`public/mundos/${id}-altura-${w}.avif`)));
  escala[id] = [+(min - nivel).toFixed(4), +rango.toFixed(4)];
  console.log(id, `${Date.now() - t0} ms`, escala[id], r.map((x) => Math.round(x.size / 1024) + 'K').join(' '));
};
const cola = [...ids]; // de a dos: comparten la GPU
await Promise.all([0, 1].map(async () => { while (cola.length) await uno(cola.shift()); }));
await nav.close();
writeFileSync('src/escena/relieve.ts', `/** Generado por scripts/alturas.mjs. Altura mínima respecto del nivel medio y rango total, en unidades de altura. */
export const RELIEVE: Record<string, [number, number]> = ${JSON.stringify(Object.fromEntries(ids.map((k) => [k, escala[k]])))};
/** Radios por unidad de altura: la misma escala con la que se hornearon las normales. */
export const ALZA = 0.085;
`);
