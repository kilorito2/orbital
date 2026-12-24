import { GM, mundos } from '../datos.mjs';
import { posicion, type Punto } from './kepler';

/** La física de las sondas: la usan la simulación y el final de la portada. */
export const PASO = 0.02;
const R_SOL = 0.55, BORDE = 26;
export interface Sonda { x: number; z: number; vx: number; vz: number; viva: boolean }

/**
 * Aceleración sobre una sonda: Áncora más los seis mundos en su posición de ese instante.
 * La sonda no tiene masa suficiente para mover a nadie, así que es una partícula de prueba.
 */
export const cuerpos: Punto[] = mundos.map(() => ({ x: 0, z: 0 }));
let ax = 0, az = 0;
function acelerar(x: number, z: number) {
  const r2 = x * x + z * z + 0.01, k = GM / (r2 * Math.sqrt(r2));
  ax = -x * k; az = -z * k;
  for (let i = 0; i < 6; i++) {
    const c = cuerpos[i]!, dx = c.x - x, dz = c.z - z, d2 = dx * dx + dz * dz + 0.004, q = mundos[i]!.carta.gm / (d2 * Math.sqrt(d2));
    ax += dx * q; az += dz * q;
  }
}
export const mover = (t: number) => { for (let i = 0; i < 6; i++) posicion(i, t, cuerpos[i]!); };
/** Verlet de velocidad: conserva la energía, así las órbitas no se inflan solas. */
export function avanzar(s: Sonda, dt: number) {
  acelerar(s.x, s.z);
  const hx = s.vx + ax * dt * 0.5, hz = s.vz + az * dt * 0.5;
  s.x += hx * dt; s.z += hz * dt;
  acelerar(s.x, s.z);
  s.vx = hx + ax * dt * 0.5; s.vz = hz + az * dt * 0.5;
}
/** -1 sigue, 0–5 tocó un mundo, 6 cayó en Áncora, 7 se fue. */
export function choque(s: Sonda): number {
  const r = Math.hypot(s.x, s.z);
  if (r < R_SOL) return 6;
  if (r > BORDE) return 7;
  for (let i = 0; i < 6; i++) if (Math.hypot(cuerpos[i]!.x - s.x, cuerpos[i]!.z - s.z) < mundos[i]!.carta.r * 1.05) return i;
  return -1;
}
