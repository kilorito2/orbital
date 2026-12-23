/**
 * Escribe un HTML completo por página a partir de src/datos.mjs.
 * Así cada mundo tiene su URL real, su título y su contenido aunque el JS no cargue.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { mundos } from '../src/datos.mjs';

const letra = (m) => `--peso:${m.peso}`;
/** Tamaño del nombre: los seis ocupan más o menos el mismo ancho y ninguno pisa la noche del globo. */
const talla = { herrumbre: 0.65, escarcha: 0.75, coloso: 1 };
const claro = (m) => ['salina', 'herrumbre', 'escarcha'].includes(m.id);
const estilo = (c) => `--fondo:${c.cielo};--tinta:${c.tinta};--holo:${c.holo}`;

const cabeza = (activo, aqui = -1) => `
  <a class="saltar" href="#contenido">Saltar al contenido</a>
  <header class="barra">
    <a class="marca" href="/" aria-label="ORBITAL, volver al mapa">
      <svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="20" rx="17" ry="9.5" transform="rotate(-32 20 20)"/><circle class="lleno" cx="13.2" cy="24.2" r="4"/><circle class="lleno" cx="33.6" cy="9.4" r="2.1"/></svg>
      <span>ORBITAL</span>
    </a>
    ${aqui >= 0 ? riel(aqui) : ''}
    <nav aria-label="Principal">
      <a href="/"${activo === 'mapa' ? ' aria-current="page"' : ''}>Mapa</a>
      <a href="/gravedad/"${activo === 'gravedad' ? ' aria-current="page"' : ''}>Lanzar una sonda</a>
    </nav>
  </header>`;

/** Mapa mínimo: los seis mundos a su distancia real, en escala logarítmica. */
const riel = (aqui) => {
  const pos = (ua) => (((Math.log(ua) - Math.log(0.15)) / (Math.log(9.2) - Math.log(0.15))) * 100).toFixed(1);
  return `<nav class="riel" aria-label="Mundos, por distancia a Áncora"><i class="riel-sol" aria-hidden="true"></i>${mundos
    .map((m) => `<a href="/${m.id}/" style="left:${pos(m.ua)}%;--p:${(5 + m.i * 0.4 + (m.i === 4 ? 6 : 0)).toFixed(1)}px"${m.i === aqui ? ' aria-current="page"' : ''}><span>${m.nombre}</span></a>`)
    .join('')}</nav>`;
};

const pie = `
  <footer class="pie">
    <p>ORBITAL es una agencia ficticia.</p>
  </footer>`;

