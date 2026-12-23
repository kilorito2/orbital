import type { Universo } from '../escena/universo';
import { DIAS_POR_UNIDAD, GM, mundos } from '../datos.mjs';
import { amortiguar, limitar, quieto, separar } from '../movimiento';
import { ESTACION, estacion, posicion, type Punto } from '../escena/kepler';

const MAX = 300, PASO = 0.02, RITMO = 5; // unidades de carta por segundo
const V_KMS = 30 / Math.sqrt(GM / 5.6); // la órbita de Marea va a unos 30 km/s
const FUERZA_MAX = 0.62;
const R_SOL = 0.55, BORDE = 26;
const enColor = '#ff7a4d';

interface Sonda { x: number; z: number; vx: number; vz: number; viva: boolean }

/**
 * Aceleración sobre una sonda: Áncora más los seis mundos en su posición de ese instante.
 * La sonda no tiene masa suficiente para mover a nadie, así que es una partícula de prueba.
 */
const cuerpos: Punto[] = mundos.map(() => ({ x: 0, z: 0 }));
let ax = 0, az = 0;
function acelerar(x: number, z: number) {
  const r2 = x * x + z * z + 0.01, k = GM / (r2 * Math.sqrt(r2));
  ax = -x * k; az = -z * k;
  for (let i = 0; i < 6; i++) {
    const c = cuerpos[i]!, dx = c.x - x, dz = c.z - z, d2 = dx * dx + dz * dz + 0.004, q = mundos[i]!.carta.gm / (d2 * Math.sqrt(d2));
    ax += dx * q; az += dz * q;
  }
}
const mover = (t: number) => { for (let i = 0; i < 6; i++) posicion(i, t, cuerpos[i]!); };
/** Verlet de velocidad: conserva la energía, así las órbitas no se inflan solas. */
function avanzar(s: Sonda, dt: number) {
  acelerar(s.x, s.z);
  const hx = s.vx + ax * dt * 0.5, hz = s.vz + az * dt * 0.5;
  s.x += hx * dt; s.z += hz * dt;
  acelerar(s.x, s.z);
  s.vx = hx + ax * dt * 0.5; s.vz = hz + az * dt * 0.5;
}
/** -1 sigue, 0–5 tocó un mundo, 6 cayó en Áncora, 7 se fue. */
function choque(s: Sonda): number {
  const r = Math.hypot(s.x, s.z);
  if (r < R_SOL) return 6;
  if (r > BORDE) return 7;
  for (let i = 0; i < 6; i++) if (Math.hypot(cuerpos[i]!.x - s.x, cuerpos[i]!.z - s.z) < mundos[i]!.carta.r * 1.05) return i;
  return -1;
}

