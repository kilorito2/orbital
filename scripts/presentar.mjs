/**
 * Las imágenes con que se presenta el sitio, sacadas del sitio mismo. node scripts/presentar.mjs <url> <carpeta>
 * public/compartir/: lo que muestran las redes al pegar un enlace (1200 × 630). <carpeta>: miniaturas de 1600 × 1200 para galerías.
 */
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { mundos } from '../src/datos.mjs';
const [base, sal] = process.argv.slice(2); mkdirSync('public/compartir', { recursive: true }); mkdirSync(sal, { recursive: true });
const nav = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const LIMPIO = '.barra, .saltar, .panel, .selector, .bajar, #haz, #ficha, .altimetro { visibility: hidden !important; }';
const foto = async (ruta, archivo, width, height, llevar) => {
  const p = await nav.newPage({ viewport: { width, height } });
  await p.goto(base + ruta); await p.waitForSelector('html.con-escena', { state: 'attached' }); await p.waitForTimeout(3000);
  if (llevar) { await p.evaluate(llevar); await p.waitForTimeout(3500); }
  await p.addStyleTag({ content: LIMPIO }); await p.waitForTimeout(200);
  await sharp(await p.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(archivo); await p.close();
};
const en = (q, k = 0) => `(() => { const r = document.querySelector('${q}').getBoundingClientRect(); scrollTo(0, r.top + scrollY + (r.height - innerHeight) * ${k}); })()`;
const parada = (i) => en(`.indice li:nth-child(${i + 1})`);
// Los mundos salen de la portada, donde cada uno ya está compuesto con su nombre.
const todas = [
  () => foto('/', 'public/compartir/mapa.jpg', 1200, 630), () => foto('/gravedad/', 'public/compartir/gravedad.jpg', 1200, 630),
  ...mundos.map((m, i) => () => foto('/', `public/compartir/${m.id}.jpg`, 1200, 630, parada(i))),
  () => foto('/', `${sal}/1-orbita.jpg`, 1600, 1200, en('.metodo', 0.99)), () => foto('/', `${sal}/2-herrumbre.jpg`, 1600, 1200, parada(3)),
  () => foto('/', `${sal}/3-coloso.jpg`, 1600, 1200, parada(4)), () => foto('/marea/', `${sal}/4-marea-ola.jpg`, 1600, 1200, en('.momento', 0.5)),
];
for (let k = 0; k < todas.length; k += 4) await Promise.all(todas.slice(k, k + 4).map((f) => f()));
await nav.close(); console.log(`${todas.length} imágenes`);
