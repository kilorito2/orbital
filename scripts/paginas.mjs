/**
 * Escribe un HTML completo por página a partir de src/datos.mjs.
 * Cada una sale en inglés (en /) y en español (en /es/).
 * Así cada mundo tiene su URL real, su título y su contenido aunque el JS no cargue.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { mundosDe } from '../src/datos.mjs';
import { RAIZ, REGION, ui } from '../src/textos.mjs';

for (const idioma of ['en', 'es']) {
const L = ui[idioma], P = RAIZ[idioma], mundos = mundosDe(idioma), otro = idioma === 'en' ? 'es' : 'en';
const num = (v, d) => v.toLocaleString(REGION[idioma], { minimumFractionDigits: d, maximumFractionDigits: d });

const letra = (m) => `--peso:${m.peso}`;
/** Tamaño del nombre: los seis ocupan más o menos el mismo ancho y ninguno pisa la noche del globo. */
const talla = { herrumbre: 0.65, escarcha: 0.75, coloso: 1 };
const claro = (m) => ['salina', 'herrumbre', 'escarcha'].includes(m.id);
const estilo = (c) => `--fondo:${c.cielo};--tinta:${c.tinta};--holo:${c.holo}`;

/** Cuándo se dice cada frase del momento, en avance de 0 a 1. */
const TRAMOS = {
  brasa: [[0.01, 0.165], [0.19, 0.345], [0.4, 0.57], [0.7, 0.9]],
  salina: [[0.01, 0.2], [0.265, 0.42], [0.5, 0.66], [0.75, 0.92]],
  marea: [[0.01, 0.2], [0.28, 0.435], [0.47, 0.625], [0.74, 0.92]],
  herrumbre: [[0.01, 0.19], [0.265, 0.42], [0.45, 0.605], [0.71, 0.92]],
  coloso: [[0.01, 0.137], [0.145, 0.275], [0.295, 0.422], [0.43, 0.557], [0.8, 0.955]],
  escarcha: [[0.01, 0.165], [0.195, 0.35], [0.4, 0.555], [0.605, 0.76], [0.775, 0.93]],
};
/** Lo que solo pasa en ese mundo. Aparece si hay escena 3D; en Coloso reemplaza a la prueba de los diez metros, porque no hay suelo. */
const momento = (m) => `  <div class="momento"${m.id === 'escarcha' ? ' data-oscuro' : ''}><div class="momento-capa">
    ${TRAMOS[m.id].map(([de, a], k) => `<p class="dicho${L.momento[m.id].dice[k].length > 26 ? ' largo' : ''}" data-de="${de}" data-a="${a}">${L.momento[m.id].dice[k]}</p>`).join('')}
    <dl class="mide" aria-hidden="true">${L.momento[m.id].mide.map((t) => `<div><dt>${t}</dt><dd data-mide></dd></div>`).join('')}</dl>
  </div></div>
`;

/**
 * La regla: dónde queda este mundo entre los seis, en escala logarítmica. La Tierra va hueca.
 * Es el mismo instrumento para todas las cifras, así se aprende una sola vez.
 */
const horas = (m) => { const n = parseFloat(m.dia); return /hora|hour/.test(m.dia) ? n : n * 24; };
const MEDIDAS = {
  radio: { de: (m) => m.radio, tierra: 1 },
  temp: { de: (m) => m.temp + 273, tierra: 288 },
  dia: { de: horas, tierra: 24 },
  anio: { de: (m) => Math.sqrt(m.ua ** 3 / 0.8) * 365.25, tierra: 365.25 },
  ua: { de: (m) => m.ua, tierra: 1 },
};
const regla = (que, m) => {
  const { de, tierra } = MEDIDAS[que], v = mundos.map(de), todos = [...v, tierra].map(Math.log), min = Math.min(...todos), max = Math.max(...todos);
  const pos = (x) => (((Math.log(x) - min) / (max - min)) * 100).toFixed(1), t = pos(tierra);
  return `<span class="regla" aria-hidden="true">${v.map((x, k) => `<i style="left:${pos(x)}%"${k === m.i ? ' class="este"' : ''}></i>`).join('')}<i class="tierra" style="left:${t}%"></i><small style="left:${t}%"${t > 80 ? ' class="fin"' : t < 20 ? ' class="ini"' : ''}>${L.tierra}</small></span>`;
};