export function gravedad(u: Universo | null): () => void {
  const $ = <E extends Element>(q: string) => document.querySelector<E>(q)!;
  const lienzo = $<HTMLCanvasElement>('#trazos'), ctx = lienzo.getContext('2d')!, mesa = $<HTMLElement>('.mesa');
  const rumbo = $<HTMLInputElement>('#rumbo'), fuerza = $<HTMLInputElement>('#fuerza'), form = $<HTMLFormElement>('#lanzador'), botonEnjambre = $<HTMLButtonElement>('#enjambre');
  const oRumbo = $('#o-rumbo'), oFuerza = $('#o-fuerza'), lDias = $('#l-dias'), lVel = $('#l-vel'), lRoce = $('#l-roce'), parte = $<HTMLElement>('#parte');
  const nombres = [...document.querySelectorAll<HTMLElement>('.nombres-mesa li')], cajas = nombres.map((el) => ({ x: 0, y: 0, w: el.offsetWidth, dy: 0 }));
  if (!u) {
    if (document.documentElement.classList.contains('sin-escena')) parte.textContent = 'La simulación necesita WebGL y este navegador no lo tiene activado.';
    form.querySelectorAll('input,button').forEach((e) => ((e as HTMLInputElement).disabled = true));
    return () => {};
  }
  form.querySelectorAll('input,button').forEach((e) => ((e as HTMLInputElement).disabled = false));
  parte.textContent = 'Lista en la Estación Cero.';
  const fin: Array<() => void> = [];
  const oir = (el: EventTarget, ev: string, f: (e: any) => void, o?: AddEventListenerOptions) => { el.addEventListener(ev, f, o); fin.push(() => el.removeEventListener(ev, f, o)); };

  let w = 0, h = 0, dpr = 1;
  // La cámara es cenital: carta y pantalla se relacionan con una escala y un origen.
  let esc = 1, ox = 0, oy = 0, asentada = false;
  const v = u.sol.value.clone();
  const calibrar = () => { const o = u.proyectar(v.set(0, 0, 0)), p = u.proyectar(v.set(10, 0, 0)); const e = Math.hypot(p.x - o.x, p.y - o.y) / 10; asentada = Math.abs(e - esc) < 0.02 && Math.abs(o.x - ox) < 0.3 && Math.abs(o.y - oy) < 0.3; esc = e; ox = o.x; oy = o.y; };
  const medir = () => { w = lienzo.clientWidth; h = lienzo.clientHeight; dpr = Math.min(2, devicePixelRatio); lienzo.width = w * dpr; lienzo.height = h * dpr; huella.width = w * dpr; huella.height = h * dpr; };
  const X = (x: number) => ox + x * esc, Y = (z: number) => oy + z * esc;

  // Las estelas del enjambre se acumulan en un lienzo aparte que se va borrando.
  const huella = document.createElement('canvas'), hx = huella.getContext('2d')!;
  medir();
  oir(window, 'resize', medir);

  let sonda: Sonda | null = null, t0 = 0, roces = new Set<number>(), enjambre: Sonda[] = [], llegadas = new Array<number>(8).fill(0);
  let traza: number[] = [], sobra = 0, apuntando = false, previsto: number[] = [], prevFin = -1, sucio = true;
  const punta = { x: 0, z: 0 };

  const empujon = () => {
    const e = estacion(u.tiempo), base = Math.atan2(-e.vz, e.vx), a = base + (rumbo.valueAsNumber * Math.PI) / 180, f = (fuerza.valueAsNumber / 100) * FUERZA_MAX;
    return { x: e.x, z: e.z, vx: e.vx + Math.cos(a) * f, vz: e.vz - Math.sin(a) * f, viva: true } satisfies Sonda;
  };
  const prever = () => {
    const s = empujon(); let t = u.tiempo; previsto = [s.x, s.z]; prevFin = -1;
    for (let k = 1; k <= 2600; k++) {
      t += PASO; mover(t); avanzar(s, PASO);
      if (k % 6 === 0) previsto.push(s.x, s.z);
      const c = choque(s); if (c >= 0) { prevFin = c; previsto.push(s.x, s.z); break; }
    }
    mover(u.tiempo);
    sucio = false;
  };
  /** Primer rumbo: busca uno que llegue a un mundo, para que la primera sonda enseñe algo. */
  const sugerir = () => {
    let mejor = 0;
    for (let f = 14; f <= 50; f += 6) for (let a = -40; a <= 40; a += 8) {
      rumbo.value = String(a); fuerza.value = String(f); prever();
      const pasos = previsto.length / 2;
      // Ni un tropiezo inmediato ni una espera eterna; Coloso y Escarcha son los viajes más vistosos.
      if (prevFin >= 0 && prevFin < 6 && pasos > 90 && pasos < 330) { const n = pasos + (prevFin >= 4 ? 200 : 0); if (n > mejor) { mejor = n; elegido = [a, f]; } }
    }
    rumbo.value = String(elegido[0]); fuerza.value = String(elegido[1]);
  };
  let elegido: [number, number] = [12, 24];
  const textos = () => { oRumbo.textContent = `${rumbo.value}°`; oFuerza.textContent = `${((fuerza.valueAsNumber / 100) * FUERZA_MAX * V_KMS).toFixed(1).replace('.', ',')} km/s`; sucio = true; };
  mover(u.tiempo); sugerir(); textos();

  const decir = (html: string) => { parte.innerHTML = html; };
  const dias = () => Math.round((u.tiempo - t0) * DIAS_POR_UNIDAD);
  const enDias = (d: number) => (d > 730 ? `${(d / 365.25).toFixed(1).replace('.', ',')} años` : `${d} días`);

  const lanzar = () => { enjambre = []; sonda = empujon(); t0 = u.tiempo; roces = new Set(); traza = [sonda.x, sonda.z]; sobra = 0; lRoce.textContent = 'Nada todavía'; decir('En caída libre.'); hx.clearRect(0, 0, huella.width, huella.height); };
  const soltarEnjambre = () => {
    sonda = null; traza = []; llegadas.fill(0); t0 = u.tiempo; sobra = 0;
    const n = u.movil ? 160 : MAX, base = empujon(), e = estacion(u.tiempo);
    const f = Math.hypot(base.vx - e.vx, base.vz - e.vz), a = Math.atan2(base.vz - e.vz, base.vx - e.vx);
    // Un abanico de 40°: las vecinas salen casi idénticas y aun así acaban en sitios opuestos.
    enjambre = Array.from({ length: n }, (_, k) => { const q = k / (n - 1) - 0.5, b = a + q * 0.7, g = f * (1 + Math.sin(k * 2.4) * 0.1); return { x: e.x, z: e.z, vx: e.vx + Math.cos(b) * g, vz: e.vz + Math.sin(b) * g, viva: true }; });
    hx.clearRect(0, 0, huella.width, huella.height);
    lRoce.textContent = '—'; decir(`${n} sondas en abanico.`);
  };
  oir(form, 'submit', (e: Event) => { e.preventDefault(); lanzar(); });
  oir(botonEnjambre, 'click', soltarEnjambre);
  oir(rumbo, 'input', () => { sonda = null; enjambre = []; textos(); }); oir(fuerza, 'input', () => { sonda = null; enjambre = []; textos(); });

  // Tirar de la sonda: la flecha sale hacia donde apuntas.
  const aCarta = (e: PointerEvent) => { const r = lienzo.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / esc, z: (e.clientY - r.top - oy) / esc }; };
  const LARGO = 5; // unidades de carta que equivalen al empujón máximo
  const apuntar = () => {
    const e = estacion(u.tiempo), dx = punta.x - e.x, dz = punta.z - e.z, base = Math.atan2(-e.vz, e.vx);
    let a = ((Math.atan2(-dz, dx) - base) * 180) / Math.PI; a = ((((a + 180) % 360) + 360) % 360) - 180;
    rumbo.value = String(Math.round(a)); fuerza.value = String(Math.round(limitar(Math.hypot(dx, dz) / LARGO) * 100)); textos();
  };
  oir(lienzo, 'pointerdown', (e: PointerEvent) => {
    const p = aCarta(e), s = estacion(u.tiempo);
    if (e.button || Math.hypot(p.x - s.x, p.z - s.z) * esc > 48) return;
    e.preventDefault(); apuntando = true; sonda = null; enjambre = []; Object.assign(punta, p); lienzo.setPointerCapture(e.pointerId); mesa.classList.add('apuntando');
  });
  oir(lienzo, 'pointermove', (e: PointerEvent) => {
    const p = aCarta(e);
    if (apuntando) { Object.assign(punta, p); apuntar(); return; }
    const s = estacion(u.tiempo); lienzo.style.cursor = Math.hypot(p.x - s.x, p.z - s.z) * esc < 48 ? 'grab' : '';
  });
  // Bloquea el scroll solo si el dedo empezó sobre la sonda.
  oir(lienzo, 'touchmove', (e: TouchEvent) => { if (apuntando) e.preventDefault(); }, { passive: false });
  const alzar = (lanza: boolean) => { if (!apuntando) return; apuntando = false; mesa.classList.remove('apuntando'); if (lanza && fuerza.valueAsNumber > 3) lanzar(); };
  oir(lienzo, 'pointerup', () => alzar(true)); oir(lienzo, 'pointercancel', () => alzar(false));

  const final = (c: number) => {
    const d = enDias(dias());
    if (c < 6) decir(`Llegaste a ${mundos[c]!.nombre} en ${d}, con un solo empujón. <a href="/${mundos[c]!.id}/">Bajar a ${mundos[c]!.nombre}</a>`);
    else decir(c === 6 ? `Áncora se quedó con tu sonda a los ${d}. Prueba con menos ángulo hacia dentro.` : `Tu sonda dejó el sistema a los ${d}. No volverá, pero tampoco se detendrá.`);
  };

  const simular = (dt: number) => {
    // La simulación lleva su propio reloj: el mapa avanza exactamente lo mismo que las sondas.
    sobra += dt * RITMO * (enjambre.length ? 1.7 : 1);
    let n = Math.min(30, Math.floor(sobra / PASO)); sobra -= n * PASO;
    while (n-- > 0) {
      u.tiempo += PASO; mover(u.tiempo);
      if (sonda?.viva) {
        avanzar(sonda, PASO);
        for (let i = 0; i < 6; i++) if (!roces.has(i) && Math.hypot(cuerpos[i]!.x - sonda.x, cuerpos[i]!.z - sonda.z) < mundos[i]!.carta.r * 2 + 0.45) { roces.add(i); lRoce.textContent = [...roces].map((k) => mundos[k]!.nombre).join(', '); }
        const c = choque(sonda);
        if (c >= 0) { sonda.viva = false; traza.push(sonda.x, sonda.z); final(c); }
        if (n % 3 === 0) { traza.push(sonda.x, sonda.z); if (traza.length > 9000) traza.splice(0, 2); }
      }
      for (const s of enjambre) if (s.viva) { avanzar(s, PASO); const c = choque(s); if (c >= 0) { s.viva = false; llegadas[c]!++; } }
    }
  };

  let reloj = 0, borrar = 0;
  const resumen = () => {
    const vivas = enjambre.filter((s) => s.viva).length, t = mundos.map((m, i) => (llegadas[i] ? `${m.nombre} ${llegadas[i]}` : '')).filter(Boolean);
    if (llegadas[6]) t.push(`Áncora ${llegadas[6]}`); if (llegadas[7]) t.push(`se fueron ${llegadas[7]}`);
    if (!vivas) decir(`Ninguna sigue cayendo. ${t.join(', ')}.`);
    else if (t.length) decir(`${vivas} siguen cayendo. ${t.join(', ')}.`);
  };

  const antes = u.velocidad; u.velocidad = 0;
  fin.push(() => { u.velocidad = antes; });

  fin.push(u.alCuadro((dt) => {
    calibrar();
    const calma = quieto();
    if (!apuntando && dt) {
      if (sonda?.viva || enjambre.length) simular(calma ? dt * 2 : dt);
    }
    mover(u.tiempo);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    mesa.classList.toggle('lista', asentada);
    if (!asentada) return;
    const e = estacion(u.tiempo);
    cajas.forEach((q, i) => { const c = cuerpos[i]!; q.x = X(c.x); q.y = Y(c.z) + mundos[i]!.carta.r * esc + 6; });
    separar(cajas, 17, dt);
    nombres.forEach((el, i) => { const q = cajas[i]!; el.style.transform = `translate(${q.x.toFixed(1)}px,${(q.y + q.dy).toFixed(1)}px)`; });

    // Órbita de la estación
    ctx.strokeStyle = 'rgba(255,122,77,.35)'; ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.arc(ox, oy, ESTACION.r * esc, 0, 7); ctx.stroke(); ctx.setLineDash([]);

    if (enjambre.length) {
      // Se borra a saltos de una décima: con pasos más finos el redondeo a 8 bits deja un velo gris.
      if ((borrar += dt) > 0.1) { hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalCompositeOperation = 'destination-out'; hx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-1.1 * borrar)})`; hx.fillRect(0, 0, huella.width, huella.height); borrar = 0; }
      hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.globalCompositeOperation = 'source-over'; hx.fillStyle = enColor;
      for (const s of enjambre) if (s.viva) hx.fillRect(X(s.x) - 0.7, Y(s.z) - 0.7, 1.5, 1.5);
      ctx.drawImage(huella, 0, 0, w, h);
      if ((reloj += dt) > 0.5) { reloj = 0; resumen(); }
    }
    if (traza.length > 3) {
      ctx.strokeStyle = enColor; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let k = 0; k < traza.length; k += 2) ctx.lineTo(X(traza[k]!), Y(traza[k + 1]!));
      ctx.stroke();
    }
    if (!sonda && !enjambre.length) {
      if (sucio) prever();
      ctx.fillStyle = enColor;
      for (let k = 0, n = previsto.length; k < n; k += 4) { ctx.globalAlpha = 0.9 * (1 - (k / n) * 0.75); ctx.beginPath(); ctx.arc(X(previsto[k]!), Y(previsto[k + 1]!), 1.4, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (prevFin >= 0 && prevFin < 6) { const n = previsto.length; ctx.strokeStyle = enColor; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(previsto[n - 2]!), Y(previsto[n - 1]!), 13, 0, 7); ctx.stroke(); }
      const s = empujon(), L = LARGO * esc / FUERZA_MAX, x1 = X(e.x), y1 = Y(e.z), x2 = x1 + (s.vx - e.vx) * L, y2 = y1 + (s.vz - e.vz) * L, a = Math.atan2(y2 - y1, x2 - x1);
      ctx.strokeStyle = enColor; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.moveTo(x2 - 9 * Math.cos(a - 0.5), y2 - 9 * Math.sin(a - 0.5)); ctx.lineTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(a + 0.5), y2 - 9 * Math.sin(a + 0.5)); ctx.stroke();
    }
    // Estación y sonda
    const pulso = calma ? 0 : (performance.now() / 1800) % 1;
    if (!sonda && !enjambre.length && !apuntando) { ctx.strokeStyle = `rgba(255,122,77,${0.7 * (1 - pulso)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(e.x), Y(e.z), 8 + pulso * 16, 0, 7); ctx.stroke(); }
    ctx.fillStyle = sonda || enjambre.length ? 'rgba(255,122,77,.5)' : enColor; ctx.beginPath(); ctx.arc(X(e.x), Y(e.z), 6, 0, 7); ctx.fill();
    if (sonda) {
      const x = X(sonda.x), y = Y(sonda.z);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
      if (!sonda.viva) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke(); }
    }
    if (sonda?.viva || enjambre.length) lDias.textContent = enDias(dias());
    const q = sonda ?? empujon();
    if (!enjambre.length) { suave = amortiguar(suave, Math.hypot(q.vx, q.vz) * V_KMS, 12, dt || 1); lVel.textContent = `${suave.toFixed(0)} km/s`; }
  }));
  let suave = 30;
  return () => fin.forEach((f) => f());
}
