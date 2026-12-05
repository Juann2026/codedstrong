import type {
  AnalogSite,
  ExperienceStyle,
  InfoDensity,
  MissionActivityId,
  NavSection,
  TargetBodyId,
} from '../types/space';
import type { AppLanguage } from '../i18n/translations';

export function isScientificMode(density?: InfoDensity | string): boolean {
  return density === 'detailed';
}

export function formatExperienceStyleLabel(
  style?: ExperienceStyle | string,
  lang: AppLanguage = 'es',
): string {
  switch (style) {
    case 'relaxed':
      return lang === 'en' ? 'Relaxed' : 'Relajada';
    case 'scientific':
      return lang === 'en' ? 'Scientific (NASA)' : 'Científica (NASA)';
    case 'adventure':
      return lang === 'en' ? 'Adventure' : 'Aventura';
    case 'complete':
    default:
      return lang === 'en' ? 'Simple (General Public)' : 'Simple (Todo Público)';
  }
}

export function formatInfoDensityLabel(
  density?: InfoDensity | string,
  lang: AppLanguage = 'es',
): string {
  if (lang === 'en') {
    return isScientificMode(density) ? 'Scientific (NASA)' : 'Simple (General Public)';
  }
  return isScientificMode(density) ? 'Científico (NASA)' : 'Simple (Todo Público)';
}

export const SITE_PLAIN_TAGS: Record<string, string> = {
  atacama: 'Desierto extremo (Chile)',
  mcmurdo: 'Desierto helado (Antártida)',
  wadirum: 'Cañones rojos (Jordania)',
  deathvalley: 'Salar más bajo (EE. UU.)',
  timanfaya: 'Volcanes de lava (España)',
  arizona: 'Cráter lunar en Tierra (EE. UU.)',
  rocascoloradas: 'Patagonia roja (Argentina)',
  mars: 'Planeta Rojo (Marte)',
  moon: 'Nuestro Satélite (La Luna)',
};

export const SITE_PLAIN_TAGS_EN: Record<string, string> = {
  atacama: 'Hyperarid desert (Chile)',
  mcmurdo: 'Polar dry valleys (Antarctica)',
  wadirum: 'Red sandstone canyons (Jordan)',
  deathvalley: 'Lowest salt basin (USA)',
  timanfaya: 'Fresh lava volcanoes (Spain)',
  arizona: 'Lunar crater analog (USA)',
  rocascoloradas: 'Red Patagonia cliffs (Argentina)',
  mars: 'The Red Planet (Mars)',
  moon: 'Earth’s Moon (Apollo / Artemis)',
};

export function getSitePlainTag(siteId: string, lang: AppLanguage = 'es'): string {
  return (lang === 'en' ? SITE_PLAIN_TAGS_EN[siteId] : SITE_PLAIN_TAGS[siteId]) || siteId;
}

export const PLAIN_MISSION_ACTIVITIES: Record<
  MissionActivityId,
  { label: string; labelEn: string; description: string; descriptionEn: string }
> = {
  rover_navigation: {
    label: 'Conducir un robot rover',
    labelEn: 'Drive a robotic rover',
    description: 'Probar cómo ruedan y suben cuestas los vehículos sobre arena, piedras o hielo.',
    descriptionEn: 'Test how wheels grip and climb hills over loose sand, basalt boulders or ice.',
  },
  rock_analysis: {
    label: 'Estudiar rocas',
    labelEn: 'Inspect & analyze rocks',
    description: 'Mirar el color y la dureza de las piedras para descubrir si hubo volcanes o ríos.',
    descriptionEn: 'Check mineral colors and hardness to tell volcanic lava from ancient lake sediments.',
  },
  soil_study: {
    label: 'Revisar el polvo y el suelo',
    labelEn: 'Sample dust & soil',
    description: 'Ver qué tan seco, salado o blando es el piso antes de enviar astronautas.',
    descriptionEn: 'Measure how dry, salty or powdery the ground is before landing hardware.',
  },
  water_search: {
    label: 'Buscar huellas de agua o hielo',
    labelEn: 'Search for water or ice',
    description: 'Detectar humedad escondida bajo tierra, sal de antiguos lagos o hielo congelado.',
    descriptionEn: 'Detect hidden moisture, dried lake salts or frozen subsurface ice.',
  },
  geological_survey: {
    label: 'Explorar el paisaje',
    labelEn: 'Survey terrain & landforms',
    description: 'Recorrer cráteres, cañones y capas de tierra para dibujar un mapa del lugar.',
    descriptionEn: 'Traverse craters, canyons and layered cliffs to chart safe geological maps.',
  },
  sensor_testing: {
    label: 'Probar cámaras e instrumentos',
    labelEn: 'Test cameras & sensors',
    description: 'Comprobar si nuestras cámaras, láseres y termómetros funcionan con frío, polvo o sol fuerte.',
    descriptionEn: 'Verify optics, lasers and thermal gauges under harsh UV, cold or airborne dust.',
  },
  route_evaluation: {
    label: 'Planear caminos seguros',
    labelEn: 'Plan safe driving routes',
    description: 'Elegir las rutas más fáciles para no quedar atascado ni volcar en laderas inclinadas.',
    descriptionEn: 'Select gentle slopes and avoid soft traps so rovers do not slip or get stuck.',
  },
};

export const PLAIN_MAP_THEME_META: Record<
  string,
  { title: string; subtitle: string; legendTitle: string; legendItems: string[] }
