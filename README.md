# ORBITAL

Una agencia espacial ficticia. Un mapa estelar con seis mundos en 3D, un vuelo sobre el relieve de cada uno guiado por el scroll y una simulación de gravedad.

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera las páginas, revisa los tipos y compila en dist/
npm run preview
```

- `src/datos.mjs`: los datos y textos de cada mundo. `scripts/paginas.mjs` escribe con eso el HTML de cada página.
- `scripts/hornear.mjs`: genera las texturas y el relieve de `public/mundos`.
- `pruebas/`: comprobaciones de recorrido, ritmo, contraste, física y fluidez.
- `DIRECCION.md`: las decisiones de diseño.

Tipografías Mona Sans y Anybody, ambas con licencia SIL OFL 1.1.
