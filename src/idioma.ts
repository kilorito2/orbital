import { RAIZ, REGION, ui, type Idioma } from './textos.mjs';

/** El idioma lo dice el HTML de la página; al navegar, src/navegacion.ts lo mantiene al día. */
export const idioma = (): Idioma => (document.documentElement.lang === 'es' ? 'es' : 'en');
export const raiz = () => RAIZ[idioma()];
export const textos = () => ui[idioma()];
/** Número con los decimales y la puntuación del idioma. */
export const num = (v: number, d = 0) => v.toLocaleString(REGION[idioma()], { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