> = {
  atacama: {
    title: 'Mapa del Desierto de Atacama',
    subtitle: 'Salar blanco, dunas de arena y montañas secas',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Salar blanco plano', 'Dunas y barrancos secos', 'Caminos de tierra', 'Lugares reales e hitos'],
  },
  mcmurdo: {
    title: 'Mapa de los Valles Helados',
    subtitle: 'Glaciar azul, laguna congelada y cañones polares',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Lago con hielo', 'Muro de glaciar azul', 'Cañones oscuros', 'Refugio polar'],
  },
  wadirum: {
    title: 'Mapa del Desierto de Wadi Rum',
    subtitle: 'Arco gigante de piedra, cañones y arena roja',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Cañones entre montañas', 'Arena roja profunda', 'Paredes de roca', 'Arco natural'],
  },
  deathvalley: {
    title: 'Mapa del Valle de la Muerte',
    subtitle: 'Gran salar blanco y colinas de colores',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Salar Badwater (-86 m)', 'Colinas de barro seco', 'Roca que deja huella', 'Cráter de explosión'],
  },
  timanfaya: {
    title: 'Mapa de los Volcanes de Timanfaya',
    subtitle: 'Mar de lava negra, ceniza y fumarolas de vapor',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Cráter volcánico', 'Mar de lava negra', 'Grietas con vapor', 'Senderos volcánicos'],
  },
  arizona: {
    title: 'Mapa del Campo Volcánico de Arizona',
    subtitle: 'Volcán negro, cráter de meteorito y campamento',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Volcán de ceniza negra', 'Cráter de meteorito', 'Llanura de ceniza', 'Campamento Artemis'],
  },
  rocascoloradas: {
    title: 'Mapa de Rocas Coloradas (Patagonia)',
    subtitle: 'Paredes rojas, bosque de piedra y costa atlántica',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Paredes y cañones rojos', 'Río antiguo hecho piedra', 'Troncos petrificados', 'Mesetas altas'],
  },
  mars: {
    title: 'Mapa de Marte · Cráter Jezero',
    subtitle: 'Antiguo lago, delta de río seco y dunas oscuras',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Antiguo delta de río', 'Cráter profundo', 'Dunas de arena oscura', 'Helicóptero Ingenuity'],
  },
  moon: {
    title: 'Mapa Lunar · Valle Taurus-Littrow',
    subtitle: 'Montañas grises, cráteres y base histórica Apollo 17',
    legendTitle: 'Qué hay en el mapa',
    legendItems: ['Llanura gris del valle', 'Montañas lunares', 'Cráteres de impacto', 'Módulo y bandera Apollo 17'],
  },
};

export function formatInfoSectionLabel(
  section?: NavSection | string,
  lang: AppLanguage = 'es',
): string {
  const en = lang === 'en';
  switch (section) {
    case 'globo':
      return en ? '3D Globe' : 'Globo 3D';
    case 'sitios':
      return en ? 'Earth Analogs' : 'Lugares de la Tierra';
    case 'explorar':
    case 'explorador':
      return en ? 'Terrain Explorer' : 'Explorador de Terrenos';
    case 'marte':
      return en ? 'Mars' : 'Marte';
    case 'luna':
      return en ? 'The Moon' : 'La Luna';
    case 'planetas':
      return en ? 'Mars & Moon' : 'Marte y la Luna';
    case 'comparacion':
      return en ? 'Split Comparison' : 'Comparación Simple';
    case 'simulador':
      return en ? 'Mission Simulator' : 'Simulador de Misiones';
    case 'docente':
      return en ? 'Teacher Mode' : 'Modo Docente';
    case 'informes':
    case 'reporte':
      return en ? 'PDF Reports' : 'Informes PDF';
    case 'inicio':
    default:
      return en ? 'Home' : 'Inicio';
  }
}

export function explainGravityPlain(gMs2: number, lang: AppLanguage = 'es'): string {
  if (lang === 'en') {
    if (gMs2 < 0.05) return 'Extreme microgravity: nearly weightless like an asteroid';
    if (gMs2 < 2.2) return 'Very low gravity: you weigh ~6x less than on Earth';
    if (gMs2 < 5.0) return 'Medium gravity: you weigh nearly 3x less than on Earth';
    if (gMs2 < 9.2) return 'Near-Earth gravity (~90% of Earth)';
    return 'Normal Earth gravity (just like everyday life)';
  }
  if (gMs2 < 0.05) return 'Microgravedad extrema: casi sin peso, como un asteroide';
  if (gMs2 < 2.2) return 'Gravedad muy baja: pesas ~6 veces menos que en la Tierra';
  if (gMs2 < 5.0) return 'Gravedad media: pesas casi 3 veces menos que en la Tierra';
  if (gMs2 < 9.2) return 'Gravedad cercana a la terrestre (~90% de la Tierra)';
  return 'Gravedad normal de la Tierra (como en tu día a día)';
}

export function explainTemperaturePlain(tempC: number, lang: AppLanguage = 'es'): string {
  if (lang === 'en') {
    if (tempC > 150) return 'Supercritical inferno: hot enough to melt lead';
    if (tempC <= -100) return 'Cryogenic deep freeze: well below liquid-air temps';
    if (tempC <= -25) return 'Extreme freeze (much colder than a deep freezer)';
    if (tempC <= 0) return 'Sub-zero: frozen water and biting polar air';
    if (tempC <= 18) return 'Cool to crisp high-altitude desert air';
    if (tempC <= 32) return 'Mild to warm desert sun';
    return 'Intense desert heat: exposed rock and salt burn to the touch';
  }
  if (tempC > 150) return 'Infierno supercrítico: calor capaz de fundir plomo';
  if (tempC <= -100) return 'Frío criogénico extremo (más frío que el hielo seco)';
  if (tempC <= -25) return 'Frío extremo (mucho más frío que un congelador)';
  if (tempC <= 0) return 'Bajo cero: agua congelada y aire helado';
  if (tempC <= 18) return 'Fresco o frío suave de montaña';
  if (tempC <= 32) return 'Templado o cálido de desierto';
  return 'Calor intenso al sol: la roca y la sal queman al tacto';
}

