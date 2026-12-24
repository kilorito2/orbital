import * as THREE from 'three';
import { amortiguar, limitar } from '../movimiento';
import { MOMENTOS, TRAMOS, suave, type Momento, type Toma } from './momentos';
import { COPOS, FUNDE } from './momentos.glsl';
import { hueco } from './planeta';

/** Dibuja el momento de un mundo (ver momentos.ts) en su propio lienzo, a la resolución de la pantalla, y lo funde sobre el planeta. */
const N = 64;
/** Azar con semilla: el terreno es siempre el mismo, y cada toma se pudo componer mirándola. */
function dado(s: number) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Ruido que se repite sin costura en las tres direcciones. Se arma de a rebanadas para no trabar la página. */
async function ruido() {
  const al = dado(11), datos = new Uint8Array(N * N * N), octavas = [4, 8, 16].map((c) => ({ c, v: Float32Array.from({ length: c ** 3 }, al) }));
  const s = (x: number) => x * x * (3 - 2 * x);
  for (let z = 0, q = 0; z < N; z++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
      let suma = 0, peso = 0.57;
      for (const { c, v } of octavas) {
        const X = (x / N) * c, Y = (y / N) * c, Z = (z / N) * c, i = X | 0, j = Y | 0, k = Z | 0, fx = s(X - i), fy = s(Y - j), fz = s(Z - k), i1 = (i + 1) % c, j1 = ((j + 1) % c) * c, k1 = ((k + 1) % c) * c * c, j0 = j * c, k0 = k * c * c;
        const f = (a: number, b: number) => (v[i + a + b]! * (1 - fx) + v[i1 + a + b]! * fx);
        suma += peso * ((f(j0, k0) * (1 - fy) + f(j1, k0) * fy) * (1 - fz) + (f(j0, k1) * (1 - fy) + f(j1, k1) * fy) * fz);
        peso *= 0.5;
      }
      datos[q] = limitar(suma) * 255;
    }
    if (z % 8 === 7) await new Promise((ok) => setTimeout(ok));
  }
  const t = new THREE.Data3DTexture(datos, N, N, N);
  t.format = THREE.RedFormat; t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

/** Azar para el relieve: cada texel trae también a sus tres vecinos, así una lectura alcanza para interpolar. */
function azar() {
  const n = 256, al = dado(7), v = Uint8Array.from({ length: n * n }, () => al() * 256), d = new Uint8Array(n * n * 4);
  for (let y = 0, q = 0; y < n; y++) for (let x = 0; x < n; x++, q += 4) { const x1 = (x + 1) % n, y1 = ((y + 1) % n) * n; d[q] = v[y * n + x]!; d[q + 1] = v[y * n + x1]!; d[q + 2] = v[y1 + x]!; d[q + 3] = v[y1 + x1]!; }
  const t = new THREE.DataTexture(d, n, n); t.needsUpdate = true; // se lee con texelFetch: sin filtro ni mipmaps
  return t;
}
/** Las dos texturas de ruido se comparten entre todos los momentos. */
let volumen: Promise<THREE.Data3DTexture> | null = null, plano: THREE.DataTexture | null = null;

const PLANO = 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,0.,1.); }';
/** El pase previo dibuja un punto cada tantos píxeles y deja dicho desde dónde vale la pena buscar el terreno. */
const BLOQUE = 8;

export class Escenario {
  /** Avance de 0 a 1 que pone el scroll. */
  p = 0;
  lista = false;
  /** Parte de la resolución de la pantalla que se dibuja: 1 es nativa. Solo baja si la placa no llega, y vuelve a subir. */
  nitidez = 1;
  private m: Momento;
  private lienzo = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
  private previa: THREE.WebGLRenderTarget | null = null;
  private camara = new THREE.Camera();
  private toma: Toma = { ojo: new THREE.Vector3(), x: new THREE.Vector4(), cabeceo: 0, lado: 0, copos: 1 };
  private u: Record<string, THREE.IUniform>;
  private escena = new THREE.Scene(); private busca = new THREE.Scene(); private encima = new THREE.Scene();
  private meta = 0; private mouse = 0; private quieta = true; private antes = 0; private entra = 0;
  private rayo = 0; private espera = 2; private pide: Promise<void> | null = null;

