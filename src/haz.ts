/** El haz del proyector: un triángulo que une el punto de origen con el holograma. */
const svg = document.querySelector<SVGSVGElement>('#haz')!;
const poli = svg.querySelector('polygon')!, punto = svg.querySelector('circle')!, luz = svg.querySelector('linearGradient')!;

export function haz(x: number, y: number, r: DOMRect, fuerza: number) {
  svg.style.opacity = String(fuerza);
  if (fuerza <= 0.01) return;
  // Se unen las dos esquinas que forman la silueta vista desde el origen.
  const esquinas = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]] as const;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, base = Math.atan2(cy - y, cx - x);
  let min = Infinity, max = -Infinity, a = esquinas[0] as readonly [number, number], b = a;
  for (const q of esquinas) {
    let d = Math.atan2(q[1] - y, q[0] - x) - base;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (d < min) { min = d; a = q; }
    if (d > max) { max = d; b = q; }
  }
  // Pasa por la esquina más cercana: el haz termina en el borde del panel y no lo cruza.
  const cerca = [...esquinas].sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0]!;
  poli.setAttribute('points', `${x},${y} ${a[0]},${a[1]} ${cerca[0]},${cerca[1]} ${b[0]},${b[1]}`);
  punto.setAttribute('cx', String(x)); punto.setAttribute('cy', String(y));
  luz.setAttribute('x1', String(x)); luz.setAttribute('y1', String(y)); luz.setAttribute('x2', String(cx)); luz.setAttribute('y2', String(cy));
}
export const apagarHaz = () => { svg.style.opacity = '0'; };
