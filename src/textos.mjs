/**
 * Los idiomas del sitio. El inglés vive en / y el español en /es/.
 * Los nombres de los mundos, Áncora y ORBITAL son nombres propios: no se traducen.
 */
export const RAIZ = { en: '', es: '/es' };
export const REGION = { en: 'en-US', es: 'es-ES' };

/** Textos de cada mundo en inglés. Los de español están en datos.mjs; el orden de `holos` es el mismo. */
export const mundosEn = {
  brasa: {
    dia: '39 days', apunte: { temp: 'Copper melts.', dia: 'Same as its year. Here the sun only rises if you move.' },
    frase: 'A world that still hasn’t set.',
    texto: 'It always shows its star the same face. On that side the rock is liquid; on the other it cools, cracks and melts again. No map of Brasa lasts longer than a month.',
    holos: [
      { t: 'Crust', dato: '3 km', p: 'That is the average thickness of solid ground. An ocean of magma pushes from below, and the plates collide at walking pace.' },
      { t: 'Atmosphere', dato: 'Rock rain', p: 'Minerals evaporate on the day side and condense on the night side, where they fall as hot sand.' },
      { t: 'Interior', dato: '61% iron', p: 'A huge core for its size. Áncora’s tide kneads it without rest, and that heat keeps the surface alive.' },
    ],
    mision: { nombre: 'Anvil', estado: 'In flight', viaje: '94 days', gente: 'No crew', p: 'Three ceramic probes cross the night side at 900 meters. Each one lasts about eleven hours. That is enough.' },
    vista: 'Edge of the terminator, 4 km from the latest lava flow.',
  },
  salina: {
    dia: '31 hours', apunte: { temp: 'An egg sets on the ground.', dia: 'Seven more than on Earth. The base sleeps twice a day.' },
    frase: 'What’s left when an ocean leaves.',
    texto: 'It had seas for a billion years. They evaporated slowly and left a white crust of salt over almost the whole planet. In the pools that remain, something turns the water pink.',
    holos: [
      { t: 'Crust', dato: '1,400 m', p: 'That is the depth of the salt in the largest basin. As it dries it shrinks and splits into polygons up to 40 km across.' },
      { t: 'Brines', dato: '34% salt', p: 'The water is so dense that a helmet floats in it. The pink pigment renews itself every night, and nobody has explained why yet.' },
      { t: 'Interior', dato: 'Cold core', p: 'Without moving metal there is no magnetic field. Without a field, the wind from the star carried the sea away.' },
    ],
    mision: { nombre: 'Saltmarsh', estado: 'On the surface', viaje: '143 days', gente: '4 people', p: 'A four-person base on the edge of a brine pool. They have taken one sample a night, always at the same time, for two years.' },
    vista: 'The largest basin, two hours after sunrise.',
  },
  marea: {
    dia: '22 hours', apunte: { temp: 'A spring afternoon, all year long.', dia: 'Two fewer than on Earth. Nobody gets used to it.' },
    frase: 'The only place you could take your helmet off. For three minutes.',
    texto: 'An ocean from pole to pole, broken by chains of islands. The air resembles ours but is short on oxygen. Waves travel all the way around the planet without finding a coast to stop them.',
    holos: [
      { t: 'Ocean', dato: '96% water', p: 'In the southern hemisphere a wave can travel for eight days without touching land. The tallest we have measured reached 40 meters.' },
      { t: 'Atmosphere', dato: '7% oxygen', p: 'A third of what you are breathing now. Enough to light a match, not to keep a person awake.' },
      { t: 'Interior', dato: '212 km of sea', p: 'Past a certain depth, pressure turns water into hot ice. The ocean floor is ice, not rock.' },
    ],
    mision: { nombre: 'Buoy Nine', estado: 'Boarding open', viaje: '204 days', gente: '12 people', p: 'The first long-stay crew. They will live for fourteen months on a platform with no anchor, wherever the current takes them.' },
    vista: 'Northern archipelago, low tide.',
  },
  herrumbre: {
    dia: '25 hours', apunte: { temp: 'Winter in the middle of Antarctica.', dia: 'Almost like home. It is the only thing that is.' },
    frase: 'Everything that lands here ends up the same color.',
    texto: 'A desert of rust with canyons that could hold a country. Every nine years a single dust storm covers all of it for months. When it clears, the dunes are different ones.',
    holos: [
      { t: 'Dunes', dato: '600 m', p: 'With so little gravity, sand piles higher before it slides. The dunes advance a hand’s width a day and have already buried two of our vehicles.' },
      { t: 'Atmosphere', dato: '0.8% of Earth’s', p: 'It is so thin that a 100 km/h gale would barely stir your sleeve. The dust, though, climbs to 60 km.' },
      { t: 'Interior', dato: 'Ice at 9 m', p: 'Under the rust there is frozen water across most of the northern hemisphere. It is the reason we keep coming back.' },
    ],
    mision: { nombre: 'Shovel', estado: 'On the surface', viaje: '331 days', gente: '7 people', p: 'They are digging an eleven-meter shaft down to the ice. They have reached the eighth, and dust has filled it five times.' },
    vista: 'Rim of the largest canyon, the day before a storm.',
  },
  coloso: {
    dia: '10 hours', apunte: { temp: 'In the high clouds. Further down it never stops rising.', dia: 'It is the largest world and the fastest to spin.' },
    frase: 'It has no ground. You can fall into it for hours.',
    texto: 'It outweighs all the others combined, which makes it our best tool. Whatever passes close leaves faster than it arrived. Almost all our routes turn here.',
    holos: [
      { t: 'Storm', dato: '340 years', p: 'That is the least time the southern oval has been spinning. Marea would fit inside, with room to spare.' },
      { t: 'Rings', dato: '20 m thick', p: 'They are 90,000 km wide and thinner than a building. They are what remains of a moon that came too close.' },
      { t: 'Interior', dato: 'Metallic hydrogen', p: 'Pressure squeezes the gas until it conducts electricity. That creates the largest magnetic field in the system.' },
    ],
    mision: { nombre: 'Sling', estado: 'Under way', viaje: '2 years, 4 months', gente: 'No crew', p: 'A relay that never stops: it skims past Coloso every 80 days and lends part of its momentum to ships heading outward.' },
    vista: 'Upper cloud layer, seen from the Sling probe.',
  },
  escarcha: {
    dia: '6 days', apunte: { temp: 'Nitrogen is already ice.', dia: 'Three of light and three of night.' },
    frase: 'The edge of the map, for now.',
    texto: 'From here, Áncora is just the brightest star. The ice keeps every blow it has taken since the system began, with no wind or rain to erase it. It is our oldest archive.',
    holos: [
      { t: 'Fissures', dato: '900 km', p: 'The longest one crosses half the world. It opens by two fingers in summer and closes in winter. Summer lasts eight years.' },
      { t: 'Silence', dato: 'No air', p: 'There is nothing to carry sound. The crew hear their own breathing, and recommend bringing music.' },
      { t: 'Interior', dato: 'A sea, perhaps', p: 'Something liquid moves below: the planet wobbles a little more than it should. We don’t know what it is yet.' },
    ],
    mision: { nombre: 'Last Beacon', estado: 'In flight', viaje: '6 years', gente: '2 people', p: 'They carry a light and a radio. When they arrive, the map will reach a little further out.' },
    vista: 'Plain of fissures, summer noon.',
  },
};

