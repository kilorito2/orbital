import { limitar, mezclar, quieto } from './movimiento';

/**
 * El arranque. El planeta del logo cae alrededor de su estrella y dibuja la órbita: la vuelta se cierra
 * recién cuando la escena está lista, y entonces el dibujo viaja a su lugar en la barra.
 *
 * El planeta se mueve con una animación de transform, que el navegador lleva fuera del hilo principal:
 * sigue parejo aunque en ese momento se estén compilando los shaders.
 */
const A = 17.15, B = 9.5, GIRO = -32 * (Math.PI / 180), SALE = -10.8 * (Math.PI / 180), EXC = 0.47, TAU = Math.PI * 2;
const PASOS = 90, GRUESO = 0.55, GRUESO_LOGO = 1.7;
/** Si la conexión o la placa de video tardan más que esto, la página se muestra igual y la escena llega después. */
const PACIENCIA = 4500;

/** Punto de la órbita en unidades del dibujo (40 × 40). `f` arranca donde el logo tiene su planeta. */
const punto = (f: number) => {
  const x = A * Math.cos(f), y = B * Math.sin(f);
  return [20 + x * Math.cos(GIRO) - y * Math.sin(GIRO), 20 + x * Math.sin(GIRO) + y * Math.cos(GIRO)] as const;
};
/** Fracción del período hasta `f`: lejos va despacio, cerca de la estrella se precipita (segunda ley de Kepler). */
const hora = (f: number) => (f + EXC * Math.sin(f)) / TAU;

export interface Arranque { avance(n: number): void; cerrar(): Promise<void>; salir(): void }

export function inicio(): Arranque {
  const raiz = document.documentElement, caja = document.querySelector<HTMLElement>('#inicio');
  const dibujo = caja?.querySelector<HTMLElement>('.insignia'), traza = caja?.querySelector<SVGPathElement>('.traza'), planeta = caja?.querySelector<HTMLElement>('i');
  if (!caja || !dibujo || !traza || !planeta) return { avance() {}, cerrar: async () => {}, salir() {} };

  const sacar = () => { raiz.classList.remove('iniciando'); caja.remove(); };
  let fuera = false;

  if (quieto()) {
    const poner = (n: number) => { traza.style.strokeDashoffset = String(1 - n); };
    return {
      avance: poner,
      cerrar: async () => poner(1),
      salir() { if (fuera) return; fuera = true; caja.classList.add('sale'); setTimeout(sacar, 260); },
    };
  }

  const uni = dibujo.clientWidth / 40;
  const pasos = Array.from({ length: PASOS + 1 }, (_, k) => SALE + (k / PASOS) * TAU);
  const puntos = pasos.map(punto), largos = [0];
  for (let k = 1; k <= PASOS; k++) largos.push(largos[k - 1]! + Math.hypot(puntos[k]![0] - puntos[k - 1]![0], puntos[k]![1] - puntos[k - 1]![1]));
  const cuando = pasos.map((f) => limitar(hora(f) - hora(SALE)));
  const tiempo: KeyframeAnimationOptions = { duration: 1000, fill: 'both', easing: 'linear' };
  const vuelta = planeta.animate(puntos.map(([x, y], k) => ({ transform: `translate(${(x * uni).toFixed(2)}px,${(y * uni).toFixed(2)}px)`, offset: cuando[k]! })), tiempo);
  const linea = traza.animate(largos.map((l, k) => ({ strokeDashoffset: 1 - l / largos[PASOS]!, offset: cuando[k]! })), tiempo);

  // Quien ya la vio en esta visita no espera la vuelta entera otra vez.
  let vista = false;
  try { vista = !!sessionStorage.getItem('orbital-visto'); sessionStorage.setItem('orbital-visto', '1'); } catch { /* sin almacenamiento, se muestra completa */ }
  const tope = vista ? 1.9 : 0.95; // vueltas por segundo
  let real = 0.1, ritmo = 0.5, listo = false;
  const gobernar = () => {
    const va = Number(vuelta.currentTime ?? 0) / 1000, meta = listo ? 1.25 : Math.min(0.92, real + 0.12);
    ritmo = mezclar(ritmo, limitar((meta - va) / 0.3, 0.03, tope), 0.6);
    vuelta.updatePlaybackRate(ritmo); linea.updatePlaybackRate(ritmo);
  };
  gobernar();
  const reloj = setInterval(gobernar, 80);

  const cerrar = async () => { listo = true; gobernar(); await vuelta.finished.catch(() => {}); clearInterval(reloj); };
  const salir = () => {
    if (fuera) return;
    fuera = true; clearTimeout(limite); clearInterval(reloj);
    caja.classList.add('sale');
    const logo = document.querySelector<SVGElement>('.marca svg');
    if (!logo || !dibujo.getBoundingClientRect().width) { setTimeout(sacar, 700); return; } // sin escena 3D el dibujo no se muestra
    const a = dibujo.getBoundingClientRect(), b = logo.getBoundingClientRect(), op: KeyframeAnimationOptions = { duration: 950, easing: 'cubic-bezier(.65,.05,0,1)', fill: 'forwards' };
    dibujo.querySelector('svg')!.animate([{ strokeWidth: GRUESO }, { strokeWidth: GRUESO_LOGO }], op);
    dibujo.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }], op).finished.then(sacar, sacar);
  };
  const limite = window.setTimeout(() => void cerrar().then(salir), PACIENCIA);
  return { avance: (n) => { real = Math.max(real, n); }, cerrar, salir };
}
