/**
 * Genera public/mundos/*.avif a partir de scripts/superficies.mjs.
 * Usa OpenGL en lugar de Direct3D (compila en segundos) y dibuja por baldosas para no colgar la GPU.
 *   node scripts/hornear.mjs [id…]            superficie completa
 *   node scripts/hornear.mjs --franja [id…]   cinturón del sobrevuelo: 360° con más detalle y relieve menudo
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fragHorno } from './superficies.mjs';

const franja = process.argv.includes('--franja');
const ids = process.argv.slice(2).filter((a) => a !== '--franja');
const W = franja ? 8192 : 4096, H = 2048, B = 512;
const paso = franja ? (2 * Math.PI) / W : Math.PI / H;
mkdirSync('public/mundos', { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: [`--use-angle=${process.env.ANGLE ?? 'gl'}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage();
for (const id of ids.length ? ids : ['brasa', 'salina', 'marea', 'herrumbre', 'coloso', 'escarcha']) {
  const t0 = Date.now();
  const info = await p.evaluate(({ frag, W, H, B, paso }) => {
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const g = c.getContext('webgl2', { antialias: false });
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, `#version 300 es
      uniform vec4 uCaja; out vec2 vUv; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vUv=uCaja.xy+q*uCaja.zw; gl_Position=vec4(q*2.-1.,0.,1.); }`));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr); g.uniform1f(g.getUniformLocation(pr, 'uPaso'), paso);
    const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
    for (const k of [0, 1]) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, B, B); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + k, g.TEXTURE_2D, t, 0); }
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.viewport(0, 0, B, B);
    const caja = g.getUniformLocation(pr, 'uCaja');
    window.baldosa = (x, y) => {
      g.uniform4f(caja, x / W, y / H, B / W, B / H); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      return [0, 1].map((k) => { g.readBuffer(g.COLOR_ATTACHMENT0 + k); const d = new Uint8Array(B * B * 4); g.readPixels(0, 0, B, B, g.RGBA, g.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s); });
    };
    const e = g.getExtension('WEBGL_debug_renderer_info');
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
  }, { frag: fragHorno(id, franja), W, H, B, paso });
  const t1 = Date.now();
  const color = Buffer.alloc(W * H * 3), normal = Buffer.alloc(W * H * 3), aux = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y += B) for (let x = 0; x < W; x += B) {
    const [a, b] = (await p.evaluate(([x, y]) => window.baldosa(x, y), [x, y])).map((s) => Buffer.from(s, 'base64'));
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const o = (j * B + i) * 4, d = ((H - 1 - (y + j)) * W + x + i) * 3; // la GPU lee de abajo arriba
      color[d] = a[o]; color[d + 1] = a[o + 1]; color[d + 2] = a[o + 2]; aux[d] = a[o + 3];
      normal[d] = b[o]; normal[d + 1] = b[o + 1]; normal[d + 2] = b[o + 2]; aux[d + 1] = b[o + 3];
    }
  }
  const t2 = Date.now();
  const raw = { raw: { width: W, height: H, channels: 3 } };
  const sale = (buf, k, w, quality) => sharp(buf, raw).resize(w, (w * H) / W).avif({ quality, effort: 3, chromaSubsampling: '4:4:4' }).toFile(`public/mundos/${id}-${k}-${w}.avif`);
  // Las texturas grandes van en piezas de 2048: así se suben a la GPU de a poco, sin cortar el viaje.
  const pieza = (buf, k, n, quality) => sharp(buf, raw).extract({ left: n * 2048, top: 0, width: 2048, height: H }).avif({ quality, effort: 3, chromaSubsampling: '4:4:4' }).toFile(`public/mundos/${id}-${k}-${W}-${n}.avif`);
  const r = await Promise.all(franja
    ? [...[0, 1, 2, 3].flatMap((n) => [pieza(color, 'franja-color', n, 64), pieza(normal, 'franja-normal', n, 60)]), sale(color, 'franja-color', 6144, 66), sale(normal, 'franja-normal', 4096, 74), sale(aux, 'franja-aux', 2048, 45), sale(color, 'franja-color', 4096, 60), sale(normal, 'franja-normal', 2048, 72)]
    : [...[0, 1].flatMap((n) => [pieza(color, 'color', n, 66), pieza(normal, 'normal', n, 64)]), sale(aux, 'aux', 2048, 50), sale(color, 'color', 2048, 64), sale(normal, 'normal', 2048, 60), sale(color, 'color', 512, 60), sale(normal, 'normal', 512, 60), sale(aux, 'aux', 512, 50)]);
  console.log(id, `compila ${t1 - t0} ms, dibuja ${t2 - t1} ms, codifica ${Date.now() - t2} ms ·`, r.map((x) => Math.round(x.size / 1024) + 'K').join(' '), '·', info.slice(0, 60));
}
await nav.close();