const cabeza = (activo, aqui = -1, ruta = '/') => `
  <a class="saltar" href="#contenido">${L.saltar}</a>
  <header class="barra">
    <a class="marca" href="${P}/" aria-label="${L.volver}">
      <svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="20" rx="17" ry="9.5" transform="rotate(-32 20 20)"/><circle class="lleno" cx="13.2" cy="24.2" r="4"/><circle class="lleno" cx="33.6" cy="9.4" r="2.1"/></svg>
      <span>ORBITAL</span>
    </a>
    ${aqui >= 0 ? riel(aqui) : ''}
    <nav aria-label="${L.principal}">
      <a href="${P}/"${activo === 'mapa' ? ' aria-current="page"' : ''}>${L.mapa}</a>
      <a href="${P}/gravedad/"${activo === 'gravedad' ? ' aria-current="page"' : ''}>${L.lanzar}</a>
      <button class="sonido" type="button" aria-pressed="false" ><span>${L.sonido}</span><i></i><i></i><i></i><i></i></button>
      <a class="idioma" href="${RAIZ[otro]}${ruta}" hreflang="${otro}" lang="${otro}" aria-label="${L.otro}"><span>${L.otro}</span><abbr>${L.otroCorto}</abbr></a>
    </nav>
  </header>`;

/** Mapa mínimo: los seis mundos a su distancia real, en escala logarítmica. */
const riel = (aqui) => {
  const pos = (ua) => (((Math.log(ua) - Math.log(0.15)) / (Math.log(9.2) - Math.log(0.15))) * 100).toFixed(1);
  return `<nav class="riel" aria-label="${L.riel}"><i class="riel-sol" aria-hidden="true"></i>${mundos
    .map((m) => `<a href="${P}/${m.id}/" style="left:${pos(m.ua)}%;--p:${(5 + m.i * 0.4 + (m.i === 4 ? 6 : 0)).toFixed(1)}px"${m.i === aqui ? ' aria-current="page"' : ''}><span>${m.nombre}</span></a>`)
    .join('')}</nav>`;
};

const pie = `
  <footer class="pie">
    <p class="titular">${L.pie}</p>
    <nav aria-label="${L.riel}"><h2>${L.mundos}</h2>${mundos.map((m) => `<a href="${P}/${m.id}/">${m.nombre}</a>`).join('')}</nav>
    <dl>${L.creditos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  </footer>`;

/** Dirección pública: las redes piden la imagen con la URL entera. Vercel la da al compilar; en otro lado, SITIO=https://… */
const SITIO = (process.env.SITIO ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, '');

const documento = ({ ruta, titulo, desc, color, clase, atributos = '', imagen, cuerpo }) => {
  const camino = ruta === '/' ? '/' : `${ruta}/`, en = (l) => `${SITIO}${RAIZ[l]}${camino}`;
  const html = `<!doctype html>
<html lang="${idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="${color}">
<meta property="og:title" content="${titulo}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:locale" content="${REGION[idioma].replace('-', '_')}"><meta property="og:site_name" content="ORBITAL">
<meta property="og:image" content="${SITIO}/compartir/${imagen}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${titulo}"><meta name="twitter:card" content="summary_large_image">
${SITIO ? `<meta property="og:url" content="${en(idioma)}"><link rel="canonical" href="${en(idioma)}"><link rel="alternate" hreflang="en" href="${en('en')}"><link rel="alternate" hreflang="es" href="${en('es')}"><link rel="alternate" hreflang="x-default" href="${en('en')}">
` : ''}<link rel="icon" href="/icono.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fuentes/anybody-orbital.woff2">
<link rel="stylesheet" href="/src/estilos.css">
<script>document.documentElement.classList.add('js','iniciando')</script>
<script type="module" src="/src/main.ts" onerror="document.documentElement.classList.remove('js')"></script>
</head>
<body class="${clase}" ${atributos}>
<div id="inicio" aria-hidden="true"><div class="insignia"><svg viewBox="0 0 40 40"><path class="via" d="M33.34 9.56A17.15 9.5 -32 0 1 6.66 30.44A17.15 9.5 -32 0 1 33.34 9.56"/><path class="traza" pathLength="1" d="M33.34 9.56A17.15 9.5 -32 0 1 6.66 30.44A17.15 9.5 -32 0 1 33.34 9.56"/><circle class="lleno" cx="13.2" cy="24.2" r="4"/></svg><i></i></div></div>
<canvas id="universo" aria-hidden="true"></canvas>
<svg id="haz" aria-hidden="true"><defs><linearGradient id="luz-haz" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--holo)" stop-opacity=".55"/><stop offset="1" stop-color="var(--holo)" stop-opacity=".04"/></linearGradient></defs><polygon fill="url(#luz-haz)"/><line class="marcas"/><line class="filo"/><circle r="3.5" fill="var(--holo)"/></svg>
<div id="cabecera">${cuerpo.cabeza}
</div>
<main id="contenido" tabindex="-1">${cuerpo.main}
</main>
<p class="solo-lectores" id="aviso" role="status" aria-live="polite"></p>
</body>
</html>
`;
  const dir = `.${P}${ruta === '/' ? '' : ruta}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`.replace('//', '/'), html);
};

