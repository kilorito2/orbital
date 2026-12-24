import * as THREE from 'three';
import { GM, mundos } from '../datos.mjs';
import { CAER, T, amortiguar, gsap, limitar, mezclar, quieto } from '../movimiento';
import { Planeta, cargas, compartidos } from './planeta';
import { anomalia, posicion, puntoOrbita } from './kepler';
import { FRAG_ESTRELLA, VERT_PLANETA } from './glsl';
import { ORBITA, trazar } from './vuelo';
import { Escenario } from './escenario';
import { cercania } from './momentos';

export type Pose =
  | { tipo: 'mapa' }
  | { tipo: 'cenit' }
  | { tipo: 'mundo'; i: number }
  /** `plano`: en la portada el mundo se ve más de cerca; con «tiro» deja sitio para una órbita entera a su alrededor. */
  | { tipo: 'asoma'; i: number; plano?: 'tiro' | 'lista' };

interface Encuadre { x: number; y: number; z: number; dist: number; az: number; inc: number; ox: number; oy: number;
  /** Ángulo entre la vertical y la mirada (0 = al centro), desvío lateral y apertura de la lente. */
  cab: number; rumbo: number; fov: number }
const FRENTE = { cab: 0, rumbo: 0, fov: 30 };
/** Ángulo de la cámara respecto de la luz, al llegar a un mundo y cuando solo se asoma. */
const FRENTE_MUNDO = -0.85, FRENTE_ASOMA = -1.15;

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;

const ARRIBA = new THREE.Vector3(), NORTE = new THREE.Vector3(), ESTE = new THREE.Vector3(), MIRA = new THREE.Vector3();

export class Universo {
  readonly renderer: THREE.WebGLRenderer;
  readonly camara = new THREE.PerspectiveCamera(30, 1, 0.02, 400);
  readonly planetas: Planeta[];
  readonly sol = { value: new THREE.Vector3(1, 0, 0) };
  private escena = new THREE.Scene();
  private pose: Pose = { tipo: 'mapa' };
  private desde: Encuadre | null = null;
  private viaje = { t: 1, giro: 0, salto: 0 };
  private actual: Encuadre = { x: 0, y: 0, z: 0, dist: 60, az: 0.5, inc: 1, ox: 0, oy: 0, ...FRENTE };
  /** Sobrevuelo del mundo actual: `t` lo mueve el scroll (ver vuelo.ts). */
  readonly vuelo = { t: 0, sig: 0, d: 5, giro: 0, carta: 0, foco: 0, az: 0, lado: 0 };
  /** En vertical el globo sube con la página mientras se lee la llegada, en fracción de pantalla. */
  corre = 0;
  /** Giro que tenía el mundo al empezar a bajar: el del vuelo se le suma. */
  private yawLibre: number | null = null;
  /** 1 en el mapa, 0 junto a un mundo: apaga líneas, estrellas y vecinos. */
  private carta = 1;
  private cartaMeta = 1;
  tiempo = 0;
  velocidad = 1;
  resaltado = -1;
  /** Giro del mapa que da el usuario. */
  arrastre = { az: 0, inc: 0, vAz: 0 };
  visible = true;
  private w = 1; private h = 1;
  private calidad = 1; private lentos = 0; private fluidos = 0; private techo = 1; private caidas = 0;
  private lineas: THREE.ShaderMaterial[] = [];
  private estrella!: THREE.ShaderMaterial; private brillo!: THREE.ShaderMaterial; private pozo!: THREE.ShaderMaterial; private cielo!: THREE.ShaderMaterial;
  private grupoSol = new THREE.Group();
  private oyentes = new Set<(dt: number) => void>();
  private raf = 0; private previo = 0;
  private lista = false;
  private fondoClaro = 0;
  /** El momento propio de cada mundo. Se arma al visitarlo; `escenario` es el que se está viendo. */
  private escenarios = new Map<number, Escenario>();
  escenario: Escenario | null = null;
  private tapa = 0; private tapando: Escenario | null = null;

  constructor(private canvas: HTMLCanvasElement, contexto: WebGL2RenderingContext) {
    this.renderer = new THREE.WebGLRenderer({ canvas, context: contexto, antialias: true, alpha: true });
    // Preguntar por errores de shader obliga a esperar a la GPU: solo mientras se desarrolla.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.setClearColor(0, 0);
    this.planetas = mundos.map((m) => new Planeta(m, this.solDe()));
    this.planetas.forEach((p) => this.escena.add(p.grupo));
    this.crearCarta();
    this.escena.add(this.camara);
    new ResizeObserver(() => this.medir()).observe(canvas);
    this.medir();
    document.addEventListener('visibilitychange', () => this.evaluar());
  }

