export interface Holo { t: string; lat: number; lon: number; alt?: number; dato: string; p: string; capas?: number[] }
export interface Mundo {
  i: number; id: string; nombre: string; ua: number; g: number; radio: number; temp: number; dia: string;
  carta: { a: number; e: number; giro: number; fase: number; r: number; gm: number };
  color: { cielo: string; tinta: string; holo: string; punto: string; aire: string };
  apunte: { temp: string; dia: string };
  frase: string; texto: string; holos: Holo[];
  mision: { nombre: string; estado: string; viaje: string; gente: string; p: string };
  vista: string; peso: number;
  cifras: Record<'vuelta' | 'luz' | 'g' | 'temp' | 'anio' | 'dia' | 'escape' | 'ua' | 'radio', string>;
}
export const GM: number;
export const DIAS_POR_UNIDAD: number;
export const mundos: Mundo[];
export const mundosDe: (idioma: 'en' | 'es') => Mundo[];