/** Todo lo que no es de un mundo en particular. `n` es el nombre del mundo. */
export const ui = {
  es: {
    saltar: 'Saltar al contenido', volver: 'ORBITAL, volver al mapa', riel: 'Mundos, por distancia a Áncora', principal: 'Principal', mapa: 'Mapa', lanzar: 'Lanzar una sonda',
    tiros: ['Lanza una piedra. Cae.', 'Con más fuerza cae más lejos.', 'Con mucha más, el suelo se curva y se aleja de ella.'],
    unSolo: 'Tienes un solo empujón. Mira qué mundo se la queda.', mundos: 'Mundos', sonido: 'Sonido',
    creditos: [['Planetas', 'Calculados con shaders y con relieve de verdad. Las vistas fijas del suelo se generaron con IA.'], ['Órbitas', 'Kepler y Newton, con números inventados que cuadran entre sí.'], ['Sonido', 'Sintetizado en tu navegador, sin grabaciones.'], ['Letras', 'Mona Sans y Anybody, con licencia abierta OFL.'], ['Hecho con', 'Three.js, GSAP y TypeScript.']],
    otro: 'English', otroCorto: 'EN', pie: 'ORBITAL es una agencia ficticia.',
    tituloMapa: 'ORBITAL, agencia espacial sin motor', descMapa: 'Viajamos a seis mundos sin usar motor: un empujón al salir y el resto lo hace la gravedad. Explora el mapa estelar.',
    lema: 'Caemos hacia otros mundos.', mapaEstelar: 'Mapa estelar', gravedad: 'Gravedad', temperatura: 'Temperatura', anio: 'Un año dura', elige: 'Elige un mundo.',
    orbitar: 'Orbitar es caer sin tocar el suelo.', seis: 'Seis mundos, del más cercano a Áncora al más lejano', espera: 'Hay una sonda esperando.',
    descMundo: (g, temp, mision) => `Gravedad ${g}, ${temp}. Misión ${mision}.`, globo: (n) => `Globo de ${n}. Gíralo con las flechas del teclado o arrastrando.`, proyectar: 'Proyectar un holograma',
    sobrevuelo: (n) => `Sobrevuelo de ${n}`, gSuperficie: 'Gravedad en superficie', radio: 'Radio', vuelta: (v) => `Darle la vuelta entera son ${v}. Es lo que estás haciendo.`, tempMedia: 'Temperatura media',
    superficie: (n) => `Desde la superficie de ${n}`, suelta: 'Suelta algo desde diez metros.',
    cae: (a, b, n, sinSuelo) => `En la Tierra tarda ${a} segundos en llegar al suelo. ${sinSuelo ? `En ${n} no hay suelo, así que lo medimos sobre la plataforma de la sonda. Tarda` : `En ${n} tarda`} ${b}.`,
    millones: (n) => `${n} mill. de años`,
    /** El momento de cada mundo: lo que se dice y lo que miden los tres instrumentos. */
    momento: {
      brasa: { dice: ['Aquí el sol no se mueve.', 'Te mueves tú.', 'Si te detienes, el amanecer también.', 'Un poco más y el suelo ya es un mar.'], mide: ['Altura del sol', 'Recorrido', 'Suelo'] },
      salina: { dice: ['Aquí hubo un mar.', 'Se fue sin prisa.', 'Mil millones de años.', 'Esto es lo que quedó.'], mide: ['Han pasado', 'Profundidad', 'Sal en el agua'] },
      marea: { dice: ['Esta ola salió hace ocho días.', 'Todavía no ha visto una costa.', 'Cuarenta metros.', 'Y sigue.'], mide: ['Distancia', 'Estás a', 'Viajando'] },
      herrumbre: { dice: ['Cada nueve años, vuelve.', 'Lo cubre todo.', 'Durante meses.', 'Cuando se despeja, las dunas son otras.'], mide: ['Tormenta', 'Visibilidad', 'Viento'] },
      coloso: { dice: ['Soltamos una sonda.', 'Esto parece el suelo.', 'No lo era.', 'Esto tampoco.', 'A los 160 km perdimos la señal. Sigue cayendo.'], mide: ['Bajo las nubes', 'Temperatura', 'Presión'] },
      escarcha: { dice: ['Esta grieta cruza medio mundo.', 'Más abajo es más antiguo.', 'Nada de esto hace ruido.', 'Algo se mueve ahí abajo.', 'Todavía no sabemos qué es.'], mide: ['Bajo el hielo', 'Edad del hielo', 'Temperatura'] },
    },
    soltar: 'Soltar', bascula: 'Si en la Tierra la báscula marca', marcaria: 'aquí marcaría', tierra: 'Tierra',
    mision: (n) => `Misión ${n}`, estado: 'Estado', viaje: 'Viaje de ida', abordo: 'A bordo',
    escape: (n) => `Escape de ${n}`, dia: 'Un día dura', vEscape: 'Velocidad para escapar', menos: 'Un poco menos y vuelves a caer.', cierra: 'Es lo que tarda en cerrar su órbita.', distancia: 'Distancia a Áncora',
    luz: (l, n) => `Su luz tarda ${l} en llegar hasta ${n}.`, altitud: 'Altitud', seguir: 'Seguir cayendo hacia', principio: 'Volver al principio y caer hacia',
    tituloSonda: 'Lanza una sonda | ORBITAL', descSonda: 'Simulación de gravedad: lanza una sonda desde la Estación Cero y mira cómo cae entre seis mundos.',
    empujon: 'Un empujón. El resto es caer.', tira: 'Tira de la sonda naranja y suéltala.', rumbo: 'Rumbo', fuerza: 'Empujón', soltarSonda: 'Soltar', soltar300: 'Soltar 300', tiempo: 'Tiempo de vuelo', velocidad: 'Velocidad', rozo: 'Rozó', nada: 'Nada todavía', preparando: 'Preparando la sonda.', escala: 'Fuera de escala.',
    dias: (d) => `${d} días`, anios: (a) => `${a} años`, minutos: (m) => `${m} minutos`, ua: 'UA',
    sinGL: 'La simulación necesita WebGL y este navegador no lo tiene activado.', lista: 'Lista en la Estación Cero.', libre: 'En caída libre.', abanico: (n) => `${n} sondas en abanico.`,
    llegaste: (n, d) => `Llegaste a ${n} en ${d}, con un solo empujón.`, bajar: (n) => `Bajar a ${n}`,
    ancora: (d) => `Áncora se quedó con tu sonda a los ${d}. Prueba con menos ángulo hacia dentro.`, fuera: (d) => `Tu sonda dejó el sistema a los ${d}. No volverá, pero tampoco se detendrá.`,
    fueron: (n) => `se fueron ${n}`, ninguna: 'Ninguna sigue cayendo.', siguen: (n) => `${n} siguen cayendo.`,
  },
  en: {
    saltar: 'Skip to content', volver: 'ORBITAL, back to the map', riel: 'Worlds, by distance from Áncora', principal: 'Main', mapa: 'Map', lanzar: 'Launch a probe',
    tiros: ['Throw a stone. It falls.', 'Throw it harder. It falls farther away.', 'Much harder, and the ground curves away beneath it.'],
    unSolo: 'You get a single push. See which world catches it.', mundos: 'Worlds', sonido: 'Sound',
    creditos: [['Planets', 'Computed with shaders, with real relief. The still views from the ground were generated with AI.'], ['Orbits', 'Kepler and Newton, with invented numbers that agree with each other.'], ['Sound', 'Synthesized in your browser. No recordings.'], ['Type', 'Mona Sans and Anybody, under the open OFL license.'], ['Built with', 'Three.js, GSAP and TypeScript.']],
    otro: 'Español', otroCorto: 'ES', pie: 'ORBITAL is a fictional agency.',
    tituloMapa: 'ORBITAL, the space agency without engines', descMapa: 'We travel to six worlds without engines: one push at departure, and gravity does the rest. Explore the star map.',
    lema: 'We fall toward other worlds.', mapaEstelar: 'Star map', gravedad: 'Gravity', temperatura: 'Temperature', anio: 'A year lasts', elige: 'Choose a world.',
    orbitar: 'To orbit is to fall and never touch the ground.', seis: 'Six worlds, from the closest to Áncora to the farthest', espera: 'A probe is waiting.',
    descMundo: (g, temp, mision) => `Gravity ${g}, ${temp}. ${mision} mission.`, globo: (n) => `Globe of ${n}. Turn it with the arrow keys or by dragging.`, proyectar: 'Project a hologram',
    sobrevuelo: (n) => `Flying over ${n}`, gSuperficie: 'Surface gravity', radio: 'Radius', vuelta: (v) => `All the way around is ${v}. That is what you are doing now.`, tempMedia: 'Average temperature',
    superficie: (n) => `From the surface of ${n}`, suelta: 'Drop something from ten meters.',
    cae: (a, b, n, sinSuelo) => `On Earth it takes ${a} seconds to reach the ground. ${sinSuelo ? `${n} has no ground, so we measure it above the probe’s platform. It takes` : `On ${n} it takes`} ${b}.`,
    millones: (n) => `${n} million years`,
    momento: {
      brasa: { dice: ['The sun doesn’t move here.', 'You do.', 'Stop, and the sunrise stops too.', 'A little further, and the ground is a sea.'], mide: ['Sun height', 'Traveled', 'Ground'] },
      salina: { dice: ['There was a sea here.', 'It left without hurry.', 'A billion years.', 'This is what stayed.'], mide: ['Elapsed', 'Depth', 'Salt in the water'] },
      marea: { dice: ['This wave set out eight days ago.', 'It hasn’t seen a coast yet.', 'Forty meters.', 'And it keeps going.'], mide: ['Distance', 'You are at', 'Traveling for'] },
      herrumbre: { dice: ['Every nine years, it comes back.', 'It covers everything.', 'For months.', 'When it clears, the dunes are different ones.'], mide: ['Storm', 'Visibility', 'Wind'] },
      coloso: { dice: ['We dropped a probe.', 'This looks like the ground.', 'It wasn’t.', 'Neither is this.', 'At 160 km we lost the signal. It’s still falling.'], mide: ['Below the clouds', 'Temperature', 'Pressure'] },
      escarcha: { dice: ['This fissure crosses half the world.', 'Deeper is older.', 'None of this makes a sound.', 'Something is moving down there.', 'We don’t know what it is yet.'], mide: ['Below the ice', 'Age of the ice', 'Temperature'] },
    },
    soltar: 'Drop', bascula: 'If the scale reads', marcaria: 'on Earth, here it would read', tierra: 'Earth',
    mision: (n) => `${n} mission`, estado: 'Status', viaje: 'One-way trip', abordo: 'On board',
    escape: (n) => `Escaping ${n}`, dia: 'A day lasts', vEscape: 'Escape velocity', menos: 'Any slower and you fall back.', cierra: 'That is how long it takes to close its orbit.', distancia: 'Distance to Áncora',
    luz: (l, n) => `Its light takes ${l} to reach ${n}.`, altitud: 'Altitude', seguir: 'Keep falling toward', principio: 'Go back to the start and fall toward',
    tituloSonda: 'Launch a probe | ORBITAL', descSonda: 'Gravity simulation: launch a probe from Station Zero and watch it fall among six worlds.',
    empujon: 'One push. The rest is falling.', tira: 'Pull the orange probe and let go.', rumbo: 'Heading', fuerza: 'Push', soltarSonda: 'Launch', soltar300: 'Launch 300', tiempo: 'Flight time', velocidad: 'Speed', rozo: 'Flew close to', nada: 'Nothing yet', preparando: 'Preparing the probe.', escala: 'Not to scale.',
    dias: (d) => `${d} days`, anios: (a) => `${a} years`, minutos: (m) => `${m} minutes`, ua: 'AU',
    sinGL: 'The simulation needs WebGL, and this browser doesn’t have it enabled.', lista: 'Ready at Station Zero.', libre: 'In free fall.', abanico: (n) => `${n} probes fanning out.`,
    llegaste: (n, d) => `You reached ${n} in ${d}, with a single push.`, bajar: (n) => `Go down to ${n}`,
    ancora: (d) => `Áncora took your probe after ${d}. Try a smaller inward angle.`, fuera: (d) => `Your probe left the system after ${d}. It won’t come back, but it won’t stop either.`,
    fueron: (n) => `${n} left the system`, ninguna: 'None are still falling.', siguen: (n) => `${n} still falling.`,
  },
};