  constructor(readonly id: string) {
    const m = (this.m = MOMENTOS[id]!), c = m.copos;
    this.u = {
      uRuido: { value: null }, uAzar: { value: null }, uPrevia: { value: null }, uHayPrevia: { value: 0 }, uBloque: { value: new THREE.Vector2(1, 1) }, uOjo: { value: this.toma.ojo }, uX: { value: this.toma.x }, uVelo: { value: new THREE.Vector3(...m.velo) }, uPen: { value: m.pen }, uP: { value: 0 },
      uHondo: { value: 0 }, uTiempo: { value: 0 }, uCabeceo: { value: 0.3 }, uLado: { value: 0 }, uGrano: { value: 0 }, uAspecto: { value: 1 }, uRayo: { value: new THREE.Vector4() },
      uImagen: { value: this.lienzo.texture }, uAlfa: { value: 0 },
      uCorre: { value: 0 }, uVel: { value: c?.vel ?? 0 }, uCostado: { value: c?.costado ? 1 : 0 }, uCopo: { value: new THREE.Vector4(...(c ? [...c.color, c.fuerza] : [0, 0, 0, 0]) as [number, number, number, number]) },
    };
    const tapa = new THREE.BufferGeometry();
    tapa.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const poner = (en: THREE.Scene, fragmentShader: string, transparent: boolean, defines?: Record<string, number>) => { const q = new THREE.Mesh(tapa, new THREE.ShaderMaterial({ vertexShader: PLANO, fragmentShader, uniforms: this.u, transparent, defines: defines ?? {}, depthTest: false, depthWrite: false })); q.frustumCulled = false; en.add(q); };
    poner(this.escena, m.frag, false); poner(this.encima, FUNDE, true);
    if (m.terreno) {
      poner(this.busca, m.frag, false, { PREVIA: 1 });
      this.previa = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.u.uPrevia!.value = this.previa.texture;
    }
    if (c) {
      const pos: number[] = [], cola: number[] = [], al = dado(3);
      for (let k = 0; k < 260; k++) { const x = (al() - 0.5) * 16, y = al() * 16, z = -al() * 9; pos.push(x, y, z, x, y, z); cola.push(0, 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCola', new THREE.Float32BufferAttribute(cola, 1));
      const copos = new THREE.LineSegments(g, new THREE.ShaderMaterial({ vertexShader: COPOS, fragmentShader: 'varying float vA; uniform float uAlfa; uniform vec4 uCopo; void main(){ gl_FragColor=vec4(uCopo.rgb,vA*uCopo.a*uAlfa); }', uniforms: this.u, transparent: true, depthTest: false, depthWrite: false }));
      copos.frustumCulled = false; copos.renderOrder = 1; this.encima.add(copos);
    }
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.meta = (e.clientX / innerWidth - 0.5) * 0.3; }, { passive: true });
  }

