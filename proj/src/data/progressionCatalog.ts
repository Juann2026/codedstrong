import type { AvatarOptionId } from '../types/space';

export interface ExplorerLevelDef {
  level: number;
  title: string;
  minXp: number;
  badgeColor: string;
}

export const EXPLORER_LEVELS: ExplorerLevelDef[] = [
  { level: 1, title: 'Explorador principiante', minXp: 0, badgeColor: '#94a3b8' },
  { level: 2, title: 'Investigador de campo', minXp: 250, badgeColor: '#38bdf8' },
  { level: 3, title: 'Especialista geológico', minXp: 700, badgeColor: '#f59e0b' },
  { level: 4, title: 'Explorador planetario', minXp: 1400, badgeColor: '#10b981' },
  { level: 5, title: 'Comandante de expedición', minXp: 2400, badgeColor: '#f43f5e' },
];

export interface AvatarDefinition {
  id: AvatarOptionId;
  label: string;
  subtitle: string;
  primaryHex: string;
  secondaryHex: string;
}

export const AVATAR_OPTIONS: AvatarDefinition[] = [
  {
    id: 'geologist_amber',
    label: 'Geólogo de Campo',
    subtitle: 'Chaleco técnico ámbar y casco/sombrero de campaña',
    primaryHex: '#f59e0b',
    secondaryHex: '#c2a878',
  },
  {
    id: 'astro_crimson',
    label: 'Especialista EVA',
    subtitle: 'Traje de superficie rojo CODEDSTRONG',
    primaryHex: '#ef4444',
    secondaryHex: '#f1f5f9',
  },
  {
    id: 'polar_cyan',
    label: 'Glaciólogo Polar',
    subtitle: 'Indumentaria térmica cian para regiones extremas',
    primaryHex: '#06b6d4',
    secondaryHex: '#1e3a5f',
  },
  {
    id: 'volcanologist_slate',
    label: 'Vulcanólogo Basáltico',
    subtitle: 'Equipo ignífugo grafito con visor naranja',
    primaryHex: '#fb923c',
    secondaryHex: '#334155',
  },
  {
    id: 'commander_gold',
    label: 'Comandante de Misión',
    subtitle: 'Insignia dorada de coordinación científica',
    primaryHex: '#eab308',
    secondaryHex: '#0f172a',
  },
];

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  conditionLabel: string;
  category: 'exploracion' | 'ciencia' | 'terrestre' | 'marte' | 'luna' | 'a_pie' | 'secretos';
  xpBonus: number;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'ach_primer_contacto',
    title: 'Primer contacto',
    description: 'Localiza e investiga tu primer punto de interés geológico en cualquier escenario 3D.',
    conditionLabel: 'Descubrir 1 punto de interés',
    category: 'exploracion',
    xpBonus: 80,
  },
  {
    id: 'ach_explorador_terrestre',
    title: 'Explorador terrestre',
    description: 'Visita al menos un punto geológico en tres destinos análogos terrestres diferentes.',
    conditionLabel: 'Descubrir POIs en 3 sitios terrestres',
    category: 'terrestre',
    xpBonus: 180,
  },
  {
    id: 'ach_huellas_marcianas',
    title: 'Huellas marcianas',
    description: 'Desciende del rover en Marte como astronauta EVA y analiza un afloramiento en superficie.',
    conditionLabel: 'Recolectar 1 muestra en Marte',
    category: 'marte',
    xpBonus: 140,
  },
  {
    id: 'ach_moon_primeros_pasos',
    title: 'Primeros pasos lunares',
    description: 'Desciende en el valle Taurus-Littrow y localiza tu primer punto de interés geológico lunar.',
    conditionLabel: 'Descubrir 1 POI en La Luna',
    category: 'luna',
    xpBonus: 90,
  },
  {
    id: 'ach_moon_explorador_taurus',
    title: 'Explorador de Taurus-Littrow',
    description: 'Recorre distintos sectores del mar y las colinas de Taurus-Littrow localizando múltiples hitos.',
    conditionLabel: 'Descubrir 3 POIs lunares y 4 sectores',
    category: 'luna',
    xpBonus: 160,
  },
  {
    id: 'ach_moon_coleccionista',
    title: 'Coleccionista lunar',
    description: 'Reúne muestras lunares diferenciadas entre basaltos de mare, vidrio naranja y anortosita.',
    conditionLabel: 'Recolectar 3 muestras lunares',
    category: 'luna',
    xpBonus: 180,
  },
  {
    id: 'ach_moon_investigador_crateres',
    title: 'Investigador de cráteres',
    description: 'Investiga a pie pasos angostos y depósitos volcánicos en los cráteres lunares.',
    conditionLabel: 'Completar 2 actividades EVA a pie en La Luna',
    category: 'luna',
    xpBonus: 190,
  },
  {
    id: 'ach_moon_expedicion_completada',
    title: 'Expedición lunar completada',
    description: 'Completa la misión opcional Expedición Taurus-Littrow o descubre los 6 POIs lunares.',
    conditionLabel: 'Completar Expedición Taurus-Littrow',
    category: 'luna',
    xpBonus: 260,
  },
  {
    id: 'ach_coleccionista_cientifico',
    title: 'Coleccionista científico',
    description: 'Reúne muestras minerales verificadas a lo largo de tus expediciones planetarias y terrestres.',
    conditionLabel: 'Recolectar 8 muestras distintas',
    category: 'ciencia',
    xpBonus: 220,
  },
  {
    id: 'ach_explorador_completo',
    title: 'Explorador completo',
    description: 'Registra al menos un descubrimiento en todos los escenarios 3D jugables disponibles (Marte, La Luna y los 7 análogos terrestres).',
    conditionLabel: 'Explorar los 9 escenarios 3D activos',
    category: 'exploracion',
    xpBonus: 400,
  },
  {
    id: 'ach_sin_dejar_rastros',
    title: 'Sin dejar rastros',
    description: 'Documenta tus observaciones en el diario de campo con responsabilidad científica.',
    conditionLabel: 'Registrar 5 entradas en el diario',
    category: 'ciencia',
    xpBonus: 100,
  },
  {
    id: 'ach_paso_firme',
    title: 'Paso firme',
    description: 'Completa actividades exclusivas a pie entrando en pasos estrechos inaccesibles para el 4x4.',
    conditionLabel: 'Completar 2 actividades a pie exclusivas',
    category: 'a_pie',
    xpBonus: 160,
  },
  {
    id: 'ach_cazador_secretos',
    title: 'Cazador de secretos',
    description: 'Encuentra un tributo u objeto curioso oculto fuera de las rutas principales.',
    conditionLabel: 'Descubrir 1 Easter egg',
    category: 'secretos',
    xpBonus: 120,
  },
  {
    id: 'ach_archivo_secreto',
    title: 'Archivo secreto CODEDSTRONG',
    description: 'Localiza múltiples secretos ocultos en distintos entornos del simulador.',
    conditionLabel: 'Descubrir 4 Easter eggs',
    category: 'secretos',
    xpBonus: 280,
  },
  {
    id: 'ach_cartografo',
    title: 'Cartógrafo de campo',
    description: 'Recorre sectores nuevos del terreno para levantar cartografía real de superficie.',
    conditionLabel: 'Explorar 25 sectores únicos de terreno',
    category: 'exploracion',
    xpBonus: 170,
  },
  {
    id: 'ach_fotografo_cientifico',
    title: 'Mirada documental',
    description: 'Utiliza la cámara portátil para capturar evidencias visuales en el terreno.',
    conditionLabel: 'Capturar 3 fotografías científicas',
    category: 'a_pie',
    xpBonus: 110,
  },
  {
    id: 'ach_maestro_geologia',
    title: 'Especialista de campo',
    description: 'Completa misiones opcionales en distintos entornos planetarios y terrestres.',
    conditionLabel: 'Completar 4 misiones opcionales',
    category: 'ciencia',
    xpBonus: 260,
  },
];

