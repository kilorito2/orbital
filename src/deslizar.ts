import { amortiguar, limitar } from './movimiento';

/** Pantallas por segundo: por más que se gire la rueda, el viaje no va más rápido que esto. */
const TOPE = 0.95;
/** Cuánto camino se puede pedir por adelantado, en pantallas: al soltar la rueda el mundo frena, no sigue de largo. */
const ADELANTO = 0.8;
/** Con una tecla apretada se pide menos: al soltarla se detiene enseguida. */
const ADELANTO_TECLA = 0.32;
const TECLAS: Record<string, number> = { ArrowDown: 90, ArrowUp: -90 };

/**
 * La rueda y las flechas empujan con peso: arrancan de a poco, tienen velocidad máxima y frenan solas.
 * El dedo, la barra de desplazamiento y las teclas de salto (Inicio, Fin, espacio) siguen siendo los del navegador.
 * `freno` da el scroll que todavía no se puede pasar bajando.
 */
export function deslizar(freno: () => number): () => void {
  let y = 0, meta = 0, vel = 0, puesto = 0, borde = Infinity, raf = 0, previo = 0;
  const parar = () => { cancelAnimationFrame(raf); raf = 0; vel = 0; };
  const cuadro = (t: number) => {
    // Si la página se movió por otro lado (teclado, barra, un enlace), manda eso.
    if (Math.abs(scrollY - puesto) > 3) return parar();
    const dt = Math.min(0.05, Math.max(0.001, (t - previo) / 1000)), tope = TOPE * innerHeight;
    previo = t;
    vel = amortiguar(vel, limitar((meta - y) * 3.4, -tope, tope), 9, dt);
    y += vel * dt;
    if (y > borde) { y = borde; vel = Math.min(0, vel); } // el envión no cruza el freno
    if (Math.abs(meta - y) < 0.6 && Math.abs(vel) < 8) { scrollTo(0, meta); return parar(); }
    scrollTo(0, y);
    puesto = scrollY;
    raf = requestAnimationFrame(cuadro);
  };
  const empujar = (d: number, adelanto: number) => {
    if (!raf) { y = meta = puesto = scrollY; previo = performance.now(); raf = requestAnimationFrame(cuadro); }
    if (d * (meta - y) < 0) meta = y; // al cambiar de sentido responde enseguida
    const lejos = adelanto * innerHeight, tope = freno(), fin = document.documentElement.scrollHeight - innerHeight;
    borde = y <= tope + 2 ? tope : Infinity;
    meta = limitar(limitar(meta + d, y - lejos, y + lejos), 0, Math.min(fin, borde));
  };
  const rueda = (e: WheelEvent) => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // zoom y gestos de costado
    e.preventDefault();
    empujar(e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1) * 0.85, ADELANTO);
  };
  const tecla = (e: KeyboardEvent) => {
    const d = TECLAS[e.key];
    if (!d || e.defaultPrevented || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
    if ((e.target as Element).closest?.('input, select, textarea')) return; // ahí las flechas cambian el valor
    e.preventDefault(); empujar(d, ADELANTO_TECLA);
  };
  addEventListener('wheel', rueda, { passive: false }); addEventListener('keydown', tecla);
  return () => { parar(); removeEventListener('wheel', rueda); removeEventListener('keydown', tecla); };
}
