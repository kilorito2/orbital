import { limitar } from './movimiento';

/**
 * El sonido se sintetiza acá mismo: no hay grabaciones ni descargas. Está apagado hasta que alguien toca el botón,
 * y la elección se recuerda. Cada mundo suena a lo que es; en Escarcha, que no tiene aire, solo se oye tu respiración.
 */
type Mundo = 'carta' | 'brasa' | 'salina' | 'marea' | 'herrumbre' | 'coloso' | 'escarcha';
interface Lecho { salida: GainNode; fuerza(p: number): void; parar(): void }

const CLAVE = 'orbital-sonido', VOLUMEN = 0.5;
let ctx: AudioContext | null = null, maestro: GainNode, bruma: AudioBuffer, prendido = false;
let lugar: Mundo = 'carta', lecho: Lecho | null = null, sonando: Mundo | null = null, previa = 0;

/** Ruido grave que se repite sin costura: la materia prima del viento, el mar y la lava. */
function ruido(c: AudioContext) {
  const n = c.sampleRate * 6, cruce = c.sampleRate, b = c.createBuffer(2, n, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k), x = new Float32Array(n + cruce);
    for (let i = 0, y = 0; i < x.length; i++) { y = (y + 0.02 * (Math.random() * 2 - 1)) / 1.02; x[i] = y * 3.4; }
    for (let i = 0; i < n; i++) { const q = i / cruce; d[i] = q < 1 ? x[i]! * Math.sqrt(q) + x[n + i]! * Math.sqrt(1 - q) : x[i]!; }
  }
  return b;
}