export interface VisualRewardDefinition {
  id: string;
  kind: 'suit' | 'vehicle' | 'title';
  name: string;
  description: string;
  unlockHint: string;
  requiredXp: number;
  requiredAchievementId?: string;
  primaryHex: number;
  secondaryHex: number;
}

export const VISUAL_REWARDS_CATALOG: VisualRewardDefinition[] = [
  // Explorer suits
  {
    id: 'suit_field_khaki',
    kind: 'suit',
    name: 'Indumentaria Expedición Clásica',
    description: 'Chaqueta caqui con chaleco reflectante ámbar estándar.',
    unlockHint: 'Disponible desde el inicio',
    requiredXp: 0,
    primaryHex: 0xc2a878,
    secondaryHex: 0xd97706,
  },
  {
    id: 'suit_polar_cobalt',
    kind: 'suit',
    name: 'Traje Térmico Antártico Cobalto',
    description: 'Aislamiento cian-cobalto inspirado en campañas de McMurdo.',
    unlockHint: 'Alcanza 200 XP o Nivel 2',
    requiredXp: 200,
    primaryHex: 0x1d4ed8,
    secondaryHex: 0x38bdf8,
  },
  {
    id: 'suit_mars_crimson',
    kind: 'suit',
    name: 'Variante EVA Carmesí CODEDSTRONG',
    description: 'Acentos carmesí y blanco espacial inspirados en la insignia oficial.',
    unlockHint: 'Logro «Huellas marcianas» o 450 XP',
    requiredXp: 450,
    requiredAchievementId: 'ach_huellas_marcianas',
    primaryHex: 0xf1f5f9,
    secondaryHex: 0xdc2626,
  },
  {
    id: 'suit_andes_emerald',
    kind: 'suit',
    name: 'Equipamiento Geológico Esmeralda',
    description: 'Diseño de alta visibilidad en verde técnico y grafito.',
    unlockHint: 'Alcanza 900 XP',
    requiredXp: 900,
    primaryHex: 0x1e293b,
    secondaryHex: 0x10b981,
  },
  {
    id: 'suit_lunar_artemis_white',
    kind: 'suit',
    name: 'Traje Presurizado Lunar Artemis',
    description: 'Blanco térmico de alta reflectancia con detalles cian orbital.',
    unlockHint: 'Logro «Primeros pasos lunares» o 400 XP',
    requiredXp: 400,
    requiredAchievementId: 'ach_moon_primeros_pasos',
    primaryHex: 0xf8fafc,
    secondaryHex: 0x0284c7,
  },
  // Vehicle liveries
  {
    id: 'veh_expedition_amber',
    kind: 'vehicle',
    name: 'Pintura Expedición Ámbar',
    description: 'Acabado clásico blanco polar con franja ámbar de investigación.',
    unlockHint: 'Disponible desde el inicio',
    requiredXp: 0,
    primaryHex: 0xf59e0b,
    secondaryHex: 0xebe8df,
  },
  {
    id: 'veh_polar_cyan',
    kind: 'vehicle',
    name: 'Pintura Antártica Hielo Cian',
    description: 'Esquema de alto contraste para glaciares y salares blancos.',
    unlockHint: 'Alcanza 150 XP',
    requiredXp: 150,
    primaryHex: 0x0ea5e9,
    secondaryHex: 0xe2e8f0,
  },
  {
    id: 'veh_codedstrong_crimson',
    kind: 'vehicle',
    name: 'Edición Especial CODEDSTRONG 2026',
    description: 'Franja rojo espacial y carrocería titanio.',
    unlockHint: 'Logro «Cazador de secretos» o 500 XP',
    requiredXp: 500,
    requiredAchievementId: 'ach_cazador_secretos',
    primaryHex: 0xdc2626,
    secondaryHex: 0xcbd5e1,
  },
  {
    id: 'veh_lunar_apollo_gold',
    kind: 'vehicle',
    name: 'Edición Kapton Dorado Lunar',
    description: 'Foil térmico dorado Apollo y chasis titanio aluminio.',
    unlockHint: 'Logro «Coleccionista lunar» o 650 XP',
    requiredXp: 650,
    requiredAchievementId: 'ach_moon_coleccionista',
    primaryHex: 0xfbbf24,
    secondaryHex: 0xcbd5e1,
  },
  {
    id: 'veh_obsidian_lava',
    kind: 'vehicle',
    name: 'Acabado Volcánico Obsidiana',
    description: 'Carrocería basalto oscuro con acentos naranja piroclástico.',
    unlockHint: 'Alcanza 850 XP',
    requiredXp: 850,
    primaryHex: 0xf97316,
    secondaryHex: 0x334155,
  },
  // Profile Titles
  {
    id: 'title_rookie',
    kind: 'title',
    name: 'Explorador de Campo',
    description: 'Distintivo inicial de tripulación científica.',
    unlockHint: 'Disponible desde el inicio',
    requiredXp: 0,
    primaryHex: 0x38bdf8,
    secondaryHex: 0x0f172a,
  },
  {
    id: 'title_trailblazer',
    kind: 'title',
    name: 'Pionero a Pie',
    description: 'Reconocimiento a quienes investigan grietas y pasos estrechos.',
    unlockHint: 'Logro «Paso firme»',
    requiredXp: 300,
    requiredAchievementId: 'ach_paso_firme',
    primaryHex: 0x10b981,
    secondaryHex: 0x0f172a,
  },
  {
    id: 'title_commander',
    kind: 'title',
    name: 'Comandante Análogo',
    description: 'Máximo emblema de liderazgo científico en CODEDSTRONG.',
    unlockHint: 'Alcanza 1400 XP',
    requiredXp: 1400,
    primaryHex: 0xf59e0b,
    secondaryHex: 0x0f172a,
  },
];