const documento = ({ ruta, titulo, desc, color, clase, atributos = '', cuerpo }) => {
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="${color}">
<meta property="og:title" content="${titulo}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<link rel="icon" href="/icono.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fuentes/anybody-orbital.woff2">
<link rel="stylesheet" href="/src/estilos.css">
<script>document.documentElement.classList.add('js','iniciando')</script>
<script type="module" src="/src/main.ts" onerror="document.documentElement.classList.remove('js')"></script>
</head>
<body class="${clase}" ${atributos}>
<div id="inicio" aria-hidden="true"><div class="insignia"><svg viewBox="0 0 40 40"><path class="via" d="M33.34 9.56A17.15 9.5 -32 0 1 6.66 30.44A17.15 9.5 -32 0 1 33.34 9.56"/><path class="traza" pathLength="1" d="M33.34 9.56A17.15 9.5 -32 0 1 6.66 30.44A17.15 9.5 -32 0 1 33.34 9.56"/><circle class="lleno" cx="13.2" cy="24.2" r="4"/></svg><i></i></div></div>
<canvas id="universo" aria-hidden="true"></canvas>
<svg id="haz" aria-hidden="true"><defs><linearGradient id="luz-haz" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--holo)" stop-opacity=".55"/><stop offset="1" stop-color="var(--holo)" stop-opacity=".04"/></linearGradient></defs><polygon fill="url(#luz-haz)"/><circle r="3.5" fill="var(--holo)"/></svg>
<div id="cabecera">${cuerpo.cabeza}
</div>
<main id="contenido" tabindex="-1">${cuerpo.main}
</main>
<p class="solo-lectores" id="aviso" role="status" aria-live="polite"></p>
</body>
</html>
`;
  const dir = ruta === '/' ? '.' : `.${ruta}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`.replace('//', '/'), html);
};

// ---------- mapa ----------
documento({
  ruta: '/', titulo: 'ORBITAL, agencia espacial sin motor', color: '#0c2443', clase: 'mapa',
  desc: 'Viajamos a seis mundos sin usar motor: un empujón al salir y el resto lo hace la gravedad. Explora el mapa estelar.',
  atributos: 'data-escena="mapa" style="--fondo:#0c2443;--tinta:#e9f0ee;--holo:#bfe0f5"',
  cuerpo: {
    cabeza: cabeza('mapa'),
    main: `
  <section class="portada" data-pose="mapa" aria-labelledby="titulo">
    <h1 class="gigante" id="titulo" aria-label="ORBITAL">${[...'ORBITAL'].map((l) => `<span aria-hidden="true">${l}</span>`).join('')}</h1>
    <div class="lema">
      <p class="titular">Caemos hacia otros mundos.</p>
    </div>
    <nav class="mundos-mapa" aria-label="Mapa estelar">
      <ul>${mundos.map((m) => `<li><a class="astro" href="/${m.id}/" data-i="${m.i}"><b>${m.nombre}</b></a></li>`).join('')}</ul>
    </nav>
    <div class="ficha holo" id="ficha" aria-hidden="true"><strong></strong><dl><div><dt>Gravedad</dt><dd></dd></div><div><dt>Temperatura</dt><dd></dd></div><div><dt>Un año dura</dt><dd></dd></div></dl></div>
    <p class="pista">Elige un mundo.</p>
  </section>
  <section class="metodo" data-pose="cenit">
    <h2 class="titular">Orbitar es caer sin tocar el suelo.</h2>
  </section>
  <section class="indice" data-pose="cenit" aria-labelledby="t-mundos">
    <h2 class="solo-lectores" id="t-mundos">Seis mundos, del más cercano a Áncora al más lejano</h2>
    <ul>${mundos
      .map((m) => `<li style="--punto:${m.color.punto}"><a href="/${m.id}/" data-i="${m.i}"><span class="nombre" style="${letra(m)}">${m.nombre}</span><span class="g">${m.cifras.g}</span></a></li>`)
      .join('')}</ul>
  </section>
  <section class="invita" data-pose="cenit">
    <i class="espera" aria-hidden="true"></i>
    <h2 class="titular">Hay una sonda esperando.</h2>
    <a class="boton" href="/gravedad/">Lanzar una sonda</a>
  </section>${pie}`,
  },
});

// ---------- mundos ----------
for (const m of mundos) {
  const sig = mundos[(m.i + 1) % mundos.length];
  const c = m.cifras;
  documento({
    ruta: `/${m.id}`, titulo: `${m.nombre} | ORBITAL`, color: m.color.cielo, clase: `mundo${claro(m) ? ' claro' : ''}`, desc: `${m.frase} Gravedad ${c.g}, ${c.temp}. Misión ${m.mision.nombre}.`,
    atributos: `data-escena="mundo" data-i="${m.i}" style="${estilo(m.color)}"`,
    cuerpo: {
      cabeza: cabeza('', m.i),
      main: `
  <section class="llegada" data-pose="mundo" aria-labelledby="titulo">
    <div class="globo" id="globo" tabindex="0" role="img" aria-label="Globo de ${m.nombre}. Gíralo con las flechas del teclado o arrastrando."></div>
    <div class="presenta">
      <h1 id="titulo" style="${letra(m)};--k:${talla[m.id] ?? 1.06}">${m.nombre}</h1>
      <p class="titular">${m.frase}</p>
      <p class="texto">${m.texto}</p>
    </div>
    <div class="proyector">
      <div class="selector" role="group" aria-label="Proyectar un holograma">${m.holos.map((h, k) => `<button type="button" data-k="${k}" aria-pressed="false" aria-controls="holo-${k}">${h.t}</button>`).join('')}</div>
      ${m.holos.map((h, k) => `<article class="holo panel" id="holo-${k}" data-lat="${h.lat}" data-lon="${h.lon}"${h.alt ? ` data-alt="${h.alt}"` : ''}${h.capas ? ' data-interior' : ''}><h2>${h.t}</h2><p class="cifra">${h.dato}</p><p>${h.p}</p></article>`).join('')}
    </div>
  </section>
  <section class="cifras vuelo ida" aria-labelledby="t-ida">
    <h2 class="solo-lectores" id="t-ida">Sobrevuelo de ${m.nombre}</h2>
    <dl>
      <div class="dato mayor" data-dato="g"><dt>Gravedad en superficie</dt><dd style="${letra(m)}">${c.g}</dd></div>
      <div class="dato holo" data-dato="radio"><dt>Radio</dt><dd>${c.radio}</dd><dd class="apunte">Darle la vuelta entera son ${c.vuelta}. Es lo que estás haciendo.</dd></div>
      <div class="dato holo" data-dato="temp"><dt>Temperatura media</dt><dd>${c.temp}</dd><dd class="apunte">${m.apunte.temp}</dd></div>
    </dl>
  </section>
  <section class="superficie" aria-labelledby="t-suelo">
    <h2 class="solo-lectores" id="t-suelo">Desde la superficie de ${m.nombre}</h2>
    <figure class="suelo holo"><img src="/vistas/${m.id}.webp" srcset="/vistas/${m.id}-800.webp 800w, /vistas/${m.id}.webp 1344w" sizes="(max-width: 860px) 100vw, 46vw" width="1344" height="756" loading="lazy" decoding="async" alt="${m.vista}"><figcaption>${m.vista}</figcaption></figure>
  <div class="caida" data-g="${m.g}">
    <div class="caida-texto">
      <h2 class="titular" id="t-caida">Suelta algo desde diez metros.</h2>
      <p>En la Tierra tarda ${Math.sqrt(20 / 9.81).toFixed(2).replace('.', ',')} segundos en llegar al suelo. ${m.id === 'coloso' ? 'En Coloso no hay suelo, así que lo medimos sobre la plataforma de la sonda. Tarda' : `En ${m.nombre} tarda`} ${Math.sqrt(20 / (9.81 * m.g)).toFixed(2).replace('.', ',')}.</p>
      <button class="boton" type="button">Soltar</button>
      <div class="bascula"><label for="peso">Si en la Tierra la báscula marca</label> <span><input id="peso" type="number" inputmode="decimal" min="1" max="400" value="70"> kg,</span> <span>aquí marcaría <output for="peso">${(70 * m.g).toFixed(1).replace('.', ',')} kg</output>.</span></div>
    </div>
    <div class="tubos" aria-hidden="true">
      <div class="tubo"><i></i><b>0,00 s</b><span>Tierra</span></div>
      <div class="tubo aqui"><i></i><b>0,00 s</b><span>${m.nombre}</span></div>
    </div>
  </div>
  <div class="viaje">
    <h2 class="titular" id="t-viaje">Misión ${m.mision.nombre}</h2>
    <p class="texto">${m.mision.p}</p>
    <dl><div><dt>Estado</dt><dd>${m.mision.estado}</dd></div><div><dt>Viaje de ida</dt><dd>${m.mision.viaje}</dd></div><div><dt>A bordo</dt><dd>${m.mision.gente}</dd></div></dl>
  </div>
  </section>
  <section class="cifras vuelo vuelta" aria-labelledby="t-vuelta">
    <h2 class="solo-lectores" id="t-vuelta">Escape de ${m.nombre}</h2>
    <dl>
      <div class="dato holo" data-dato="dia"><dt>Un día dura</dt><dd>${c.dia}</dd><dd class="apunte">${m.apunte.dia}</dd></div>
      <div class="dato suelto" data-dato="escape"><dt>Velocidad para escapar</dt><dd data-v="${c.escape}">${c.escape}</dd><dd class="apunte">Un poco menos y vuelves a caer.</dd></div>
      <div class="dato holo" data-dato="anio"><dt>Un año dura</dt><dd>${c.anio}</dd><dd class="apunte">Es lo que tarda en cerrar su órbita.</dd></div>
      <div class="dato holo" data-dato="ua"><dt>Distancia a Áncora</dt><dd>${c.ua}</dd><dd class="apunte">Su luz tarda ${c.luz} en llegar hasta ${m.nombre}.</dd></div>
    </dl>
  </section>
  <p class="altimetro" aria-hidden="true">Altitud <b>0 km</b></p>
  <section class="siguiente${claro(sig) ? ' claro' : ''}" data-pose="asoma" data-i="${sig.i}" style="${estilo(sig.color)}">
    <a href="/${sig.id}/"><span>${m.i === mundos.length - 1 ? 'Volver al principio y caer hacia' : 'Seguir cayendo hacia'}</span> <strong style="${letra(sig)}">${sig.nombre}</strong></a>
  </section>`,
    },
  });
}

// ---------- simulación ----------
documento({
  ruta: '/gravedad', titulo: 'Lanza una sonda | ORBITAL', color: '#0c2443', clase: 'gravedad',
  desc: 'Simulación de gravedad: lanza una sonda desde la Estación Cero y mira cómo cae entre seis mundos.',
  atributos: 'data-escena="gravedad" style="--fondo:#0c2443;--tinta:#e9f0ee;--holo:#bfe0f5"',
  cuerpo: {
    cabeza: cabeza('gravedad'),
    main: `
  <section class="mesa" data-pose="cenit" aria-labelledby="titulo">
    <canvas id="trazos" aria-hidden="true"></canvas>
    <div class="mandos">
      <h1 class="titular" id="titulo">Un empujón. El resto es caer.</h1>
      <p class="ayuda">Tira de la sonda naranja y suéltala.</p>
      <form id="lanzador">
        <label>Rumbo <output id="o-rumbo">0°</output><input id="rumbo" type="range" min="-180" max="180" value="12" step="1"></label>
        <label>Empujón <output id="o-fuerza">0</output><input id="fuerza" type="range" min="0" max="100" value="24" step="1"></label>
        <div class="fila"><button class="boton" type="submit">Soltar</button><button class="boton suave" type="button" id="enjambre">Soltar 300</button></div>
      </form>
      <dl class="lectura"><div><dt>Tiempo de vuelo</dt><dd id="l-dias">0 días</dd></div><div><dt>Velocidad</dt><dd id="l-vel">0 km/s</dd></div><div><dt>Rozó</dt><dd id="l-roce">Nada todavía</dd></div></dl>
      <p class="parte" id="parte" role="status" aria-live="polite">Preparando la sonda.</p>
    </div>
    <ul class="nombres-mesa" aria-hidden="true">${mundos.map((m) => `<li data-i="${m.i}">${m.nombre}</li>`).join('')}</ul>
    <p class="escala">Fuera de escala.</p>
  </section>`,
  },
});
console.log('Páginas escritas:', 2 + mundos.length);
