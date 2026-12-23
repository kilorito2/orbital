import type { Universo } from '../escena/universo';
import { mundos } from '../datos.mjs';
import { amortiguar, conRaton, limitar, quieto } from '../movimiento';
import { apagarHaz, haz } from '../haz';
import { estacion } from '../escena/kepler';

export function mapa(u: Universo | null): () => void {
  const fin: Array<() => void> = [];
  const portada = document.querySelector<HTMLElement>('.portada')!;
  fin.push(marea(portada, u));
  if (!u) return () => fin.forEach((f) => f());

  const astros = [...document.querySelectorAll<HTMLAnchorElement>('.astro')];
  const ficha = document.querySelector<HTMLElement>('#ficha')!;
  const titulo = ficha.querySelector('strong')!, celdas = [...ficha.querySelectorAll('dd')];
  let foco = -1, fuerza = 0, lugar = -1; // lugar: de qué lado del mundo se abrió la ficha

  const enfocar = (i: number) => {
    if (i === foco) return;
    foco = i; u.resaltado = i; lugar = -1;
    ficha.classList.remove('encendido');
    if (i < 0) return;
    const m = mundos[i]!;
    titulo.textContent = m.frase;
    [m.cifras.g, m.cifras.temp, m.cifras.anio].forEach((t, k) => (celdas[k]!.textContent = t));
    for (const el of [ficha, document.querySelector<SVGElement>('#haz')!]) el.style.setProperty('--holo', m.color.punto);
    void ficha.offsetWidth; // reinicia la aparición al saltar de un mundo a otro
    ficha.classList.add('encendido');
  };
  const oir = (el: HTMLElement, ev: string, f: (e: any) => void, o?: AddEventListenerOptions) => { el.addEventListener(ev, f, o); fin.push(() => el.removeEventListener(ev, f, o)); };
  for (const a of astros) {
    const i = Number(a.dataset.i);
    oir(a, 'pointerenter', () => enfocar(i)); oir(a, 'focus', () => enfocar(i));
    oir(a, 'pointerleave', () => enfocar(-1)); oir(a, 'blur', () => enfocar(-1));
  }
  // En la lista, la cámara va a mirar cada mundo; al salir vuelve a la carta.
  const lista = document.querySelector<HTMLElement>('.indice ul')!;
  if (matchMedia('(min-width: 1100px)').matches) {
    let mirando = -1, espera = 0;
    const mirar = (i: number) => {
      clearTimeout(espera);
      // Un respiro: cruzar la lista con el ratón no debe marear.
      espera = window.setTimeout(() => {
        if (i === mirando) return;
        mirando = i;
        void u.ir(i < 0 ? { tipo: 'cenit' } : { tipo: 'asoma', i }, { dur: 1.1 });
      }, i < 0 ? 220 : 110);
    };
    for (const a of lista.querySelectorAll<HTMLAnchorElement>('a')) { oir(a, 'pointerenter', () => mirar(Number(a.dataset.i))); oir(a, 'focus', () => mirar(Number(a.dataset.i))); }
    oir(lista, 'pointerleave', () => mirar(-1)); oir(lista, 'focusout', (e: FocusEvent) => { if (!lista.contains(e.relatedTarget as Node)) mirar(-1); });
    fin.push(() => clearTimeout(espera));
  }
  const espera = document.querySelector<HTMLElement>('.espera')!, invita = document.querySelector<HTMLElement>('.invita')!;

  // Arrastrar gira la carta. En táctil solo el gesto horizontal: el vertical sigue siendo scroll.
  let tomado = false, px = 0, py = 0, recorrido = 0;
  oir(portada, 'pointerdown', (e: PointerEvent) => { if (e.button) return; tomado = true; recorrido = 0; px = e.clientX; py = e.clientY; });
  const mover = (e: PointerEvent) => {
    if (!tomado) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY; recorrido += Math.abs(dx) + Math.abs(dy);
    if (recorrido < 5) return;
    portada.classList.add('girando');
    u.arrastre.az -= dx * 0.0042; u.arrastre.vAz = -dx * 0.0042 * 40;
    if (e.pointerType === 'mouse') u.arrastre.inc = limitar(u.arrastre.inc - dy * 0.003, -0.7, 0.35);
  };
  const soltar = () => { tomado = false; portada.classList.remove('girando'); };
  addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  oir(portada, 'click', (e: MouseEvent) => { if (recorrido > 8) { e.preventDefault(); e.stopPropagation(); } }, { capture: true });
  oir(portada, 'dragstart', (e: Event) => e.preventDefault());
  fin.push(() => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); });

  const v = u.sol.value.clone();
  const cajas = astros.map((a) => ({ a, w: 0, x: 0, y: 0, r: 4, dx: 0, dy: 0, lado: 0, puesto: false }));
  const letrero = portada.querySelector<HTMLElement>('.gigante')!;
  let techo = 0; // desde dónde empieza ORBITAL
  let frase = { left: 0, right: 0, top: 0, bottom: 0 };
  const medir = () => { cajas.forEach((c) => (c.w = c.a.querySelector('b')!.offsetWidth)); techo = letrero.offsetTop; const f = document.createRange(); f.selectNodeContents(portada.querySelector('.lema p')!); const q = f.getBoundingClientRect(); frase = { left: q.left, right: q.right, top: q.top + scrollY, bottom: q.bottom + scrollY }; };
  medir(); void document.fonts.ready.then(medir);
  addEventListener('resize', medir); fin.push(() => removeEventListener('resize', medir));

  let cerca = false, verPrevio = -1;
  const io = new IntersectionObserver(([e]) => { cerca = e!.isIntersecting; espera.classList.toggle('visible', cerca); }, { rootMargin: '0px 0px -45% 0px' });
  io.observe(invita); fin.push(() => io.disconnect());
  /** Escribe solo si cambió: cada escritura de más obliga a recalcular la página. */
  const escrito = new Map<string, string>();
  const poner = (c: (typeof cajas)[number], k: string, val: string) => { const id = k + c.a.dataset.i; if (escrito.get(id) !== val) { escrito.set(id, val); c.a.style.setProperty(k, val); } };

  fin.push(u.alCuadro((dt) => {
    // Primero todas las lecturas, después las escrituras. Al revés, el navegador recalcula la página en cada una.
    const alto = innerHeight, ancho = innerWidth, y0 = scrollY, ver = limitar(1 - y0 / (alto * 0.45));
    const fw = foco >= 0 ? ficha.offsetWidth : 0, fh = foco >= 0 ? ficha.offsetHeight : 0;
    if (cerca) { const e = estacion(u.tiempo), q = u.proyectar(v.set(e.x, 0, e.z)); espera.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; }
    if (ver !== verPrevio) { verPrevio = ver; portada.style.setProperty('--ver', ver.toFixed(3)); }
    if (ver <= 0) { if (fuerza) { fuerza = 0; apagarHaz(); } return; }
    // Las etiquetas viven en el documento, así que se suma el scroll.
    cajas.forEach((c, i) => {
      const q = u.proyectar(v.copy(u.planetas[i]!.grupo.position)), r = Math.max(u.radioEnPantalla(i), 4);
      c.x = q.x; c.y = q.y + y0; c.r = r;
      poner(c, '--r', `${Math.round(r)}px`);
    });
    nombrar(cajas, u, y0, techo, dt);
    cajas.forEach((c) => {
      poner(c, 'transform', `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px)`);
      poner(c, '--dy', `${c.dy.toFixed(1)}px`); poner(c, '--dx', `${c.dx.toFixed(1)}px`);
      poner(c, 'visibility', c.x < -40 || c.x > ancho + 40 ? 'hidden' : '');
    });

    fuerza = amortiguar(fuerza, foco >= 0 && !tomado ? 1 : 0, foco >= 0 ? 7 : 16, dt);
    if (foco >= 0) {
      const c = cajas[foco]!, w = fw, h = fh, r = u.radioEnPantalla(foco);
      const izq = c.x - w - 70, der = c.x + 70, arriba = c.y - y0 - h - r - 34, medio = c.y - y0 - h / 2;
      const sitios = ([[izq, arriba], [der, arriba], [izq - r, medio], [der + r, medio]] as const).map(([a, b]) => [limitar(a, 16, ancho - w - 16), limitar(b, 76, alto - h - 16)] as const);
      // Se abre donde tape menos mundos, y ahí se queda aunque los mundos sigan girando.
      if (lugar < 0) {
        const tapa = ([a, b]: readonly [number, number]) => cajas.reduce((s, o, i) => {
          const m = o.r + 14, X = Math.min(a + w, o.x + m) - Math.max(a, o.x - m), Y = Math.min(b + h, o.y - y0 + m) - Math.max(b, o.y - y0 - m);
          return s + (X > 0 && Y > 0 ? X * Y * (i === foco ? 20 : 1) : 0);
        }, Math.max(0, b + h + y0 - techo) * w * 0.5 + Math.max(0, Math.min(a + w, frase.right) - Math.max(a, frase.left)) * Math.max(0, Math.min(b + h, frase.bottom - y0) - Math.max(b, frase.top - y0)));
        const males = sitios.map(tapa);
        lugar = males.indexOf(Math.min(...males));
      }
      const [x, y] = sitios[lugar]!;
      cajas.forEach((o, i) => poner(o, '--tapado', i !== foco && o.x + o.w / 2 > x && o.x - o.w / 2 < x + w && o.y + o.r + 26 + o.dy > y + y0 && o.y + o.r + o.dy < y + y0 + h ? '0' : '1'));
      ficha.style.transform = `translate(${x}px,${y + y0}px)`;
      ficha.style.opacity = String(fuerza);
      if (!quieto() || fuerza > 0.5) haz(c.x, c.y - y0, new DOMRect(x, y, w, h), fuerza * 0.8);
    } else { cajas.forEach((o) => poner(o, '--tapado', '1')); ficha.style.opacity = String(fuerza); if (fuerza < 0.02) apagarHaz(); else document.querySelector<SVGElement>('#haz')!.style.opacity = String(fuerza * 0.8); }
  }));
  fin.push(() => { u.resaltado = -1; apagarHaz(); document.querySelector<SVGElement>('#haz')!.style.removeProperty('--holo'); });
  return () => fin.forEach((f) => f());
}