// ---------- mapa ----------
documento({
  ruta: '/', imagen: 'mapa', titulo: L.tituloMapa, color: '#0c2443', clase: 'mapa',
  desc: L.descMapa,
  atributos: 'data-escena="mapa" style="--fondo:#0c2443;--tinta:#e9f0ee;--holo:#bfe0f5"',
  cuerpo: {
    cabeza: cabeza('mapa'),
    main: `
  <section class="portada" data-pose="mapa" aria-labelledby="titulo">
    <h1 class="gigante" id="titulo" aria-label="ORBITAL">${[...'ORBITAL'].map((l) => `<span aria-hidden="true">${l}</span>`).join('')}</h1>
    <div class="lema">
      <p class="titular">${L.lema}</p>
    </div>
    <nav class="mundos-mapa" aria-label="${L.mapaEstelar}">
      <ul>${mundos.map((m) => `<li><a class="astro" href="${P}/${m.id}/" data-i="${m.i}"><b>${m.nombre}</b></a></li>`).join('')}</ul>
    </nav>
    <div class="ficha holo" id="ficha" aria-hidden="true"><strong></strong><dl><div><dt>${L.gravedad}</dt><dd></dd></div><div><dt>${L.temperatura}</dt><dd></dd></div><div><dt>${L.anio}</dt><dd></dd></div></dl></div>
    <p class="pista">${L.elige}</p>
  </section>
  <canvas id="tiros" aria-hidden="true"></canvas>
  <section class="metodo" data-pose="tiro" data-i="2" aria-labelledby="t-orbita">
    <div class="metodo-capa">
      ${L.tiros.map((t) => `<p class="paso">${t}</p>`).join('')}
      <h2 class="paso" id="t-orbita">${L.orbitar}</h2>
      <p class="empuje" aria-hidden="true">${L.fuerza} <b>0 km/s</b></p>
    </div>
  </section>
  <section class="indice" aria-labelledby="t-mundos">
    <h2 class="solo-lectores" id="t-mundos">${L.seis}</h2>
    <ul>${mundos
      .map((m) => `<li${claro(m) ? ' class="claro"' : ''} data-pose="lista" data-i="${m.i}" data-cielo="${estilo(m.color)}"><a href="${P}/${m.id}/" data-i="${m.i}"><span class="nombre" style="${letra(m)};--k:${talla[m.id] ?? 1.06}">${m.nombre}</span> <span class="titular">${m.frase}</span> <span class="datos"><span>${m.cifras.g}</span> <span>${m.cifras.temp}</span> <span>${m.cifras.ua}</span></span></a></li>`)
      .join('')}</ul>
  </section>
  <section class="invita" data-pose="cenit">
    <i class="espera" aria-hidden="true"></i>
    <h2 class="titular">${L.espera}</h2>
    <p>${L.unSolo}</p>
    <a class="boton" href="${P}/gravedad/">${L.lanzar}</a>
  </section>${pie}`,
  },
});