export interface OptionalChallengeDefinition {
  id: string;
  title: string;
  category: 'Exploración' | 'Ciencia' | 'A pie' | 'Colección';
  description: string;
  xpReward: number;
  targetCount: number;
  metricKey: 'pois' | 'samples' | 'foot_activities' | 'photos' | 'easter_eggs' | 'sites_visited';
}

export const OPTIONAL_CHALLENGES: OptionalChallengeDefinition[] = [
  {
    id: 'ch_first_samples',
    title: 'Campaña de muestreo inicial',
    category: 'Colección',
    description: 'Recolecta 3 muestras geológicas en cualquier escenario 3D.',
    xpReward: 90,
    targetCount: 3,
    metricKey: 'samples',
  },
  {
    id: 'ch_foot_researcher',
    title: 'Reconocimiento de precisión a pie',
    category: 'A pie',
    description: 'Baja del vehículo y completa 3 inspecciones exclusivas a pie o de paso estrecho.',
    xpReward: 130,
    targetCount: 3,
    metricKey: 'foot_activities',
  },
  {
    id: 'ch_photo_atlas',
    title: 'Atlas fotográfico de campaña',
    category: 'Ciencia',
    description: 'Captura 4 fotografías científicas desde la cámara portátil del escenario 3D.',
    xpReward: 100,
    targetCount: 4,
    metricKey: 'photos',
  },
  {
    id: 'ch_multi_biome',
    title: 'Travesía inter-biomas',
    category: 'Exploración',
    description: 'Descubre puntos de interés en al menos 5 escenarios 3D distintos.',
    xpReward: 200,
    targetCount: 5,
    metricKey: 'sites_visited',
  },
];

