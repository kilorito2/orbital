# ORBITAL

Una agencia espacial ficticia. Un mapa estelar con seis mundos en 3D, un vuelo sobre el relieve de cada uno guiado por el scroll, una escena propia por mundo y una simulación de gravedad.

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera las páginas, revisa los tipos y compila en dist/
npm run preview
```

- El sitio abre en inglés (`/`); el botón de la barra lleva a la versión en español (`/es/`). Los textos en inglés y los de la interfaz están en `src/textos.mjs`. El cambio es palabra por palabra, sin recargar (`src/traducir.ts`).
- `src/datos.mjs`: los datos y textos en español de cada mundo. `scripts/paginas.mjs` escribe con eso el HTML de cada página.
- `scripts/hornear.mjs`: genera las texturas y el relieve de `public/mundos`.
- `src/escena/momentos.ts` y `momentos.glsl.ts`: la escena propia de cada mundo.
- `src/paginas/portada.ts`: lo que sigue al mapa (el cañón de Newton, los seis mundos, las sondas). `src/sonido.ts`: el sonido, sintetizado; arranca apagado.
- `scripts/presentar.mjs` y `scripts/video.mjs`: imágenes para compartir, miniaturas y video, sacados del sitio andando.
- `SITIO=https://tu-dominio npm run build` escribe las direcciones completas que piden las redes y los buscadores. En Vercel se toma sola.
- `pruebas/`: comprobaciones de recorrido, ritmo, contraste, física y fluidez.
- `DIRECCION.md`: las decisiones de diseño.

Tipografías Mona Sans y Anybody, ambas con licencia SIL OFL 1.1.