  // Cada planeta recibe la luz desde la estrella, así que cada uno lleva su propia dirección.
  private solDe() { return { value: new THREE.Vector3(1, 0, 0) }; }

  /** `avisa` recibe cuánto falta, de 0 a 1: lo cuenta el dibujo del arranque. */
  async preparar(avisa: (n: number) => void = () => {}) {
    const r = this.renderer, tareas: Promise<unknown>[] = [r.compileAsync(this.escena, this.camara), ...this.planetas.map((p) => p.vestir(r, 512))];
    let hechas = 0;
    await Promise.all(tareas.map((t) => t.then(() => avisa(++hechas / tareas.length))));
    this.lista = true;
  }

  /** Terreno fino para volar bajo. */
  prepararVuelo(i: number) {
    let e = this.escenarios.get(i);
    if (!e) this.escenarios.set(i, (e = new Escenario(mundos[i]!.id)));
    this.escenario = e; void e.preparar(this.renderer, this.w, this.h);
    this.planetas.forEach((p, k) => { if (k !== i) p.aligerar(); });
    void this.planetas[i]!.detallarFranja(this.renderer, this.w < 760 || this.renderer.capabilities.maxTextureSize < 8192);
  }
  detallar(i: number) {
    void this.planetas[i]!.vestir(this.renderer, this.w < 760 || this.renderer.capabilities.maxTextureSize < 4096 ? 2048 : 4096);
  }