export interface FootActivityDefinition {
  id: string;
  siteId: string;
  title: string;
  zoneLabel: string;
  x: number;
  z: number;
  interactRadiusM: number;
  requiredTool: 'scanner' | 'camera' | 'magnifier' | 'env_meter' | 'collector';
  toolLabel: string;
  narrowCorridorNote: string;
  findingTitle: string;
  findingDetail: string;
  xpReward: number;
}

export const FOOT_ACTIVITIES_BY_SITE: Record<string, FootActivityDefinition[]> = {
  mars: [
    {
      id: 'mars-foot-crevice',
      siteId: 'mars',
      title: 'Grieta de sulfatos en el delta (Solo EVA a pie)',
      zoneLabel: 'Fisura estrecha del escarpe',
      x: 42,
      z: -24,
      interactRadiusM: 4.8,
      requiredTool: 'magnifier',
      toolLabel: 'Lupa de análisis EVA',
      narrowCorridorNote: 'Paso rocoso angosto entre bloques basálticos donde no cabe el rover 6x6.',
      findingTitle: 'Laminación fina de esmectita y yeso observada a pie',
      findingDetail:
        'A escala milimétrica (simulada), las láminas preservan grietas de desecación compatibles con ciclos antiguos de evaporación en Jezero.',
      xpReward: 75,
    },
    {
      id: 'mars-foot-beacon',
      siteId: 'mars',
      title: 'Estación de calibración sísmica periférica',
      zoneLabel: 'Promontorio suroeste',
      x: -18,
      z: 36,
      interactRadiusM: 5.0,
      requiredTool: 'env_meter',
      toolLabel: 'Medidor ambiental portátil',
      narrowCorridorNote: 'Requiere descender del rover para nivelar el sensor manualmente.',
      findingTitle: 'Lectura barométrica y micro-vibración en regolito',
      findingDetail:
        'Registro simulado de presión marciana ~6.3 hPa y gradiente térmico diurno de 58 °C en superficie.',
      xpReward: 70,
    },
  ],
  atacama: [
    {
      id: 'ata-foot-halite-cleft',
      siteId: 'atacama',
      title: 'Cavidad salina estrecha de la Cordillera (Solo a pie)',
      zoneLabel: 'Paso rocoso cerrado',
      x: 19,
      z: -29,
      interactRadiusM: 4.8,
      requiredTool: 'scanner',
      toolLabel: 'Escáner de proximidad portátil',
      narrowCorridorNote: 'Corredor rocoso estrecho inaccesible para el vehículo 4x4.',
      findingTitle: 'Micro-cristales de halita translúcida protegidos del viento',
      findingDetail:
        'Lectura simulada: inclusión salina seca con trazas higroscópicas bajo sombra tectónica permanente.',
      xpReward: 75,
    },
    {
      id: 'ata-foot-overlook',
      siteId: 'atacama',
      title: 'Mirador fotográfico de la Cordillera de la Sal',
      zoneLabel: 'Cresta de observación',
      x: -22,
      z: -56,
      interactRadiusM: 5.2,
      requiredTool: 'camera',
      toolLabel: 'Cámara científica portátil',
      narrowCorridorNote: 'Senda estrecha hasta el mirador natural para documentar el salar desde altura.',
      findingTitle: 'Panorámica estratigráfica del Salar documentada a pie',
      findingDetail: 'Fotografía de campaña registrada para el álbum del explorador.',
      xpReward: 70,
    },
  ],
  mcmurdo: [
    {
      id: 'mcm-foot-permafrost',
      siteId: 'mcmurdo',
      title: 'Fisura de cuña de hielo en permafrost (Solo a pie)',
      zoneLabel: 'Polígono térmico estrecho',
      x: 26,
      z: 30,
      interactRadiusM: 4.8,
      requiredTool: 'env_meter',
      toolLabel: 'Sonda térmica ambiental',
      narrowCorridorNote: 'Polígonos frágiles protegidos: prohíben tránsito pesado, solo acceso peatonal.',
      findingTitle: 'Gradiente criogénico subsuperficial medido',
      findingDetail: 'Lectura simulada: −18.4 °C en superficie seca, hielo intersticial compacto a 18 cm.',
      xpReward: 80,
    },
    {
      id: 'mcm-foot-crypto',
      siteId: 'mcmurdo',
      title: 'Afloramiento de dolerita con fisuras endolíticas',
      zoneLabel: 'Paso entre bloques glaciares',
      x: -36,
      z: -14,
      interactRadiusM: 4.8,
      requiredTool: 'magnifier',
      toolLabel: 'Lupa de análisis',
      narrowCorridorNote: 'Corredor glaciar estrecho entre bloques erráticos.',
      findingTitle: 'Porosidad superficial apta para refugio criptoendolítico',
      findingDetail: 'Micro-fracturas translúcidas que atenúan UV manteniendo humedad residual mínima (simulado).',
      xpReward: 75,
    },
  ],
  wadirum: [
    {
      id: 'wadi-foot-siq',
      siteId: 'wadirum',
      title: 'Cañón estrecho «Siq» de arenisca (Solo a pie)',
      zoneLabel: 'Garganta vertical de arenisca',
      x: 34,
      z: -38,
      interactRadiusM: 5.0,
      requiredTool: 'scanner',
      toolLabel: 'Escáner de proximidad',
      narrowCorridorNote: 'Pasillo natural de 2.4 m entre paredes verticales donde el 4x4 no puede entrar.',
      findingTitle: 'Estratificación cruzada eólica preservada en pared vertical',
      findingDetail: 'Lectura simulada: láminas de cuarzo con cemento ferruginoso (hematita 8.5%).',
      xpReward: 80,
    },
    {
      id: 'wadi-foot-arch-photo',
      siteId: 'wadirum',
      title: 'Balcón natural de los Macizos Rojos',
      zoneLabel: 'Terraplen alto',
      x: -44,
      z: 22,
      interactRadiusM: 5.2,
      requiredTool: 'camera',
      toolLabel: 'Cámara científica',
      narrowCorridorNote: 'Acceso peatonal sobre rampa de arenisca para registro panorámico.',
      findingTitle: 'Registro visual de corredores ferruginosos AMADEE',
      findingDetail: 'Instantánea guardada en la galería científica del perfil.',
      xpReward: 70,
    },
  ],
  deathvalley: [
    {
      id: 'dv-foot-salt-polygon',
      siteId: 'deathvalley',
      title: 'Polígonos delicados de sal en Badwater (Solo a pie)',
      zoneLabel: 'Sector protegido de costras',
      x: -38,
      z: 28,
      interactRadiusM: 4.8,
      requiredTool: 'magnifier',
      toolLabel: 'Lupa mineralógica',
      narrowCorridorNote: 'Superficie evaporítica frágil reservada para inspección a pie.',
      findingTitle: 'Crestas cristalinas de halita y boratos',
      findingDetail: 'Lectura simulada: salinidad saturada >320 ppt y cristales cúbicos intactos.',
      xpReward: 75,
    },
    {
      id: 'dv-foot-gully-probe',
      siteId: 'deathvalley',
      title: 'Incisión estrecha de cárcava en Zabriskie',
      zoneLabel: 'Surco de drenaje profundo',
      x: 42,
      z: -32,
      interactRadiusM: 4.8,
      requiredTool: 'collector',
      toolLabel: 'Recolector manual de micro-núcleo',
      narrowCorridorNote: 'Cauce angosto entre laderas de arcilita blanda.',
      findingTitle: 'Limolita lacustre finamente estratificada',
      findingDetail: 'Muestra manual de sedimentos de paleolago plioceno registrada.',
      xpReward: 80,
    },
  ],
  timanfaya: [
    {
      id: 'tim-foot-lava-tube',
      siteId: 'timanfaya',
      title: 'Boca estrecha de tubo volcánico (Solo a pie)',
      zoneLabel: 'Entrada de jameo basáltico',
      x: -32,
      z: -34,
      interactRadiusM: 5.0,
      requiredTool: 'scanner',
      toolLabel: 'Escáner de cavidades',
      narrowCorridorNote: 'Terreno malpaís de bloques afilados y acceso angosto imposible para 4x4.',
      findingTitle: 'Techo abovedado de basalto vesicular análogo a tubos lunares',
      findingDetail: 'Lectura simulada: descenso térmico estable en la entrada de cavidad subsuperficial.',
      xpReward: 85,
    },
    {
      id: 'tim-foot-thermal',
      siteId: 'timanfaya',
      title: 'Grieta geotérmica de lapilli oxidado',
      zoneLabel: 'Borde de cono secundario',
      x: 38,
      z: 26,
      interactRadiusM: 4.8,
      requiredTool: 'env_meter',
      toolLabel: 'Termómetro / Medidor ambiental',
      narrowCorridorNote: 'Pendiente de ceniza suelta para inspección a pie.',
      findingTitle: 'Anomalía térmica residual en escoria de 1730–1736',
      findingDetail: 'Lectura simulada: gradiente superficial elevado sobre vidrio basáltico oscuro.',
      xpReward: 75,
    },
  ],
  arizona: [
    {
      id: 'ari-foot-crater-rim',
      siteId: 'arizona',
      title: 'Senda de ascenso al borde del cono SP (Solo a pie)',
      zoneLabel: 'Tramo de pendiente de ceniza',
      x: -24,
      z: -48,
      interactRadiusM: 5.2,
      requiredTool: 'env_meter',
      toolLabel: 'Medidor portátil',
      narrowCorridorNote: 'Talud de escoria de ~29° diseñado para simular caminata lunar Artemis JETT.',
      findingTitle: 'Ángulo de reposo y compactación de tefra basáltica',
      findingDetail: 'Registro simulado de esfuerzo de pendiente y cohesión granular en tefra suelta.',
      xpReward: 80,
    },
    {
      id: 'ari-foot-ejecta',
      siteId: 'arizona',
      title: 'Bloques de eyección en brecha de impacto',
      zoneLabel: 'Anillo angosto de bloques',
      x: 48,
      z: 18,
      interactRadiusM: 4.8,
      requiredTool: 'magnifier',
      toolLabel: 'Lupa de análisis',
      narrowCorridorNote: 'Cinturón rocoso denso entre bloques fracturados por impacto.',
      findingTitle: 'Fracturas concoides en arenisca chocada por impacto',
      findingDetail: 'Evidencia simulada de presión de choque análoga al Cráter Barringer.',
      xpReward: 75,
    },
  ],
  rocascoloradas: [
    {
      id: 'roc-foot-petrified',
      siteId: 'rocascoloradas',
      title: 'Paleocauce estrecho de troncos silicificados (Solo a pie)',
      zoneLabel: 'Cañadón protegido patagónico',
      x: -36,
      z: 34,
      interactRadiusM: 5.0,
      requiredTool: 'magnifier',
      toolLabel: 'Lupa petrográfica',
      narrowCorridorNote: 'Sendero estrecho de preservación paleobotánica inaccesible para vehículos.',
      findingTitle: 'Reemplazo mineral de sílice sobre tejido antiguo',
      findingDetail: 'Inspección simulada de anillos silicificados y matriz rojiza de arcilita oxidada.',
      xpReward: 80,
    },
    {
      id: 'roc-foot-mirador',
      siteId: 'rocascoloradas',
      title: 'Mirador del Valle Lunar Patagónico',
      zoneLabel: 'Espolón de meseta roja',
      x: 34,
      z: -42,
      interactRadiusM: 5.2,
      requiredTool: 'camera',
      toolLabel: 'Cámara científica',
      narrowCorridorNote: 'Acceso peatonal sobre cresta angosta de badlands.',
      findingTitle: 'Documentación visual de cárcavas y estratos del Golfo San Jorge',
      findingDetail: 'Fotografía científica archivada en tu perfil de explorador.',
      xpReward: 75,
    },
  ],
  moon: [
    {
      id: 'moon-foot-shorty-trench',
      siteId: 'moon',
      title: 'Trinchera estrecha de vidrio naranja (Solo EVA a pie)',
      zoneLabel: 'Corredor rocoso de Shorty',
      x: 46,
      z: -30,
      interactRadiusM: 4.8,
      requiredTool: 'collector',
      toolLabel: 'Pinzas y tubo de muestreo EVA',
      narrowCorridorNote:
        'Paso estrecho de ~2.45 m entre bloques de eyección basáltica donde el LRV no cabe.',
      findingTitle: 'Microesferas vítreas piroclásticas intactas en zanja lunar',
      findingDetail:
        'Lectura simulada: esférulas naranja ricas en titanio (~9% TiO₂) preservadas en regolito sin alteración acuosa.',
      xpReward: 85,
    },
    {
      id: 'moon-foot-massif-talus',
      siteId: 'moon',
      title: 'Contacto de anortosita en el Macizo Sur (Solo EVA a pie)',
      zoneLabel: 'Paso estrecho del talud',
      x: -52,
      z: -64,
      interactRadiusM: 4.8,
      requiredTool: 'magnifier',
      toolLabel: 'Martillo geológico y lupa EVA',
      narrowCorridorNote:
        'Desfiladero angosto entre bloques desprendidos de la corteza primitiva anortosítica.',
      findingTitle: 'Clasto claro de plagioclasa cálcica antigua (> 4 200 Ma)',
      findingDetail:
        'Lectura simulada: contraste mineralógico nítido frente al manto basáltico oscuro del fondo del valle.',
      xpReward: 85,
    },
    {
      id: 'moon-foot-core-tube',
      siteId: 'moon',
      title: 'Sondeo estratigráfico en borde interno de Camelot',
      zoneLabel: 'Pendiente interior del cráter',
      x: -28,
      z: -36,
      interactRadiusM: 5.0,
      requiredTool: 'env_meter',
      toolLabel: 'Sonda de regolito y martillo',
      narrowCorridorNote:
        'Terreno inclinado en el interior del cráter que requiere caminata EVA y control en baja gravedad.',
      findingTitle: 'Perfil de compactación y estratos de eyección lunar',
      findingDetail:
        'Lectura simulada: capas alternadas de polvo vítreo maduro y fragmentos de basalto ilmenítico.',
      xpReward: 80,
    },
  ],
};

