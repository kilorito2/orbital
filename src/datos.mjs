/**
 * Única fuente de datos: la usan el generador de páginas (Node) y la escena (navegador).
 * Se inventan distancia, gravedad y radio; todo lo demás se calcula, así los números cuadran.
 */
import { REGION, mundosEn, ui } from './textos.mjs';

const MASA_ESTRELLA = 0.8; // en soles
const DIA_TIERRA = 365.25;

/** GM de Áncora en unidades de la carta. Los períodos en pantalla también cumplen Kepler. */
export const GM = 1.2;
/** Días de Marea por unidad de tiempo de la carta. */
export const DIAS_POR_UNIDAD = 286.7 / (2 * Math.PI * Math.sqrt(5.6 ** 3 / GM));

const base = [
  {
    id: 'brasa', nombre: 'Brasa', ua: 0.21, g: 1.12, radio: 0.94, temp: 1130, dia: '39 días',
    carta: { a: 2.6, e: 0.12, giro: 0.6, fase: 2.5, r: 0.2, gm: 0.004 },
    color: { cielo: '#3f110d', tinta: '#ffe9dc', holo: '#ffb48c', punto: '#ff9a6b', aire: '#ff8a52' },
    apunte: { temp: 'Se funde el cobre.', dia: 'Lo mismo que su año. Aquí el sol solo sale si te mueves tú.' },
    frase: 'Un mundo que todavía no termina de cuajar.',
    texto: 'Siempre muestra la misma cara a la estrella. De ese lado la roca es líquida; del otro se enfría, se quiebra y vuelve a fundirse. No hay un mapa de Brasa que dure más de un mes.',
    holos: [
      { t: 'Corteza', lat: 18, lon: -28, dato: '3 km', p: 'Es el grosor medio del suelo firme. Debajo hay un océano de magma que lo empuja, y las placas chocan a la velocidad de una persona al caminar.' },
      { t: 'Atmósfera', lat: 47, lon: -24, dato: 'Lluvia de roca', p: 'El mineral se evapora en el lado diurno y se condensa en el nocturno. Allí cae en forma de arena caliente.' },
      { t: 'Interior', lat: -8, lon: -34, dato: '61 % hierro', p: 'Un núcleo enorme para su tamaño. La marea de Áncora lo amasa sin descanso, y ese calor es el que mantiene viva la superficie.', capas: [0.72, 0.5] },
    ],
    mision: { nombre: 'Yunque', estado: 'En vuelo', viaje: '94 días', gente: 'Sin tripulación', p: 'Tres sondas de cerámica cruzan el lado nocturno a 900 metros de altura. Cada una dura unas once horas. Es suficiente.' },
    vista: 'Orilla del terminador, a 4 km de la última colada.',
  },
  {
    id: 'salina', nombre: 'Salina', ua: 0.48, g: 0.71, radio: 0.82, temp: 64, dia: '31 horas',
    carta: { a: 4.0, e: 0.05, giro: 2.1, fase: 5.3, r: 0.23, gm: 0.004 },
    color: { cielo: '#f1c9c4', tinta: '#3a121d', holo: '#7a1f38', punto: '#ffd3cd', aire: '#ffe4de' },
    apunte: { temp: 'Un huevo cuaja en el suelo.', dia: 'Siete más que en la Tierra. La base duerme dos veces al día.' },
    frase: 'Lo que queda cuando un océano se va.',
    texto: 'Tuvo mares durante mil millones de años. Se evaporaron sin prisa y dejaron una costra blanca de sal que cubre casi todo el planeta. En los charcos que resisten, algo tiñe el agua de rosa.',
    holos: [
      { t: 'Costra', lat: 20, lon: -26, dato: '1.400 m', p: 'Es la profundidad de la sal en la cuenca mayor. Al secarse se contrae y se parte en polígonos de hasta 40 km de lado.' },
      { t: 'Salmueras', lat: -6, lon: -34, dato: '34 % sal', p: 'El agua es tan densa que un casco flota en ella. El pigmento rosa se renueva cada noche y nadie ha explicado todavía por qué.' },
      { t: 'Interior', lat: 40, lon: -26, dato: 'Núcleo frío', p: 'Sin metal en movimiento no hay campo magnético. Sin campo, el viento de la estrella se llevó el mar.', capas: [0.84, 0.42] },
    ],
    mision: { nombre: 'Marisma', estado: 'En superficie', viaje: '143 días', gente: '4 personas', p: 'Una base de cuatro plazas al borde de una salmuera. Toman una muestra cada noche, siempre a la misma hora, desde hace dos años.' },
    vista: 'Cuenca mayor, dos horas después del amanecer.',
  },
  {
    id: 'marea', nombre: 'Marea', ua: 0.79, g: 0.93, radio: 1.08, temp: 17, dia: '22 horas',
    carta: { a: 5.6, e: 0.03, giro: 0, fase: 0.75, r: 0.31, gm: 0.007 },
    color: { cielo: '#0a4549', tinta: '#e4f6ef', holo: '#a6f0dc', punto: '#7fe0d0', aire: '#8fe6e0' },
    apunte: { temp: 'Una tarde de primavera, todo el año.', dia: 'Dos menos que en la Tierra. Nadie se acostumbra.' },
    frase: 'El único sitio donde podrías quitarte el casco. Tres minutos.',
    texto: 'Un océano de polo a polo, interrumpido por cadenas de islas. El aire se parece al nuestro, pero le falta oxígeno. Las olas dan la vuelta entera al planeta sin encontrar una costa que las pare.',
    holos: [
      { t: 'Océano', lat: 2, lon: -30, dato: '96 % agua', p: 'En el hemisferio sur, una ola puede viajar ocho días sin tocar tierra. Las más altas que hemos medido llegaban a 40 metros.' },
      { t: 'Atmósfera', lat: 47, lon: -24, dato: '7 % oxígeno', p: 'Un tercio del que respiras ahora. Basta para encender una cerilla, no para mantener despierta a una persona.' },
      { t: 'Interior', lat: -10, lon: -36, dato: '212 km de mar', p: 'A partir de cierta profundidad, la presión convierte el agua en hielo caliente. El fondo del océano es hielo, no roca.', capas: [0.88, 0.46] },
    ],
    mision: { nombre: 'Boya Nueve', estado: 'Embarque abierto', viaje: '204 días', gente: '12 personas', p: 'La primera tripulación larga. Vivirán catorce meses en una plataforma sin ancla, a donde las lleve la corriente.' },
    vista: 'Archipiélago del norte, marea baja.',
  },
  {
    id: 'herrumbre', nombre: 'Herrumbre', ua: 1.4, g: 0.38, radio: 0.53, temp: -58, dia: '25 horas',
    carta: { a: 7.6, e: 0.16, giro: 3.6, fase: 3.7, r: 0.22, gm: 0.004 },
    color: { cielo: '#dd9c66', tinta: '#2b0f04', holo: '#481302', punto: '#f0a56c', aire: '#ffd9ae' },
    apunte: { temp: 'Un invierno en el centro de la Antártida.', dia: 'Casi como en casa. Es lo único que se le parece.' },
    frase: 'Todo lo que aterriza aquí acaba del mismo color.',
    texto: 'Un desierto de óxido con cañones donde cabría un país. Cada nueve años, una sola tormenta de polvo lo cubre entero durante meses. Cuando se despeja, las dunas ya son otras.',
    holos: [
      { t: 'Dunas', lat: 14, lon: -30, dato: '600 m', p: 'Con tan poca gravedad, la arena se apila más alto antes de caer. Avanzan un palmo al día y ya han enterrado dos de nuestros vehículos.' },
      { t: 'Atmósfera', lat: 47, lon: -24, dato: '0,8 % de la terrestre', p: 'Es tan tenue que un vendaval de 100 km/h apenas te movería la manga. El polvo, en cambio, sube a 60 km de altura.' },
      { t: 'Interior', lat: -10, lon: -36, dato: 'Hielo a 9 m', p: 'Bajo el óxido hay agua congelada en casi todo el hemisferio norte. Es la razón por la que volvemos.', capas: [0.8, 0.52] },
    ],
    mision: { nombre: 'Pala', estado: 'En superficie', viaje: '331 días', gente: '7 personas', p: 'Excavan un pozo de once metros hasta el hielo. Van por el octavo y el polvo lo ha llenado cinco veces.' },
    vista: 'Borde del cañón mayor, víspera de tormenta.',
  },
  {
    id: 'coloso', nombre: 'Coloso', ua: 3.9, g: 2.53, radio: 10.9, temp: -121, dia: '10 horas',
    carta: { a: 11, e: 0.06, giro: 5.0, fase: 0.42, r: 0.78, gm: 0.05 },
    color: { cielo: '#2d3819', tinta: '#f3f3dc', holo: '#e2ec9e', punto: '#dfe0a0', aire: '#dbe39a' },
    apunte: { temp: 'En las nubes altas. Más abajo sube sin parar.', dia: 'Es el mundo más grande y el que gira más rápido.' },
    frase: 'No tiene suelo. Se puede caer en él durante horas.',
    texto: 'Pesa más que todos los demás juntos, y por eso es nuestra mejor herramienta. Quien pasa cerca sale más rápido de lo que entró. Casi todas nuestras rutas doblan aquí.',
    holos: [
      { t: 'Tormenta', lat: -19, lon: -22, dato: '340 años', p: 'Es el tiempo mínimo que lleva girando el óvalo del sur. Dentro cabría Marea, y sobraría sitio.' },
      { t: 'Anillos', lat: 0, lon: -58, alt: 1.75, dato: '20 m de grosor', p: 'Miden 90.000 km de ancho y son más finos que un edificio. Son restos de una luna que se acercó demasiado.' },
      { t: 'Interior', lat: 38, lon: -28, dato: 'Hidrógeno metálico', p: 'La presión exprime el gas hasta que conduce la electricidad. De ahí sale el campo magnético más grande del sistema.', capas: [0.78, 0.24] },
    ],
    mision: { nombre: 'Honda', estado: 'En curso', viaje: '2 años y 4 meses', gente: 'Sin tripulación', p: 'Un relé que nunca se detiene: pasa rozando Coloso cada 80 días y presta parte de su impulso a las naves que van hacia fuera.' },
    vista: 'Capa alta de nubes, vista desde la sonda Honda.',
  },
  {
    id: 'escarcha', nombre: 'Escarcha', ua: 9.2, g: 0.12, radio: 0.19, temp: -214, dia: '6 días',
    carta: { a: 16.2, e: 0.18, giro: 1.2, fase: 0.62, r: 0.21, gm: 0.003 },
    color: { cielo: '#ccd3e4', tinta: '#131b38', holo: '#24357a', punto: '#dfe7ff', aire: '#f3f6ff' },
    apunte: { temp: 'El nitrógeno ya es hielo.', dia: 'Tres de luz y tres de noche.' },
    frase: 'El borde del mapa, por ahora.',
    texto: 'Desde aquí, Áncora es solo la estrella más brillante. El hielo guarda cada golpe que ha recibido desde que existe el sistema, sin viento ni lluvia que lo borre. Es nuestro archivo más antiguo.',
    holos: [
      { t: 'Fisuras', lat: 16, lon: -28, dato: '900 km', p: 'La más larga cruza medio mundo. Se abre dos dedos en verano y se cierra en invierno. El verano dura ocho años.' },
      { t: 'Silencio', lat: 47, lon: -24, dato: 'Sin aire', p: 'No hay nada que transporte el sonido. La tripulación oye su propia respiración, y recomienda llevar música.' },
      { t: 'Interior', lat: -10, lon: -36, dato: 'Un mar, quizá', p: 'Algo líquido se mueve debajo: el planeta se bambolea un poco más de lo que debería. Todavía no sabemos qué es.', capas: [0.86, 0.6] },
    ],
    mision: { nombre: 'Último Faro', estado: 'En vuelo', viaje: '6 años', gente: '2 personas', p: 'Llevan una luz y una radio. Cuando lleguen, el mapa crecerá un poco más hacia fuera.' },
    vista: 'Llanura de las fisuras, mediodía de verano.',
  },
];