export function explainMoistureSalinityPlain(
  moisturePct: number,
  salinityPpt: number,
  lang: AppLanguage = 'es',
): string {
  if (lang === 'en') {
    if (salinityPpt >= 200) return 'Crystalline salt crust (like a dazzling white salt flat)';
    if (moisturePct >= 10) return 'Frozen ground with water ice trapped just below dust';
    if (moisturePct <= 0.6) return 'Nearly 100% bone-dry: almost zero rain for years';
    return 'Firm, dry desert ground with very low moisture';
  }
  if (salinityPpt >= 200) {
    return 'Suelo cargado de sal cristalina (como un salar blanco)';
  }
  if (moisturePct >= 10) {
    return 'Suelo helado con hielo atrapado justo bajo la superficie';
  }
  if (moisturePct <= 0.6) {
    return 'Seco casi al 100%: apenas llueve en años';
  }
  return 'Terreno firme y seco con poca humedad';
}

export function getSiteSimilaritiesForTarget(
  site: AnalogSite,
  targetBodyId: TargetBodyId,
  lang: AppLanguage = 'es',
): string[] {
  if (targetBodyId === 'mars') return site.similaritiesMars;
  if (targetBodyId === 'moon') return site.similaritiesMoon;

  return [];
}

export interface SitePlainGuideEntry {
  plainPitch: string;
  plainPitchEn: string;
  whatYouSee3D: string;
  whySpaceStudiesIt: string;
  landmarksSummary: string;
}

export const SITE_PLAIN_GUIDE: Record<string, SitePlainGuideEntry> = {
  atacama: {
    plainPitch: 'El desierto más seco del planeta: salares blancos, tierra roja y cielo perfecto.',
    plainPitchEn: 'Earth’s driest non-polar desert: white salt flats, oxidized dust and crystal skies.',
    whatYouSee3D: 'Antena gigante de ALMA, sonda de la NASA, costra blanca de sal y plantas llareta.',
    whySpaceStudiesIt: 'Si un microbio puede sobrevivir casi sin agua ni lluvia aquí, quizá pudo hacerlo en Marte.',
    landmarksSummary: 'Antena ALMA · Sonda NASA ARADS',
  },
  mcmurdo: {
    plainPitch: 'Un desierto helado en la Antártida donde casi nunca nieva por el viento seco.',
    plainPitchEn: 'A polar desert in Antarctica scoured snow-free by dry katabatic winds.',
    whatYouSee3D: 'Refugio polar naranja, torre meteorológica girando, pared de hielo azul y lago congelado.',
    whySpaceStudiesIt: 'Ayuda a entender cómo se esconde el hielo bajo el suelo frío de Marte.',
    landmarksSummary: 'Refugio Polar Wright · Torre de Clima',
  },
  wadirum: {
    plainPitch: 'Cañones de arena roja y montañas gigantes de piedra llamadas "el Valle de la Luna".',
    plainPitchEn: 'Red sandstone canyons and towering dunes known as the "Valley of the Moon".',
    whatYouSee3D: 'Arco gigante de piedra roja (puedes pasar por debajo) y antena solar de astronautas.',
    whySpaceStudiesIt: 'Su color rojizo y arena suelta permiten probar vehículos y trajes en terrenos difíciles.',
    landmarksSummary: 'Puente Natural de Roca · Repetidor AMADEE',
  },
  deathvalley: {
    plainPitch: 'El lugar más bajo y caluroso de Norteamérica: una gran sartén blanca de sal.',
    plainPitchEn: 'North America’s lowest, hottest basin: vast polygonal salt pans and badlands.',
    whatYouSee3D: 'Cartel real de Badwater (-86 m), pasarela de madera y roca que deja huella al deslizarse.',
    whySpaceStudiesIt: 'Muestra cómo se secan los lagos antiguos dejando sal y barro agrietado.',
    landmarksSummary: 'Mirador Badwater -86 m · Piedra Navegante',
  },
  timanfaya: {
    plainPitch: 'Un mar de lava negra en Lanzarote donde la tierra todavía guarda calor volcánico.',
    plainPitchEn: 'A fresh black basaltic lava sea in Lanzarote still radiating geothermal heat.',
    whatYouSee3D: 'Fumarolas con azufre amarillo echando vapor real y placa de calibración europea.',
    whySpaceStudiesIt: 'Aquí entrenan astronautas europeos a distinguir rocas volcánicas como las de la Luna y Marte.',
    landmarksSummary: 'Fumarolas con Vapor · Equipo ESA PANGAEA',
  },
  arizona: {
    plainPitch: 'Campo de ceniza volcánica negra junto a un enorme cráter causado por un meteorito.',
    plainPitchEn: 'Dark volcanic cinder sheets right next to a crisp meteorite impact crater.',
    whatYouSee3D: 'Campamento nocturno Artemis con tienda blanca y focos, además de mirador del cráter.',
    whySpaceStudiesIt: 'Desde Apollo hasta Artemis, la NASA entrena aquí caminatas lunares entre cráteres.',
    landmarksSummary: 'Campamento Artemis JETT · Mirador Cráter',
  },
  rocascoloradas: {
    plainPitch: 'Acantilados y mesetas rojas patagónicas con árboles prehistóricos convertidos en piedra.',
    plainPitchEn: 'Patagonian red-clay cliffs and inverted ancient rivers beside petrified trees.',
    whatYouSee3D: 'Troncos petrificados de araucarias milenarias, pasto dorado coirón y cartel patagónico.',
    whySpaceStudiesIt: 'Sus arcillas rojas y antiguos cauces de río se parecen mucho a zonas exploradas en Marte.',
    landmarksSummary: 'Bosque Petrificado · Hito Golfo San Jorge',
  },
  mars: {
    plainPitch: 'El antiguo lago y delta de río del cráter Jezero, explorado hoy por el rover Perseverance.',
    plainPitchEn: 'Jezero Crater’s ancient lake & river delta explored today by NASA Perseverance.',
    whatYouSee3D: 'El pequeño helicóptero Ingenuity, tubos metálicos de muestras y capas de un río seco.',
    whySpaceStudiesIt: 'Hace miles de millones de años aquí desembocaba un río: el mejor sitio para buscar pistas de vida pasada.',
    landmarksSummary: 'Helicóptero Ingenuity · Tubos Perseverance',
  },
  moon: {
    plainPitch: 'El valle lunar donde aterrizó la misión Apollo 17 en 1972 y donde saltas 6 veces más alto.',
    plainPitchEn: 'The lunar valley where Apollo 17 landed in 1972—and where you leap 6x higher.',
    whatYouSee3D: 'El módulo dorado Challenger, la bandera lunar con barra horizontal y la estación científica ALSEP.',
    whySpaceStudiesIt: 'Conserva intactas las rocas más antiguas de la historia de la Luna y el sistema solar.',
    landmarksSummary: 'Módulo Apollo 17 Challenger · Bandera + ALSEP',
  },
};

