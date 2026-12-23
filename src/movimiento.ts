/** Curvas y tiempos: dos curvas para todo el sitio. */
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);

/** Aparecer: rápido al salir, larguísimo al frenar. */
export const LLEGAR = CustomEase.create('llegar', '0.16,0.84,0.24,1');
/** Caer: duda, se precipita y frena en la órbita. */
export const CAER = CustomEase.create('caer', '0.65,0.05,0,1');
export const T = { interfaz: 0.3, holo: 0.7, caida: 1.9 } as const;

const reducida = matchMedia('(prefers-reduced-motion: reduce)');
const fina = matchMedia('(hover: hover) and (pointer: fine)');
export const quieto = () => reducida.matches;
export const conRaton = () => fina.matches;
export const alCambiarQuieto = (f: () => void) => reducida.addEventListener('change', f);

export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
/** Suavizado que no depende de los FPS. */
export const amortiguar = (a: number, b: number, l: number, dt: number) => b + (a - b) * Math.exp(-l * dt);
export { gsap };

export interface Etiqueta { x: number; y: number; w: number; dy: number }
/** Si dos nombres se pisan, el de abajo baja un renglón (con suavidad, porque los mundos se mueven). */
export function separar(cajas: Etiqueta[], renglon: number, dt: number) {
  const orden = [...cajas].sort((a, b) => a.y - b.y);
  orden.forEach((c, k) => {
    let dy = 0;
    for (const o of orden.slice(0, k)) if (Math.abs(o.x - c.x) < (o.w + c.w) / 2 + 6 && c.y + dy - (o.y + o.dy) < renglon) dy = o.y + o.dy + renglon - c.y;
    c.dy = dt ? amortiguar(c.dy, dy, 8, dt) : dy;
  });
}
