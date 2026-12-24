import type { Universo } from '../escena/universo';
import { mundos } from '../datos.mjs';
import { estacion } from '../escena/kepler';
import { PASO, avanzar, choque, mover, type Sonda } from '../escena/fisica';
import { num } from '../idioma';
import { amortiguar, limitar, quieto } from '../movimiento';
import { ambiente, sonar } from '../sonido';

/**
 * Lo que sigue al mapa. Primero el cañón de Newton: la misma piedra, cada vez con más fuerza, hasta que cae sin
 * tocar el suelo. Después los seis mundos, uno por pantalla, cada uno con su cielo. Al final, sondas de verdad
 * saliendo de la Estación Cero.
 */
const M = 2, ALTO = 1.22; // el tiro es en Marea, desde una altura de 0,22 radios
/** Velocidad de una órbita circular a esa altura, en km/s: raíz de g·R²/r. */
const V_ORBITA = 7.91 * Math.sqrt((mundos[M]!.g * mundos[M]!.radio) / ALTO);
/** Cada tiro: empujón (1 es el de la órbita), y en qué tramo del scroll vuela. */
const TIROS = [[0.42, 0.03, 0.2], [0.66, 0.2, 0.35], [0.82, 0.35, 0.5], [0.92, 0.5, 0.64], [0.945, 0.64, 0.78], [1, 0.78, 0.96]] as const;
const FRASES = [-1, 0.2, 0.5, 0.78];
/** Distancia al centro, en radios, para un ángulo desde la salida: la elipse que da ese empujón. */
const radio = (s: number, f: number) => (ALTO * s * s) / (1 - (1 - s * s) * Math.cos(f));
const llega = (s: number) => { const e = 1 - s * s; return e < 1e-6 ? Math.PI * 2 : Math.acos(limitar((1 - ALTO * s * s) / e, -1, 1)); };

const SONDAS = 110, TANDA = 17, RITMO = 3.2; // segundos entre tandas y cuánto se apura el reloj del sistema