  /** Compila sin trabar la página y prueba la placa una vez, para arrancar ya en la resolución más alta que sostiene. */
  preparar(r: THREE.WebGLRenderer, w: number, h: number) {
    return (this.pide ??= (async () => {
      await hueco(0);
      if (!plano) r.initTexture((plano = azar()));
      this.u.uAzar!.value = plano;
      if (this.m.volumen) { const t = await (volumen ??= ruido()); r.initTexture(t); this.u.uRuido!.value = t; }
      const gl = r.getContext();
      if (this.previa && !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) this.previa = null;
      // Cada escena se compila para el lienzo donde se va a dibujar: si no, el programa es otro y el primer cuadro se traba.
      const compilar = (e: THREE.Scene, en: THREE.WebGLRenderTarget | null) => { r.setRenderTarget(en); const q = r.compileAsync(e, this.camara); r.setRenderTarget(null); return q; };
      await Promise.all([compilar(this.escena, this.lienzo), compilar(this.encima, null), ...(this.previa ? [compilar(this.busca, this.previa)] : [])]);
      await hueco(0);
      this.probar(r, w, h);
      this.lista = true;
    })().catch(() => { this.pide = null; })); // sin esto se sigue viendo el planeta, y el texto se lee igual
  }
  /** Se mide en chico y en más chico: la diferencia es lo que cuesta cada píxel, sin lo que se paga igual por preguntar. */
  private probar(r: THREE.WebGLRenderer, w: number, h: number) {
    const gl = r.getContext(), px = new Uint8Array(4), p = this.p, alto = (W: number) => Math.max(2, Math.round((W * h) / w));
    const medir = (W: number, veces = [0.3, 0.6, 0.85]) => { const t = performance.now(); for (const x of veces) { this.p = x; this.pintar(r, W, alto(W), w / h, 0); r.setRenderTarget(this.lienzo); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); r.setRenderTarget(null); } return (performance.now() - t) / veces.length; };
    medir(512, [0.3]); medir(128, [0.3]); // los primeros cargan el programa en la placa: no cuentan
    const chico = medir(128), medio = medir(512), dpr = r.getPixelRatio(), entero = chico + (Math.max(0, medio - chico) * (w * h * dpr * dpr)) / (512 * alto(512) - 128 * alto(128));
    this.nitidez = limitar(Math.sqrt(23 / entero), 0.5, 1); this.p = p; this.quieta = true;
  }

  /** Cuánto tapa al planeta: con 1 no hace falta dibujar nada más. */
  get alfa() { return this.lista ? this.entra * suave(TRAMOS.entra[0], TRAMOS.entra[1], this.p) * (1 - suave(TRAMOS.sale[0], TRAMOS.sale[1], this.p)) : 0; }
  /** Si termina de prepararse cuando ya le toca, aparece de a poco. */
  esperar(dt: number) { if (this.lista && this.entra < 1) this.entra = this.p < TRAMOS.entra[0] ? 1 : Math.min(1, this.entra + dt * 1.8); }

  private pintar(r: THREE.WebGLRenderer, W: number, H: number, aspecto: number, dt: number) {
    const u = this.u, m = this.m, t = this.toma;
    if (this.lienzo.width !== W || this.lienzo.height !== H) this.lienzo.setSize(W, H);
    this.mouse = amortiguar(this.mouse, this.meta, 3, dt); t.lado = 0; t.copos = 1; m.toma(this.p, t);
    const hondo = -t.ojo.y;
    if (this.quieta) { u.uCabeceo!.value = t.cabeceo; this.antes = hondo; this.quieta = false; }
    u.uCabeceo!.value = amortiguar(u.uCabeceo!.value, t.cabeceo, m.sigue ?? 6, dt); u.uLado!.value = t.lado + this.mouse;
    u.uAspecto!.value = aspecto; u.uP!.value = this.p; u.uTiempo!.value += dt; u.uGrano!.value = (u.uGrano!.value + 0.618034) % 1;
    if (m.copos) u.uCopo!.value.w = m.copos.fuerza * t.copos;
    if (this.id === 'coloso') {
      u.uHondo!.value = hondo;
      if (dt) u.uCorre!.value = amortiguar(u.uCorre!.value, limitar(Math.abs(hondo - this.antes) / dt / 6), 5, dt);
      this.antes = hondo;
      // Relámpagos: uno cada varios segundos y sin destello brusco.
      const q = u.uRayo!.value as THREE.Vector4;
      this.rayo = Math.max(0, this.rayo - dt * 0.9);
      if ((this.espera -= dt) < 0 && hondo > 27 && hondo < 47) { this.espera = 2.6 + Math.random() * 3; this.rayo = 1; q.set(4 + Math.random() * 10, -5 - Math.random() * 5, -12 - Math.random() * 9, 0); }
      q.w = Math.sin(this.rayo * Math.PI) * 0.9;
    }
    if (this.previa) {
      const a = Math.ceil(W / BLOQUE), b = Math.ceil(H / BLOQUE);
      if (this.previa.width !== a || this.previa.height !== b) this.previa.setSize(a, b);
      u.uBloque!.value.set((a * BLOQUE) / W, (b * BLOQUE) / H); u.uHayPrevia!.value = 0; u.uPrevia!.value = null;
      r.setRenderTarget(this.previa); r.render(this.busca, this.camara); u.uPrevia!.value = this.previa.texture; u.uHayPrevia!.value = 1;
    }
    r.setRenderTarget(this.lienzo); r.render(this.escena, this.camara); r.setRenderTarget(null);
  }

  dibujar(r: THREE.WebGLRenderer, w: number, h: number, dt: number, alfa: number) {
    const e = r.getPixelRatio() * this.nitidez;
    this.pintar(r, Math.max(2, Math.floor(w * e)), Math.max(2, Math.floor(h * e)), w / h, dt); this.u.uAlfa!.value = alfa;
    const auto = r.autoClear; r.autoClear = false; r.render(this.encima, this.camara); r.autoClear = auto;
  }
  /** La próxima vez entra sin arrastrar el cabeceo de esta. */
  soltar() { this.quieta = true; }
}
