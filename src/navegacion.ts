import type { Pose, Universo } from './escena/universo';
import { T, gsap, quieto } from './movimiento';
import { mundos } from './datos.mjs';
import { traducir } from './traducir';
import { ponerBoton, sonar } from './sonido';

interface Opciones { antes: () => void; despues: (previa: string) => void; universo: () => Universo | null }

const cache = new Map<string, Promise<Document>>();
const pedir = (ruta: string) => {
  let p = cache.get(ruta);
  if (!p) {
    p = fetch(ruta).then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      return new DOMParser().parseFromString(await r.text(), 'text/html');
    });
    p.catch(() => cache.delete(ruta));
    cache.set(ruta, p);
  }
  return p;
};
const normal = (p: string) => (p.endsWith('/') ? p : `${p}/`);
const sinIdioma = (ruta: string) => normal(ruta).replace(/^\/es\//, '/');
const poseDe = (completa: string): Pose => {
  const ruta = sinIdioma(completa);
  const i = mundos.findIndex((m) => normal(ruta) === `/${m.id}/`);
  return i >= 0 ? { tipo: 'mundo', i } : normal(ruta) === '/gravedad/' ? { tipo: 'cenit' } : { tipo: 'mapa' };
};

/** Cambia de página sin soltar el lienzo: la cámara cae mientras el texto se releva. */
export function navegar(o: Opciones) {
  history.scrollRestoration = 'manual';
  let turno = 0, aca = location.pathname, relevo = false; // relevo: el texto de una página está dando paso al de otra
  const alturas = new Map<string, number>();

  const presentar = (doc: Document) => {
    document.documentElement.lang = doc.documentElement.lang;
    document.title = doc.title;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', doc.querySelector('meta[name=theme-color]')?.getAttribute('content') ?? '');
  };
  /** Misma página en el otro idioma: cambian las palabras y nada más. */
  const cambiarIdioma = async (ruta: string) => {
    if (relevo) return ir(ruta, true, true);
    const mio = ++turno;
    let de: Document, a: Document;
    try { [de, a] = await Promise.all([pedir(aca), pedir(ruta)]); } catch { location.href = ruta; return; }
    if (mio !== turno) return;
    aca = ruta;
    presentar(a);
    traducir(de, a);
    document.querySelector('#aviso')!.textContent = document.title;
  };

  const ir = async (ruta: string, atras = false, traduce = false) => {
    const mio = ++turno;
    relevo = true;
    const u = o.universo();
    const previa = document.body.dataset.escena ?? '';
    const main = document.querySelector<HTMLElement>('#contenido')!;
    const cab = document.querySelector<HTMLElement>('#cabecera')!;
    let doc: Document;
    try { doc = await pedir(ruta); } catch { location.href = ruta; return; }
    if (mio !== turno) return;

    const pose = poseDe(ruta);
    const seVe = !!u?.visible; // si una sección opaca tapa el lienzo no hay caída que mostrar
    u?.mostrar(true);
    if (!quieto()) await gsap.to(main, { opacity: 0, duration: 0.28, ease: 'none' });
    if (mio !== turno) return;

    o.antes();
    const cuerpo = doc.body;
    presentar(doc);
    for (const k of Object.keys(document.body.dataset)) delete document.body.dataset[k];
    Object.assign(document.body.dataset, { ...cuerpo.dataset });
    document.body.className = cuerpo.className;
    document.body.style.cssText = cuerpo.style.cssText; // --fondo, --tinta y --holo se funden por CSS
    cab.innerHTML = doc.querySelector('#cabecera')!.innerHTML;
    cab.removeAttribute('style'); ponerBoton();
    main.innerHTML = doc.querySelector('#contenido')!.innerHTML;
    aca = ruta; relevo = false;
    scrollTo({ top: atras ? alturas.get(ruta) ?? 0 : 0, behavior: 'instant' });

    const corte = !u || traduce || quieto() || !seVe || (atras && (alturas.get(ruta) ?? 0) > innerHeight * 0.3);
    if (u && pose.tipo === 'mundo') u.encarar(pose.i);
    if (!corte) sonar('cae');
    const caida = u?.ir(pose, { corte });
    o.despues(previa);
    (traduce ? cab.querySelector<HTMLElement>('.idioma') ?? main : main).focus({ preventScroll: true });
    document.querySelector('#aviso')!.textContent = document.title;
    main.classList.add('entrando');
    // El texto entra antes de que la cámara termine de frenar: nadie espera la animación completa.
    gsap.fromTo(main, { opacity: 0 }, { opacity: 1, duration: quieto() ? 0 : 0.7, delay: corte ? 0 : T.caida * 0.55, ease: 'none', clearProps: 'opacity', onComplete: () => main.classList.remove('entrando') });
    await caida;
  };

  const interno = (e: Event) => {
    const a = (e.target as Element).closest?.('a');
    if (!a || a.origin !== location.origin || a.target || a.hasAttribute('download')) return null;
    return a;
  };
  document.addEventListener('click', (e) => {
    const a = interno(e);
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.pathname === location.pathname) { if (!a.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: quieto() ? 'instant' : 'smooth' }); } return; }
    e.preventDefault();
    alturas.set(location.pathname, scrollY);
    history.pushState(null, '', a.pathname);
    // Cambiar de idioma no mueve a nadie de lugar: misma página, misma altura.
    const traduce = a.classList.contains('idioma');
    if (traduce) alturas.set(a.pathname, scrollY);
    void (traduce ? cambiarIdioma(a.pathname) : ir(a.pathname));
  });
  for (const ev of ['pointerover', 'focusin'] as const) document.addEventListener(ev, (e) => { const a = interno(e); if (a && a.pathname !== location.pathname) for (const r of a.classList.contains('idioma') ? [a.pathname, aca] : [a.pathname]) void pedir(r).catch(() => {}); });
  addEventListener('popstate', () => void (location.pathname !== aca && sinIdioma(location.pathname) === sinIdioma(aca) ? cambiarIdioma(location.pathname) : ir(location.pathname, true)));
}
