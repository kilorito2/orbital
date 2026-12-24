import { defineConfig } from 'vite';
import { mundos } from './src/datos.mjs';

const rutas = ['', 'gravedad', ...mundos.map((m) => m.id)];
const paginas = [...rutas, ...rutas.map((r) => (r ? `es/${r}` : 'es'))];
export default defineConfig({
  appType: 'mpa',
  build: {
    target: 'es2022',
    rollupOptions: { input: Object.fromEntries(paginas.map((p) => [p.replace('/', '-') || 'mapa', p ? `${p}/index.html` : 'index.html'])) },
  },
});