// ---------- mundos ----------
for (const m of mundos) {
  const sig = mundos[(m.i + 1) % mundos.length];
  const c = m.cifras;
  documento({
    ruta: `/${m.id}`, imagen: m.id, titulo: `${m.nombre} | ORBITAL`, color: m.color.cielo, clase: `mundo${claro(m) ? ' claro' : ''}`, desc: `${m.frase} ${L.descMundo(c.g, c.temp, m.mision.nombre)}`,
    atributos: `data-escena="mundo" data-i="${m.i}" style="${estilo(m.color)}"`,
    cuerpo: {
      cabeza: cabeza('', m.i, `/${m.id}/`),
      main: `
  <section class="llegada" data-pose="mundo" aria-labelledby="titulo">
    <div class="globo" id="globo" tabindex="0" role="img" aria-label="${L.globo(m.nombre)}"></div>
    <div class="presenta">
      <h1 id="titulo" style="${letra(m)};--k:${talla[m.id] ?? 1.06}">${m.nombre}</h1>
      <p class="titular">${m.frase}</p>
      <p class="texto">${m.texto}</p>
    </div>
    <div class="proyector">
      <div class="selector" role="group" aria-label="${L.proyectar}">${m.holos.map((h, k) => `<button type="button" data-k="${k}" aria-pressed="false" aria-controls="holo-${k}">${h.t}</button>`).join('')}</div>
      ${m.holos.map((h, k) => `<article class="holo panel" id="holo-${k}" data-lat="${h.lat}" data-lon="${h.lon}"${h.alt ? ` data-alt="${h.alt}"` : ''}${h.capas ? ' data-interior' : ''}><h2>${h.t}</h2><p class="cifra">${h.dato}</p><p>${h.p}</p></article>`).join('')}
    </div>
  </section>
  <section class="cifras vuelo ida" aria-labelledby="t-ida">
    <h2 class="solo-lectores" id="t-ida">${L.sobrevuelo(m.nombre)}</h2>
    <dl>
      <div class="dato mayor" data-dato="g"><dt>${L.gSuperficie}</dt><dd style="${letra(m)}">${c.g}</dd></div>
      <div class="dato holo" data-dato="radio"><dt>${L.radio}</dt><dd>${c.radio}</dd><dd class="apunte">${regla('radio', m)}${L.vuelta(c.vuelta)}</dd></div>
      <div class="dato holo" data-dato="temp"><dt>${L.tempMedia}</dt><dd>${c.temp}</dd><dd class="apunte">${regla('temp', m)}${m.apunte.temp}</dd></div>
    </dl>
  </section>
  <section class="superficie${m.id === 'coloso' ? ' sin-suelo' : ''}" aria-labelledby="t-suelo">
    <h2 class="solo-lectores" id="t-suelo">${L.superficie(m.nombre)}</h2>
${momento(m)}    <figure class="suelo"><img src="/vistas/${m.id}.webp" srcset="/vistas/${m.id}-800.webp 800w, /vistas/${m.id}.webp 1344w" sizes="(max-width: 860px) 100vw, 46vw" width="1344" height="756" loading="lazy" decoding="async" alt="${m.vista}"><figcaption>${m.vista}</figcaption></figure>
  <div class="caida" data-g="${m.g}">
    <div class="caida-texto">
      <h2 class="titular" id="t-caida">${L.suelta}</h2>
      <p>${L.cae(num(Math.sqrt(20 / 9.81), 2), num(Math.sqrt(20 / (9.81 * m.g)), 2), m.nombre, m.id === 'coloso')}</p>
      <button class="boton" type="button">${L.soltar}</button>
      <div class="bascula"><label for="peso">${L.bascula}</label> <span><input id="peso" type="number" inputmode="decimal" min="1" max="400" value="70"> kg,</span> <span>${L.marcaria} <output for="peso">${num(70 * m.g, 1)} kg</output>.</span></div>
    </div>
    <div class="tubos" aria-hidden="true">
      <div class="tubo"><i></i><b>${num(0, 2)} s</b><span>${L.tierra}</span></div>
      <div class="tubo aqui"><i></i><b>${num(0, 2)} s</b><span>${m.nombre}</span></div>
    </div>
  </div>
  <div class="viaje">
    <h2 class="titular" id="t-viaje">${L.mision(m.mision.nombre)}</h2>
    <p class="texto">${m.mision.p}</p>
    <dl><div><dt>${L.estado}</dt><dd>${m.mision.estado}</dd></div><div><dt>${L.viaje}</dt><dd>${m.mision.viaje}</dd></div><div><dt>${L.abordo}</dt><dd>${m.mision.gente}</dd></div></dl>
  </div>
  </section>
  <section class="cifras vuelo vuelta" aria-labelledby="t-vuelta">
    <h2 class="solo-lectores" id="t-vuelta">${L.escape(m.nombre)}</h2>
    <dl>
      <div class="dato holo" data-dato="dia"><dt>${L.dia}</dt><dd>${c.dia}</dd><dd class="apunte">${regla('dia', m)}${m.apunte.dia}</dd></div>
      <div class="dato suelto" data-dato="escape"><dt>${L.vEscape}</dt><dd data-v="${c.escape}">${c.escape}</dd><dd class="apunte">${L.menos}</dd></div>
      <div class="dato holo" data-dato="anio"><dt>${L.anio}</dt><dd>${c.anio}</dd><dd class="apunte">${regla('anio', m)}${L.cierra}</dd></div>
      <div class="dato holo" data-dato="ua"><dt>${L.distancia}</dt><dd>${c.ua}</dd><dd class="apunte">${regla('ua', m)}${L.luz(c.luz, m.nombre)}</dd></div>
    </dl>
  </section>
  <p class="altimetro" aria-hidden="true">${L.altitud} <b>0 km</b></p>
  <section class="siguiente${claro(sig) ? ' claro' : ''}" data-pose="asoma" data-i="${sig.i}" style="${estilo(sig.color)}">
    <a href="${P}/${sig.id}/"><span>${m.i === mundos.length - 1 ? L.principio : L.seguir}</span> <strong style="${letra(sig)}">${sig.nombre}</strong></a>
  </section>`,
    },
  });
}

