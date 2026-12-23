# ORBITAL · Dirección de arte

## Pedido
- **Rubro:** agencia espacial ficticia. Lo distinto: **no usa motor**. Un empujón al salir y el resto lo hace la gravedad.
- **Público:** curiosos y gente de diseño/ciencia. Al final tienen que **lanzar una sonda** y recordar un mundo.
- **Tono:** narrativo, con un matiz técnico.
- **Asumido:** español neutro, sin marca previa, sitio estático, sin backend. Los datos son inventados, pero coherentes entre sí: años, masas y velocidades de escape se calculan con Kepler y Newton en `src/datos.mjs`.

## Idea central
> **Una órbita es una caída que nunca toca el suelo.** Aquí no se navega: se cae.

**Motivo:** la caída en espiral. Es la transición entre páginas, el pozo de la carta, la prueba de los 10 metros y la simulación.

## De los sitios
- *Herasymenko:* la tarjeta es el caso. Aquí el punto del mapa **es** el planeta de la página: misma escena, sin corte.
- *Colonia Zacamil:* sobrevolar y bajar.
- *Anime.js:* la página usa lo que vende. La gravedad mueve el mapa, la letra y la simulación.
- *ERA (vía referencias):* el color anuncia la página.

## Técnicas
| Técnica | Por qué aquí | De dónde sale |
|---|---|---|
| **Mapa 3D y caída (protagonista)** | Navegar es caer: explica la agencia sin texto | Herasymenko, `3d-scenes` |
| Planetas horneados | Seis mundos girables. La superficie se calcula una vez con shaders y se guarda en AVIF: compilarla en el navegador tardaba 25 s en Windows | `webgl-shaders` |
| Vuelo sobre el mundo | Bajar por la página es acercarse, dar la vuelta y alejarse: el dato aparece donde el terreno lo explica | Colonia Zacamil |
| Relieve real | Un mapa de alturas mueve la malla, proyecta sombras y hunde los valles. Sin eso, de cerca un planeta es una foto | `3d-scenes` |
| Hologramas proyectados | Pedido. El haz sale del punto real del que se habla | — |
| Simulación de gravedad | Pedido. Es la acción final | Anime.js |
| Letra variable según gravedad | El peso del nombre acompaña el dato g de cada mundo | `typography` |

**Descarté:** preloader (el texto se lee mientras carga la escena) · Lenis (el scroll es corto y compite con arrastrar planetas) · cursor propio (taparía los puntos) · scramble (el holograma ya es una aparición) · bloom de postproceso (caro en móvil).

**Último gesto, sacar una cosa:** los dos enlaces del pie del mapa. Repetían el botón de al lado y «volver» a la página en la que ya estás.

**Imágenes:** las seis vistas desde el suelo se generaron con Gemini. Los planetas no usan imágenes generadas.

## Paleta
El mapa no es negro: es **azul de Prusia**, el de las cianotipias con que se copiaban cartas y planos. Cada mundo cambia el fondo por su cielo.

| Nombre | Hex | Rol |
|---|---|---|
| Prusia | `#0c2443` | Fondo de la carta |
| Papel | `#e9f0ee` | Texto |
| Trazo | `#9dbcd6` | Líneas, texto secundario |
| Áncora | `#ffe2a3` | La estrella, foco visible |
| Señal | `#ff7a4d` | Solo la sonda y su trayectoria |

Cielos: Brasa `#3f110d` · Salina `#f1c9c4` · Marea `#0a4549` · Herrumbre `#dd9c66` · Coloso `#2d3819` · Escarcha `#ccd3e4`

## Tipografía
- **Anybody** (OFL, variable) solo para la palabra ORBITAL, en la portada y en la barra: ancha y pesada, y sus letras se estiran con la marea. `public/fuentes/anybody-orbital.woff2` trae nada más que esas letras (3 KB).
- **Mona Sans** (OFL, variable) para todo lo demás: fina, abierta y redonda, no compite con los mundos. Los nombres van al mismo ancho y solo cambia el peso, de 280 a 440 según la gravedad. Antes los mundos también iban en Anybody, estirada en Coloso y aplastada en Escarcha: se deformaba.
- El mapa y la sonda dicen lo mínimo. La información vive en las páginas de los mundos.
- Escala: display `clamp(4rem…15rem)` lh .8 · título 28–52 px lh 1.05 · cuerpo 18 px lh 1.55 · nota 14 px.

## Arranque
El planeta del logo da una vuelta con la velocidad de Kepler y dibuja su órbita. La vuelta se cierra cuando la escena está lista de verdad y el dibujo viaja a la barra (`src/inicio.ts`). Dura cerca de un segundo la primera vez y la mitad si ya se vio en la visita; a los 4,5 s se retira aunque falte la escena. Entre páginas no aparece: ahí está la caída.

## Pantallas
```
MAPA                          MUNDO                         GRAVEDAD
┌───────────────────────┐    ┌───────────────────────┐    ┌───────────────────────┐
│ ☉ Mapa      Gravedad  │    │ ☉ —●—·—·—·—·—·  Grav. │    │ ☉ Mapa      Gravedad  │
│ frase        · Marea  │    │  holograma ╲   ╭───╮  │    │ título      ·   ·     │
│    ·──── ☉ ───·       │    │            ╲─●│    │  │    │ mandos     (cenital)  │
│  · Brasa    pozo      │    │ NOMBRE         ╰───╯  │    │ lectura     ·  ☉  ·   │
│ O R B I T A L  a sangre│    │ frase   puntos ● ● ●  │    │                       │
└───────────────────────┘    └───────────────────────┘    └───────────────────────┘
```

## Movimiento
`(.16,.84,.24,1)` entradas · `(.65,.05,0,1)` caídas. Caída 1,9 s; interfaz ,3 s. Con movimiento reducido, corte directo y órbitas quietas.
**La página de un mundo es una sola toma** (`src/escena/vuelo.ts`): el globo crece hasta no caber, gira más de una vuelta y media (623°) mientras suelta los datos de a uno, se achica hasta ser un punto en su órbita y recién ahí aparece el siguiente. La rueda tiene peso y velocidad máxima (`src/deslizar.ts`), así cada dato queda al menos un segundo largo en pantalla. Nunca se reemplaza por una imagen: la vista desde el suelo es una lámina más. Con movimiento reducido, sin WebGL o sin JS, los mismos datos se leen en columnas.
Entre dos mundos la cámara primero sale del pozo, cruza por encima de la carta y recién entonces cae.

## Uso
`npm run dev` desarrolla · `npm run build && npm run preview` prueba el resultado · los textos y cifras se cambian en `src/datos.mjs` · `node scripts/hornear.mjs marea` rehace una superficie, `node scripts/hornear.mjs --franja marea` su detalle de cerca y `node scripts/alturas.mjs` el relieve de todos.

Pruebas (con `preview` abierto): `node pruebas/recorrido.mjs capturas http://localhost:4173` recorre el sitio · `node pruebas/traza.mjs` comprueba la toma del vuelo · `node pruebas/ritmo.mjs <url>` mide cuánto se ve cada dato y cuánto gira el mundo siguiente · `node pruebas/fisica.mjs` y `node pruebas/contraste.mjs` no necesitan navegador · `node pruebas/fps.mjs <url>` mide fluidez y debe correr solo.
