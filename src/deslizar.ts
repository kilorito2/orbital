import { amortiguar, limitar } from './movimiento';

/** Pantallas por segundo: por más que se gire la rueda, el viaje no va más rápido que esto. */
const TOPE = 0.95;
/** Cuánto camino se puede pedir por adelantado, en pantallas: al soltar la rueda el mundo frena, no sigue de largo. */
const ADELANTO = 0.8;

/**
 * La rueda empuja con peso: arranca de a poco, tiene velocidad máxima y frena sola.
 * Solo cambia la rueda; el dedo, el teclado y la barra de desplazamiento siguen siendo los del navegador.
 */
export function deslizar(): () => void {
  let y = 0, meta = 0, vel = 0, puesto = 0, raf = 0, previo = 0;
  const parar = () => { cancelAnimationFrame(raf); raf = 0; vel = 0; };
  const cuadro = (t: number) => {
    // Si la página se movió por otro lado (teclado, barra, un enlace), manda eso.
    if (Math.abs(scrollY - puesto) > 3) return parar();
    const dt = Math.min(0.05, Math.max(0.001, (t - previo) / 1000)), tope = TOPE * innerHeight;
    previo = t;
    vel = amortiguar(vel, limitar((meta - y) * 3.4, -tope, tope), 9, dt);
    y += vel * dt;
    if (Math.abs(meta - y) < 0.6 && Math.abs(vel) < 8) { scrollTo(0, meta); return parar(); }
    scrollTo(0, y);
    puesto = scrollY;
    raf = requestAnimationFrame(cuadro);
  };
  const rueda = (e: WheelEvent) => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // zoom y gestos de costado
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1) * 0.85;
    if (!raf) { y = meta = puesto = scrollY; previo = performance.now(); raf = requestAnimationFrame(cuadro); }
    if (d * (meta - y) < 0) meta = y; // al cambiar de sentido responde enseguida
    const lejos = ADELANTO * innerHeight;
    meta = limitar(limitar(meta + d, y - lejos, y + lejos), 0, document.documentElement.scrollHeight - innerHeight);
  };
  addEventListener('wheel', rueda, { passive: false });
  return () => { parar(); removeEventListener('wheel', rueda); };
}
