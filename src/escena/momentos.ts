import type * as THREE from 'three';
import { limitar, mezclar } from '../movimiento';
import { COMUN, NUBES_COLOSO } from './momentos.glsl';
import { BRASA, ESCARCHA, HERRUMBRE, MAREA, SALINA } from './momentos.glsl';

/**
 * Un momento por mundo, sacado de su propia física. Son escenas con volumen que se recorren con rayos;
 * el scroll pone el avance `p`, de 0 a 1. momento.ts las dibuja y las funde con el planeta.
 */
export const suave = (a: number, b: number, x: number) => { const k = limitar((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Entra desde la órbita, pasa lo suyo y vuelve a salir. */
export const TRAMOS = { entra: [0.07, 0.15], sale: [0.94, 1] } as const;
export const cercania = (p: number) => suave(0, 0.15, p) * (1 - suave(TRAMOS.sale[0], 1, p));
/** Avance de lo que ocurre dentro, sin la entrada ni la salida. */
export const dentro = (p: number) => limitar((p - 0.08) / 0.82);

/** Lo que cada escena le cuenta al shader en un cuadro. */
export interface Toma { ojo: THREE.Vector3; x: THREE.Vector4; cabeceo: number; lado: number; copos: number }
export interface Momento {
  frag: string;
  /** Tiene suelo o paredes: un pase previo adelanta la búsqueda del terreno. */
  terreno?: boolean;
  /** Con qué se tapa la zona del texto, y cuánto. */
  velo: [number, number, number]; pen: number;
  /** Partículas que pasan: color, fuerza y si van de costado. */
  copos?: { color: [number, number, number]; fuerza: number; costado?: boolean; vel: number };
  volumen?: boolean;
  /** Con qué rapidez sigue la cámara a su meta. */
  sigue?: number;
  toma(p: number, t: Toma): void;
}
/** Al llegar se baja desde lo alto y al irse se vuelve a subir: así empalma con el planeta. */
const altura = (p: number, cuanto: number) => cuanto * (1 - suave(0.06, 0.21, p) + suave(0.91, 1, p));

/** Profundidad de cada manto de nubes de Coloso y dónde se corta la señal. */
export const MANTOS = [12, 26, 40], FONDO = 48;
/** Brasa: altura del sol en grados. Un grado de sol son 104,5 km de caminata. */
export const solBrasa = (p: number) => mezclar(-7, 13, dentro(p));
/** Marea: distancia a la cresta, en unidades de la escena; pasa por debajo a mitad de camino. */
export const crestaMarea = (p: number) => { const k = dentro(p); return k < 0.56 ? -74 * Math.pow(1 - k / 0.56, 1.25) : 90 * Math.pow((k - 0.56) / 0.44, 1.35); };
/** Salina: cuánto mar queda, de 1 a 0. */
export const marSalina = (p: number) => 1 - suave(0.17, 0.76, p);
/** Herrumbre: cuánto tapa el polvo, de 0 a 1. */
export const polvo = (p: number) => suave(0.3, 0.45, p) * (1 - suave(0.64, 0.8, p));

export const MOMENTOS: Record<string, Momento> = {
  coloso: {
    frag: NUBES_COLOSO(MANTOS), velo: [0, 0, 0], pen: 1, volumen: true, sigue: 3, copos: { color: [0.96, 0.96, 0.86], fuerza: 0.55, vel: 7 },
    toma(p, t) {
      const hondo = dentro(p) * FONDO;
      t.ojo.set(0, -hondo, 0); t.x.set(hondo, 0, 0, 0);
      // Mira abajo mientras un manto se acerca y arriba al cruzarlo: lo que parecía el suelo ahora es el techo.
      t.cabeceo = MANTOS.some((c) => hondo > c + 1 && hondo < c + 6.5) ? -0.26 : 0.5;
    },
  },
  brasa: {
    frag: COMUN + BRASA, terreno: true, velo: [0.07, 0.018, 0.012], pen: 1.15, copos: { color: [1, 0.62, 0.25], fuerza: 0.5, vel: 0.9 },
    toma(p, t) {
      const k = dentro(p);
      t.ojo.set(0, 1.75 + altura(p, 13), -k * 46);
      t.x.set((solBrasa(p) * Math.PI) / 180, mezclar(0.12, 0.6, suave(0.42, 0.88, p)), k, 0);
      t.cabeceo = 0.13 + 0.3 * (1 - suave(0.08, 0.22, p));
    },
  },
  salina: {
    frag: COMUN + SALINA, terreno: true, velo: [0.965, 0.83, 0.81], pen: 1.29,
    toma(p, t) {
      const mar = marSalina(p), k = dentro(p);
      t.ojo.set(0, 1.9 + mar * 5.4 + altura(p, 11), 0);
      t.x.set(mezclar(-0.2, 6, mar), k * Math.PI * 7, 1 - mar, 0);
      t.cabeceo = mezclar(0.2, 0.06, mar) + 0.25 * (1 - suave(0.08, 0.22, p)); t.lado += (k - 0.5) * 0.35;
    },
  },
  marea: {
    frag: COMUN + MAREA, terreno: true, velo: [0.012, 0.09, 0.1], pen: 1.1,
    toma(p, t) {
      const z = crestaMarea(p);
      t.ojo.set(0, 1.5 + altura(p, 12), 0); t.x.set(z, 9, 0, 0);
      // La vista sube con la pared de agua y después se da vuelta para verla irse.
      t.cabeceo = 0.05 - 0.2 * suave(-34, -12, z) + 0.36 * suave(-9, -1, z) - 0.2 * suave(3, 16, z) + 0.2 * (1 - suave(0.08, 0.22, p));
      t.lado += Math.PI * suave(0.6, 0.76, p);
    },
  },
  herrumbre: {
    frag: COMUN + HERRUMBRE, terreno: true, velo: [0.9, 0.66, 0.44], pen: 1.15, volumen: true, copos: { color: [1, 0.86, 0.66], fuerza: 0.7, costado: true, vel: 15 },
    toma(p, t) {
      t.ojo.set(0, 2.6 + altura(p, 12), 0);
      t.x.set(p > 0.55 ? 22 : 0, mezclar(62, -14, suave(0.12, 0.44, p)) + 90 * suave(0.6, 0.7, p), polvo(p), suave(0.1, 0.3, p) * (1 - suave(0.7, 0.84, p)));
      t.cabeceo = 0.1 - 0.12 * suave(0.2, 0.36, p) * (1 - suave(0.5, 0.6, p)) + 0.25 * (1 - suave(0.08, 0.22, p));
    },
  },
  escarcha: {
    frag: COMUN + ESCARCHA, terreno: true, velo: [0.012, 0.02, 0.06], pen: 1.3,
    toma(p, t) {
      const k = suave(0.1, 0.84, p) * 0.75 + dentro(p) * 0.25;
      t.ojo.set(0, 7 - k * 88 + 14 * suave(0.93, 1, p), -k * 14); t.x.set(-84.5, k, suave(0.6, 0.82, p), 0);
      t.cabeceo = mezclar(0.5, 0.92, suave(0.12, 0.3, p)) - 0.32 * suave(0.66, 0.84, p);
    },
  },
};