interface Nombre { w: number; x: number; y: number; r: number; dx: number; dy: number; lado: number; puesto: boolean }
/**
 * Cada nombre busca un sitio libre junto a su mundo: debajo, encima o a un costado.
 * Lo que no puede pisar: otros mundos, la estrella, los nombres ya puestos y las letras de ORBITAL.
 */
function nombrar(cajas: Nombre[], u: Universo, y0: number, techo: number, dt: number) {
  const ALTO = 21, sol = u.proyectar(u.sol.value.clone().set(0, 0, 0)), rs = u.radioDe(0.62, 0, 0, 0);
  const puestos: Array<[number, number, number, number]> = [[-9999, techo - 4, 9999, techo + 9999], [sol.x - rs, sol.y + y0 - rs, sol.x + rs, sol.y + y0 + rs]];
  const pisa = (a: [number, number, number, number], b: [number, number, number, number]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  cajas.forEach((c, i) => {
    const ancho = i === 4 ? 2.15 : 1, alto = i === 4 ? 1.3 : 1; // los anillos de Coloso también ocupan
    const base = c.r + 5, sobre = techo - 6 - ALTO - c.y - base; // justo por encima de ORBITAL, si el mundo asoma entre las letras
    const lados = [[0, i === 4 ? c.r * (alto - 1) : 0], [0, -c.r * alto - 5 - ALTO - base], [c.r * ancho + 7 + c.w / 2, -ALTO / 2 - base], [-c.r * ancho - 7 - c.w / 2, -ALTO / 2 - base], [0, sobre]] as const;
    let mejor = 0, menos = Infinity, caja: [number, number, number, number] = [0, 0, 0, 0];
    lados.forEach(([dx, dy], k) => {
      const x = c.x + dx, y = c.y + base + dy, q: [number, number, number, number] = [x - c.w / 2, y, x + c.w / 2, y + ALTO];
      let mal = k * 12 - (k === c.lado ? 60 : 0) + (q[0] < 6 || q[2] > innerWidth - 6 || (k === 4 && (sobre > lados[1]![1] || c.y - q[1] > c.r * 3.4)) ? 4000 : 0); // prefiere quedarse donde está
      for (const o of puestos) mal += pisa(q, o);
      cajas.forEach((o, j) => { if (j !== i) mal += pisa(q, [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r]) * 1.5; });
      if (mal < menos) { menos = mal; mejor = k; caja = q; }
    });
    c.lado = mejor; puestos.push(caja);
    const [dx, dy] = lados[mejor]!, primera = !c.puesto || !dt;
    c.dx = primera ? dx : amortiguar(c.dx, dx, 7, dt); c.dy = primera ? dy : amortiguar(c.dy, dy, 7, dt); c.puesto = true;
  });
}

/** Cuánto se ensancha la letra más cercana, sobre los 100 puntos de ancho que tiene la fuente (50 a 150). */
const MAREA = 62, ancho = (w: number) => `'wdth' ${w.toFixed(1)},'wght' 800`;

/** Ancho de cada letra a 100 px con la fuente angosta, ancha y normal: entre una y otra no crece parejo. No depende de la pantalla: se mide una vez. */
let patron: [number[], number[], number[]] | null = null;

/**
 * ORBITAL sufre marea: las letras cercanas a una masa (el puntero, o Coloso si no hay ratón)
 * se ensanchan y las demás ceden sitio. El ancho total nunca cambia.
 */
function marea(portada: HTMLElement, u: Universo | null): () => void {
  const h1 = portada.querySelector<HTMLElement>('.gigante')!, letras = [...h1.children] as HTMLElement[];
  let anchos: Array<[number, number, number]> = [], W = 0, x = 0.5, meta = 0.5, conPuntero = false, raf = 0, previo = 0, vivo = true;
  const ultimo = letras.map(() => 0);
  const paso = innerWidth < 760 ? 0.5 : 0.15; // en letra chica un cambio menor no llega a un cuarto de píxel
  const poner = (i: number, w: number) => { if (Math.abs(w - ultimo[i]!) > paso) { ultimo[i] = w; letras[i]!.style.fontVariationSettings = ancho(w); } };

  /** Ancho de una letra en w, de 0 angosta a 1 ancha, pasando por el ancho normal en el medio. */
  const mide = ([a, n, b]: [number, number, number], w: number) => (w < 0.5 ? a + (n - a) * w * 2 : n + (b - n) * (w * 2 - 1));
  const medir = () => {
    const en = (w: number) => { letras.forEach((l) => (l.style.fontVariationSettings = ancho(w))); return letras.map((l) => l.getBoundingClientRect().width); };
    if (!patron) { h1.style.fontSize = '100px'; patron = [en(50), en(150), en(100)]; }
    const [a, b, n] = patron;
    anchos = a.map((v, i) => [v, n[i]!, b[i]!]);
    ultimo.fill(0);
    const cs = getComputedStyle(h1);
    W = h1.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const suma = anchos.reduce((p, l) => p + mide(l, 0.54), 0);
    const cuerpo = (W / suma) * 100;
    h1.style.fontSize = `${cuerpo.toFixed(2)}px`;
    anchos = anchos.map(([p, q, r]) => [(p * cuerpo) / 100, (q * cuerpo) / 100, (r * cuerpo) / 100]);
    repartir();
  };
  const repartir = () => {
    // Peso gaussiano por letra; después se busca el nivel común que conserva el ancho total.
    const g = letras.map((_, i) => Math.exp(-(((i + 0.5) / letras.length - x) ** 2) / 0.035));
    let lo = 0, hi = 100;
    for (let k = 0; k < 18; k++) {
      const m = (lo + hi) / 2;
      const total = letras.reduce((s, _, i) => { const w = limitar(m + g[i]! * MAREA, 0, 100) / 100; return s + mide(anchos[i]!, w); }, 0);
      if (total > W) hi = m; else lo = m;
    }
    letras.forEach((_, i) => poner(i, 50 + limitar(lo + g[i]! * MAREA, 0, 100)));
  };
  const cuadro = (t: number) => {
    if (!vivo) return;
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (t - previo) / 1000); previo = t;
    if (scrollY > innerHeight) return;
    if (!conPuntero && u) meta = limitar(u.proyectar(u.planetas[4]!.grupo.position).x / innerWidth);
    const n = amortiguar(x, meta, 3.2, dt);
    if (Math.abs(n - x) > 0.0004) { x = n; repartir(); }
  };
  const mover = (e: PointerEvent) => { if (e.pointerType === 'mouse') { conPuntero = true; meta = e.clientX / innerWidth; } };
  const salir = () => { conPuntero = false; };
  const redim = () => { if (vivo) medir(); };
  void document.fonts.load("800 100px 'Anybody Orbital'").then(() => {
    if (!vivo) return;
    medir(); h1.classList.add('listo');
    if (!quieto()) { previo = performance.now(); raf = requestAnimationFrame(cuadro); }
  });
  let anchoPrevio = innerWidth;
  const porAncho = () => { if (innerWidth !== anchoPrevio) { anchoPrevio = innerWidth; redim(); } };
  addEventListener('resize', porAncho);
  if (conRaton()) { addEventListener('pointermove', mover, { passive: true }); document.addEventListener('pointerleave', salir); }
  return () => { vivo = false; cancelAnimationFrame(raf); removeEventListener('resize', porAncho); removeEventListener('pointermove', mover); document.removeEventListener('pointerleave', salir); };
}