const calcular = (idioma) => {
  const L = ui[idioma];
  const num = (v, d = 0) => v.toLocaleString(REGION[idioma], { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });

  return base.map((original, i) => {
    const en = idioma === 'en' ? mundosEn[original.id] : {};
    const m = { ...original, ...en, holos: original.holos.map((h, k) => ({ ...h, ...en.holos?.[k] })) };
    const anios = Math.sqrt(m.ua ** 3 / MASA_ESTRELLA);
    const u = (Math.log(m.g) - Math.log(0.12)) / (Math.log(2.53) - Math.log(0.12)); // 0 liviano … 1 pesado
    return {
      ...m,
      i,
      /** A más gravedad, más peso en la letra. El ancho no cambia: así los seis nombres se leen como una familia. */
      peso: Math.round(280 + u * 160),
      cifras: {
        g: `${num(m.g, 2)} g`,
        temp: `${m.temp < 0 ? '−' : ''}${num(Math.abs(m.temp))} °C`,
        anio: anios < 2 ? L.dias(num(anios * DIA_TIERRA)) : L.anios(num(anios, 1)),
        dia: m.dia,
        escape: `${num(11.186 * Math.sqrt(m.g * m.radio), 1)} km/s`,
        ua: `${num(m.ua, 2)} ${L.ua}`,
        radio: `${num(m.radio * 6371)} km`,
        vuelta: `${num(m.radio * 6371 * 2 * Math.PI)} km`,
        /** Lo que tarda la luz de Áncora: 499 segundos por unidad astronómica. */
        luz: m.ua * 499 < 600 ? L.minutos(num((m.ua * 499) / 60, 1)) : L.minutos(num((m.ua * 499) / 60)),
      },
    };
  });
};

const porIdioma = { es: calcular('es'), en: calcular('en') };
/** Los mundos con los textos y los números de un idioma. */
export const mundosDe = (idioma) => porIdioma[idioma];
/** Para la escena y las pruebas, que solo miran nombres y medidas. */
export const mundos = porIdioma.es;
