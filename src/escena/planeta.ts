import * as THREE from 'three';
import type { Mundo } from '../datos.mjs';
import * as G from './glsl';
import { ALZA, RELIEVE } from './relieve';

export const compartidos = { uTiempo: { value: 0 }, uListo: { value: 1 } };

const ESFERA = new THREE.SphereGeometry(1, 96, 64);
/** Malla fina para el mundo que se visita: con ella el relieve es geometría. Se arma una sola vez, sin pasar por listas. */
let densa: THREE.BufferGeometry | null = null;
function mallaFina(chica: boolean) {
  if (densa) return densa;
  const nx = chica ? 448 : 832, ny = nx / 2, pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2), idx = new Uint32Array(nx * ny * 6);
  for (let j = 0, v = 0; j <= ny; j++) {
    const t = (j / ny) * Math.PI, st = Math.sin(t), ct = Math.cos(t);
    for (let i = 0; i <= nx; i++, v++) { const f = (i / nx) * Math.PI * 2; pos[v * 3] = -Math.cos(f) * st; pos[v * 3 + 1] = ct; pos[v * 3 + 2] = Math.sin(f) * st; uv[v * 2] = i / nx; uv[v * 2 + 1] = 1 - j / ny; }
  }
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx[k++] = a + 1; idx[k++] = a; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1; }
  densa = new THREE.BufferGeometry();
  densa.setAttribute('position', new THREE.BufferAttribute(pos, 3)); densa.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); densa.setIndex(new THREE.BufferAttribute(idx, 1));
  densa.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1);
  return densa;
}
/** En el gigante de gas el relieve son las nubes: se exagera para que las tormentas tengan cuerpo. */
const REALCE: Record<string, number> = { coloso: 4 };

const turno = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));

/** Un mundo: esfera con superficie horneada, halo, anillo opcional y capas internas del holograma. */
export class Planeta {
  readonly grupo = new THREE.Group();
  readonly cuerpo: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly u: Record<string, THREE.IUniform>;
  readonly extras: THREE.ShaderMaterial[] = [];
  /** Giro que da el usuario al arrastrar, más el propio. */
  yaw = 0; pitch = 0; vYaw = 0; vPitch = 0;
  barrido = 0; barridoMeta = 0; luz = 1;
  resolucion = 0;
  private texturas: THREE.Texture[] = [];
  private centro = new THREE.Vector3();
  private aireU: Record<string, THREE.IUniform>;

  constructor(readonly m: Mundo, sol: THREE.IUniform<THREE.Vector3>) {
    const col = (h: string) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace); // sin conversión: trabajamos en sRGB
    const holo = { value: col(m.color.holo) };
    const radio = { value: m.carta.r }, centro = { value: this.centro }, luz = { value: 1 };
    this.u = {
      ...compartidos, uSol: sol, uColor: { value: null }, uNormal: { value: null }, uAux: { value: null }, uAire: { value: col(m.color.aire) }, uCielo: { value: col('#0c2443') },
      uHolo: holo, uBarrido: { value: 0 }, uAmbiente: { value: 0.1 }, uGiro: { value: new THREE.Matrix3() }, uCentro: centro, uRadio: radio, uLuz: luz,
      uNube: { value: { brasa: 0.5, marea: 1, herrumbre: 0.55 }[m.id] ?? 0 }, uLava: { value: m.id === 'brasa' ? 1 : 0 },
      uFranjaC: { value: null }, uFranjaN: { value: null }, uFranjaA: { value: null }, uFranja: { value: 0 }, uAltura: { value: null }, uRelieve: { value: new THREE.Vector2() }, uNivel: { value: 5 }, uRebote: { value: { salina: 1, escarcha: 0.6 }[m.id] ?? 0 },
      uAgua: { value: { marea: 1, salina: 0.7 }[m.id] ?? 0 }, uAnillo: { value: m.id === 'coloso' ? 1 : 0 },
    };
    this.cuerpo = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(
      ESFERA,
      new THREE.ShaderMaterial({ vertexShader: G.VERT_RELIEVE, fragmentShader: G.FRAG_PLANETA, uniforms: this.u, transparent: true }),
    );
    this.cuerpo.renderOrder = 4;
    this.grupo.add(this.cuerpo);

    const grosor = m.id === 'escarcha' ? 1.035 : m.id === 'coloso' ? 1.1 : 1.14;
    this.aireU = { uCentro: centro, uSol: sol, uAire: this.u.uAire!, uRadio: radio, uGrosor: { value: grosor }, uBorde: { value: 0.985 }, uFuerza: { value: m.id === 'escarcha' ? 0.4 : 0.8 } };
    const aire = new THREE.Mesh(new THREE.SphereGeometry(grosor, 48, 32), new THREE.ShaderMaterial({
      vertexShader: G.VERT_PLANETA, fragmentShader: G.FRAG_AIRE, uniforms: this.aireU, side: THREE.BackSide, transparent: true, depthWrite: false,
    }));
    aire.renderOrder = 3;
    this.grupo.add(aire);

