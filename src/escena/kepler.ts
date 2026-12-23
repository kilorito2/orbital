import { GM, mundos } from '../datos.mjs';

export interface Punto { x: number; z: number }

/** Posición real sobre la elipse: resuelve la ecuación de Kepler, así corren más cerca de la estrella. */
export function posicion(i: number, t: number, out: Punto): Punto {
  const { a, e, giro, fase } = mundos[i]!.carta;
  const M = fase + t * Math.sqrt(GM / a ** 3);
  let E = M;
  for (let k = 0; k < 4; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const c = Math.cos(giro), s = Math.sin(giro);
  out.x = x * c - y * s;
  out.z = -(x * s + y * c);
  return out;
}

/** Punto de la elipse para una anomalía excéntrica dada: sirve para dibujar la órbita. */
export function puntoOrbita(i: number, E: number): Punto {
  const { a, e, giro } = mundos[i]!.carta;
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return { x: x * Math.cos(giro) - y * Math.sin(giro), z: -(x * Math.sin(giro) + y * Math.cos(giro)) };
}

export function anomalia(i: number, t: number): number {
  const { a, e, fase } = mundos[i]!.carta;
  const M = fase + t * Math.sqrt(GM / a ** 3);
  let E = M;
  for (let k = 0; k < 4; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/** Estación Cero: órbita circular entre Salina y Marea. */
export const ESTACION = { r: 4.8, fase: 3.9 };
export function estacion(t: number): Punto & { vx: number; vz: number } {
  const w = Math.sqrt(GM / ESTACION.r ** 3), f = ESTACION.fase + w * t;
  return {
    x: Math.cos(f) * ESTACION.r, z: -Math.sin(f) * ESTACION.r,
    vx: -Math.sin(f) * w * ESTACION.r, vz: -Math.cos(f) * w * ESTACION.r,
  };
}
