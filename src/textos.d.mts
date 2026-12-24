export type Idioma = 'en' | 'es';
type F1 = (a: string | number) => string;
type F2 = (a: string | number, b: string | number) => string;
/** Solo lo que usa el navegador; el resto lo lee scripts/paginas.mjs. */
export interface Textos {
  nada: string; sinGL: string; lista: string; libre: string; ninguna: string;
  dias: F1; anios: F1; abanico: F1; bajar: F1; millones: F1; ancora: F1; fuera: F1; fueron: F1; siguen: F1; llegaste: F2;
}
export const RAIZ: Record<Idioma, string>;
export const REGION: Record<Idioma, string>;
export const ui: Record<Idioma, Textos>;
