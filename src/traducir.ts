import { limitar, quieto } from './movimiento';

/**
 * Cambia el idioma sin rearmar la página: el mundo sigue girando, el holograma queda abierto y nadie se mueve de lugar.
 * Los textos a la vista se traducen palabra por palabra, en una ola que baja por la pantalla; los demás, de una vez.
 *
 * Las dos versiones de una página salen de la misma plantilla (scripts/paginas.mjs), así que sus árboles son iguales.
 * Lo que escribió el código (cifras, relojes, el parte de la sonda) no coincide con el HTML original: eso lo rehace
 * cada página al oír `idioma`, y también entra en la ola.
 */
interface Cambio { nodo: Text; de: string; a: string }
let apurar: (() => void) | null = null;

const letras = (el: Node) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t: Text[] = []; while (w.nextNode()) t.push(w.currentNode as Text); return t; };

export function traducir(viejo: Document, nuevo: Document) {
  apurar?.(); // un segundo clic no espera a que termine la ola anterior
  const cambios: Cambio[] = [], ajenos: Array<{ el: Element; antes: string[] }> = [];

  const atributos = (vivo: Element, a: Element, b: Element) => {
    for (const k of new Set([...a.getAttributeNames(), ...b.getAttributeNames()])) {
      const x = a.getAttribute(k), y = b.getAttribute(k);
      if (x === y) continue;
      if (k === 'class') { vivo.classList.remove(...a.classList); vivo.classList.add(...b.classList); } // las que puso el código se quedan
      else if (y === null) vivo.removeAttribute(k); else vivo.setAttribute(k, y);
    }
  };
  const recorrer = (vivo: Element, a: Element, b: Element) => {
    atributos(vivo, a, b);
    const V = vivo.childNodes, A = a.childNodes, B = b.childNodes;
    const igual = V.length === A.length && A.length === B.length && [...A].every((n, i) => n.nodeName === V[i]!.nodeName && n.nodeName === B[i]!.nodeName && (n.nodeType !== 3 || (n as Text).data === (V[i] as Text).data));
    if (!igual) { ajenos.push({ el: vivo, antes: letras(vivo).map((t) => t.data) }); return; }
    A.forEach((n, i) => {
      if (n.nodeType === 1) recorrer(V[i] as Element, n as Element, B[i] as Element);
      else if (n.nodeType === 3 && (n as Text).data !== (B[i] as Text).data) cambios.push({ nodo: V[i] as Text, de: (n as Text).data, a: (B[i] as Text).data });
    });
  };
  for (const s of ['#cabecera', '#contenido']) recorrer(document.querySelector(s)!, viejo.querySelector(s)!, nuevo.querySelector(s)!);

  document.dispatchEvent(new Event('idioma'));
  for (const { el, antes } of ajenos) {
    const t = letras(el);
    if (t.length === antes.length) t.forEach((nodo, i) => { if (nodo.data !== antes[i]) cambios.push({ nodo, de: antes[i]!, a: nodo.data }); });
  }

  // Primero se mide todo, después se escribe: al revés, cada palabra obligaría a recalcular la página.
  const calma = quieto(), r = document.createRange();
  const olas = cambios.map((c) => {
    r.selectNodeContents(c.nodo);
    const q = r.getBoundingClientRect(), seVe = !calma && q.width > 0 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth && !!c.nodo.parentElement?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return { ...c, seVe, sale: 280 * limitar(q.top / innerHeight) + 120 * limitar(q.left / innerWidth) };
  });

  const pasos: Array<{ t: number; f: () => void }> = [], cierres: Array<() => void> = [];
  for (const { nodo, de, a, seVe, sale } of olas) {
    if (!seVe) { nodo.data = a; continue; }
    const [, borde = '', cuerpo = '', cola = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(a)!, va = cuerpo.split(/[ \n\t]+/), viene = de.trim().split(/[ \n\t]+/), n = Math.max(va.length, viene.length);
    const con = (p: string | undefined, k: number) => (p ? (k ? ' ' : '') + p : '');
    const caja = document.createElement('tra-duce'), piezas = Array.from({ length: n }, (_, k) => { const s = document.createElement('pala-bra'); s.textContent = con(viene[k], k); return s; });
    caja.append(borde, ...piezas, cola);
    nodo.replaceWith(caja);
    const paso = limitar(780 / n, 16, 85); // un párrafo largo tarda lo mismo que uno corto
    piezas.forEach((s, k) => { if (va[k] !== viene[k]) pasos.push({ t: sale + k * paso, f: () => { s.textContent = con(va[k], k); s.className = 'nueva'; } }); });
    // Al final vuelve el mismo nodo de texto de siempre. Si el código ya escribió encima, manda lo suyo.
    cierres.push(() => { nodo.data = a; if (caja.isConnected) caja.replaceWith(nodo); });
  }

  let raf = 0, listo = false;
  const cerrar = () => { if (listo) return; listo = true; cancelAnimationFrame(raf); apurar = null; cierres.forEach((f) => f()); document.dispatchEvent(new Event('traducido')); };
  if (!pasos.length) { cerrar(); return; }
  apurar = cerrar;
  pasos.sort((x, y) => x.t - y.t);
  const fin = pasos.at(-1)!.t + 460, t0 = performance.now();
  let k = 0;
  const cuadro = (ahora: number) => {
    while (k < pasos.length && pasos[k]!.t <= ahora - t0) pasos[k++]!.f();
    if (ahora - t0 > fin) cerrar(); else raf = requestAnimationFrame(cuadro);
  };
  raf = requestAnimationFrame(cuadro);
}
