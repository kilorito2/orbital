import type { Pose, Universo } from '../escena/universo';
import { mapa } from './mapa';
import { mundo } from './mundo';
import { gravedad } from './gravedad';
import { vuelo } from './vuelo';
import { quieto } from '../movimiento';
import { ambiente } from '../sonido';
import { mundos } from '../datos.mjs';

export type Escena = Universo | null;
export type Limpiar = () => void;

const poseDe = (s: HTMLElement): Pose => {
  const i = Number(s.dataset.i ?? document.body.dataset.i ?? 0);
  switch (s.dataset.pose) {
    case 'mundo': return { tipo: 'mundo', i };
    case 'asoma': return { tipo: 'asoma', i };
    case 'tiro': case 'lista': return { tipo: 'asoma', i, plano: s.dataset.pose };
    case 'cenit': return { tipo: 'cenit' };
    default: return { tipo: 'mapa' };
  }
};
const igual = (a: Pose | null, b: Pose) => !!a && a.tipo === b.tipo && ('i' in a ? a.i : -1) === ('i' in b ? b.i : -1) && ('plano' in a ? a.plano : '') === ('plano' in b ? b.plano : '');

/** Conecta la página actual con la escena. `previa` indica que venimos de otra página sin recarga. */
export function montar(u: Escena, previa?: string): Limpiar {
  const tipo = document.body.dataset.escena;
  const fin: Limpiar[] = [];
  ambiente(tipo === 'mundo' ? mundos[Number(document.body.dataset.i)]!.id : 'carta');
  if (tipo === 'mapa') fin.push(mapa(u));
  const enVuelo = tipo === 'mundo' && !!u && !quieto();
  if (tipo === 'mundo') fin.push(mundo(u));
  if (tipo === 'gravedad') fin.push(gravedad(u));

  // Cada sección transparente pide un encuadre. Si ninguna se ve, la escena no se dibuja.
  if (enVuelo) {
    const i = Number(document.body.dataset.i);
    u!.cieloClaro(document.body.classList.contains('claro'));
    u!.mostrar(true);
    if (previa === undefined) { u!.encarar(i); void u!.ir({ tipo: 'mundo', i }, { corte: true }); }
    fin.push(vuelo(u!));
  } else if (u) {
    const secciones = [...document.querySelectorAll<HTMLElement>('[data-pose]')];
    let ultima: Pose | null = previa !== undefined ? poseDe(secciones[0]!) : null;
    const primera = previa === undefined;
    const revisar = () => {
      const medio = innerHeight / 2;
      let mejor: HTMLElement | null = null, cerca = Infinity, visible = false;
      for (const s of secciones) {
        const r = s.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) visible = true;
        const d = r.top <= medio && r.bottom >= medio ? 0 : Math.min(Math.abs(r.top - medio), Math.abs(r.bottom - medio));
        if (d < cerca) { cerca = d; mejor = s; }
      }
      u.mostrar(visible);
      if (!mejor) return;
      const p = poseDe(mejor);
      if (igual(ultima, p)) return;
      const corte = primera && !ultima;
      ultima = p;
      document.dispatchEvent(new CustomEvent('encuadre', { detail: mejor }));
      if (p.tipo === 'mundo') u.encarar(p.i);
      // Entre secciones opacas no hay continuidad que mostrar: corte directo.
      void u.ir(p, { corte: corte || (p.tipo === 'asoma' && !p.plano) || (tipo === 'mundo' && p.tipo === 'mundo'), dur: 1.5 });
    };
    u.cieloClaro(document.body.classList.contains('claro'));
    revisar();
    addEventListener('scroll', revisar, { passive: true });
    addEventListener('resize', revisar);
    fin.push(() => { removeEventListener('scroll', revisar); removeEventListener('resize', revisar); });
  }
  // Sobre el mundo siguiente la barra toma sus colores; si no, quedaría tinta oscura en cielo oscuro.
  const sig = document.querySelector<HTMLElement>('.siguiente'), cab = document.querySelector<HTMLElement>('#cabecera')!;
  if (sig && !enVuelo) {
    let puesto = false;
    const tenir = () => {
      const v = sig.getBoundingClientRect().top < 36;
      if (v === puesto) return;
      puesto = v; cab.style.cssText = v ? sig.style.cssText : '';
    };
    addEventListener('scroll', tenir, { passive: true }); tenir();
    fin.push(() => removeEventListener('scroll', tenir));
  }
  return () => fin.forEach((f) => f());
}