export function portada(u: Universo): () => void {
  const fin: Array<() => void> = [], $ = <E extends Element>(q: string) => document.querySelector<E>(q)!;
  const metodo = $<HTMLElement>('.metodo'), pasos = [...metodo.querySelectorAll<HTMLElement>('.paso')], lectura = $('.empuje b'), invita = $<HTMLElement>('.invita'), marca = $<HTMLElement>('.espera');
  const lienzo = $<HTMLCanvasElement>('#tiros'), ctx = lienzo.getContext('2d')!, estela = document.createElement('canvas'), ex = estela.getContext('2d')!;
  const cuerpo = document.body, propio = cuerpo.style.cssText;
  let w = 0, h = 0, dpr = 1;
  const medir = () => { w = lienzo.clientWidth; h = lienzo.clientHeight; dpr = Math.min(2, devicePixelRatio); for (const c of [lienzo, estela]) { c.width = w * dpr; c.height = h * dpr; } };
  medir(); addEventListener('resize', medir); fin.push(() => removeEventListener('resize', medir));

  // ---------- los seis mundos ----------
  const paradas = [...document.querySelectorAll<HTMLElement>('.indice li')];
  let donde: HTMLElement | null = null;
  const alLlegar = (e: Event) => {
    donde = (e as CustomEvent<HTMLElement>).detail;
    const li = paradas.includes(donde) ? donde : null;
    paradas.forEach((p) => p.classList.toggle('viva', p === li));
    cuerpo.style.cssText = li ? li.dataset.cielo! : propio;
    const claro = !!li?.classList.contains('claro'); cuerpo.classList.toggle('claro', claro); u.cieloClaro(claro);
    ambiente(li ? mundos[Number(li.dataset.i)]!.id : donde === metodo ? 'marea' : 'carta');
  };
  document.addEventListener('encuadre', alLlegar); fin.push(() => { document.removeEventListener('encuadre', alLlegar); cuerpo.style.cssText = propio; cuerpo.classList.remove('claro'); });
  // El texto está fijo en pantalla: al llegar con el teclado, la página va hasta su parada.
  for (const p of paradas) { const f = () => { if (p !== donde && p.querySelector(':focus-visible')) scrollTo({ top: p.getBoundingClientRect().top + scrollY, behavior: 'instant' }); }; p.addEventListener('focusin', f); fin.push(() => p.removeEventListener('focusin', f)); }

  // ---------- el tiro ----------
  const v = u.sol.value.clone();
  let fuerza = 0, sigue = 0, dada = false, escrito = '', frase = -2, limpio = true;
  const tiro = (q: number, dt: number) => {
    const c = u.proyectar(v.copy(u.planetas[M]!.grupo.position)), R = u.radioEnPantalla(M) * 1.012, X = (r: number, f: number) => c.x + r * R * Math.sin(f), Y = (r: number, f: number) => c.y - r * R * Math.cos(f);
    ctx.lineJoin = ctx.lineCap = 'round';
    // La torre desde donde se lanza.
    ctx.globalAlpha = fuerza * 0.8; ctx.strokeStyle = '#e9f0ee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(1, 0), Y(1, 0)); ctx.lineTo(X(ALTO, 0), Y(ALTO, 0)); ctx.moveTo(X(ALTO, 0) - 9, Y(ALTO, 0)); ctx.lineTo(X(ALTO, 0) + 9, Y(ALTO, 0)); ctx.stroke();
    let empuja = 0;
    TIROS.forEach(([s, de, a], k) => {
      if (q < de) return;
      empuja = s;
      const ultimo = k === TIROS.length - 1, x = limitar((q - de) / ((a - de) * (ultimo ? 1 : 0.8))), hasta = llega(s) * (ultimo ? x : x ** 1.5), actual = q < a || ultimo, tono = ultimo ? '#ff7a4d' : '#e9f0ee';
      ctx.strokeStyle = tono; ctx.lineWidth = ultimo ? 2.5 : actual ? 2 : 1.25; ctx.globalAlpha = fuerza * (actual ? 1 : 0.42);
      ctx.beginPath(); const n = Math.max(2, Math.ceil(hasta / 0.03)); for (let j = 0; j <= n; j++) { const f = (hasta * j) / n, r = radio(s, f); ctx.lineTo(X(r, f), Y(r, f)); } ctx.stroke();
      let f = hasta;
      if (ultimo) {
        // Con la vuelta cerrada, sigue sola.
        if (x >= 1) { sigue += quieto() ? 0 : dt * 0.55; if (!dada) { dada = true; sonar('cierra'); } } else { sigue = 0; dada = false; }
        f += sigue;
      }
      const px = X(radio(s, f), f), py = Y(radio(s, f), f);
      ctx.fillStyle = tono; ctx.beginPath(); ctx.arc(px, py, actual ? 5.5 : 2.5, 0, 7); ctx.fill();
      if (actual && !ultimo && x >= 1) { ctx.globalAlpha = fuerza * 0.7; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 13, 0, 7); ctx.stroke(); }
    });
    ctx.globalAlpha = 1;
    const t = `${num(empuja * V_ORBITA, 1)} km/s`; if (t !== escrito) { escrito = t; lectura.textContent = t; }
  };

  // ---------- las sondas ----------
  let sondas: Sonda[] = [], edad = Infinity, sobra = 0, borrar = 0, esc = 0, ox = 0, oy = 0;
  const lanzar = () => {
    const e = estacion(u.tiempo), a = Math.atan2(e.vz, e.vx);
    sondas = Array.from({ length: SONDAS }, (_, k) => { const q = k / (SONDAS - 1) - 0.5, b = a + q * 0.9, f = 0.17 * (1 + Math.sin(k * 2.4) * 0.12); return { x: e.x, z: e.z, vx: e.vx + Math.cos(b) * f, vz: e.vz + Math.sin(b) * f, viva: true }; });
    edad = 0; sobra = 0;
  };
  const volar = (dt: number) => {
    const o = u.proyectar(v.set(0, 0, 0)), p = u.proyectar(v.set(10, 0, 0)), k = Math.hypot(p.x - o.x, p.y - o.y) / 10, firme = Math.abs(k - esc) < 0.02 && Math.abs(o.x - ox) < 0.3 && Math.abs(o.y - oy) < 0.3;
    esc = k; ox = o.x; oy = o.y;
    const e = estacion(u.tiempo); marca.style.transform = `translate(${(ox + e.x * esc).toFixed(1)}px,${(oy + e.z * esc).toFixed(1)}px)`; marca.classList.toggle('visible', firme);
    if (!firme || quieto()) { edad = Infinity; ex.setTransform(1, 0, 0, 1, 0, 0); ex.clearRect(0, 0, estela.width, estela.height); return; }
    if ((edad += dt) > TANDA) lanzar();
    // El mapa y las sondas llevan el mismo reloj.
    sobra += dt * RITMO; let n = Math.min(20, Math.floor(sobra / PASO)); sobra -= n * PASO;
    for (let t = u.tiempo - n * PASO; n > 0; n--) { t += PASO; mover(t); for (const s of sondas) if (s.viva) { avanzar(s, PASO); if (choque(s) >= 0) s.viva = false; } }
    if ((borrar += dt) > 0.1) { ex.setTransform(1, 0, 0, 1, 0, 0); ex.globalCompositeOperation = 'destination-out'; ex.fillStyle = `rgba(0,0,0,${1 - Math.exp(-0.75 * borrar)})`; ex.fillRect(0, 0, estela.width, estela.height); borrar = 0; }
    ex.setTransform(dpr, 0, 0, dpr, 0, 0); ex.globalCompositeOperation = 'source-over'; ex.fillStyle = '#ff7a4d';
    for (const s of sondas) if (s.viva) ex.fillRect(ox + s.x * esc - 0.6, oy + s.z * esc - 0.6, 1.3, 1.3);
    ctx.globalAlpha = 1; ctx.drawImage(estela, 0, 0, w, h);
  };

  const antes = u.velocidad;
  fin.push(u.alCuadro((dt) => {
    const c = metodo.getBoundingClientRect(), q = quieto() ? 1 : limitar(-c.top / Math.max(1, c.height - innerHeight)), enTiro = donde === metodo && c.top < innerHeight * 0.4 && c.bottom > innerHeight * 0.55, enSondas = donde === invita;
    fuerza = dt ? amortiguar(fuerza, enTiro ? 1 : 0, enTiro ? 4 : 12, dt) : enTiro ? 1 : 0;
    u.velocidad = enSondas ? RITMO : antes;
    if (!enSondas) { marca.classList.remove('visible'); edad = Infinity; }
    const dibuja = fuerza > 0.01 || enSondas;
    if (dibuja || !limpio) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); limpio = !dibuja; }
    if (fuerza > 0.01) tiro(q, dt);
    const va = c.top > innerHeight * 0.4 ? -1 : FRASES.filter((x) => q >= x).length - 1;
    if (va !== frase) { frase = va; pasos.forEach((p, k) => p.classList.toggle('vivo', k === va)); }
    if (enSondas) volar(dt);
  }));
  fin.push(() => { u.velocidad = antes; });
  return () => fin.forEach((f) => f());
}