/** Arma el lecho de un mundo. `fuerza` va de 0 a 1 con su momento propio: la ola se acerca, la tormenta tapa, la sonda se hunde. */
function armar(id: Mundo): Lecho {
  const c = ctx!, salida = c.createGain(), vivos: AudioScheduledSourceNode[] = [], relojes: number[] = [];
  salida.gain.value = 0; salida.connect(maestro);
  const viento = (tipo: BiquadFilterType, hz: number, q: number, vol: number, marcha = 1) => {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = bruma; s.loop = true; s.playbackRate.value = marcha; f.type = tipo; f.frequency.value = hz; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(salida); s.start(0, Math.random() * 5); vivos.push(s);
    return { f, g };
  };
  const tono = (hz: number, vol: number, tipo: OscillatorType = 'sine', desafina = 0) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = hz; o.detune.value = desafina; g.gain.value = vol;
    o.connect(g).connect(salida); o.start(); vivos.push(o); return { o, g };
  };
  /** Vaivén lento sobre cualquier parámetro. */
  const mecer = (a: AudioParam, hz: number, cuanto: number) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = cuanto; o.connect(g).connect(a); o.start(); vivos.push(o); };
  /** Algo suelto que pasa cada tanto. */
  const cada = (min: number, max: number, f: () => void) => { const k = relojes.length; const otra = () => { relojes[k] = window.setTimeout(() => { if (!document.hidden) f(); otra(); }, (min + Math.random() * (max - min)) * 1000); }; relojes.push(0); otra(); };
  const golpe = (hz: number, vol: number, dura: number, tipo: OscillatorType = 'sine') => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = tipo; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.55, t + dura);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(salida); o.start(t); o.stop(t + dura + 0.05);
  };
  const ir = (a: AudioParam, v: number, tau = 0.35) => a.setTargetAtTime(v, c.currentTime, tau);
  let fuerza: (p: number) => void = () => {};

  if (id === 'carta') {
    // Quinta abierta, muy grave, que late despacio: el pozo de la carta.
    const a = tono(55, 0.13), b = tono(82.4, 0.07, 'sine', 4), d = tono(110, 0.035, 'triangle', -5);
    mecer(a.g.gain, 0.07, 0.04); mecer(b.g.gain, 0.05, 0.03); mecer(d.g.gain, 0.031, 0.02); viento('lowpass', 240, 0.5, 0.12, 0.6);
    cada(5, 11, () => golpe([880, 1320, 990][Math.floor(Math.random() * 3)]!, 0.012, 2.4)); // una estrella
  } else if (id === 'brasa') {
    const r = viento('lowpass', 150, 0.9, 0.6, 0.7), s = viento('bandpass', 700, 0.7, 0.05); tono(41, 0.12); mecer(r.f.frequency, 0.11, 45);
    cada(0.25, 1.5, () => golpe(160 + Math.random() * 520, 0.03 + Math.random() * 0.045, 0.05 + Math.random() * 0.07, 'triangle')); // la costra se parte
    fuerza = (p) => { ir(r.g.gain, 0.6 + p * 0.5); ir(s.g.gain, 0.05 + p * 0.16); };
  } else if (id === 'salina') {
    const v = viento('bandpass', 950, 1.6, 0.3, 1.2); mecer(v.f.frequency, 0.09, 320); mecer(v.g.gain, 0.13, 0.12);
    cada(2.5, 6, () => { const n = [1046, 1174, 1568, 1760][Math.floor(Math.random() * 4)]!; golpe(n, 0.016, 3); golpe(n * 2.01, 0.006, 2); }); // cristales de sal
    fuerza = (p) => ir(v.g.gain, 0.3 + p * 0.22);
  } else if (id === 'marea') {
    const f = viento('lowpass', 420, 0.4, 0.42), e = viento('highpass', 1900, 0.3, 0.16, 1.4), h = viento('lowpass', 95, 1, 0.1, 0.6);
    mecer(f.g.gain, 0.105, 0.22); mecer(e.g.gain, 0.105, 0.1); mecer(f.f.frequency, 0.105, 170);
    fuerza = (p) => { ir(f.g.gain, 0.42 + p * 0.4); ir(e.g.gain, 0.16 + p * 0.2); ir(h.g.gain, 0.1 + p * 0.9); };
  } else if (id === 'herrumbre') {
    const v = viento('bandpass', 380, 2.6, 0.5), a = viento('highpass', 2600, 0.4, 0.05, 1.5), g = viento('lowpass', 130, 0.8, 0.12, 0.8);
    mecer(v.f.frequency, 0.08, 150); mecer(v.f.frequency, 0.23, 60); mecer(v.g.gain, 0.12, 0.2);
    fuerza = (p) => { ir(v.g.gain, 0.5 + p * 0.6); ir(a.g.gain, 0.05 + p * 0.3); ir(g.g.gain, 0.12 + p * 0.8); };
  } else if (id === 'coloso') {
    const a = tono(36.7, 0.22), b = tono(55, 0.07, 'triangle', 7), v = viento('lowpass', 200, 0.7, 0.55, 0.5); mecer(a.g.gain, 0.06, 0.07); mecer(v.f.frequency, 0.05, 80);
    cada(5, 11, () => golpe(60, 0.22, 2.8)); // truenos muy abajo
    fuerza = (p) => { ir(v.f.frequency, 200 + p * 260); ir(v.g.gain, 0.55 + p * 0.5); ir(b.g.gain, 0.07 + p * 0.06); };
  } else {
    // Sin aire no hay sonido: dentro del casco, inspirar y soltar.
    tono(49, 0.035); const aire = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); aire.buffer = bruma; aire.loop = true; aire.playbackRate.value = 1.7; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.value = 900; g.gain.value = 0;
    aire.connect(f).connect(g).connect(salida); aire.start(); vivos.push(aire);
    let apuro = 0;
    const respirar = () => {
      const t = c.currentTime + 0.05, k = 1 - apuro * 0.3;
      g.gain.cancelScheduledValues(t); f.frequency.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0.42, t, 0.45 * k); f.frequency.setTargetAtTime(1500, t, 0.5 * k); g.gain.setTargetAtTime(0.0, t + 1.5 * k, 0.16);
      g.gain.setTargetAtTime(0.5, t + 2.1 * k, 0.22); f.frequency.setTargetAtTime(620, t + 2.0 * k, 0.4); g.gain.setTargetAtTime(0.0, t + 2.7 * k, 0.6 * k);
      relojes[0] = window.setTimeout(respirar, 5400 * k);
    };
    relojes.push(0); respirar();
    fuerza = (p) => { apuro = p; };
  }
  return {
    salida, fuerza,
    parar() { relojes.forEach(clearTimeout); const t = c.currentTime; salida.gain.cancelScheduledValues(t); salida.gain.setTargetAtTime(0, t, 0.45); setTimeout(() => { vivos.forEach((s) => s.stop()); salida.disconnect(); }, 2600); },
  };
}

function poner() {
  if (!ctx || !prendido || sonando === lugar) return;
  lecho?.parar(); lecho = armar(lugar); sonando = lugar; previa = 0;
  lecho.salida.gain.setTargetAtTime(1, ctx.currentTime + 0.1, 0.7);
}
/** Dónde está quien mira. */
export function ambiente(id: string) { lugar = id as Mundo; poner(); }
/** Cuánto se está dentro del momento propio del mundo, de 0 a 1. */
export function intensidad(p: number) { if (!prendido || !lecho || p === previa || (Math.abs(p - previa) < 0.02 && p > 0 && p < 1)) return; previa = p; lecho.fuerza(p); }

