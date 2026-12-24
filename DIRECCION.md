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

## Portada
Debajo del mapa, una sola idea por tramo (`src/paginas/portada.ts`):
1. **El cañón de Newton.** Seis tiros desde una torre en Marea, cada uno más fuerte. Los primeros caen; el último da la vuelta. Las curvas son las elipses reales de cada empujón y la velocidad final, 7,2 km/s, es la de una órbita circular a esa altura. Es la tesis del sitio dibujada, no contada.
2. **Los seis mundos**, uno por pantalla y cada uno con su cielo.
3. **Sondas volando** sobre la carta, con la misma física de la simulación (`src/escena/fisica.ts`).

Sin escena 3D o con movimiento reducido queda como texto corrido y una lista de enlaces.

## Cifras
Sin cajas. El haz termina en un filo graduado y el texto queda suelto sobre el cielo del mundo, que entra desde el borde de la pantalla y se deshace antes de tapar el terreno. Cada cifra trae una regla logarítmica con los seis mundos: este lleno, la Tierra hueca. Un número solo no dice si es mucho o poco.

## Sonido
Sintetizado en el navegador, sin grabaciones (`src/sonido.ts`). Apagado hasta tocar el botón; la elección se recuerda. Cada mundo tiene su ambiente y crece con su momento propio. En Escarcha no hay aire: solo se oye tu respiración. Al caer, un golpe grave que sigue la curva de la cámara.

## Movimiento
`(.16,.84,.24,1)` entradas · `(.65,.05,0,1)` caídas. Caída 1,9 s; interfaz ,3 s. Con movimiento reducido, corte directo y órbitas quietas.
**La página de un mundo es una sola toma** (`src/escena/vuelo.ts`): el globo crece hasta no caber, gira más de una vuelta y media (623°) mientras suelta los datos de a uno, se achica hasta ser un punto en su órbita y recién ahí aparece el siguiente. La rueda tiene peso y velocidad máxima (`src/deslizar.ts`), así cada dato queda al menos un segundo largo en pantalla. Nunca se reemplaza por una imagen: la vista fija del suelo solo aparece cuando no hay escena 3D. Con movimiento reducido, sin WebGL o sin JS, los mismos datos se leen en columnas.
**Llega en el primer cuarto de la página**, y el recorrido entero mide unas 28 pantallas (antes 36).
**Cada mundo tiene un momento propio** (`src/escena/momentos.ts`, `momentos.glsl.ts` y `escenario.ts`): ocupa toda la pantalla, lo mueve el scroll y cuenta una sola cosa que en los demás no podría pasar. Sin láminas: cuatro o cinco frases y tres lecturas. Mientras dura, el sobrevuelo espera. Sin escena 3D o con movimiento reducido queda la prueba de los diez metros.

- **Brasa**: el sol no se mueve; te mueves tú. Al avanzar amanece y el suelo termina en un mar de lava.
- **Salina**: un mar se retira durante mil millones de años y queda la sal.
- **Marea**: la ola que salió hace ocho días, vista desde abajo y desde la cresta.
- **Herrumbre**: la tormenta llega, tapa todo durante meses y al despejar las dunas son otras.
- **Coloso**: no tiene suelo. Una sonda cruza tres mantos de nubes; cada uno parece el suelo hasta que pasa a ser el techo.
- **Escarcha**: una grieta baja hasta un mar escondido donde algo se mueve.

Entre dos mundos la cámara primero sale del pozo, cruza por encima de la carta y recién entonces cae.

**El idioma cambia palabra por palabra** (`src/traducir.ts`): una ola baja por la pantalla y cada palabra nueva llega encendida, como un holograma. El mundo sigue girando, la sonda sigue volando y nadie se mueve de lugar. Solo se anima lo que está a la vista. Con movimiento reducido, cambia de una vez. Lo que escribe el código (relojes, lecturas, el parte de la sonda) se rehace al oír el evento `idioma`.

## Nitidez
Todo se dibuja en la resolución real de la pantalla (hasta 3 píxeles por punto). La placa se prueba una vez al preparar cada momento y, si no llega, la nitidez baja de a poco y vuelve a subir sola cuando puede. Para que alcance, cada momento hace antes un pase de un punto cada 8 píxeles que dice desde dónde buscar el terreno.
El suelo del sobrevuelo llega en dos pasos: primero 4096 de ancho, para volar enseguida; después 8192 × 2048 en cuatro piezas (en teléfonos, 6144), que reemplaza al anterior sin corte. Con ahorro de datos queda el primero. Al pasar a otro mundo se libera: ocupa unos 200 MB de placa.
Cada escena se compila para el lienzo donde se dibuja (`preparar` en `escenario.ts`): si no, Three.js arma otro programa y el primer cuadro se traba uno o dos segundos.
Mientras la cámara viaja entre mundos, lo pesado que no hace falta para llegar espera (`cargas` en `planeta.ts`), y se corta si ya te fuiste. El primer holograma se abre una vez detrás del arranque: si no, trababa la página un cuarto de segundo.

## Uso
`npm run dev` desarrolla · `npm run build && npm run preview` prueba el resultado · los textos y cifras se cambian en `src/datos.mjs` · `node scripts/hornear.mjs marea` rehace una superficie, `node scripts/hornear.mjs --franja marea` su detalle de cerca y `node scripts/alturas.mjs` el relieve de todos.

Pruebas (con `preview` abierto): `node pruebas/recorrido.mjs capturas http://localhost:4173` recorre el sitio · `node pruebas/traza.mjs` comprueba la toma del vuelo · `node pruebas/ritmo.mjs <url>` mide cuánto se ve cada dato y cuánto gira el mundo siguiente · `node pruebas/fisica.mjs` y `node pruebas/contraste.mjs` no necesitan navegador · `node pruebas/idioma.mjs <url> <carpeta>` prueba el cambio de idioma · `node pruebas/fps.mjs <url>` mide fluidez y debe correr solo · `node pruebas/flecha.mjs <url> capturas` baja con la flecha apretada · `node pruebas/momento.mjs <url> capturas <mundo> [ancho alto]` revisa el momento de un mundo.