  private medir() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    const dpr = Math.min(devicePixelRatio, 3) * this.calidad; // nativa: solo baja si la placa no llega
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    compartidos.uListo.value = dpr; // convierte píxel de dispositivo a CSS en la trama
    this.camara.aspect = w / h;
    if (!this.raf && this.lista) this.paso(0); // antes de estar lista, dibujar compilaría los shaders de golpe
  }

  private crearCarta() {
    const vert = /* glsl */ `attribute float aK; varying float vK; varying float vR; uniform vec4 uMasas[7]; uniform float uHundir;
      void main(){ vK=aK; vec3 p=position; float y=0.; for(int i=0;i<7;i++){ vec4 m=uMasas[i]; vec2 d=p.xz-m.xy; y-=m.z/sqrt(dot(d,d)+m.w); } p.y=y*uHundir; vR=length(p.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
    // La carta: anillos y radios que se hunden donde hay masa.
    const pos: number[] = [], k: number[] = [];
    const seg = (x1: number, z1: number, x2: number, z2: number, f: number) => { pos.push(x1, 0, z1, x2, 0, z2); k.push(f, f); };
    for (let r = 1; r <= 20; r++) for (let a = 0; a < 180; a++) {
      const A = (a / 180) * TAU, B = ((a + 1) / 180) * TAU, f = r % 5 ? 0.5 : 1;
      seg(Math.cos(A) * r, Math.sin(A) * r, Math.cos(B) * r, Math.sin(B) * r, f);
    }
    for (let a = 0; a < 48; a++) {
      const A = (a / 48) * TAU, c = Math.cos(A), s = Math.sin(A), ini = a % 4 ? 3 : 0.5;
      for (let r = ini; r < 20; r += 0.25) seg(c * r, s * r, c * (r + 0.25), s * (r + 0.25), a % 4 ? 0.4 : 0.8);
    }
    // Limbo graduado, como el borde de un planisferio.
    for (let a = 0; a < 360; a++) {
      const A = a * RAD, l = a % 10 ? 0.22 : 0.6;
      seg(Math.cos(A) * 20.2, Math.sin(A) * 20.2, Math.cos(A) * (20.2 + l), Math.sin(A) * (20.2 + l), a % 10 ? 0.9 : 1.8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1));
    this.pozo = new THREE.ShaderMaterial({
      vertexShader: vert, transparent: true, depthWrite: false,
      uniforms: { uMasas: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uLuz: { value: 1 }, uHundir: { value: 1 }, uTono: { value: new THREE.Vector3(0.616, 0.737, 0.839) } },
      fragmentShader: `varying float vK; varying float vR; uniform float uLuz; uniform vec3 uTono; void main(){ gl_FragColor=vec4(uTono,vK*.27*uLuz*mix(1.,.5,smoothstep(6.,20.,vR))); }`,
    });
    const pozo = new THREE.LineSegments(g, this.pozo);
    pozo.frustumCulled = false;
    this.escena.add(pozo);

    // Órbitas: la línea se enciende detrás de cada mundo, como una estela.
    mundos.forEach((m, i) => {
      const n = 256, p = new Float32Array((n + 1) * 3), e = new Float32Array(n + 1);
      for (let j = 0; j <= n; j++) { const E = (j / n) * TAU, q = puntoOrbita(i, E); p[j * 3] = q.x; p[j * 3 + 2] = q.z; e[j] = E; }
      const go = new THREE.BufferGeometry();
      go.setAttribute('position', new THREE.BufferAttribute(p, 3));
      go.setAttribute('aE', new THREE.BufferAttribute(e, 1));
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uE: { value: 0 }, uLuz: { value: 1 }, uFoco: { value: 0 }, uTono: { value: new THREE.Color().setStyle(m.color.punto, THREE.LinearSRGBColorSpace) } },
        vertexShader: `attribute float aE; varying float vE; void main(){ vE=aE; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying float vE; uniform float uE,uLuz,uFoco; uniform vec3 uTono; void main(){ float d=fract((uE-vE)/6.28318530718); float a=.30+.7*pow(1.-d,5.); a=mix(a,1.,uFoco*.6); gl_FragColor=vec4(mix(vec3(.80,.88,.94),uTono,.35+.65*uFoco),a*uLuz); }`,
      });
      this.lineas.push(mat);
      const l = new THREE.Line(go, mat);
      l.renderOrder = 1;
      this.escena.add(l);
    });

    // Estrellas de fondo
    const N = 2600, sp = new Float32Array(N * 3), sk = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u);
      sp.set([Math.cos(a) * s * 180, u * 180, Math.sin(a) * s * 180], j * 3);
      sk[j] = Math.pow(Math.random(), 5);
    }
    const gs = new THREE.BufferGeometry();
    gs.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    gs.setAttribute('aM', new THREE.BufferAttribute(sk, 1));
    this.cielo = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uLuz: { value: 1 }, uDpr: compartidos.uListo },
      vertexShader: `attribute float aM; varying float vM; uniform float uDpr; void main(){ vM=aM; vec4 v=viewMatrix*vec4(position+cameraPosition,1.); gl_Position=projectionMatrix*v; gl_PointSize=(1.1+aM*2.6)*uDpr; }`,
      fragmentShader: `varying float vM; uniform float uLuz; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(.93,.96,.98,smoothstep(.5,.2,d)*(.28+vM*.72)*uLuz); }`,
    });
    const cielo = new THREE.Points(gs, this.cielo);
    cielo.frustumCulled = false; cielo.renderOrder = -1;
    this.escena.add(cielo);

    // Áncora
    this.estrella = new THREE.ShaderMaterial({ vertexShader: VERT_PLANETA, fragmentShader: FRAG_ESTRELLA, transparent: true, uniforms: { ...compartidos, uLuz: { value: 1 } } });
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.52, 48, 32), this.estrella);
    bola.renderOrder = 4;
    this.brillo = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uLuz: { value: 1 } },
      vertexShader: `varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `varying vec2 vU; uniform float uLuz; void main(){ float r=length(vU); float a=pow(max(1.-r,0.),2.6)*.75+.05*smoothstep(1.,.0,r); gl_FragColor=vec4(1.,.86,.60,a*uLuz); }`,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), this.brillo);
    halo.renderOrder = 2; halo.frustumCulled = false;
    this.grupoSol.add(halo, bola);
    this.escena.add(this.grupoSol);
  }

  // ---------- cámara ----------

  get movil() { return this.w < 760; }

  /** Encuadre ideal de una pose en este instante (los mundos se mueven, la pose también). */
  private encuadre(p: Pose): Encuadre {
    const asp = this.w / this.h, alto = asp < 1;
    // En vertical el globo ocupa el ancho, pero nunca más del 56 % del alto (igual que --globo en el CSS).
    const aspG = Math.min(asp, 0.56), ladoG = aspG * this.h;
    if (p.tipo === 'mapa') {
      const dist = alto ? 25 / (Math.min(asp, 0.62) * 0.536) : Math.max(33, 46 / asp);
      return { x: 0, y: alto ? 0 : -1.2, z: 0, dist, az: 0.42 + this.arrastre.az, inc: limitar((alto ? 33 : 58) * RAD + this.arrastre.inc, 8 * RAD, 78 * RAD), ox: alto ? 0 : 0.06, oy: alto ? 0.028 : 0, ...FRENTE };
    }
    if (p.tipo === 'cenit') {
      // Vista de plano: la usa la simulación, con todo el sistema dentro.
      const dist = alto ? 38 / (0.536 * aspG) : 38 / 0.536;
      return { x: 0, y: 0, z: 0, dist, az: 0, inc: 0.0001, ox: alto ? 0 : limitar((asp - 1) * 0.24, 0, 0.2), oy: alto ? 0.5 - (76 + ladoG * 0.5) / this.h : 0, ...FRENTE }; // en vertical el sistema se queda arriba y los mandos debajo
    }
    const g = this.planetas[p.i]!.grupo.position, r = mundos[p.i]!.carta.r;
    // La cámara se pone a un costado de la luz: queda un gajo de noche que da volumen.
    const luz = Math.atan2(-g.x, -g.z);
    const anillo = p.i === 4 ? 1.5 : 1;
    if (p.tipo === 'asoma' && p.plano === 'tiro') return { x: g.x, y: 0, z: g.z, dist: r * Math.max(6, (alto ? 5.3 : 4.4) / asp), az: luz + FRENTE_ASOMA, inc: 82 * RAD, ox: alto ? 0 : limitar((asp - 0.9) * 0.28, 0, 0.21), oy: alto ? 0.13 : -0.02, ...FRENTE };
    if (p.tipo === 'asoma' && p.plano === 'lista') return { x: g.x, y: 0, z: g.z, dist: r * Math.max(4.6, (alto ? 4 : 3.4) / asp) * anillo, az: luz + FRENTE_MUNDO, inc: (p.i === 4 ? 74 : 82) * RAD, ox: alto ? 0 : limitar((asp - 0.9) * 0.28, 0, 0.21), oy: alto ? 0.17 : 0.02, ...FRENTE };
    if (p.tipo === 'asoma') return { x: g.x, y: 0, z: g.z, dist: r * 11 * anillo * (alto ? 1.5 : 1), az: luz + FRENTE_ASOMA, inc: 80 * RAD, ox: alto ? 0 : 0.24, oy: alto ? 0.2 : 0, ...FRENTE };
    // Con cielo claro el nombre va en tinta oscura: en vertical el globo se encoge para no ponerle la noche detrás.
    const oscuroSobreClaro = alto && ['salina', 'herrumbre', 'escarcha'].includes(mundos[p.i]!.id);
    const lleno = alto ? (oscuroSobreClaro ? 4.5 : 3.5) / aspG : 4.5;
    const llega: Encuadre = { x: g.x, y: 0, z: g.z, dist: r * lleno * anillo, az: luz + FRENTE_MUNDO, inc: (p.i === 4 ? 74 : 82) * RAD, ox: alto ? 0 : limitar((asp - 0.9) * 0.26, 0, 0.205), oy: alto ? 0.5 - Math.min(0.31, (100 + ladoG * (oscuroSobreClaro ? 0.36 : 0.46)) / this.h) : 0.02, ...FRENTE };
    const v = this.vuelo;
    if (v.t <= 0) return llega;
    const s = this.encuadre({ tipo: 'asoma', i: v.sig });
    const c = trazar(v.t, { r, alto, anillo: p.i === 4, lejos: Math.max(15, mundos[p.i]!.carta.a * 2.5) * (alto ? 1.7 : 1), llegada: { dist: llega.dist, inc: llega.inc / RAD, ox: llega.ox, oy: llega.oy }, siguiente: s });
    v.carta = c.carta; v.foco = c.foco;
    // Antes de entrar en su momento la cámara baja de verdad hasta el borde del planeta.
    const baja = this.escenario?.id === mundos[p.i]!.id ? cercania(this.escenario.p) : 0;
    const dist = mezclar(Math.exp(c.d), r * 1.09, baja); v.d = dist / r;
    const k = c.haciaSol, x = g.x * (1 - k), z = g.z * (1 - k), f = c.foco;
    // Al cambiar de mundo la cámara gira por el lado corto, y ya empezado el giro no cambia de lado.
    const corto = ((((s.az - llega.az + Math.PI) % TAU) + TAU) % TAU) - Math.PI, b = limitar((v.t - ORBITA.de) / (ORBITA.a - ORBITA.de));
    v.lado = b > 0 ? corto + TAU * Math.round((v.lado - corto) / TAU) : corto;
    const barre = v.lado * b * b * (3 - 2 * b);
    v.az = llega.az + barre;
    v.giro = c.giro * RAD + barre; // el mundo acompaña a la cámara: a la vista gira parejo
    return {
      x: mezclar(x, s.x, f), y: 0, z: mezclar(z, s.z, f), dist, az: v.az, inc: c.inc * RAD, ox: c.ox, oy: c.oy,
      cab: c.cab * Math.max(0, Math.asin(Math.min(1, 1 / v.d)) - c.baja * RAD), rumbo: c.rumbo * RAD, fov: c.fov,
    };
  }

  /** Cae hacia una pose. El camino es una espiral: el ángulo gira mientras la distancia baja. */
  ir(p: Pose, { corte = false, dur = T.caida as number } = {}): Promise<void> {
    const antes = this.pose, enSiguiente = antes.tipo === 'mundo' && this.vuelo.t > 0 && this.vuelo.foco > 0.5;
    this.pose = p; this.vuelo.t = 0; this.vuelo.foco = 0; this.corre = 0; this.yawLibre = null;
    const cerca = p.tipo === 'mundo' || p.tipo === 'asoma';
    this.cartaMeta = cerca ? 0 : 1;
    if (p.tipo !== 'mapa') { this.arrastre.vAz = 0; }
    if (cerca) { const q = this.planetas[p.i]!; if (p.tipo === 'asoma' && p.plano) void q.vestir(this.renderer, 2048); else this.detallar(p.i); if (p.tipo === 'mundo') { q.vYaw = q.vPitch = 0; } }
    this.planetas.forEach((q) => (q.barridoMeta = 0));
    gsap.killTweensOf(this.viaje);
    if (corte || quieto()) {
      this.desde = null; this.viaje.t = 1; this.carta = this.cartaMeta; cargas.esperan = false;
      this.paso(0);
      return Promise.resolve();
    }
    this.desde = { ...this.actual };
    // Normaliza el ángulo para girar siempre por el camino corto, más la vuelta de la caída.
    const meta = this.encuadre(p).az;
    this.desde.az = meta + ((((this.desde.az - meta + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    const distinto = cerca && 'i' in antes && (enSiguiente ? this.vuelo.sig : antes.i) !== p.i;
    this.viaje.giro = p.tipo === 'mundo' && antes.tipo !== 'asoma' && !enSiguiente ? -1.1 : 0;
    this.viaje.salto = distinto ? (p.tipo === 'mundo' ? 2.5 : 1.5) : 0; // de mundo a mundo hay que salir del pozo antes de caer en otro
    this.viaje.t = 0; cargas.esperan = true;
    return new Promise((ok) => { gsap.to(this.viaje, { t: 1, duration: dur, ease: CAER, onComplete: () => { cargas.esperan = false; ok(); }, onInterrupt: () => ok() }); });
  }

  private ubicar(dt: number) {
    const meta = this.encuadre(this.pose), d = this.desde, t = this.viaje.t, a = this.actual;
    if (d && t < 1) {
      for (const k of ['x', 'y', 'z', 'inc', 'ox', 'oy', 'cab', 'rumbo', 'fov'] as const) a[k] = mezclar(d[k], meta[k], t);
      // El destino entra en foco antes que la distancia: primero apuntas, después caes.
      // Entre dos mundos es al revés: se sale del pozo, se cruza por arriba y recién ahí se cae.
      const q = limitar((t - 0.22) / 0.5), pr = this.viaje.salto ? q * q * (3 - 2 * q) : 1 - Math.pow(1 - t, 2);
      a.x = mezclar(d.x, meta.x, pr); a.z = mezclar(d.z, meta.z, pr);
      a.dist = Math.exp(mezclar(Math.log(d.dist), Math.log(meta.dist), t) + Math.sin(Math.PI * t) * this.viaje.salto);
      // Al saltar de un mundo a otro la cámara se eleva y deja ver la carta entera un instante.
      if (this.viaje.salto) a.inc = limitar(a.inc - Math.sin(Math.PI * t) * 0.85, 0.3, 1.5);
      a.az = mezclar(d.az, meta.az, t) + Math.sin(Math.PI * t) * this.viaje.giro;
    } else if (this.vuelo.t > 0) Object.assign(a, meta); // el avance ya viene suavizado
    else {
      const l = dt ? 7 : 1e9;
      a.cab = amortiguar(a.cab, 0, l, dt || 1); a.rumbo = amortiguar(a.rumbo, 0, l, dt || 1); a.fov = amortiguar(a.fov, meta.fov, l, dt || 1);
      a.x = meta.x; a.y = meta.y; a.z = meta.z;
      a.dist = amortiguar(a.dist, meta.dist, l, dt || 1); a.az = meta.az; a.inc = amortiguar(a.inc, meta.inc, l, dt || 1);
      a.ox = amortiguar(a.ox, meta.ox, l, dt || 1); a.oy = amortiguar(a.oy, meta.oy, l, dt || 1);
    }
    // Terna local: arriba (desde el centro del mundo), norte y este; el rumbo decide cuál apunta hacia arriba en pantalla.
    const c = this.camara, si = Math.sin(a.inc), ci = Math.cos(a.inc), sa = Math.sin(a.az), ca = Math.cos(a.az);
    ARRIBA.set(sa * si, ci, ca * si); NORTE.set(-sa * ci, si, -ca * ci); ESTE.crossVectors(NORTE, ARRIBA);
    NORTE.multiplyScalar(Math.cos(a.rumbo)).addScaledVector(ESTE, Math.sin(a.rumbo));
    c.position.set(a.x, a.y, a.z).addScaledVector(ARRIBA, a.dist);
    c.up.copy(ARRIBA).multiplyScalar(Math.sin(a.cab)).addScaledVector(NORTE, Math.cos(a.cab));
    c.lookAt(MIRA.copy(c.position).addScaledVector(ARRIBA, -Math.cos(a.cab)).addScaledVector(NORTE, Math.sin(a.cab)));
    c.fov = a.fov;
    // A ras de suelo el plano cercano tiene que acompañar o recorta el terreno.
    const pegado = this.pose.tipo === 'mundo' && this.vuelo.t > 0 ? a.dist - mundos[this.pose.i]!.carta.r : 1;
    c.near = limitar(pegado * 0.25, 0.0015, 0.02);
    const k = limitar((this.vuelo.t - 0.04) / 0.14), sigue = this.w < this.h && this.pose.tipo === 'mundo' ? this.corre * (1 - k * k * (3 - 2 * k)) : 0;
    c.setViewOffset(this.w, this.h, -a.ox * this.w, (a.oy + sigue) * this.h, this.w, this.h);
    c.updateMatrixWorld();
  }

  // ---------- cuadro ----------

  alCuadro(f: (dt: number) => void) { this.oyentes.add(f); return () => this.oyentes.delete(f); }

  arrancar() { this.evaluar(); if (!this.raf) this.paso(0); }
  mostrar(v: boolean) { if (v !== this.visible) { this.visible = v; this.evaluar(); } }
  private evaluar() {
    const debe = this.visible && !document.hidden;
    if (debe && !this.raf) { this.previo = performance.now(); this.raf = requestAnimationFrame(this.bucle); }
    else if (!debe && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  private bucle = (t: number) => {
    this.raf = requestAnimationFrame(this.bucle);
    const real = (t - this.previo) / 1000;
    this.previo = t;
    this.nivelar(real);
    this.paso(limitar(real, 0, 0.05)); // el primer cuadro puede venir fechado antes que el arranque
  };

  /**
   * La resolución es la de la pantalla. Si la placa no llega se baja de a poco, y cuando afloja se vuelve a subir:
   * una carga o un tirón no dejan toda la visita borrosa. Si subir falla, se espera cada vez más para reintentar.
   */
  private nivelar(real: number) {
    if (real > 0.25) return; // volvió de otra pestaña
    const lento = real > 0.0235, h = this.tapa === 1 ? this.tapando : null;
    this.lentos = lento ? this.lentos + 1 : Math.max(0, this.lentos - 0.34); this.fluidos = lento ? 0 : this.fluidos + 1;
    const ahora = h ? h.nitidez : this.calidad, poner = (x: number) => { if (h) h.nitidez = x; else { this.calidad = x; this.medir(); } this.lentos = this.fluidos = 0; };
    if (this.lentos > (h ? 14 : 34) && ahora > 0.5) { this.techo = ahora; this.caidas++; poner(Math.max(0.5, ahora * 0.86)); }
    else if (ahora < 1 && this.fluidos > 150 * (ahora * 1.12 >= this.techo ? 2 ** Math.min(this.caidas, 5) : 1)) poner(Math.min(1, ahora * 1.12));
  }

  paso(dt: number) {
    const calma = quieto();
    if (!calma) { compartidos.uTiempo.value += dt; this.tiempo += dt * this.velocidad * mezclar(0.04, 1, this.carta); }
    const vuela = this.pose.tipo === 'mundo' && this.vuelo.t > 0, v = this.vuelo;
    if (vuela) this.cartaMeta = v.carta; else if (this.pose.tipo === 'mundo') this.cartaMeta = 0;
    const cartaMeta = this.viaje.salto && this.viaje.t < 0.4 ? 0.8 : this.cartaMeta;
    this.carta = amortiguar(this.carta, cartaMeta, 3.2, dt);
    if (Math.abs(this.carta - this.cartaMeta) < 0.003) this.carta = this.cartaMeta;
    this.arrastre.az += this.arrastre.vAz * dt;
    this.arrastre.vAz *= Math.exp(-2.5 * dt);

    const masas = this.pozo.uniforms.uMasas!.value as THREE.Vector4[];
    masas[0]!.set(0, 0, 2.1, 0.5);
    const cenit = this.pose.tipo === 'cenit';
    const crece = (i: number) => (i === 4 ? (this.movil ? 1.7 : 1.45) : this.movil ? 2.3 : 2.1); // en el mapa van agrandados para poder verlos y tocarlos
    const cercano = this.pose.tipo === 'mundo' || this.pose.tipo === 'asoma' ? (vuela && v.foco > 0.4 ? v.sig : this.pose.i) : -1;
    const volado = vuela && this.pose.tipo === 'mundo' ? this.pose.i : -1;
    if (vuela) this.encuadre(this.pose); // el giro de este cuadro, no el del anterior
    this.planetas.forEach((p, i) => {
      posicion(i, this.tiempo, p.grupo.position as unknown as { x: number; z: number });
      p.grupo.position.y = 0;
      const g = p.grupo.position;
      (p.u.uSol as THREE.IUniform<THREE.Vector3>).value.set(-g.x, 0.35 * Math.hypot(g.x, g.z), -g.z).normalize();
      masas[i + 1]!.set(g.x, g.z, i === 4 ? 1.1 : 0.16, i === 4 ? 0.5 : 0.09);
      const mio = i === cercano;
      p.u.uAmbiente!.value = mezclar(mio ? 0.12 : 0.16, 0.32, this.carta);
      const luz = (p.luz = dt ? amortiguar(p.luz, mio ? 1 : this.carta, 6, dt) : mio ? 1 : this.carta);
      p.grupo.visible = luz > 0.01;
      if (i === volado) {
        // El scroll hace girar el mundo; quieto, sigue girando apenas por su cuenta.
        this.yawLibre = (this.yawLibre ?? p.yaw) - 0.012 * dt;
        p.yaw = this.yawLibre + v.giro;
        p.pitch = amortiguar(p.pitch, 0, 4, dt); p.vYaw = p.vPitch = 0;
      } else if (vuela && i === v.sig && v.t > 2.2) { // toma su orientación mientras este mundo todavía lo tapa: después se vería el salto
        // El que se presenta muestra siempre la misma cara y gira despacio hasta quedar como en su propia página.
        p.yaw = v.az + FRENTE_MUNDO - FRENTE_ASOMA + (3 - v.t) * 4 + 0.08 * Math.sin(compartidos.uTiempo.value * 0.3);
        p.pitch = p.vYaw = p.vPitch = 0;
      } else if (mio && this.viaje.t >= 1 && !calma) {
        if (this.yawLibre !== null) { p.yaw = this.yawLibre; this.yawLibre = null; }
        p.yaw += (0.035 + p.vYaw) * dt; p.pitch = limitar(p.pitch + p.vPitch * dt, -1, 1);
        p.vYaw *= Math.exp(-2.2 * dt); p.vPitch *= Math.exp(-2.2 * dt);
        p.pitch = amortiguar(p.pitch, 0, 0.35, dt);
      } else if (!mio && !calma) p.yaw += dt * 0.12;
      const foco = this.resaltado === i ? 1 : 0;
      const o = this.lineas[i]!.uniforms;
      o.uE!.value = anomalia(i, this.tiempo); o.uLuz!.value = this.carta; o.uFoco!.value = amortiguar(o.uFoco!.value, foco, 9, dt);
      p.cuadro(dt, mezclar(1, cenit ? 1 : crece(i), this.carta) * (1 + o.uFoco!.value * 0.25 * this.carta), luz, mio && this.carta < 0.5, i === volado ? mezclar(0.5, 1, limitar((4.6 - v.d) / 2.4)) : 0.5);
    });
    this.pozo.uniforms.uLuz!.value = this.carta;
    this.pozo.uniforms.uHundir!.value = amortiguar(this.pozo.uniforms.uHundir!.value, cenit ? 0.0 : 1, 4, dt || 1);
    this.cielo.uniforms.uLuz!.value = Math.max(this.carta, 1 - this.fondoClaro) * mezclar(0.55, 1, this.carta);
    this.estrella.uniforms.uLuz!.value = this.carta; this.brillo.uniforms.uLuz!.value = this.carta;
    this.grupoSol.visible = this.carta > 0.01;

    this.ubicar(dt);
    this.oyentes.forEach((f) => f(dt));
    const h = this.escenario, aqui = h && vuela && this.pose.tipo === 'mundo' && h.id === mundos[this.pose.i]!.id ? h.alfa : 0;
    h?.esperar(dt);
    // Si alguien se va a otro mundo en pleno momento, esa misma escena se disipa: la nueva puede no estar lista.
    if (aqui > 0) { this.tapa = aqui; this.tapando = h; } else this.tapa = this.tapa > 0.01 && dt ? amortiguar(this.tapa, 0, 5, dt) : 0;
    if (this.tapa < 1) this.renderer.render(this.escena, this.camara);
    if (this.tapa > 0) this.tapando!.dibujar(this.renderer, this.w, this.h, dt, this.tapa); else { this.tapando?.soltar(); this.tapando = null; }
  }

  /** Longitud que queda de frente a la cámara, en grados. */
  longitudDeFrente(i: number) { return (this.actual.az - this.planetas[i]!.yaw) / RAD; }
  latitudDeFrente() { return 90 - this.actual.inc / RAD; }
  /** Giro del vuelo en otro avance, en grados: dice dónde va a estar un punto dentro de un rato. */
  giroEn(t: number, i: number) { const v = this.vuelo, antes = { ...v }; v.t = t; this.encuadre({ tipo: 'mundo', i }); const g = v.giro / RAD; Object.assign(v, antes); return g; }

  /** Orienta el mundo para que sus puntos queden de cara a la cámara. */
  encarar(i: number) {
    const v = this.vuelo;
    if (this.pose.tipo === 'mundo' && v.t > ORBITA.a && v.sig === i) return; // ya se presentó de frente: no puede saltar
    const p = this.planetas[i]!; p.yaw = this.encuadre({ tipo: 'mundo', i }).az; p.pitch = 0;
  }
  cieloClaro(v: boolean) { this.fondoClaro = v ? 1 : 0; }

  /** Mundo → píxeles CSS. */
  proyectar(v: THREE.Vector3) {
    const q = v.clone().project(this.camara);
    return { x: (q.x * 0.5 + 0.5) * this.w, y: (0.5 - q.y * 0.5) * this.h };
  }
  /** Radio aparente de un mundo, en píxeles. */
  radioEnPantalla(i: number) {
    const p = this.planetas[i]!, d = p.grupo.position.distanceTo(this.camara.position);
    return (p.grupo.scale.x / d / Math.tan((this.camara.fov * RAD) / 2)) * (this.h / 2);
  }
  /** Lo mismo para una esfera cualquiera de la carta. */
  radioDe(r: number, x: number, y: number, z: number) { return (r / this.camara.position.distanceTo(MIRA.set(x, y, z)) / Math.tan((this.camara.fov * RAD) / 2)) * (this.h / 2); }
  periodo(i: number) { return TAU * Math.sqrt(mundos[i]!.carta.a ** 3 / GM); }
}