export interface PlainPoiSummary {
  whatYouSee: string;
  whyItMatters: string;
  easyTempLabel: string;
  easySoilHint: string;
}

const POI_PLAIN_OVERRIDES: Record<string, { whatYouSee: string; whyItMatters: string }> = {
  'ata-3d-evaporites': {
    whatYouSee: 'Capas dobladas de yeso blanco y tierra rojiza que quedaron cuando desapareció un lago antiguo.',
    whyItMatters: 'Marte también tiene capas de yeso parecidas que guardan la historia de su agua pasada.',
  },
  'ata-3d-salar': {
    whatYouSee: 'Suelo plano cubierto de placas duras de sal blanca con forma de polígonos.',
    whyItMatters: 'Los robots prueban aquí sus taladros porque la sal puede atrapar microbios resistentes.',
  },
  'ata-3d-alluvial': {
    whatYouSee: 'Un barranco seco por donde hace mucho tiempo bajaron piedras arrastradas por agua.',
    whyItMatters: 'Ayuda a reconocer cauces secos de antiguos ríos desde cámaras espaciales en Marte.',
  },
  'ata-3d-dunes': {
    whatYouSee: 'Lomas suaves de arena suelta moldeadas por el viento del desierto.',
    whyItMatters: 'Sirve para evitar que las ruedas de los rovers se queden atascadas en arena blanda.',
  },
  'ata-3d-nitrates': {
    whatYouSee: 'Tierra rojiza tan seca que conserva sales y nitratos sin que la lluvia los lave.',
    whyItMatters: 'Es el terreno más parecido al suelo seco y oxidado que encontraron sondas en Marte.',
  },
  'mcm-3d-labyrinth': {
    whatYouSee: 'Cañones oscuros tallados en roca dura volcánica por gigantescas corrientes de deshielo.',
    whyItMatters: 'Tienen exactamente la misma forma que grandes canales antiguos descubiertos en Marte.',
  },
  'mcm-3d-glacier': {
    whatYouSee: 'El borde de un muro gigante de hielo azul mezclado con piedras oscuras.',
    whyItMatters: 'Muestra cómo el hielo polar desaparece directo al aire sin derretirse en ríos.',
  },
  'mcm-3d-permafrost': {
    whatYouSee: 'Grietas geométricas en la grava seca que esconden suelo congelado justo debajo.',
    whyItMatters: 'La sonda Phoenix encontró exactamente este tipo de grietas cerca del polo norte de Marte.',
  },
  'mcm-3d-lake': {
    whatYouSee: 'Una laguna tan salada que no se congela del todo ni a veinte grados bajo cero.',
    whyItMatters: 'Demuestra que la sal permite que haya agua líquida incluso en mundos helados.',
  },
  'mcm-3d-pavement': {
    whatYouSee: 'Rocas oscuras afiladas y pulidas por miles de años de viento con arena y hielo.',
    whyItMatters: 'Los rovers en Marte ven piedras con los mismos ángulos pulidos por el viento marciano.',
  },
  'wadi-3d-cliff': {
    whatYouSee: 'Pared vertical de piedra roja con franjas de distintos tonos de óxido.',
    whyItMatters: 'Permite entrenar las cámaras telescópicas para leer la edad de las rocas a distancia.',
  },
  'wadi-3d-ramp': {
    whatYouSee: 'Una rampa inclinada de arena roja pegada contra la montaña de roca.',
    whyItMatters: 'Los ingenieros comprueban hasta qué pendiente puede subir un rover sin resbalar.',
  },
  'wadi-3d-corridor': {
    whatYouSee: 'Un pasillo ancho entre montañas rojas cubierto de grava suelta.',
    whyItMatters: 'Las paredes altas bloquean las señales de radio igual que ocurre en cañones marcianos.',
  },
  'wadi-3d-monolith': {
    whatYouSee: 'Una columna solitaria de arenisca cubierta por una fina capa oscura llamada barniz del desierto.',
    whyItMatters: 'Esas capas oscuras podrían guardar pistas químicas de la vida microbiana en rocas expuestas.',
  },
  'wadi-3d-dunes': {
    whatYouSee: 'Ondulaciones largas de arena roja brillante empujadas por el viento.',
    whyItMatters: 'Enseña a distinguir cuándo el color rojo viene de arena de cuarzo o de lava oxidada como en Marte.',
  },
  'dv-3d-badwater': {
    whatYouSee: 'Llanura de sal blanca brillante a 86 metros por debajo del nivel del mar.',
    whyItMatters: 'Los satélites calibran sus radares sobre esta sal para medir otros planetas.',
  },
  'dv-3d-zabriskie': {
    whatYouSee: 'Colinas doradas llenas de surcos profundos sin ninguna planta encima.',
    whyItMatters: 'Representa cómo la lluvia escasa pero intensa corta sedimentos antiguos de un lago.',
  },
  'dv-3d-palette': {
    whatYouSee: 'Rocas con vetas de colores rojizos, verdosos y morados creados por minerales calientes.',
    whyItMatters: 'Esos mismos colores revelan minerales con agua antigua cuando se ven desde órbita.',
  },
  'dv-3d-ubehebe': {
    whatYouSee: 'Un cráter redondo formado cuando el magma subterráneo hirvió agua y explotó como vapor.',
    whyItMatters: 'Ayuda a reconocer cráteres explosivos parecidos en Marte y la Luna.',
  },
  'dv-3d-dunes': {
    whatYouSee: 'Dunas de arena dorada donde el calor levanta pequeños remolinos de polvo.',
    whyItMatters: 'Los remolinos de polvo en Marte limpian los paneles solares y mueven arena fina.',
  },
  'tim-3d-cone': {
    whatYouSee: 'Ladera de piedras volcánicas porosas de color rojo ladrillo por el calor de la erupción.',
    whyItMatters: 'Enseña a los astronautas que el color rojo no siempre significa que hubo agua.',
  },
  'tim-3d-malpais': {
    whatYouSee: 'Campo áspero de lava negra solidificada con pequeños cristales verdes de olivino.',
    whyItMatters: 'Tiene minerales casi idénticos a las llanuras oscuras de la Luna y Marte.',
  },
  'tim-3d-caldera': {
    whatYouSee: 'Un cráter volcánico de paredes sueltas cubiertas de ceniza y gravilla negra.',
    whyItMatters: 'Sirve para practicar cómo bajar sin derrapar hacia el interior de cráteres reales.',
  },
  'tim-3d-pahoehoe': {
    whatYouSee: 'Lava que fluyó suave y se enfrió formando cuerdas onduladas en el suelo.',
    whyItMatters: 'Bajo estas coladas suelen ocultarse tubos de lava ideales para futuros refugios lunares.',
  },
  'tim-3d-fissure': {
    whatYouSee: 'Grieta volcánica caliente rodeada de minerales amarillos de azufre.',
    whyItMatters: 'Permite probar sensores térmicos capaces de detectar calor interno bajo el suelo.',
  },
  'ari-3d-sp-cone': {
    whatYouSee: 'Volcán negro perfecto cubierto de ceniza y rocas porosas muy inclinadas.',
    whyItMatters: 'Aquí entrenan los astronautas Artemis cómo caminar y tomar muestras en pendientes sueltas.',
  },
  'ari-3d-tongue': {
    whatYouSee: 'El borde brusco de una antigua colada de lava negra montada sobre piedra clara.',
    whyItMatters: 'Muestra el choque claro entre dos tipos de roca muy distintos, como ocurre en la Luna.',
  },
  'ari-3d-impact': {
    whatYouSee: 'Rocas claras rotas y levantadas al revés por el golpe de un meteorito real.',
    whyItMatters: 'Los astronautas del programa Apollo aprendieron aquí a identificar rocas de impacto.',
  },
  'ari-3d-tephra': {
    whatYouSee: 'Llanura oscura de ceniza fina donde las ruedas y botas dejan huellas muy nítidas.',
    whyItMatters: 'La NASA la usa de noche con focos rasantes para imitar las sombras del polo sur lunar.',
  },
  'ari-3d-plateau': {
    whatYouSee: 'Capas claras horizontales de piedra antigua debajo de las coladas volcánicas.',
    whyItMatters: 'Ayuda a leer qué ocurrió primero y qué ocurrió después en la historia de un paisaje.',
  },
  'roc-3d-arcilitas': {
    whatYouSee: 'Paredes de barro endurecido rojo intenso muy ricas en arcillas y hierro.',
    whyItMatters: 'En Marte, las arcillas indican que hace millones de años hubo agua tranquila y templada.',
  },
  'roc-3d-badlands': {
    whatYouSee: 'Cañadones estrechos esculpidos por lluvias rápidas y vientos fuertes patagónicos.',
    whyItMatters: 'Muestra cómo se erosionan y descubren capas enterradas sin vegetación que las tape.',
  },
  'roc-3d-tobas': {
    whatYouSee: 'Banda de ceniza volcánica blanquecina que destaca entre las rocas rojas.',
    whyItMatters: 'Facilita seguir una misma capa de terreno desde kilómetros de distancia o desde órbita.',
  },
  'roc-3d-paleocauce': {
    whatYouSee: 'El lecho de un río antiguo que hoy sobresale como una loma dura de piedra.',
    whyItMatters: 'En Marte se ven ríos invertidos exactamente iguales porque la arena del cauce se endureció más.',
  },
  'roc-3d-terrace': {
    whatYouSee: 'Suelo cubierto por piedras lisas y redondeadas junto al Atlántico patagónico.',
    whyItMatters: 'Pone a prueba la conducción sobre cantos rodados sueltos sobre barro firme.',
  },
  'poi-delta-outcrop': {
    whatYouSee: 'Bloques apilados en capas finas depositadas por un antiguo río dentro de un lago marciano.',
    whyItMatters: 'Es exactamente el tipo de roca donde Perseverance busca rastros microscópicos de vida antigua.',
  },
  'poi-belva-crater': {
    whatYouSee: 'Rocas partidas y lanzadas hacia arriba desde el subsuelo por la caída de un meteorito.',
    whyItMatters: 'Nos deja ver rocas profundas de Marte sin necesidad de excavar un pozo gigante.',
  },
  'poi-hematite-ridge': {
    whatYouSee: 'Loma rojiza salpicada de bolitas de hierro oxidado y sales claras.',
    whyItMatters: 'Esos minerales se forman casi siempre cuando circula agua por dentro de la roca.',
  },
  'poi-basalt-dunes': {
    whatYouSee: 'Ondas de arena oscura hecha de polvo de lava triturada por el viento marciano.',
    whyItMatters: 'Muestra qué tan fácil es que las ruedas patinen en polvo fino con poca gravedad.',
  },
  'moon-poi-camelot-boulders': {
    whatYouSee: 'Grandes rocas volcánicas oscuras con burbujitas congeladas de cuando la Luna tenía volcanes.',
    whyItMatters: 'Traer estas rocas permitió datar exactamente cuándo ocurrió el vulcanismo lunar.',
  },
  'moon-poi-shorty-orange': {
    whatYouSee: 'Tierra de color naranja brillante hecha de minúsculas bolitas de vidrio volcánico.',
    whyItMatters: 'Fue uno de los mayores hallazgos del Apollo 17: demuestra erupciones explosivas en la Luna.',
  },
  'moon-poi-regolith-station': {
    whatYouSee: 'Polvo gris muy fino formado por millones de años de pequeños meteoritos triturando la roca.',
    whyItMatters: 'Es el suelo real sobre el que caminarán los futuros astronautas de Artemis.',
  },
  'moon-poi-impact-rim': {
    whatYouSee: 'Fragmentos claros y oscuros soldados por la fuerza brutal de un choque espacial.',
    whyItMatters: 'Explica por qué los cráteres jóvenes lanzan rayos claros visibles a simple vista desde la Tierra.',
  },
  'moon-poi-massif-talus': {
    whatYouSee: 'Piedras gris claro muy antiguas desprendidas de las montañas que rodean el valle.',
    whyItMatters: 'Son restos de la primera corteza que se enfrió en la Luna hace más de 4 200 millones de años.',
  },
  'moon-poi-lee-lincoln': {
    whatYouSee: 'Un escalón gigante en el suelo lunar formado al encogerse la Luna por dentro al enfriarse.',
    whyItMatters: 'Demuestra que la Luna todavía tiene pequeños terremotos ("lunamotos") al contraerse.',
  },
};

