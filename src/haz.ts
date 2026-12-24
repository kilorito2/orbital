/** El haz del proyector: un triángulo que une el punto de origen con el holograma. */
const svg = document.querySelector<SVGSVGElement>('#haz')!;
const poli = svg.querySelector('polygon')!, punto = svg.querySelector('circle')!, filo = svg.querySelector('.filo')!, marcas = svg.querySelector('.marcas')!, luz = svg.querySelector('linearGradient')!;

export function haz(x: number, y: number, r: DOMRect, fuerza: number) {
  svg.style.opacity = String(fuerza);
  if (fuerza <= 0.01) return;
  // La luz se abre hasta el lado del texto que mira al origen: ese filo es la pantalla donde se proyecta.
  const afuera = Math.max(r.left - x, x - r.right), lado = afuera > 0, borde = lado ? (x > r.right ? r.right : r.left) : y > r.bottom ? r.bottom : r.top;
  const [x1, y1, x2, y2] = lado ? [borde, r.top, borde, r.bottom] : [r.left, borde, r.right, borde], cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  poli.setAttribute('points', `${x},${y} ${x1},${y1} ${x2},${y2}`);
  // Las marcas de la graduación quedan del lado del texto.
  const s = (lado ? cx > x : cy > y) ? 4 : -4;
  for (const [l, d] of [[filo, 0], [marcas, s]] as const) { l.setAttribute('x1', String(x1 + (lado ? d : 0))); l.setAttribute('y1', String(y1 + (lado ? 0 : d))); l.setAttribute('x2', String(x2 + (lado ? d : 0))); l.setAttribute('y2', String(y2 + (lado ? 0 : d))); }
  punto.setAttribute('cx', String(x)); punto.setAttribute('cy', String(y));
  luz.setAttribute('x1', String(x)); luz.setAttribute('y1', String(y)); luz.setAttribute('x2', String(cx)); luz.setAttribute('y2', String(cy));
}
export const apagarHaz = () => { svg.style.opacity = '0'; };
