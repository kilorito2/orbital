import '@fontsource-variable/mona-sans/wdth.css';
import { montar, type Escena } from './paginas/montar';
import { navegar } from './navegacion';
import { inicio } from './inicio';
import { escuchar, iniciarSonido } from './sonido';

/**
 * El texto ya está en el HTML. La escena 3D se pide después del primer pintado y,
 * si no hay WebGL, la página sigue funcionando como un sitio normal con enlaces.
 */
const arranque = inicio();
iniciarSonido();
let escena: Escena = null;
let limpiar = montar(null);

navegar({
  antes: () => limpiar(),
  despues: (previa) => { limpiar = montar(escena, previa); },
  universo: () => escena,
});

/**
 * El primer contexto WebGL espera a que arranque la GPU y congela la página unos 350 ms.
 * Si lo pide antes un worker, esa espera ocurre fuera del hilo principal y aquí quedan 6 ms.
 */
const calentar = () => new Promise<void>((listo) => {
  const limite = setTimeout(listo, 1500);
  try {
    const url = URL.createObjectURL(new Blob(["try{const g=new OffscreenCanvas(1,1).getContext('webgl2');g&&g.finish()}catch(e){}postMessage(1)"], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = w.onerror = () => { clearTimeout(limite); w.terminate(); URL.revokeObjectURL(url); listo(); };
  } catch { clearTimeout(limite); listo(); }
});

const cargar = async () => {
  const lienzo = document.querySelector<HTMLCanvasElement>('#universo')!;
  try {
    const [{ Universo }] = await Promise.all([import('./escena/universo'), calentar()]);
    arranque.avance(0.3);
    const contexto = lienzo.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance' });
    if (!contexto) throw new Error('no hay WebGL 2');
    const u = new Universo(lienzo, contexto);
    await u.preparar((n) => arranque.avance(0.35 + n * 0.65));
    Object.assign(lienzo, { universo: u, escuchar }); // los leen las pruebas
    escena = u;
    limpiar();
    limpiar = montar(u);
    u.arrancar();
    document.dispatchEvent(new Event('ensayo'));
    await arranque.cerrar(); // el primer cuadro, que es el pesado, queda detrás del arranque
    document.documentElement.classList.add('con-escena');
    arranque.salir();
  } catch (e) {
    console.info('Sin escena 3D: se muestra la versión en texto.', e instanceof Error ? e.message : e);
    document.documentElement.classList.remove('js');
    document.documentElement.classList.add('sin-escena');
    limpiar();
    limpiar = montar(null);
    arranque.salir();
  }
};
requestAnimationFrame(() => setTimeout(cargar, 0));