export function explainPoiInPlainSpanish(
  poiId: string,
  opts: {
    tempC: number;
    moisturePct?: number;
    salinityPpt?: number;
    fallbackDescription?: string;
    fallbackContext?: string;
  },
  lang: AppLanguage = 'es',
): PlainPoiSummary {
  const match = POI_PLAIN_OVERRIDES[poiId];
  if (lang === 'en') {
    return {
      whatYouSee: opts.fallbackDescription || match?.whatYouSee || 'Real geological feature from this site.',
      whyItMatters:
        opts.fallbackContext ||
        match?.whyItMatters ||
        'Helps scientists compare terrain processes between Earth and planetary targets.',
      easyTempLabel: explainTemperaturePlain(opts.tempC, 'en'),
      easySoilHint:
        opts.moisturePct !== undefined && opts.salinityPpt !== undefined
          ? explainMoistureSalinityPlain(opts.moisturePct, opts.salinityPpt, 'en')
          : 'Exposed rock and dry dust shaped without modern rainfall',
    };
  }
  return {
    whatYouSee: match?.whatYouSee || opts.fallbackDescription || 'Muestra real característica de este lugar.',
    whyItMatters:
      match?.whyItMatters ||
      opts.fallbackContext ||
      'Ayuda a entender cómo cambian las rocas y el suelo en la Tierra y otros mundos.',
    easyTempLabel: explainTemperaturePlain(opts.tempC, 'es'),
    easySoilHint:
      opts.moisturePct !== undefined && opts.salinityPpt !== undefined
        ? explainMoistureSalinityPlain(opts.moisturePct, opts.salinityPpt, 'es')
        : 'Roca y polvo expuestos sin lluvia ni erosión moderna',
  };
}

