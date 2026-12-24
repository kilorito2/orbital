import type { Mundo } from '../datos.mjs';
import { crestaMarea, dentro, marSalina, polvo, solBrasa } from '../escena/momentos';
import { idioma, num, textos } from '../idioma';
import { limitar } from '../movimiento';

type Lecturas = (p: number, m: Mundo) => [string, string, string];
const grados = (t: number) => `${Math.round(t) < 0 ? '−' : ''}${num(Math.abs(Math.round(t)))}`;
/** Los tres instrumentos de cada momento. Todo sale del avance, así que subir la página también los rebobina. */
const LECTURAS: Record<string, Lecturas> = {
  brasa(p) { const s = solBrasa(p); return [`${grados(s)}°`, `${num(Math.round((s + 7) * 104.5))} km`, `${num(Math.round((410 + 1070 * limitar((s + 7) / 20) ** 0.7) / 10) * 10)} °C`]; },
  salina(p) { const q = marSalina(p); return [textos().millones(num(Math.round((1000 * limitar((p - 0.15) / 0.61)) / 10) * 10)), `${num(Math.round((4200 * q) / 10) * 10)} m`, `${num(3.5 + 30.5 * (1 - q) ** 2, 1)} %`]; },
  marea(p) { const z = crestaMarea(p), a = 40 * Math.exp(-(z * z) / (z < 0 ? 58 : 210)); return [`${num(Math.abs(z) * 0.09, 1)} km`, `${num(Math.round(a))} m`, `${num(Math.round(8 * 24 + dentro(p) * 0.4))} h`]; },
  herrumbre(p) { const q = polvo(p), v = 60000 * (4 / 60000) ** q, dias = Math.round(170 * limitar((p - 0.3) / 0.5)); return [textos().dias(num(dias)), v < 1000 ? `${num(Math.round(v))} m` : `${num(Math.round(v / 1000))} km`, `${num(Math.round(12 + 88 * q))} km/h`]; },
  coloso(p, m) {
    // Gas que se comprime sin perder calor: 2 °C más por kilómetro, y la presión sale de ahí.
    const d = dentro(p) * 160, t = m.temp + 2 * d, b = ((t + 273) / (m.temp + 273)) ** 3.33;
    return [`${num(Math.round(d))} km`, `${grados(t)} °C`, `${num(b, b < 10 ? 1 : 0)} bar`];
  },
  escarcha(p, m) { const k = dentro(p); return [`${num(Math.round(k * 170))} km`, textos().millones(num(Math.round((4100 * k ** 0.6) / 10) * 10)), `${grados(m.temp + (-m.temp - 3) * k)} °C`]; },
};

/** Las frases y los instrumentos. En Coloso las letras engordan con la presión, como los nombres con la gravedad. */
export function momento(sec: HTMLElement, m: Mundo): (p: number) => void {
  const frases = [...sec.querySelectorAll<HTMLElement>('.dicho')].map((el) => ({ el, de: Number(el.dataset.de), a: Number(el.dataset.a), vivo: false }));
  const mide = [...sec.querySelectorAll<HTMLElement>('[data-mide]')], capa = sec.querySelector<HTMLElement>('.momento-capa')!, cuerpo = document.body.classList, oscuro = 'oscuro' in sec.dataset;
  let previo = -1, lengua = idioma();
  return (p) => {
    if (p === previo && lengua === idioma()) return;
    previo = p; lengua = idioma();
    for (const f of frases) { const vivo = p > f.de && p < f.a; if (vivo !== f.vivo) { f.vivo = vivo; f.el.classList.toggle('vivo', vivo); } }
    capa.classList.toggle('midiendo', p > 0.09 && p < 0.9); capa.classList.toggle('asoma', p > 0.005 && p < 0.16);
    cuerpo.toggle('en-escena', p > 0.13 && p < 0.96); cuerpo.toggle('en-oscuro', oscuro && p > 0.13 && p < 0.965);
    LECTURAS[m.id]!(p, m).forEach((s, k) => { if (mide[k]!.textContent !== s) mide[k]!.textContent = s; });
    if (m.id === 'coloso') { capa.style.setProperty('--peso', String(Math.round(340 + 480 * dentro(p)))); capa.style.setProperty('--ancho', String(Math.round(112 - 32 * dentro(p)))); }
  };
}