// ---------- simulación ----------
documento({
  ruta: '/gravedad', imagen: 'gravedad', titulo: L.tituloSonda, color: '#0c2443', clase: 'gravedad',
  desc: L.descSonda,
  atributos: 'data-escena="gravedad" style="--fondo:#0c2443;--tinta:#e9f0ee;--holo:#bfe0f5"',
  cuerpo: {
    cabeza: cabeza('gravedad', -1, '/gravedad/'),
    main: `
  <section class="mesa" data-pose="cenit" aria-labelledby="titulo">
    <canvas id="trazos" aria-hidden="true"></canvas>
    <div class="mandos">
      <h1 class="titular" id="titulo">${L.empujon}</h1>
      <p class="ayuda">${L.tira}</p>
      <form id="lanzador">
        <label>${L.rumbo} <output id="o-rumbo">0°</output><input id="rumbo" type="range" min="-180" max="180" value="12" step="1"></label>
        <label>${L.fuerza} <output id="o-fuerza">0</output><input id="fuerza" type="range" min="0" max="100" value="24" step="1"></label>
        <div class="fila"><button class="boton" type="submit">${L.soltarSonda}</button><button class="boton suave" type="button" id="enjambre">${L.soltar300}</button></div>
      </form>
      <dl class="lectura"><div><dt>${L.tiempo}</dt><dd id="l-dias">${L.dias(0)}</dd></div><div><dt>${L.velocidad}</dt><dd id="l-vel">0 km/s</dd></div><div><dt>${L.rozo}</dt><dd id="l-roce">${L.nada}</dd></div></dl>
      <p class="parte" id="parte" role="status" aria-live="polite">${L.preparando}</p>
    </div>
    <ul class="nombres-mesa" aria-hidden="true">${mundos.map((m) => `<li data-i="${m.i}">${m.nombre}</li>`).join('')}</ul>
    <p class="escala">${L.escala}</p>
  </section>`,
  },
});
console.log(`Páginas en ${idioma}:`, 2 + mundos.length);
}
