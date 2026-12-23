/**
 * El vuelo: bajar por la página de un mundo es una sola toma continua sobre el mismo globo 3D.
 * Crece hasta no caber en pantalla, gira más de una vuelta para mostrar toda la superficie,
 * se achica hasta ser un punto en su órbita y recién entonces aparece el siguiente.
 *
 * Avance: 0 → 1 se acerca · 1 → 2 vuelo rasante (secciones en flujo) · 2 → 3 se aleja y cambia de mundo.
 */
export interface Clave {
  t: number;
  /** Distancia al centro, en radios (logaritmo de la distancia absoluta al interpolar). */
  d: number;
  /** Ángulo desde el polo norte, en grados: recorre los dos hemisferios. */
  inc: number;
  /** Giro del mundo sobre su eje, en grados. Baja sin parar: el terreno viene hacia ti. */
  giro: number;
  /** 0 mira al centro del mundo, 1 mira al horizonte. */
  cab: number;
  /** Grados por debajo del horizonte a los que apunta el eje: positivo deja más suelo que cielo. */
  baja: number;
  fov: number;
  /** Hacia dónde queda «arriba»: 0 el norte, 90 el este, que es hacia donde se vuela. */
  rumbo: number;
  /** Corrimiento del mundo en pantalla: derecha y arriba positivos, en fracción de pantalla. */
  ox: number; oy: number;
  /** Cuánto se ve la carta: órbitas, estrellas y vecinos. */
  carta: number;
  /** Corre el encuadre hacia Áncora, para que entren los dos. */
  haciaSol: number;
  /** 0 este mundo, 1 el siguiente. */
  foco: number;
}
type Canal = Exclude<keyof Clave, 't'>;
const CANALES: Canal[] = ['d', 'inc', 'giro', 'cab', 'baja', 'fov', 'rumbo', 'ox', 'oy', 'carta', 'haciaSol', 'foco'];
const base = { cab: 0, baja: 0, fov: 30, rumbo: 0, ox: 0, oy: 0, carta: 0, haciaSol: 0, foco: 0 };

/** [avance, distancia apaisado, distancia vertical, latitud de la cámara, giro, resto] */
type Fila = [number, number, number, number, number, Partial<Clave>?];
const TOMA: Fila[] = [
  [0.14, 3.9, 7, 84, -14, { ox: 0.3 }],
  [0.24, 3.05, 5.9, 83, -38, { ox: 0.3, fov: 31 }],
  [0.38, 2.25, 4.6, 80, -80, { ox: 0.2, fov: 33 }],
  [0.6, 2.1, 4.2, 92, -140, { ox: 0.17, fov: 34 }],
  [0.76, 2.1, 4.1, 99, -188, { ox: -0.17, fov: 34 }],
  [0.9, 2.05, 3.8, 95, -226, { ox: -0.18, fov: 35 }],
  [1.03, 1.96, 3, 90, -260, { cab: 0.55, baja: 13, rumbo: 48, fov: 38 }],
  [1.15, 1.9, 2.6, 88, -290, { cab: 1, baja: 13, rumbo: 90, fov: 40 }],
  [1.85, 1.86, 2.5, 80, -430, { cab: 1, baja: 13, rumbo: 90, fov: 40 }],
  [1.98, 1.96, 2.9, 73, -458, { cab: 0.55, baja: 13, rumbo: 48, fov: 38 }],
  [2.08, 2.1, 3.9, 66, -492, { ox: 0.17, fov: 34 }],
  [2.29, 2.15, 4.2, 64, -548, { ox: 0.18, fov: 34 }],
  [2.4, 3, 5.6, 69, -580, { ox: 0.22, fov: 32 }],
  [2.54, 7.5, 12, 72, -614, { ox: 0.2 }],
  [2.65, 24, 34, 66, -640, { ox: 0.06, carta: 0.45 }],
];
/** Tramo final, ya en unidades de la carta: el mundo es un punto en su órbita y después se cae hacia el otro. */
const LEJOS = 2.74, PASA = 2.885;
/** La cámara da la vuelta hacia el mundo siguiente cuando el último dato ya se está yendo. */
export const ORBITA = { de: 2.8, a: 2.995 };

