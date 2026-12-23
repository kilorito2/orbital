import { defineConfig } from 'vite';
import { mundos } from './src/datos.mjs';

const paginas = ['', 'gravedad', ...mundos.map((m) => m.id)];
export default defineConfig({
  appType: 'mpa',
  build: {
    target: 'es2022',
    rollupOptions: { input: Object.fromEntries(paginas.map((p) => [p || 'mapa', p ? `${p}/index.html` : 'index.html'])) },
  },
});
