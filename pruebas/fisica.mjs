/** Comprueba la física de la simulación: Kepler, energía de una órbita y reparto de llegadas. */
import { GM, mundos } from '../src/datos.mjs';
import { posicion, estacion, anomalia } from '../src/escena/kepler.ts';
let mal = 0; const ok = (n, c, d = '') => { console.log(c ? '✓' : '✗', n, d); if (!c) mal++; };
for (const m of mundos) {
  const T = 2 * Math.PI * Math.sqrt(m.carta.a ** 3 / GM), a = { x: 0, z: 0 }, b = { x: 0, z: 0 };
  posicion(m.i, 3, a); posicion(m.i, 3 + T, b);
  ok(`${m.nombre}: vuelve al mismo punto tras un período`, Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  const E = anomalia(m.i, 3), M = m.carta.fase + 3 * Math.sqrt(GM / m.carta.a ** 3);
  ok(`${m.nombre}: ecuación de Kepler`, Math.abs(E - m.carta.e * Math.sin(E) - M) < 1e-9);
}
for (let i = 0; i < 5; i++) ok(`${mundos[i].nombre} y ${mundos[i + 1].nombre} no cruzan órbitas`, mundos[i].carta.a * (1 + mundos[i].carta.e) < mundos[i + 1].carta.a * (1 - mundos[i + 1].carta.e));
// Sin planetas, una sonda soltada en la estación debe conservar su energía y su radio
const s = estacion(0); let { x, z, vx, vz } = s; const en = () => (vx * vx + vz * vz) / 2 - GM / Math.hypot(x, z), e0 = en(), dt = 0.02;
const ac = () => { const r = Math.hypot(x, z) ** 3; return [-x * GM / r, -z * GM / r]; };
for (let k = 0; k < 20000; k++) { let [ax, az] = ac(); vx += ax * dt / 2; vz += az * dt / 2; x += vx * dt; z += vz * dt; [ax, az] = ac(); vx += ax * dt / 2; vz += az * dt / 2; }
ok('Verlet conserva la energía en 20.000 pasos', Math.abs((en() - e0) / e0) < 1e-5, `error ${((en() - e0) / e0).toExponential(1)}`);
const e = estacion(0), h = 1e-5, f = estacion(h);
ok('La velocidad de la estación es la derivada de su posición', Math.hypot((f.x - e.x) / h - e.vx, (f.z - e.z) / h - e.vz) < 1e-4);
const anio = (id) => mundos.find((m) => m.id === id);
ok('La letra crece con la gravedad', [...mundos].sort((a, b) => a.g - b.g).every((m, i, l) => !i || m.peso >= l[i - 1].peso));
process.exit(mal ? 1 : 0);