export interface GlossaryEntry {
  id: string;
  category: 'geology' | 'physics' | 'astrobiology' | 'missions';
  termEs: string;
  termEn: string;
  simpleEs: string;
  simpleEn: string;
  scientificEs: string;
  scientificEn: string;
}

export const PLANETARY_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'analog',
    category: 'missions',
    termEs: 'Análogo planetario',
    termEn: 'Planetary Analog',
    simpleEs: 'Un lugar real en la Tierra cuyo suelo, clima o paisaje se parece al de otro planeta o luna.',
    simpleEn: 'A real location on Earth whose soil, climate or landforms closely resemble another planet or moon.',
    scientificEs: 'Entorno terrestre con afinidad geomorfológica, mineralógica o climática empleado para validar hardware, operaciones EVA y modelos espectrales.',
    scientificEn: 'Terrestrial field site exhibiting mineralogical, geomorphological or climatic fidelity used to qualify flight hardware and EVA procedures.',
  },
  {
    id: 'regolith',
    category: 'geology',
    termEs: 'Regolito',
    termEn: 'Regolith',
    simpleEs: 'Capa de polvo, arena y piedritas sueltas que cubre la roca sólida de un planeta o luna.',
    simpleEn: 'Layer of loose dust, sand and broken rock fragments resting atop solid bedrock.',
    scientificEs: 'Manto no consolidado de fragmentos minerales y vítreos generado por meteorización espacial, impactos de micrometeoritos o erosión eólica.',
    scientificEn: 'Unconsolidated blanket of mineral, breccia and glass fragments produced by micrometeorite gardening or physical weathering.',
  },
  {
    id: 'evaporite',
    category: 'geology',
    termEs: 'Evaporita',
    termEn: 'Evaporite',
    simpleEs: 'Costra de sal o yeso que queda en el suelo cuando un lago antiguo se seca por completo.',
    simpleEn: 'Crust of salt or gypsum left behind after an ancient lake completely dries up.',
    scientificEs: 'Roca sedimentaria química precipitada por evaporación intensa en cuencas cerradas (halita, yeso, sulfatos, boratos).',
    scientificEn: 'Chemical sedimentary rock precipitated from concentrated brines in closed basins (halite, gypsum, sulfates, borates).',
  },
  {
    id: 'perchlorate',
    category: 'astrobiology',
    termEs: 'Perclorato (ClO₄⁻)',
    termEn: 'Perchlorate (ClO₄⁻)',
    simpleEs: 'Sal oxidante muy rara en sitios húmedos, común en el suelo seco de Atacama y Marte.',
    simpleEn: 'Oxidizing salt common in hyperarid Atacama soils and Martian dust.',
    scientificEs: 'Anión oxoclorado higroscópico acumulado fotoquímicamente en ambientes hiperáridos; baja el punto de congelación del agua pero oxida compuestos orgánicos al calentarse.',
    scientificEn: 'Photochemically accumulated oxychlorine anion; depresses water freezing point while oxidizing organics during pyrolysis.',
  },
  {
    id: 'permafrost',
    category: 'geology',
    termEs: 'Permafrost',
    termEn: 'Permafrost',
    simpleEs: 'Tierra que permanece congelada todo el año justo debajo de la superficie.',
    simpleEn: 'Ground soil and rock that stay below 0 °C continuously for two or more years.',
    scientificEs: 'Horizonte criosférico subsuperficial cementado por hielo intersticial, presente en los Valles Secos de McMurdo y latitudes medias/polares de Marte.',
    scientificEn: 'Cryospheric subsurface layer cemented by pore ice, mapped in McMurdo Dry Valleys and mid-to-polar Martian latitudes.',
  },
  {
    id: 'basalt',
    category: 'geology',
    termEs: 'Basalto',
    termEn: 'Basalt',
    simpleEs: 'Roca volcánica oscura y densa que forma las llanuras de la Luna, Marte y Lanzarote.',
    simpleEn: 'Dark volcanic rock covering the plains of the Moon, Mars and Lanzarote.',
    scientificEs: 'Roca ígnea extrusiva máfica rica en plagioclasa cálcica, piroxeno, olivino e ilmenita procedente de lavas de baja viscosidad.',
    scientificEn: 'Mafic extrusive igneous rock rich in calcic plagioclase, pyroxene, olivine and ilmenite crystallized from low-viscosity lava.',
  },
  {
    id: 'pahoehoe',
    category: 'geology',
    termEs: 'Lava Pahoehoe y Aa',
    termEn: 'Pahoehoe & Aa Lava',
    simpleEs: 'Lava fluida que deja cuerdas lisas (pahoehoe) frente a bloques cortantes (aa).',
    simpleEn: 'Smooth ropy lava flows (pahoehoe) contrasted with jagged clinkery flows (aa).',
    scientificEs: 'Morfologías basálticas controladas por viscosidad y tasa de cizalla; las coladas pahoehoe suelen asociarse a tubos de lava habitables.',
    scientificEn: 'Basaltic flow textures governed by viscosity and strain rate; pahoehoe sheets commonly roof intact planetary lava tubes.',
  },
  {
    id: 'albedo',
    category: 'physics',
    termEs: 'Albedo',
    termEn: 'Albedo',
    simpleEs: 'Cuánta luz del Sol refleja una superficie: el hielo blanco tiene albedo alto y la lava negra bajo.',
    simpleEn: 'Fraction of sunlight reflected by a surface: bright ice has high albedo, black lava has low.',
    scientificEs: 'Reflectancia hemisférica espectral adimensional (0 a 1) crítica para calibrar balance térmico e imágenes orbitales.',
    scientificEn: 'Dimensionless surface reflectance (0 to 1) governing planetary thermal equilibrium and remote-sensing photometry.',
  },
  {
    id: 'biosignature',
    category: 'astrobiology',
    termEs: 'Biofirma',
    termEn: 'Biosignature',
    simpleEs: 'Cualquier huella química, mineral o microscópica que indique presencia de vida antigua o actual.',
    simpleEn: 'Any measurable chemical, mineral or microscopic pattern pointing to past or present life.',
    scientificEs: 'Patrón isotópico, molecular, estructural o mineralógico cuya abundancia requiere actividad biológica improbable por vía abiótica.',
    scientificEn: 'Isotopic, molecular, morphological or mineral assemblage not readily explained by abiotic geochemical pathways.',
  },
  {
    id: 'delta',
    category: 'geology',
    termEs: 'Delta fluvial',
    termEn: 'River Delta',
    simpleEs: 'Abanico de barro y arena que forma un río al desembocar en un lago tranquilo, como en Jezero.',
    simpleEn: 'Fan-shaped deposit of mud and sand built where a river enters a standing lake, like Jezero.',
    scientificEs: 'Cuerpo sedimentario progradante con estratos frontales (foresets) arcillosos ideales para preservar materia orgánica fósil.',
    scientificEn: 'Prograding sedimentary deposit with fine clay foreset beds prized for long-term organic preservation.',
  },
  {
    id: 'inverted-relief',
    category: 'geology',
    termEs: 'Relieve invertido',
    termEn: 'Inverted Relief',
    simpleEs: 'Un antiguo cauce de río duro que, al erosionarse los bordes blandos, termina pareciendo una cresta elevada.',
    simpleEn: 'An ancient riverbed cemented harder than surrounding mud, standing out today as a raised ridge.',
    scientificEs: 'Inversión topográfica de paleocauces cementados resistente a erosión eólica; observable en Rocas Coloradas y Cráter Gale/Jezero.',
    scientificEn: 'Topographic inversion of indurated paleochannel fills outlasting surrounding mudstone erosion in Patagonia and Mars.',
  },
  {
    id: 'cryovolcanism',
    category: 'geology',
    termEs: 'Criovulcanismo y Salmuera',
    termEn: 'Cryovolcanism & Brines',
    simpleEs: 'Erupciones de agua helada, hielo y sal líquida en mundos muy fríos.',
    simpleEn: 'Eruptions of slushy water, ice and liquid brines on very cold worlds.',
    scientificEs: 'Extrusión de volátiles criogénicos o salmueras hipersalinas (MgSO₄, NaCl, NH₃) impulsada por disipación de mareas.',
    scientificEn: 'Tidally driven ascent and eruption of sub-zero brines or cryogenic volatiles across outer-moon ice shells.',
  },
  {
    id: 'radiation-uv',
    category: 'physics',
    termEs: 'Radiación UV-C y Cósmica',
    termEn: 'UV-C & Cosmic Radiation',
    simpleEs: 'Rayos invisibles del Sol y el espacio que dañan trajes, cámaras y células si no hay capa de ozono.',
    simpleEn: 'High-energy solar and cosmic rays unfiltered by ozone or a global magnetic field.',
    scientificEs: 'Flujo ionizante de partículas galácticas/solares y fotones UV < 280 nm que esterilizan horizontes superficiales en Marte y la Luna.',
    scientificEn: 'Ionizing GCR/SEP particle flux and UV < 280 nm radiation sterilizing unshielded surfaces on Mars and the Moon.',
  },
  {
    id: 'gravity-g',
    category: 'physics',
    termEs: 'Gravedad reducida (g)',
    termEn: 'Reduced Gravity (g)',
    simpleEs: 'Fuerza con que un mundo te atrae hacia abajo: en la Luna pesas 6 veces menos que en la Tierra.',
    simpleEn: 'Downward pull of a world: on the Moon you weigh one-sixth of your Earth weight.',
    scientificEs: 'Aceleración gravitatoria superficial (1.62 m/s² Luna, 3.72 m/s² Marte) que reduce la fuerza normal y la tracción de ruedas.',
    scientificEn: 'Surface gravitational acceleration governing normal wheel force, traction envelope and ballistic suspension travel.',
  },
  {
    id: 'telemetry',
    category: 'missions',
    termEs: 'Telemetría espacial',
    termEn: 'Space Telemetry',
    simpleEs: 'Envío automático a distancia de datos como temperatura, coordenadas, pendiente o batería.',
    simpleEn: 'Remote automated measurement and transmission of temperature, position, tilt and power.',
    scientificEs: 'Flujo continuo de paquetes de estado e ingeniería desde orbitadores, rovers o simuladores mediante enlaces DSN.',
    scientificEn: 'Continuous downlink of engineering state vectors and environmental sensors across deep-space radio links.',
  },
  {
    id: 'sar-radar',
    category: 'missions',
    termEs: 'Radar SAR / GPR',
    termEn: 'SAR & Ice Radar',
    simpleEs: 'Radar capaz de ver bajo la superficie y detectar hielo enterrado en Marte y la Luna.',
    simpleEn: 'Radar that probes below the surface to detect buried ice on Mars and the Moon.',
    scientificEs: 'Radar de Apertura Sintética y georradar penetrante de subsuelo insensibles a cubiertas nubosas de H₂SO₄ o brumas orgánicas.',
    scientificEn: 'Synthetic Aperture and Ground-Penetrating Radar operating across optically opaque atmospheres and ice crusts.',
  },
];