export interface EasterEggDefinition {
  id: string;
  siteId: string;
  title: string;
  tributeTag: string;
  x: number;
  z: number;
  discoverRadiusM: number;
  description: string;
  xpReward: number;
}

export const EASTER_EGGS_CATALOG: EasterEggDefinition[] = [
  {
    id: 'ee-mars-codedstrong-plaque',
    siteId: 'mars',
    title: 'Baliza conmemorativa CODEDSTRONG 2026',
    tributeTag: 'Easter Egg · Tributo NASA Space Apps Argentina',
    x: 68,
    z: 66,
    discoverRadiusM: 7.5,
    description:
      'Una pequeña placa de calibración óptica escondida tras las dunas del este con las coordenadas de Chubut, Chile y Jezero: un guiño al equipo detrás del simulador.',
    xpReward: 110,
  },
  {
    id: 'ee-mars-ingenuity-nod',
    siteId: 'mars',
    title: 'Señal de helipuerto histórico «Wright Brothers Field»',
    tributeTag: 'Easter Egg · Homenaje histórico',
    x: -74,
    z: 58,
    discoverRadiusM: 7.5,
    description:
      'Marcador simbólico en homenaje a los primeros vuelos propulsados en otro planeta en el Cráter Jezero.',
    xpReward: 110,
  },
  {
    id: 'ee-ata-zoe-track',
    siteId: 'atacama',
    title: 'Estaca de calibración de rovers hiperáridos',
    tributeTag: 'Easter Egg · Homenaje científico',
    x: -72,
    z: 18,
    discoverRadiusM: 7.5,
    description:
      'Referencia discreta a las campañas históricas en Yungay que entrenaron espectrómetros de búsqueda de vida en Marte.',
    xpReward: 100,
  },
  {
    id: 'ee-mcm-phoenix-scoop',
    siteId: 'mcmurdo',
    title: 'Caja térmica «Subzero Archive»',
    tributeTag: 'Easter Egg · Tributo polar',
    x: 74,
    z: -52,
    discoverRadiusM: 7.5,
    description:
      'Cápsula conmemorativa pintada en cian polar en honor a los campamentos antárticos de investigación astrobiológica.',
    xpReward: 100,
  },
  {
    id: 'ee-wadi-amadee-flag',
    siteId: 'wadirum',
    title: 'Hito de relevo de radio AMADEE',
    tributeTag: 'Easter Egg · Tributo de exploración humana',
    x: -76,
    z: -56,
    discoverRadiusM: 7.5,
    description:
      'Pequeño reflector oculto entre cañones rojos en recuerdo de las simulaciones de caminata espacial en Jordania.',
    xpReward: 100,
  },
  {
    id: 'ee-dv-moving-stone',
    siteId: 'deathvalley',
    title: 'Roca viajera de Racetrack Playa',
    tributeTag: 'Easter Egg · Fenómeno curioso',
    x: -78,
    z: -20,
    discoverRadiusM: 7.5,
    description:
      'Guiño al famoso fenómeno del Valle de la Muerte donde láminas finas de hielo invernal y viento deslizan rocas sobre el barro seco.',
    xpReward: 100,
  },
  {
    id: 'ee-tim-lanzarote-pangaea',
    siteId: 'timanfaya',
    title: 'Muestra dorada PANGAEA',
    tributeTag: 'Easter Egg · Tributo de entrenamiento astronautas',
    x: 70,
    z: -62,
    discoverRadiusM: 7.5,
    description:
      'Marcador simbólico de los cursos geológicos de campo donde los astronautas aprenden a leer basaltos antes de viajar a la Luna.',
    xpReward: 100,
  },
  {
    id: 'ee-ari-goddard-rover',
    siteId: 'arizona',
    title: 'Linterna de ensayo nocturno JETT',
    tributeTag: 'Easter Egg · Homenaje Apollo / Artemis',
    x: -74,
    z: 48,
    discoverRadiusM: 7.5,
    description:
      'Faro de calibración nocturna escondido entre cenizas negras, homenaje a las prácticas lunares en Arizona desde Apollo hasta Artemis.',
    xpReward: 100,
  },
  {
    id: 'ee-roc-patagonia-compass',
    siteId: 'rocascoloradas',
    title: 'Rosa de los vientos Patagónica (Chubut)',
    tributeTag: 'Easter Egg · Tributo CODEDSTRONG Argentina',
    x: -72,
    z: -58,
    discoverRadiusM: 7.5,
    description:
      'Hito sur escondido frente a las mesetas rojizas de Comodoro Rivadavia celebrando el aporte patagónico a la exploración planetaria.',
    xpReward: 120,
  },
  {
    id: 'ee-moon-apollo11-plaque',
    siteId: 'moon',
    title: 'Placa simbólica «Mar de la Tranquilidad — Eagle 1969»',
    tributeTag: 'Easter Egg · Homenaje histórico Apollo 11',
    x: 78,
    z: -62,
    discoverRadiusM: 7.5,
    description:
      'Un pequeño monolito conmemorativo con la célebre inscripción de paz para toda la humanidad, situado en el cuadrante noreste.',
    xpReward: 110,
  },
  {
    id: 'ee-moon-apollo15-falcon',
    siteId: 'moon',
    title: 'Prueba simbólica de Galileo (Pluma y Martillo)',
    tributeTag: 'Easter Egg · Homenaje histórico Apollo 15',
    x: -76,
    z: 24,
    discoverRadiusM: 7.5,
    description:
      'Recreación lúdica del experimento de David Scott en 1971 demostrando que en vacío lunar (sin aire) ambos objetos caen exactamente igual bajo 1.622 m/s².',
    xpReward: 110,
  },
  {
    id: 'ee-moon-apollo17-codedstrong',
    siteId: 'moon',
    title: 'Baliza Taurus-Littrow · CODEDSTRONG Lunar Archive',
    tributeTag: 'Easter Egg · Homenaje Apollo 17 y equipo CODEDSTRONG',
    x: 24,
    z: -92,
    discoverRadiusM: 7.5,
    description:
      'Estaca conmemorativa junto al Macizo Norte dedicada a Gene Cernan, Harrison Schmitt y a todos los exploradores que recorren La Luna en el simulador.',
    xpReward: 120,
  },
  {
    id: 'ee-moon-artemis-earthview',
    siteId: 'moon',
    title: 'Mirador «Canica Azul sobre Taurus-Littrow»',
    tributeTag: 'Easter Egg · Homenaje Programa Artemis',
    x: -68,
    z: 68,
    discoverRadiusM: 7.5,
    description:
      'Punto panorámico elevado orientado hacia la Tierra suspendida en el cielo negro lunar, simbolizando la nueva etapa de exploración sostenible.',
    xpReward: 115,
  },
];