/** Hermite monótono: pasa por las claves sin rebotar y sin parones de velocidad. */
function leer(c: Clave[], t: number): Clave {
  if (t <= c[0]!.t) return c[0]!;
  const n = c.length - 1;
  if (t >= c[n]!.t) return c[n]!;
  let i = 0;
  while (t > c[i + 1]!.t) i++;
  const a = c[i]!, b = c[i + 1]!, h = b.t - a.t, x = (t - a.t) / h, x2 = x * x, x3 = x2 * x;
  const pend = (j: number, q: Canal) => (c[j + 1]![q] - c[j]![q]) / (c[j + 1]!.t - c[j]!.t);
  const tang = (j: number, q: Canal) => { if (j === 0 || j === n) return 0; const p = pend(j - 1, q), s = pend(j, q); return p * s <= 0 ? 0 : (2 * p * s) / (p + s); };
  const r = { t } as Clave;
  for (const q of CANALES) r[q] = (2 * x3 - 3 * x2 + 1) * a[q] + (x3 - 2 * x2 + x) * h * tang(i, q) + (3 * x2 - 2 * x3) * b[q] + (x3 - x2) * h * tang(i + 1, q);
  return r;
}

export interface Situacion {
  r: number; alto: boolean;
  /** Con anillos la cámara se queda al norte: cruzar su plano la metería dentro. */
  anillo: boolean;
  llegada: { dist: number; inc: number; ox: number; oy: number };
  lejos: number;
  siguiente: { dist: number; ox: number; oy: number };
}

export function trazar(t: number, s: Situacion): Clave {
  const oyLejos = s.alto ? 0.12 : 0, fin = TOMA[TOMA.length - 1]![4];
  return leer([
    { ...base, t: 0, d: Math.log(s.llegada.dist), inc: s.llegada.inc, giro: 0, ox: s.llegada.ox, oy: s.llegada.oy },
    ...TOMA.map(([k, d, da, inc, giro, x]): Clave => ({
      // En vertical el mundo sube un poco: abajo van los datos.
      ...base, ...x, t: k, d: Math.log((s.alto ? da : d) * s.r), inc: s.anillo ? Math.min(70, inc - 12) : inc, giro,
      ...(s.alto ? { ox: 0, oy: x?.cab ? 0 : 0.13, fov: x?.cab ? 46 : x?.fov ?? 30 } : {}),
    })),
    { ...base, t: LEJOS, d: Math.log(s.lejos), inc: 56, giro: fin - 14, carta: 0.95, haciaSol: 0.45, oy: oyLejos },
    { ...base, t: PASA, d: Math.log(s.lejos * 1.04), inc: 58, giro: fin - 20, carta: 0.95, haciaSol: 0.45, oy: oyLejos },
    { ...base, t: 3, d: Math.log(s.siguiente.dist), inc: 80, giro: fin - 26, foco: 1, ox: s.siguiente.ox, oy: s.siguiente.oy },
  ], t);
}

/**
 * Cuándo se enciende cada dato y sobre qué punto: grados al norte y al este del centro de la vista
 * a mitad de su tramo. Desde ahí el punto viaja con el terreno.
 */
export const DATOS: Record<string, { de: number; a: number; lat?: number; este?: number; sobre?: 'mundo' | 'estrella' }> = {
  g: { de: 0.1, a: 0.36 },
  radio: { de: 0.39, a: 0.63, lat: 5, este: -4 },
  temp: { de: 0.68, a: 0.9, lat: 4, este: 4 },
  dia: { de: 2.1, a: 2.28, lat: 4, este: -4 },
  escape: { de: 2.33, a: 2.57 },
  anio: { de: 2.62, a: 2.73, sobre: 'mundo' },
  ua: { de: 2.737, a: 2.845, sobre: 'estrella' },
};
/** Cuándo el cielo deja de ser el de este mundo, y cuándo empieza el del siguiente. */
export const CIELOS = { espacio: 2.6, siguiente: 2.945 };
