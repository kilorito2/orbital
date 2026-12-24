import type { Universo } from '../escena/universo';
import { CIELOS, DATOS } from '../escena/vuelo';
import { cercania } from '../escena/momentos';
import { mundos } from '../datos.mjs';
import { amortiguar, limitar } from '../movimiento';
import { apagarHaz, haz } from '../haz';
import { num } from '../idioma';
import { momento } from './momento';
import { deslizar } from '../deslizar';
import { intensidad, sonar } from '../sonido';

/** Lo que sobra del velo alrededor del texto (en el CSS, el relleno de .dato): el haz termina donde empieza el texto. */
const PLUMA = 168, VELO = 72;

/** Une el scroll con el vuelo: hace crecer y girar el mundo, enciende cada dato sobre su punto y cambia el cielo. */
export function vuelo(u: Universo): () => void {
  const de = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const i = Number(document.body.dataset.i), m = mundos[i]!, p = u.planetas[i]!;
  const llegada = de('.llegada'), superficie = de('.superficie'), vuelta = de('.vuelta'), siguiente = de('.siguiente'), caida = de('.caida'), tubos = de('.tubos');
  const honda = document.querySelector<HTMLElement>('.momento'), contar = honda ? momento(honda, m) : null;
  const foto = de('.suelo'), altimetro = de('.altimetro'), lectura = altimetro.querySelector('b')!;
  const datos = [...document.querySelectorAll<HTMLElement>('.dato')].map((el) => ({ el, id: el.dataset.dato!, ...DATOS[el.dataset.dato!]!, vivo: false, lon: 0, latitud: 0 }));
  const cifra = de('[data-dato=escape] dd'), tope = parseFloat(cifra.dataset.v!.replace(',', '.'));
  u.vuelo.sig = Number(siguiente.dataset.i);

  // ---------- del scroll al avance ----------
  let Z = 0, S = 1, V = 2, N = 3, suelta = Infinity, hI = Infinity, hF = Infinity, alto = innerHeight;
  const medir = () => {
    const y = scrollY, arriba = (el: HTMLElement) => el.getBoundingClientRect().top + y;
    // En vertical la llegada mide más que la pantalla: el mundo espera a que se termine de leer.
    alto = innerHeight; Z = Math.max(0, llegada.offsetHeight - alto); S = arriba(superficie); V = arriba(vuelta) - alto * 0.25; N = arriba(siguiente);
    // Hasta acá los tubos están quietos en pantalla: un paso más y empiezan a irse.
    suelta = !tubos.offsetHeight ? Infinity : arriba(caida) + caida.offsetHeight - tubos.offsetHeight - parseFloat(getComputedStyle(tubos).top);
    if (honda?.offsetHeight) { hI = arriba(honda); hF = hI + honda.offsetHeight - alto; }
  };
  /** Mientras dura el momento propio del mundo el sobrevuelo espera: ese tramo de scroll no cuenta. */
  const avance = (real: number) => { const q = hI < Infinity ? hF - hI : 0; return trayecto(real - limitar(real - hI, 0, q), V - q, N - q); };
  const trayecto = (y: number, V: number, N: number) => (y < S ? Math.max(0, (y - Z) / (S - Z)) : y < V ? 1 + (y - S) / (V - S) : Math.min(3, 2 + (y - V) / (N - V)));
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(de('#contenido'));
  addEventListener('resize', medir);
  // El terreno fino se pide cuando ya se vio la llegada, o antes si alguien empieza a bajar.
  const pedir = () => { u.prepararVuelo(i); removeEventListener('scroll', pedir); clearTimeout(luego); };
  const luego = window.setTimeout(pedir, 1600);
  addEventListener('scroll', pedir, { passive: true });

  // ---------- cielo ----------
  const propio = document.body.style.cssText, claro = document.body.classList.contains('claro');
  let cielo = 0;
  const poner = (n: number) => {
    if (n === cielo) return;
    cielo = n;
    document.body.style.cssText = n === 0 ? propio : n === 1 ? '--fondo:#0c2443;--tinta:#e9f0ee;--holo:#bfe0f5' : siguiente.style.cssText;
    const c = n === 0 ? claro : n === 2 && siguiente.classList.contains('claro');
    document.body.classList.toggle('claro', c); u.cieloClaro(c);
    siguiente.classList.toggle('a-la-vista', n === 2);
    if (n) u.detallar(u.vuelo.sig);
  };

  // ---------- cuadro ----------
  const v = u.sol.value.clone(), n = v.clone(), c = v.clone();
  let y = scrollY, fuerza = 0, escrito = '', previo = -1, fotoViva = false;
  /** El punto del terreno en pantalla, o nada si quedó del otro lado del mundo. */
  const enTerreno = (lat: number, lon: number) => {
    p.punto(lat, lon, 1, v);
    n.copy(v).sub(p.grupo.position).normalize(); c.copy(u.camara.position).sub(v).normalize();
    return n.dot(c) > 0.08 ? u.proyectar(v) : null;
  };
  const fin = u.alCuadro((dt) => {
    // Primero se lee la página, después se escribe.
    const meta = scrollY, activo = datos.find((d) => d.vivo && (d.lat !== undefined || d.sobre));
    const cajaFoto = previo >= 1 && previo < 2 ? foto.getBoundingClientRect() : null;
    const caja = activo ? activo.el.getBoundingClientRect() : null;
    // Un salto largo (tecla Fin, buscar en la página) no recorre todo el viaje: aparece cerca y termina de llegar.
    if (Math.abs(meta - y) > alto * 2.6) y = meta - Math.sign(meta - y) * alto * 0.5;
    // Con el dedo o el teclado se puede pedir mucho de golpe: la cámara tiene velocidad máxima y nada se saltea.
    y = Math.abs(meta - y) < 0.3 ? meta : y + limitar(amortiguar(y, meta, 6, dt) - y, -alto * 1.9 * dt, alto * 1.9 * dt);
    const t = avance(y), angosto = innerWidth <= 860;
    u.vuelo.t = t;
    const hondo = hI < Infinity ? limitar((y - hI) / (hF - hI)) : 0;
    if (u.escenario) u.escenario.p = hondo;
    contar?.(hondo); intensidad(cercania(hondo));
    if (t === previo && t === 0) return;
    previo = t;
    poner(t < CIELOS.espacio ? 0 : t < CIELOS.siguiente ? 1 : 2);

    // Altímetro
    const mide = t > 0.1 && t < CIELOS.espacio && !(t > 1.04 && t < 1.97); // ahí abajo pasan la escena propia, la caída y la misión
    altimetro.style.opacity = mide ? '1' : '0';
    if (mide) {
      const km = Math.round(((u.vuelo.d - 1) * m.radio * 6371) / 10) * 10, txt = `${num(km)} km`;
      if (txt !== escrito) { escrito = txt; lectura.textContent = txt; }
    }

    // Datos
    let punto: { x: number; y: number } | null = null;
    const giraPorT = u.giroEn(t, i);
    for (const d of datos) {
      const vivo = t > d.de && t < d.a, x = limitar((t - d.de) / (d.a - d.de));
      if (vivo !== d.vivo) {
        d.vivo = vivo; d.el.classList.toggle('vivo', vivo); if (vivo) sonar('dato');
        // El punto se elige una vez y después viaja con el terreno: entra por delante y sale por detrás.
        if (vivo && d.lat !== undefined) { d.lon = u.longitudDeFrente(i) + d.este! + giraPorT - u.giroEn((d.de + d.a) / 2, i); d.latitud = u.latitudDeFrente() + d.lat; }
      }
      if (!vivo) continue;
      d.el.style.transform = `translateY(${((0.5 - x) * alto * 0.08).toFixed(1)}px)`;
      if (d.id === 'escape') {
        const q = `${num(tope * Math.sqrt(limitar(x / 0.6)), 1)} km/s`;
        if (cifra.textContent !== q) cifra.textContent = q;
      }
      if (d.sobre === 'estrella') punto = u.proyectar(v.set(0, 0, 0));
      else if (d.sobre) punto = u.proyectar(v.copy(p.grupo.position));
      else if (d.lat !== undefined) punto = enTerreno(d.latitud, d.lon);
    }
    // La vista desde el suelo es un holograma más, solo que se desplaza con la página.
    const ve = !!cajaFoto && cajaFoto.top < alto * 0.72 && cajaFoto.bottom > alto * 0.2;
    if (ve !== fotoViva) { fotoViva = ve; foto.classList.toggle('vivo', ve); }
    if (punto && caja) { fuerza = amortiguar(fuerza, 0.85, 7, dt); haz(punto.x, punto.y, angosto ? new DOMRect(caja.left + 18, caja.top + 34, caja.width - 36, caja.height - 34) : new DOMRect(caja.left + (caja.left < innerWidth * 0.25 ? 0 : PLUMA), caja.top + VELO, caja.width - PLUMA, caja.height - VELO * 2), fuerza); }
    else if (fuerza > 0) { fuerza = 0; apagarHaz(); }
  });

  const soltar = deslizar(() => ('vista' in caida.dataset ? Infinity : suelta)); // la caída se termina de ver antes de seguir
  return () => {
    soltar(); fin(); ro.disconnect(); clearTimeout(luego); apagarHaz();
    removeEventListener('resize', medir); removeEventListener('scroll', pedir);
    poner(0); document.body.classList.remove('en-escena', 'en-oscuro');
  };
}
