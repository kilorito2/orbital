/** Une capturas en una hoja: node pruebas/hoja.mjs salida.png columnas anchoCelda archivo... */
import sharp from 'sharp';
const [sal, col, w, ...f] = process.argv.slice(2), C = +col, W = +w;
const im = await Promise.all(f.map((x) => sharp(x).resize(W).toBuffer({ resolveWithObject: true })));
const filas = []; for (let i = 0; i < im.length; i += C) filas.push(Math.max(...im.slice(i, i + C).map((x) => x.info.height)));
await sharp({ create: { width: W * C, height: filas.reduce((a, b) => a + b, 0), channels: 3, background: '#f0f' } })
  .composite(im.map((x, i) => ({ input: x.data, left: (i % C) * W, top: filas.slice(0, Math.floor(i / C)).reduce((a, b) => a + b, 0) }))).png().toFile(sal);
