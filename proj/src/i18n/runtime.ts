/** Runtime language helper for legacy game overlays that predate the React i18n context. */
export function uiText(spanish: string, english: string): string {
  return typeof document !== 'undefined' && document.documentElement.lang === 'en'
    ? english
    : spanish;
}

const GAME_TEXT_EN: Record<string, string> = {
  'Posición actual': 'Current position',
  'Desierto de Atacama': 'Atacama Desert',
  'Valles Secos de McMurdo': 'McMurdo Dry Valleys',
  'Desierto de Wadi Rum': 'Wadi Rum Desert',
  'Valle de la Muerte': 'Death Valley',
  'Parque Nacional Timanfaya': 'Timanfaya National Park',
  'Campo Volcánico de Arizona': 'Arizona Volcanic Field',
  'Rocas Coloradas (Patagonia)': 'Rocas Coloradas (Patagonia)',
  'Marte · Cráter Jezero': 'Mars · Jezero Crater',
  'La Luna · Taurus-Littrow': 'The Moon · Taurus-Littrow',
  'Cráter Jezero': 'Jezero Crater',
  'Valle de Taurus-Littrow': 'Taurus-Littrow Valley',
  'Puntos de interés': 'Points of interest',
  'Misiones completadas': 'Missions completed',
  'Muestras recolectadas': 'Samples collected',
  'Gravedad': 'Gravity',
  'Temperatura': 'Temperature',
  'Presión': 'Pressure',
  'Velocidad': 'Speed',
  'Inclinación': 'Slope',
  'Batería': 'Battery',
  'Monumento / equipo real': 'Landmark / real equipment',
  'Solo a pie': 'On foot only',
  'Marcador (clic mapa)': 'Waypoint (click map)',
  'visitados': 'visited',
  'Mapa guía del lugar': 'Location guide map',
  'Carta topográfica hiperárida': 'Hyper-arid topographic map',
  'Carta criogénica antártica': 'Antarctic cryogenic map',
  'Carta de cuenca evaporítica': 'Evaporite basin map',
  'Cartografía volcánica basáltica': 'Basaltic volcanic cartography',
  'Levantamiento volcánico y de impacto': 'Volcanic and impact survey',
  'Carta sedimentaria patagónica': 'Patagonian sedimentary map',
  'Cartografía orbital marciana (HiRISE)': 'Martian orbital cartography (HiRISE)',
  'Carta selenográfica LROC · Apollo 17': 'LROC selenographic map · Apollo 17',
  'Duna Mayor (arena eólica)': 'Great Dune (aeolian sand)',
  'Cañones del Laberinto (dolerita)': 'Labyrinth Canyons (dolerite)',
  'Polígonos de permafrost': 'Permafrost polygons',
  'Falla del corredor tectónico': 'Tectonic corridor fault',
  'Cárcavas de Zabriskie Point': 'Zabriskie Point gullies',
  'Cráter Maar Ubehebe': 'Ubehebe maar crater',
  'Mar de lava basáltica Aa': 'Aa basaltic lava field',
  'Fisura eruptiva geotérmica': 'Geothermal eruptive fissure',
  'Cono volcánico SP Crater': 'SP Crater volcanic cone',
  'Lengua de colada basáltica': 'Basaltic lava flow tongue',
  'Cráter de impacto (análogo Barringer)': 'Impact crater (Barringer analog)',
  'Cañadones del Valle Lunar': 'Lunar Valley ravines',
  'Horizonte de tobas pálidas': 'Pale tuff horizon',
  'Terraza de rodados patagónicos': 'Patagonian gravel terrace',
  'Cráteres de impacto (Belva/Kodiak)': 'Impact craters (Belva/Kodiak)',
  'Macizos anortosíticos (Tierras Altas)': 'Anorthositic massifs (Highlands)',
  'Escarpe tectónico Lee-Lincoln': 'Lee-Lincoln tectonic scarp',
  'Cráter Shorty (suelo naranja pirocl.)': 'Shorty Crater (orange pyroclastic soil)',
  'Cráteres de impacto (Camelot/Horatio)': 'Impact craters (Camelot/Horatio)',
};

/** Translate known Spanish game-data labels at render time without changing scientific identifiers. */
export function localizeGameText(value: string): string {
  if (typeof document === 'undefined' || document.documentElement.lang !== 'en') return value;
  return GAME_TEXT_EN[value] ?? value;
}