type Efecto = 'cae' | 'dato' | 'lanza' | 'llega' | 'pierde' | 'cierra';
export function sonar(que: Efecto) {
  if (!ctx || !prendido || ctx.state !== 'running') return;
  const c = ctx, t = c.currentTime;
  const nota = (hz: number, a: number, vol: number, dura: number, en = 0, tipo: OscillatorType = 'sine') => {
    const o = c.createOscillator(), g = c.createGain(), s = t + en; o.type = tipo; o.frequency.setValueAtTime(hz, s); o.frequency.exponentialRampToValueAtTime(a, s + dura);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + Math.min(0.05, dura * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, s + dura); o.connect(g).connect(maestro); o.start(s); o.stop(s + dura + 0.05);
  };
  const soplo = (de: number, a: number, vol: number, dura: number) => {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruma; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dura * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    s.connect(f).connect(g).connect(maestro); s.start(t, Math.random() * 4); s.stop(t + dura + 0.05);
  };
  if (que === 'cae') { nota(118, 27, 0.55, 2.1); soplo(260, 1500, 0.9, 1.9); nota(34, 26, 0.6, 1.1, 1.45); } // duda, se precipita y frena: igual que la cámara
  else if (que === 'dato') { nota(1480, 1500, 0.022, 0.16); nota(2220, 2200, 0.012, 0.22, 0.05); }
  else if (que === 'lanza') { nota(190, 520, 0.12, 0.5, 0, 'triangle'); soplo(400, 2200, 0.4, 0.7); }
  else if (que === 'pierde') nota(330, 82, 0.1, 1.6, 0, 'triangle');
  else for (const [k, hz] of (que === 'llega' ? [330, 495, 660] : [220, 330, 440, 660]).entries()) nota(hz, hz, 0.07, 2.2, k * 0.09);
}

const botones = () => document.querySelectorAll<HTMLButtonElement>('.sonido');
/** Al cambiar de página la barra se rearma: el botón vuelve a decir cómo está. */
export const ponerBoton = () => botones().forEach((b) => b.setAttribute('aria-pressed', String(prendido)));

async function prender(v: boolean) {
  prendido = v; ponerBoton();
  try { localStorage.setItem(CLAVE, v ? '1' : '0'); } catch { /* sin almacenamiento, dura lo que la visita */ }
  if (v && !ctx) {
    ctx = new AudioContext(); bruma = ruido(ctx); maestro = ctx.createGain(); maestro.gain.value = 0;
    const freno = ctx.createDynamicsCompressor(); freno.threshold.value = -14; freno.ratio.value = 6;
    maestro.connect(freno).connect(ctx.destination);
  }
  if (!ctx) return;
  const c = ctx;
  if (v) { await c.resume(); poner(); }
  maestro.gain.cancelScheduledValues(c.currentTime); maestro.gain.setTargetAtTime(prendido ? VOLUMEN : 0, c.currentTime, prendido ? 0.5 : 0.12);
  if (!v) setTimeout(() => { if (!prendido) void c.suspend(); }, 700);
}

export function iniciarSonido() {
  document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('.sonido')) void prender(ctx ? !prendido : true); });
  document.addEventListener('visibilitychange', () => { if (ctx && prendido) void (document.hidden ? ctx.suspend() : ctx.resume()); });
  let antes = false;
  try { antes = localStorage.getItem(CLAVE) === '1'; } catch { /* apagado */ }
  if (!antes) return;
  // El navegador no deja sonar nada antes del primer gesto: quien ya lo había elegido lo oye al tocar o apretar una tecla.
  prendido = true; ponerBoton();
  const primero = (e: Event) => { for (const ev of ['pointerup', 'keydown']) removeEventListener(ev, primero, true); if (!(e.target as Element).closest?.('.sonido') && prendido) void prender(true); };
  for (const ev of ['pointerup', 'keydown']) addEventListener(ev, primero, true);
}

/** Para las pruebas: cuánto suena ahora mismo, de 0 a 1. */
export async function escuchar(ms = 400) {
  if (!ctx) return 0;
  const a = ctx.createAnalyser(), d = new Float32Array(a.fftSize); maestro.connect(a);
  let max = 0; const t0 = performance.now();
  while (performance.now() - t0 < ms) { await new Promise((ok) => setTimeout(ok, 30)); a.getFloatTimeDomainData(d); for (const v of d) max = Math.max(max, Math.abs(v)); }
  maestro.disconnect(a);
  return limitar(max);
}