    const capas = m.holos.find((h) => h.capas)?.capas ?? [];
    capas.forEach((escala, k) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: G.VERT_PLANETA, fragmentShader: G.FRAG_CAPA, transparent: true, depthWrite: false, depthTest: false,
        uniforms: { ...compartidos, uHolo: holo, uBarrido: this.u.uBarrido!, uEscala: { value: escala }, uLleno: { value: k === capas.length - 1 ? 1 : 0 }, uLuz: luz },
      });
      const capa = new THREE.Mesh(new THREE.SphereGeometry(escala, 48, 32), mat);
      capa.renderOrder = 5 + k;
      this.cuerpo.add(capa);
    });

    if (m.id === 'coloso') {
      const anillo = new THREE.Mesh(new THREE.RingGeometry(1.34, 2.32, 160, 1), new THREE.ShaderMaterial({
        vertexShader: G.VERT_PLANETA, fragmentShader: G.FRAG_ANILLO, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        uniforms: { uCentro: centro, uSol: sol, uRadio: radio, uLuz: luz },
      }));
      anillo.rotation.x = Math.PI / 2;
      anillo.renderOrder = 6;
      this.grupo.add(anillo);
    }
  }

  /** Descarga y prepara una imagen: se decodifica fuera del hilo principal. */
  private async leer(r: THREE.WebGLRenderer, ruta: string, gris = false) {
    const res = await fetch(ruta);
    if (!res.ok) throw new Error(`${res.status} ${res.url}`);
    const t = new THREE.Texture(await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    if (gris) t.format = THREE.RedFormat;
    t.needsUpdate = true;
    return t;
  }

  private franja: Promise<void> | null = null;
  franjaLista = false;
  /** Terreno fino del sobrevuelo. Si no llega a tiempo, se vuela igual sobre el mapa general. */
  detallarFranja(r: THREE.WebGLRenderer, chica: boolean) {
    return (this.franja ??= Promise.all([`color-${chica ? 4096 : 6144}`, `normal-${chica ? 2048 : 4096}`, 'aux-2048'].map((k) => this.leer(r, `/mundos/${this.m.id}-franja-${k}.avif`)).concat(this.leer(r, `/mundos/${this.m.id}-altura-${chica ? 2048 : 4096}.avif`, true)))
      .then(async (ts) => {
        for (const t of ts) { r.initTexture(t); (t.image as ImageBitmap).close(); await turno(32); }
        [this.u.uFranjaC!.value, this.u.uFranjaN!.value, this.u.uFranjaA!.value, this.u.uAltura!.value] = ts;
        mallaFina(chica);
        this.franjaLista = true;
      })
      .catch(() => { this.franja = null; }));
  }

  /**
   * Carga la superficie ya horneada (scripts/hornear.mjs). Se decodifica fuera del hilo principal
   * y se sube a la GPU de a una textura por cuadro, para no cortar la caída.
   */
  async vestir(r: THREE.WebGLRenderer, ancho: 512 | 2048 | 4096) {
    if (ancho <= this.resolucion) return;
    const antes = this.resolucion;
    this.resolucion = ancho;
    try {
      const nuevas = await Promise.all(['color', 'normal', 'aux'].map((k) => this.leer(r, `/mundos/${this.m.id}-${k}-${k === 'color' ? ancho : Math.min(ancho, 2048)}.avif`)));
      for (const t of nuevas) { r.initTexture(t); (t.image as ImageBitmap).close(); await turno(antes ? 32 : 0); }
      this.texturas.forEach((t) => t.dispose());
      this.texturas = nuevas;
      [this.u.uColor!.value, this.u.uNormal!.value, this.u.uAux!.value] = nuevas;
    } catch (e) {
      this.resolucion = antes; // se podrá reintentar en la próxima visita
      if (!antes) throw e;
    }
  }

  /** `cerca` usa la malla fina; `alza` es cuánto del relieve real se levanta: entero de lejos, el globo parece un asteroide. */
  cuadro(dt: number, escala: number, luz: number, cerca = false, alza = 0.5) {
    const r = this.m.carta.r * escala;
    this.grupo.scale.setScalar(r);
    this.u.uRadio!.value = r;
    this.centro.copy(this.grupo.position);
    this.u.uLuz!.value = luz;
    this.barrido += (this.barridoMeta - this.barrido) * (1 - Math.exp(-3.4 * dt));
    if (Math.abs(this.barrido - this.barridoMeta) < 0.002) this.barrido = this.barridoMeta;
    this.u.uBarrido!.value = this.barrido;
    this.u.uFranja!.value += ((this.franjaLista ? 1 : 0) - (this.u.uFranja!.value as number)) * (1 - Math.exp(-3 * dt));
    const f = this.u.uFranja!.value as number, [min, rango] = RELIEVE[this.m.id]!, k = ALZA * (REALCE[this.m.id] ?? 1) * f * alza;
    (this.u.uRelieve!.value as THREE.Vector2).set(min * k, rango * k);
    const fina = cerca && this.franjaLista && !!densa;
    this.cuerpo.geometry = fina ? densa! : ESFERA; this.u.uNivel!.value = fina ? (this.m.id === 'escarcha' ? 3.6 : 2.4) : 5; // las grietas de Escarcha son más finas que la malla: las dibujan la sombra y la normal
    this.aireU.uBorde!.value = this.barrido > 0 ? 0.985 : 0.93; // detrás de los valles del horizonte tiene que haber aire, no un hueco
    this.cuerpo.rotation.set(this.pitch, this.yaw, 0, 'XYZ');
    this.cuerpo.updateMatrixWorld();
    (this.u.uGiro!.value as THREE.Matrix3).setFromMatrix4(new THREE.Matrix4().extractRotation(this.cuerpo.matrixWorld));
    this.aireU.uFuerza!.value = (this.m.id === 'escarcha' ? 0.4 : 0.8) * (1 - this.barrido * 0.75) * luz;
  }

  /** Punto de la superficie en coordenadas de mundo. */
  punto(lat: number, lon: number, alt: number, out: THREE.Vector3) {
    const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
    return out.set(Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a)).multiplyScalar(alt).applyMatrix4(this.cuerpo.matrixWorld);
  }
}
