import type { Universo } from '../escena/universo';
import { mundos } from '../datos.mjs';
import { amortiguar, limitar, quieto } from '../movimiento';
import { num } from '../idioma';
import { apagarHaz, haz } from '../haz';
import { sonar } from '../sonido';

export function mundo(u: Universo | null): () => void {
  const fin: Array<() => void> = [];
  const i = Number(document.body.dataset.i), m = mundos[i]!;
  const oir = (el: EventTarget, ev: string, f: (e: any) => void, o?: AddEventListenerOptions) => { el.addEventListener(ev, f, o); fin.push(() => el.removeEventListener(ev, f, o)); };

  // ---------- hologramas ----------
  const botones = [...document.querySelectorAll<HTMLButtonElement>('.selector button')];
  const paneles = [...document.querySelectorAll<HTMLElement>('.panel')];
  const proyector = document.querySelector<HTMLElement>('.proyector')!;
  const llegada = document.querySelector<HTMLElement>('.llegada')!;
  proyector.classList.add('activo');
  let ver = 1; // cuánto se ve la llegada: baja con el scroll
  let abierto = -1, fuerza = 0, yawMeta: number | null = null;
  const proyectar = (k: number) => {
    abierto = k; if (k >= 0) sonar('dato');
    botones.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    paneles.forEach((p, j) => p.classList.toggle('encendido', j === k));
    if (!u) return;
    const p = u.planetas[i]!;
    p.barridoMeta = k >= 0 && 'interior' in paneles[k]!.dataset ? 0.62 : 0;
    fuerza = 0;
    if (k >= 0) {
      // El mundo gira por el lado corto hasta poner de frente la cara de la que se habla.
      const destino = az(); // cada punto ya está corrido del centro: así el haz no tapa el globo
      yawMeta = p.yaw + Math.atan2(Math.sin(destino - p.yaw), Math.cos(destino - p.yaw));
      p.vYaw = p.vPitch = 0;
    }
  };
  // Con yaw = ángulo de cámara, la longitud 0 queda de frente.
  const az = () => { const g = u!.planetas[i]!.grupo.position; return Math.atan2(u!.camara.position.x - g.x, u!.camara.position.z - g.z); };
  botones.forEach((b, k) => oir(b, 'click', () => proyectar(abierto === k ? -1 : k)));
  oir(document, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape' && abierto >= 0) proyectar(-1); });
  // El primero se enciende solo: enseña que hay algo que tocar.
  const espera = setTimeout(() => { if (abierto < 0 && scrollY < 80) proyectar(0); }, quieto() || !u ? 0 : 1700);
  fin.push(() => clearTimeout(espera));

  // ---------- globo ----------
  const globo = document.querySelector<HTMLElement>('#globo')!;
  if (u) {
    const p = u.planetas[i]!;
    let tomado = false, px = 0, py = 0, t0 = 0;
    oir(globo, 'pointerdown', (e: PointerEvent) => { if (e.button) return; tomado = true; px = e.clientX; py = e.clientY; t0 = e.timeStamp; yawMeta = null; globo.setPointerCapture(e.pointerId); globo.classList.add('tomado'); });
    oir(globo, 'pointermove', (e: PointerEvent) => {
      if (!tomado) return;
      const k = 1 / Math.max(80, u.radioEnPantalla(i)), dx = (e.clientX - px) * k, dy = (e.clientY - py) * k, dt = Math.max(0.008, (e.timeStamp - t0) / 1000);
      px = e.clientX; py = e.clientY; t0 = e.timeStamp;
      p.yaw += dx; p.vYaw = limitar(dx / dt, -5, 5);
      if (e.pointerType === 'mouse') { p.pitch = limitar(p.pitch + dy, -1, 1); p.vPitch = limitar(dy / dt, -3, 3); }
      if (quieto()) u.paso(0);
    });
    const soltar = () => { tomado = false; globo.classList.remove('tomado'); };
    oir(globo, 'pointerup', soltar); oir(globo, 'pointercancel', soltar);
    oir(globo, 'keydown', (e: KeyboardEvent) => {
      const paso = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
      if (!paso) return;
      e.preventDefault(); yawMeta = null;
      if (quieto()) { p.yaw += paso[0] * 0.25; p.pitch = limitar(p.pitch + paso[1] * 0.2, -1, 1); u.paso(0); } else { p.vYaw += paso[0] * 1.1; p.vPitch += paso[1] * 0.8; }
    });

    const v = u.sol.value.clone(), n = v.clone(), c = v.clone();
    fin.push(u.alCuadro((dt) => {
      const y0 = scrollY, alto = innerHeight;
      const vuela = u.vuelo.t > 0.012;
      globo.style.visibility = vuela ? 'hidden' : '';
      p.barridoMeta = !vuela && abierto >= 0 && 'interior' in paneles[abierto]!.dataset ? 0.62 : 0;
      if (vuela) yawMeta = null;
      if (y0 > alto * 0.5 && ver <= 0) { if (fuerza) { fuerza = 0; apagarHaz(); } return; } // de aquí en adelante el haz es del sobrevuelo
      const caja = abierto >= 0 ? paneles[abierto]!.getBoundingClientRect() : null; // leer antes de escribir
      // La zona para arrastrar sigue al planeta real.
      const g = u.proyectar(p.grupo.position), r = u.radioEnPantalla(i) * 1.04;
      globo.style.transform = `translate(${(g.x - r).toFixed(1)}px,${(g.y - r).toFixed(1)}px)`;
      const lado = `${Math.round(r * 2)}px`;
      if (globo.style.width !== lado) globo.style.width = globo.style.height = lado;
      if (yawMeta !== null) {
        // Con tope de velocidad: si estaba de espaldas se da vuelta con calma.
        p.yaw = quieto() || !dt ? yawMeta : p.yaw + limitar(amortiguar(p.yaw, yawMeta, 4.5, dt) - p.yaw, -1.1 * dt, 1.1 * dt);
        if (Math.abs(p.yaw - yawMeta) < 0.004) yawMeta = null;
      }
      if (abierto < 0) { fuerza = amortiguar(fuerza, 0, 12, dt); if (fuerza < 0.02) apagarHaz(); else document.querySelector<SVGElement>('#haz')!.style.opacity = String(fuerza); return; }
      const panel = paneles[abierto]!, lat = Number(panel.dataset.lat), lon = Number(panel.dataset.lon);
      const alt = Number(panel.dataset.alt ?? 1);
      p.punto(lat, lon, alt, v);
      // Si el punto pasa al otro lado, el haz se apaga: no puede atravesar el planeta.
      n.copy(v).sub(p.grupo.position).normalize(); c.copy(u.camara.position).sub(p.grupo.position).normalize();
      const deFrente = alt > 1 ? 1 : limitar((n.dot(c) - 0.18) * 5);
      fuerza = Math.min(amortiguar(fuerza, deFrente, 6, dt || 1), ver);
      const q = u.proyectar(v);
      haz(q.x, q.y, caja!, fuerza);
    }));
    fin.push(() => { p.barridoMeta = 0; apagarHaz(); });
  }
  // La llegada se va antes de que el globo crezca. Si no cabe en la pantalla, primero se termina de leer.
  const bajar = () => {
    const y = scrollY, h = innerHeight, sobra = Math.max(0, llegada.offsetHeight - h), apaga = h * (sobra > 8 ? 0.16 : 0.6);
    if (u) u.corre = (quieto() ? y : Math.min(y, sobra + apaga)) / h;
    ver = quieto() ? 1 : limitar(1 - (y - sobra) / apaga);
    llegada.style.setProperty('--ver', ver.toFixed(3));
  };
  oir(window, 'scroll', bajar, { passive: true }); bajar();

  fin.push(caida(m.g));
  return () => fin.forEach((f) => f());
}

const LEER = 1100; // ms con las dos bolas ya en el suelo, para comparar los relojes
/** Caída libre real: y = g·t²/2, con los dos relojes en segundos de verdad. */
function caida(g: number): () => void {
  const sec = document.querySelector<HTMLElement>('.caida')!, boton = sec.querySelector('button')!;
  const tubos = [...sec.querySelectorAll<HTMLElement>('.tubo')].map((el, k) => ({ el, bola: el.querySelector('i')!, reloj: el.querySelector('b')!, g: 9.81 * (k ? g : 1), t: 0 }));
  let raf = 0, espera = 0;
  const seg = (t: number) => `${num(t, 2)} s`;
  const soltar = () => {
    cancelAnimationFrame(raf); clearTimeout(espera);
    const t0 = performance.now();
    const cuadro = (ahora: number) => {
      const t = Math.max(0, (ahora - t0) / 1000);
      let falta = false;
      for (const b of tubos) {
        const fin = Math.sqrt(20 / b.g), y = quieto() ? 1 : Math.min(1, (b.g * t * t) / 20);
        const h = b.el.clientHeight - b.bola.offsetHeight;
        b.bola.style.transform = `translateY(${(y * h).toFixed(1)}px)`;
        b.reloj.textContent = seg((b.t = quieto() ? fin : Math.min(t, fin)));
        b.el.classList.toggle('en-suelo', y >= 1);
        if (y < 1) falta = true;
      }
      if (falta) raf = requestAnimationFrame(cuadro);
      else espera = window.setTimeout(() => { sec.dataset.vista = ''; }, LEER); // vuelo.ts espera esto para dejar seguir
    };
    raf = requestAnimationFrame(cuadro);
  };
  tubos.forEach((b) => (b.reloj.textContent = seg(0))); // sin JS se lee el resultado; con JS, el reloj arranca de cero
  boton.addEventListener('click', soltar);
  const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { soltar(); io.disconnect(); } }, { threshold: 0.9 });
  io.observe(sec.querySelector('.tubos')!); // la sección mide más que la pantalla: cuentan los tubos

  const peso = sec.querySelector<HTMLInputElement>('#peso')!, sale = sec.querySelector('output')!;
  const pesar = () => { const kg = peso.valueAsNumber; sale.textContent = Number.isFinite(kg) && kg > 0 ? `${num(Math.min(kg, 9999) * g, 1)} kg` : '… kg'; };
  peso.addEventListener('input', pesar); pesar();
  const alTraducir = () => { pesar(); tubos.forEach((b) => (b.reloj.textContent = seg(b.t))); };
  document.addEventListener('idioma', alTraducir);
  return () => { document.removeEventListener('idioma', alTraducir); cancelAnimationFrame(raf); clearTimeout(espera); io.disconnect(); };
}
