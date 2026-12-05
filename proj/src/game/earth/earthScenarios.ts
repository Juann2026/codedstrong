import type { TerrestrialSiteConfig } from './earthConfig';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ============================================================================
// 1. VALLES SECOS DE MCMURDO — ANTÁRTIDA
// ============================================================================
const MCMURDO_SPAWN = { x: 0, z: 16, yaw: Math.PI };

export function getMcMurdoTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(7, 25, Math.hypot(x - MCMURDO_SPAWN.x, z - MCMURDO_SPAWN.z));

  // Broad glacially scoured U-shaped Wright Valley trough running East-West
  const uValley = Math.pow(Math.abs(z) / 98, 2.15) * 9.5;

  // Cold Upper Wright Glacier ice tongue descending from NW quadrant (-78, -58)
  const glacierDist = Math.hypot((x + 76) / 1.35, (z + 52) / 1.05);
  const glacierMask = 1 - smoothstep(18, 52, glacierDist);
  const glacierShelf =
    glacierMask * (11.5 + 1.4 * Math.sin(x * 0.09 + z * 0.07) + 0.6 * Math.cos(x * 0.22));

  // Anastomosing incised channels of "The Labyrinth" in dolerite (NE quadrant)
  const labEnv =
    (1 - smoothstep(18, 56, Math.hypot(x - 58, z + 50))) * 1.0;
  const labyrinthCut =
    labEnv *
    (-3.2 * Math.abs(Math.sin(x * 0.075 + Math.cos(z * 0.06) * 1.4)) +
      2.6 * smoothstep(0.55, 0.95, Math.cos(z * 0.08 - x * 0.03)));

  // Frozen hypersaline basin (Don Juan / Lake Vanda analog) in SE (-56, 56) -> actually SE (54, 58)
  const lakeDist = Math.hypot((x - 54) / 1.2, z - 58);
  const lakeMask = 1 - smoothstep(18, 34, lakeDist);
  const lakeBasin = -2.4 * lakeMask;

  // Thermal-contraction permafrost polygonal terraces (subtle stepped benches)
  const terraces =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 1.25 +
    Math.round(Math.sin((x + z) * 0.018) * 3) * 0.42;

  // Steep Transantarctic dolerite valley walls beyond r = 166 m
  const radial = Math.hypot(x, z);
  const outer = smoothstep(166, 285, radial);
  const ang = Math.atan2(z, x);
  const alpinePeaks =
    outer *
    48.0 *
    (1 + 0.42 * Math.sin(ang * 5 + 0.4) + 0.25 * Math.cos(ang * 9 - radial * 0.02));

  return (
    (uValley + terraces) * spawnFlat * (1 - lakeMask * 0.8) +
    glacierShelf +
    labyrinthCut +
    lakeBasin +
    alpinePeaks
  );
}

export const MCMURDO_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'mcmurdo',
  implemented3d: true,
  biome: 'polar_glacier',
  name: 'Valles Secos de McMurdo',
  shortName: 'McMurdo',
  locationLabel: 'Tierra de Victoria · Valles Wright y Taylor, Antártida',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: MCMURDO_SPAWN,
  vehicle: {
    name: 'Vehículo Polar Todoterreno 4x4',
    shortLabel: '4x4 POLAR',
    maxForwardSpeedMs: 17.5,
    maxReverseSpeedMs: 7.0,
    driveAccelMs2: 10.6,
    reverseAccelMs2: 6.4,
    brakeDecelMs2: 33.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0x0ea5e9,
  },
  palette: {
    baseSandHex: '#5c5854', // Cold dolerite gravel pavement
    ridgeHex: '#2f3640', // Dark Jurassic Ferrar dolerite cliffs
    salarHex: '#cbe4f7', // Glacial blue-white ice & frozen lake surface
    quebradaHex: '#3e3934', // Incised Labyrinth canyon rock
    duneHex: '#8fa6ba', // Sublimated wind-packed ice/permafrost terrace
    skyHorizonHex: 0xcbdff0,
    skyMidHex: 0x6f9ec9,
    skyZenithHex: 0x1a4673,
    fogHex: 0xc5daec,
    fogDensity: 0.0046,
    sunHex: 0xf4f9ff,
    sunIntensity: 2.15,
    hemiSkyHex: 0xb7d9f7,
    hemiGroundHex: 0x4b5563,
    rockPaletteHex: [0x3b3f47, 0x262930, 0x5c6066, 0xd8ecfa],
  },
  landforms: [
    { id: 'mcm-glacier', label: 'Frente Glaciar Wright', x: -76, z: -52, radiusX: 46, radiusZ: 36, kind: 'salar' },
    { id: 'mcm-labyrinth', label: 'Cañones del Laberinto', x: 58, z: -50, radiusX: 38, radiusZ: 34, kind: 'quebrada' },
    { id: 'mcm-lake', label: 'Lago Congelado Hipersalino', x: 54, z: 58, radiusX: 30, radiusZ: 28, kind: 'salar' },
    { id: 'mcm-permafrost', label: 'Terrazas de Permafrost', x: -42, z: 62, radiusX: 42, radiusZ: 30, kind: 'ridge' },
  ],
  pois: [
    {
      id: 'mcm-3d-labyrinth',
      name: 'Cañones del Laberinto (Dolerita)',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Dolerita Jurásica Ferrar Fracturada',
      rockType: 'Roca ígnea máfica (plagioclasa + piroxeno)',
      x: 56,
      z: -48,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Núcleo de dolerita Ferrar Laberinto-01',
      outcropTintHex: 0x3b4048,
      veinTintHex: 0x94a3b8,
      simulatedReadings: {
        surfaceTempC: -22.5,
        soilMoisturePct: 1.8,
        salinityPpt: 18,
        mineralSignature: 'Piroxeno + plagioclasa cálcica + pátina férrica (simulado)',
        altitudeSimM: 820,
      },
      verifiedContext:
        'El Laberinto en el Valle de Wright expone canales anastomosados tallados en dolerita Ferrar por mega-inundaciones subglaciales, análogos a Kasei Valles en Marte.',
      description:
        'Bloques angulosos oscuros pulidos por el viento catabático antártico sin meteorización química húmeda.',
    },
    {
      id: 'mcm-3d-glacier',
      name: 'Frente Glaciar Wright Superior',
      poiCategory: 'Sector geológico',
      rockTitle: 'Contacto Glaciar Frío y Morrena Basal',
      rockType: 'Hielo glaciar sublimado + clastos basálticos',
      x: -54,
      z: -36,
      discoverRadiusM: 18,
      interactRadiusM: 6.5,
      sampleName: 'Muestra criogénica Morrena Wright-02',
      outcropTintHex: 0x9ac8eb,
      veinTintHex: 0xeaf6ff,
      simulatedReadings: {
        surfaceTempC: -28.0,
        soilMoisturePct: 14.2,
        salinityPpt: 6,
        mineralSignature: 'H₂O hielo cristalino + polvo silicatado atrapado (simulado)',
        altitudeSimM: 940,
      },
      verifiedContext:
        'En los Valles Secos de McMurdo la nieve y el hielo subliman directamente por acción de vientos catabáticos secos, replicando el balance hídrico frío de Marte.',
      description:
        'Pared escarpada de hielo azul compacto bordeada por gravas oscuras transportadas por el glaciar.',
    },
    {
      id: 'mcm-3d-permafrost',
      name: 'Polígonos de Permafrost Subsuperficial',
      poiCategory: 'Sedimento',
      rockTitle: 'Suelo Poligonal Cementado por Hielo',
      rockType: 'Regolito dolerítico con cuñas de hielo intersticial',
      x: -36,
      z: 56,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Testigo de permafrost Valle Wright-03',
      outcropTintHex: 0x6b6761,
      veinTintHex: 0xcbe4f7,
      simulatedReadings: {
        surfaceTempC: -19.8,
        soilMoisturePct: 16.5,
        salinityPpt: 42,
        mineralSignature: 'Hielo subsuperficial (18%) + gravas doleríticas (simulado)',
        altitudeSimM: 765,
      },
      verifiedContext:
        'Los polígonos de contracción térmica en permafrost de McMurdo tienen la misma geometría que los observados por la sonda Phoenix de NASA en las llanuras árticas marcianas.',
      description:
        'Superficie árida en los primeros centímetros que encierra permafrost duro a poca profundidad.',
    },
    {
      id: 'mcm-3d-lake',
      name: 'Cuenca Salina Congelada (Don Juan Análogo)',
      poiCategory: 'Depósito salino',
      rockTitle: 'Evaporita Criogénica de Cloruro Cálcico',
      rockType: 'Sales higroscópicas + hielo salino permanente',
      x: 52,
      z: 56,
      discoverRadiusM: 17,
      interactRadiusM: 6.2,
      sampleName: 'Salmuera criogénica Don Juan-04',
      outcropTintHex: 0xd9e9f5,
      veinTintHex: 0xffffff,
      simulatedReadings: {
        surfaceTempC: -24.1,
        soilMoisturePct: 8.4,
        salinityPpt: 295,
        mineralSignature: 'CaCl₂ + NaCl + sulfatos criogénicos (simulado)',
        altitudeSimM: 610,
      },
      verifiedContext:
        'Estanques hipersalinos de McMurdo permanecen líquidos o parcialmente descongelados muy por debajo de 0 °C debido a altísimas concentraciones de cloruros.',
      description:
        'Depresión llana recubierta por placas de hielo blanquecino y costras salinas blancas en los márgenes.',
    },
    {
      id: 'mcm-3d-pavement',
      name: 'Pavimento de Clastos Oscuros Catabáticos',
      poiCategory: 'Mineral',
      rockTitle: 'Pavimento Desértico Polar',
      rockType: 'Clastos angulosos de granito y dolerita',
      x: -8,
      z: -62,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Clasto pulido por viento polar-05',
      outcropTintHex: 0x4e4842,
      veinTintHex: 0x9d9489,
      simulatedReadings: {
        surfaceTempC: -17.3,
        soilMoisturePct: 0.7,
        salinityPpt: 31,
        mineralSignature: 'Feldespatos + biotita + nitratos superficiales (simulado)',
        altitudeSimM: 845,
      },
      verifiedContext:
        'La abrasión eólica por granos de arena y cristales de hielo esculpe ventifactos casi idénticos a las rocas facetadas por viento marciano.',
      description:
        'Llanura pedregosa expuesta al viento catabático con rocas pulidas en aristas agudas.',
    },
  ],
  footCorridors: [
    { id: 'mcm-corridor-permafrost', x: 26, z: 30, yaw: 0.25, gapWidth: 2.5, wallLength: 8.0 },
  ],
  mission: {
    id: 'mcmurdo_cryogenic_investigation',
    title: 'PERFIL CRIOGÉNICO EN MCMURDO',
    subtitle: 'EXPLORACIÓN POLAR · MISIÓN OPCIONAL',
  },
  heightFn: getMcMurdoTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const glacierDist = Math.hypot((x + 76) / 1.35, (z + 52) / 1.05);
    const glacierW = 1 - smoothstep(18, 52, glacierDist);
    const lakeDist = Math.hypot((x - 54) / 1.2, z - 58);
    const lakeW = 1 - smoothstep(18, 34, lakeDist);
    const salarWeight = Math.min(1, glacierW + lakeW);

    const labEnv = 1 - smoothstep(18, 56, Math.hypot(x - 58, z + 50));
    const quebradaWeight = labEnv * 0.85;
    const duneWeight = (1 - smoothstep(20, 48, Math.hypot(x + 42, z - 62))) * 0.75;
    const ridgeWeight = smoothstep(5.5, 22, y) * (1 - glacierW * 0.85);

    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 512093,
  obstacleCount: 140,
  textureSeed: 22019,
};

// ============================================================================
// 2. WADI RUM — JORDANIA
// ============================================================================
const WADIRUM_SPAWN = { x: 0, z: 20, yaw: Math.PI };

function flatTopMassif(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  height: number,
): number {
  const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
  // Steep cliff shoulder + jagged sandstone cap
  const cliff = 1 - smoothstep(0.62, 1.08, d);
  const cap = 0.85 * Math.sin(x * 0.14) * Math.cos(z * 0.12);
  return cliff * (height + cap);
}

export function getWadiRumTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(8, 25, Math.hypot(x - WADIRUM_SPAWN.x, z - WADIRUM_SPAWN.z));

  // Sweeping iron-red desert corridors
  const plain =
    Math.sin(x * 0.018) * Math.cos(z * 0.022) * 1.15 +
    Math.sin((x + z) * 0.013) * 0.85;

  // Three towering stratified sandstone inselbergs inside the valley
  const m1 = flatTopMassif(x, z, -52, -48, 26, 20, 21.0);
  const m2 = flatTopMassif(x, z, 54, -44, 24, 24, 24.0);
  const m3 = flatTopMassif(x, z, -56, 52, 22, 18, 17.5);

  // Wind-piled red sand ramp leaning against massif m2
  const rampDist = Math.hypot((x - 32) / 1.1, z + 26);
  const sandRamp = (1 - smoothstep(10, 28, rampDist)) * 4.6;

  // Longitudinal red dunes in SE quadrant
  const duneEnv = 1 - smoothstep(16, 46, Math.hypot(x - 52, z - 56));
  const dunes = duneEnv * (2.9 + 1.3 * Math.sin(x * 0.09 + z * 0.07));

  // Steep perimeter red sandstone range beyond r = 170 m
  const radial = Math.hypot(x, z);
  const outer = smoothstep(168, 285, radial);
  const ang = Math.atan2(z, x);
  const canyonRange =
    outer * 46.0 * (1 + 0.45 * Math.sin(ang * 7 - 0.5) + 0.25 * Math.cos(ang * 10));

  return (plain + dunes) * spawnFlat + m1 + m2 + m3 + sandRamp + canyonRange;
}

export const WADIRUM_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'wadirum',
  implemented3d: true,
  biome: 'sandstone_canyon',
  name: 'Wadi Rum',
  shortName: 'Wadi Rum',
  locationLabel: 'Gobernación de Aqaba · Valle de la Luna, Jordania',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: WADIRUM_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno de Investigación 4x4',
    shortLabel: '4x4 WADI RUM',
    maxForwardSpeedMs: 19.0,
    maxReverseSpeedMs: 7.5,
    driveAccelMs2: 11.4,
    reverseAccelMs2: 6.8,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0xf97316,
  },
  palette: {
    baseSandHex: '#c87148', // Ferruginous red-orange desert sand
    ridgeHex: '#8d3b27', // Terracotta stratified sandstone inselbergs
    salarHex: '#d9966e', // Sunlit pale sandstone apron
    quebradaHex: '#5e291e', // Deep shadow canyon sandstone
    duneHex: '#d47c4f', // Wind-swept longitudinal red dunes
    skyHorizonHex: 0xecd0b0,
    skyMidHex: 0x7ca7cc,
    skyZenithHex: 0x205285,
    fogHex: 0xe6c8a6,
    fogDensity: 0.0042,
    sunHex: 0xfff0d4,
    sunIntensity: 2.45,
    hemiSkyHex: 0xb6d3eb,
    hemiGroundHex: 0x994c2e,
    rockPaletteHex: [0x94422b, 0x733222, 0xb55939, 0xd48e66],
  },
  landforms: [
    { id: 'wadi-inselberg-w', label: 'Macizo de Arenisca Oeste', x: -52, z: -48, radiusX: 28, radiusZ: 24, kind: 'ridge' },
    { id: 'wadi-inselberg-e', label: 'Macizo del Grupo Ram', x: 54, z: -44, radiusX: 26, radiusZ: 26, kind: 'ridge' },
    { id: 'wadi-corridor', label: 'Corredor Ferruginoso', x: 0, z: -12, radiusX: 34, radiusZ: 55, kind: 'quebrada' },
    { id: 'wadi-dunes', label: 'Dunas Longitudinales Rojas', x: 52, z: 56, radiusX: 38, radiusZ: 34, kind: 'duna' },
  ],
  pois: [
    {
      id: 'wadi-3d-cliff',
      name: 'Frente Escarpado de Arenisca Estratificada',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Arenisca Paleozoica del Grupo Ram',
      rockType: 'Arenisca cuarcítica con bandas de hematita',
      x: -24,
      z: -42,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Estrato ferruginoso Grupo Ram-01',
      outcropTintHex: 0xa1442c,
      veinTintHex: 0xe39e74,
      simulatedReadings: {
        surfaceTempC: 35.2,
        soilMoisturePct: 0.3,
        salinityPpt: 12,
        mineralSignature: 'SiO₂ cuarzo (82%) + hematita Fe₂O₃ (simulado)',
        altitudeSimM: 1045,
      },
      verifiedContext:
        'Las paredes verticales de arenisca de Wadi Rum presentan estratificación cruzada eólica y fluvial antigua, excelente objetivo para teleobjetivos tipo Mastcam-Z.',
      description:
        'Base de acantilado estratificado con franjas rojizas oxidadas y bloques desprendidos en el talud.',
    },
    {
      id: 'wadi-3d-ramp',
      name: 'Rampa de Arena Adherida al Talud',
      poiCategory: 'Sedimento',
      rockTitle: 'Arena Cuarcítica Ferruginosa Compactada',
      rockType: 'Arena eólica teñida por óxidos férricos',
      x: 24,
      z: -24,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Arena ferruginosa Rampa Ram-02',
      outcropTintHex: 0xc96f46,
      veinTintHex: 0xf0b28b,
      simulatedReadings: {
        surfaceTempC: 37.8,
        soilMoisturePct: 0.2,
        salinityPpt: 8,
        mineralSignature: 'Cuarzo recubierto de goethita/hematita (simulado)',
        altitudeSimM: 1018,
      },
      verifiedContext:
        'Rovers análogos y misiones AMADEE prueban en estas rampas los límites seguros de inclinación (15°–22°) sobre arena roja sin cohesión.',
      description:
        'Pendiente continua de arena roja acumulada por vientos contra el flanco del macizo oriental.',
    },
    {
      id: 'wadi-3d-corridor',
      name: 'Corredor Tectónico de Regolito Rojo',
      poiCategory: 'Sector geológico',
      rockTitle: 'Pavimento de Falla Relleno de Grava Granítica',
      rockType: 'Arenas cuarcíticas + fragmentos del basamento precámbrico',
      x: -4,
      z: 62,
      discoverRadiusM: 17,
      interactRadiusM: 6.2,
      sampleName: 'Clasto de basamento Aqaba-03',
      outcropTintHex: 0x8a4d3b,
      veinTintHex: 0xd49a7e,
      simulatedReadings: {
        surfaceTempC: 34.4,
        soilMoisturePct: 0.35,
        salinityPpt: 15,
        mineralSignature: 'Feldespato potásico + cuarzo + óxidos Fe (simulado)',
        altitudeSimM: 982,
      },
      verifiedContext:
        'Los valles rectilíneos de Wadi Rum siguen grandes líneas de falla que separan macizos verticales, sirviendo para estudiar oclusión de comunicaciones por radio.',
      description:
        'Planicie ancha ideal para conducción sostenida y pruebas de odometría visual.',
    },
    {
      id: 'wadi-3d-monolith',
      name: 'Pilar Monolítico del Sector Sur',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Pináculo Residual de Arenisca Cementada',
      rockType: 'Arenisca resistente a erosión diferencial',
      x: -36,
      z: 36,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Costra ferruginosa monolito-04',
      outcropTintHex: 0x7c3422,
      veinTintHex: 0xd9875b,
      simulatedReadings: {
        surfaceTempC: 36.1,
        soilMoisturePct: 0.25,
        salinityPpt: 11,
        mineralSignature: 'Barniz del desierto (Mn-Fe) sobre arenisca (simulado)',
        altitudeSimM: 1030,
      },
      verifiedContext:
        'Las pátinas oscuras llamadas «barniz del desierto» cubren las paredes expuestas de arenisca como analogía a recubrimientos minerales investigados en Marte.',
      description:
        'Afloramiento vertical aislado con bandas de óxidos y fisuras verticales por alivio tensional.',
    },
    {
      id: 'wadi-3d-dunes',
      name: 'Campo de Dunas Longitudinales Rojas',
      poiCategory: 'Mineral',
      rockTitle: 'Cresta Eólica Rica en Óxidos de Hierro',
      rockType: 'Arena fina seleccionada por viento',
      x: 52,
      z: 52,
      discoverRadiusM: 17,
      interactRadiusM: 6.2,
      sampleName: 'Arena seleccionada Duna Wadi-05',
      outcropTintHex: 0xd4764a,
      veinTintHex: 0xf7c5a3,
      simulatedReadings: {
        surfaceTempC: 39.2,
        soilMoisturePct: 0.15,
        salinityPpt: 9,
        mineralSignature: 'Cuarzo detrítico + pigmento férrico superf. (simulado)',
        altitudeSimM: 998,
      },
      verifiedContext:
        'A diferencia del suelo basáltico de Marte, las dunas de Wadi Rum son cuarcíticas, recordando la importancia de distinguir coloración visual de mineralogía real.',
      description:
        'Ondulaciones rojizas suaves modeladas por vientos constantes del valle.',
    },
  ],
  footCorridors: [
    { id: 'wadi-corridor-siq', x: 34, z: -38, yaw: -0.55, gapWidth: 2.5, wallLength: 8.5 },
  ],
  mission: {
    id: 'wadirum_stratigraphy_investigation',
    title: 'ESTRATIGRAFÍA EN WADI RUM',
    subtitle: 'ANÁLOGO DESÉRTICO ROJO · MISIÓN OPCIONAL',
  },
  heightFn: getWadiRumTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const ridgeWeight = smoothstep(5.0, 20, y);
    const duneDist = Math.hypot(x - 52, z - 56);
    const duneWeight = 1 - smoothstep(16, 46, duneDist);
    const salarWeight = (1 - smoothstep(20, 50, Math.hypot(x, z + 12))) * 0.25;
    const quebradaWeight = (1 - smoothstep(14, 42, Math.hypot(x + 28, z + 30))) * 0.55;
    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 639141,
  obstacleCount: 125,
  textureSeed: 38821,
};

// ============================================================================
// 3. VALLE DE LA MUERTE — ESTADOS UNIDOS
// ============================================================================
const DEATHVALLEY_SPAWN = { x: 0, z: 10, yaw: Math.PI };

export function getDeathValleyTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(7, 24, Math.hypot(x - DEATHVALLEY_SPAWN.x, z - DEATHVALLEY_SPAWN.z));

  // Deep Badwater evaporite graben depression in south/west-center (-30, 56)
  const badwaterDist = Math.hypot((x + 28) / 1.4, (z - 54) / 1.1);
  const badwaterMask = 1 - smoothstep(24, 48, badwaterDist);
  const badwaterBasin = -4.6 * badwaterMask;

  // Eroded Zabriskie / Furnace Creek mudstone badlands gullies (cárcavas) in NE (48, -46)
  const zabDist = Math.hypot((x - 48) / 1.25, z + 46);
  const zabMask = 1 - smoothstep(16, 52, zabDist);
  const zabGullies =
    zabMask *
    (5.4 +
      2.6 * Math.abs(Math.sin(x * 0.14 + Math.sin(z * 0.09) * 1.3)) +
      1.8 * Math.cos(z * 0.16 - x * 0.08));

  // Ubehebe-inspired northern maar crater (-56, -54)
  const crDist = Math.hypot(x + 56, z + 54);
  const crRim = Math.exp(-Math.pow((crDist - 22) / 5.5, 2)) * 5.2;
  const crBowl = -5.8 * (1 - smoothstep(10, 20, crDist));

  // Broad piedmont alluvial fan sloping down from east range
  const alluvial =
    Math.sin(x * 0.022) * Math.cos(z * 0.02) * 1.3 +
    smoothstep(35, 130, x) * 4.5 * (1 - zabMask * 0.5);

  // Mesquite-inspired sand dunes in SE (52, 54)
  const duneMask = 1 - smoothstep(14, 38, Math.hypot(x - 52, z - 54));
  const dunes = duneMask * (2.8 + 1.15 * Math.sin(x * 0.12 + z * 0.08));

  // Panamint / Amargosa perimeter range beyond r = 168 m
  const radial = Math.hypot(x, z);
  const outer = smoothstep(168, 285, radial);
  const ang = Math.atan2(z, x);
  const range =
    outer * 45.0 * (1 + 0.35 * Math.sin(ang * 6 + 1.1) + 0.25 * Math.cos(ang * 11));

  return (
    alluvial * spawnFlat * (1 - badwaterMask * 0.85) +
    badwaterBasin +
    zabGullies +
    crRim +
    crBowl +
    dunes +
    range
  );
}

export const DEATHVALLEY_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'deathvalley',
  implemented3d: true,
  biome: 'evaporite_basin',
  name: 'Valle de la Muerte',
  shortName: 'Valle de la Muerte',
  locationLabel: 'Desierto de Mojave · Badwater / Zabriskie, EE. UU.',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: DEATHVALLEY_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno de Investigación 4x4',
    shortLabel: '4x4 MOJAVE',
    maxForwardSpeedMs: 18.5,
    maxReverseSpeedMs: 7.5,
    driveAccelMs2: 11.2,
    reverseAccelMs2: 6.8,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0xeab308,
  },
  palette: {
    baseSandHex: '#b59268', // Mojave desert silt & gravel fan
    ridgeHex: '#946b45', // Golden-ochre Zabriskie mudstone badlands
    salarHex: '#ece9e1', // Bright white Badwater evaporite salt flat
    quebradaHex: '#7d5b49', // Hydrothermally altered Artist's Palette band
    duneHex: '#d4b282', // Mesquite wind-blown pale sand dunes
    skyHorizonHex: 0xe6d4bc,
    skyMidHex: 0x7ba8d4,
    skyZenithHex: 0x265e96,
    fogHex: 0xdfccb3,
    fogDensity: 0.0044,
    sunHex: 0xfff4de,
    sunIntensity: 2.5,
    hemiSkyHex: 0xc2daf2,
    hemiGroundHex: 0x8c6d4d,
    rockPaletteHex: [0x8c6747, 0x6b4e3c, 0xa8805a, 0xe3dfd3],
  },
  landforms: [
    { id: 'dv-badwater', label: 'Cuenca Salina Badwater (-86 m ref.)', x: -28, z: 54, radiusX: 44, radiusZ: 34, kind: 'salar' },
    { id: 'dv-zabriskie', label: 'Cárcavas Zabriskie Point', x: 48, z: -46, radiusX: 40, radiusZ: 36, kind: 'ridge' },
    { id: 'dv-ubehebe', label: 'Cráter Maar Ubehebe', x: -56, z: -54, radiusX: 28, radiusZ: 28, kind: 'quebrada' },
    { id: 'dv-mesquite', label: 'Dunas de Mesquite', x: 52, z: 54, radiusX: 30, radiusZ: 28, kind: 'duna' },
  ],
  pois: [
    {
      id: 'dv-3d-badwater',
      name: 'Cuenca Evaporítica de Badwater',
      poiCategory: 'Depósito salino',
      rockTitle: 'Costra Poligonal de Halita y Boratos',
      rockType: 'Evaporitas lacustres de cuenca cerrada',
      x: -28,
      z: 52,
      discoverRadiusM: 18,
      interactRadiusM: 6.5,
      sampleName: 'Costra salina Badwater-01 (-86 m)',
      outcropTintHex: 0xdedad0,
      veinTintHex: 0xffffff,
      simulatedReadings: {
        surfaceTempC: 44.6,
        soilMoisturePct: 0.8,
        salinityPpt: 325,
        mineralSignature: 'Halita (NaCl) + yeso + boratos evaporíticos (simulado)',
        altitudeSimM: -86,
      },
      verifiedContext:
        'A −86 m bajo el nivel del mar, Badwater conserva costras salinas calibradas por radares espaciales SIR-C de NASA/JPL y estudia cómo se evaporan paleolagos.',
      description:
        'Fondo llano de graben tectónico cubierto por polígonos blancos cristalinos sobre barro seco.',
    },
    {
      id: 'dv-3d-zabriskie',
      name: 'Crestas y Cárcavas de Zabriskie Point',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Limolita Lacustre de la Formación Furnace Creek',
      rockType: 'Sedimentos lacustres pliocenos disectados',
      x: 46,
      z: -42,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Limolita Furnace Creek-02',
      outcropTintHex: 0xb58a58,
      veinTintHex: 0xe6cb9e,
      simulatedReadings: {
        surfaceTempC: 41.2,
        soilMoisturePct: 0.3,
        salinityPpt: 58,
        mineralSignature: 'Arcillas esmectíticas + ceniza volcánica alterada (simulado)',
        altitudeSimM: 192,
      },
      verifiedContext:
        'Las cárcavas de Zabriskie Point modelan la incisión rápida en sedimentos blandos de antiguos lagos, comparables a los estratos erosionados del Cráter Gale.',
      description:
        'Lomas doradas afiladas recorridas por surcos profundos sin cobertura vegetal.',
    },
    {
      id: 'dv-3d-palette',
      name: 'Bandas Oxidadas (Artist’s Palette Análogo)',
      poiCategory: 'Mineral',
      rockTitle: 'Toba Volcánica con Alteración Hidrotermal',
      rockType: 'Óxidos de hierro, clorita y manganeso',
      x: 54,
      z: 6,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Toba oxidada Artist Palette-03',
      outcropTintHex: 0x995d54,
      veinTintHex: 0x6f947c,
      simulatedReadings: {
        surfaceTempC: 42.0,
        soilMoisturePct: 0.25,
        salinityPpt: 36,
        mineralSignature: 'Óxidos Fe-Mn + micas + arcillas hidrotermales (simulado)',
        altitudeSimM: 74,
      },
      verifiedContext:
        'La alteración hidrotermal de depósitos volcánicos produce franjas minerales multicolores similares a las detectadas desde órbita por CRISM en Marte.',
      description:
        'Afloramiento en abanico con vetas rojizas, verdosas y violáceas de origen hidrotermal.',
    },
    {
      id: 'dv-3d-ubehebe',
      name: 'Borde del Cráter Maar Ubehebe Norte',
      poiCategory: 'Sector geológico',
      rockTitle: 'Brecha Piroclástica Freatomagmática',
      rockType: 'Fragmentos basálticos + sedimentos aluviales eyectados',
      x: -44,
      z: -36,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Eyección freatomagmática Ubehebe-04',
      outcropTintHex: 0x5c4f49,
      veinTintHex: 0xba9f84,
      simulatedReadings: {
        surfaceTempC: 39.5,
        soilMoisturePct: 0.2,
        salinityPpt: 19,
        mineralSignature: 'Escoria basáltica + líticos sedimentarios (simulado)',
        altitudeSimM: 215,
      },
      verifiedContext:
        'Cráteres de explosión vapor-magma como Ubehebe sirven para estudiar eyección en materiales sueltos e interacción entre magma y agua subterránea.',
      description:
        'Cráter circular hundido con borde elevado de cenizas oscuras y gravas estratificadas.',
    },
    {
      id: 'dv-3d-dunes',
      name: 'Campo de Dunas de Mesquite',
      poiCategory: 'Sedimento',
      rockTitle: 'Arena Eólica de Cuenca Intermontana',
      rockType: 'Cuarzo y feldespatos finos',
      x: 48,
      z: 48,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Muestra granulométrica Mesquite-05',
      outcropTintHex: 0xcfaa78,
      veinTintHex: 0xf2dfc0,
      simulatedReadings: {
        surfaceTempC: 45.1,
        soilMoisturePct: 0.15,
        salinityPpt: 14,
        mineralSignature: 'Cuarzo fino + feldespato + carbonato traza (simulado)',
        altitudeSimM: -12,
      },
      verifiedContext:
        'Los fuertes contrastes térmicos en dunas y salares generan remolinos convectivos (dust devils) usados como análogo atmosférico marciano.',
      description:
        'Dunas doradas suaves ideales para probar tracción y estabilidad en arena suelta.',
    },
  ],
  footCorridors: [
    { id: 'dv-corridor-gully', x: 42, z: -32, yaw: 0.7, gapWidth: 2.55, wallLength: 8.0 },
  ],
  mission: {
    id: 'deathvalley_evaporite_investigation',
    title: 'CUENCA EVAPORÍTICA EN VALLE DE LA MUERTE',
    subtitle: 'BADWATER A ZABRISKIE · MISIÓN OPCIONAL',
  },
  heightFn: getDeathValleyTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const badwaterDist = Math.hypot((x + 28) / 1.4, (z - 54) / 1.1);
    const salarWeight = 1 - smoothstep(22, 46, badwaterDist);
    const zabDist = Math.hypot((x - 48) / 1.25, z + 46);
    const quebradaWeight = (1 - smoothstep(18, 48, zabDist)) * 0.75;
    const duneWeight = 1 - smoothstep(14, 38, Math.hypot(x - 52, z - 54));
    const ridgeWeight = smoothstep(4.0, 20, y);
    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 742081,
  obstacleCount: 130,
  textureSeed: 55109,
};

// ============================================================================
// 4. TIMANFAYA — ISLAS CANARIAS, ESPAÑA
// ============================================================================
const TIMANFAYA_SPAWN = { x: 0, z: 22, yaw: Math.PI };

export function getTimanfayaTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(7, 24, Math.hypot(x - TIMANFAYA_SPAWN.x, z - TIMANFAYA_SPAWN.z));

  // Rugged aa basalt lava flows (high-frequency blocky undulations)
  const lavaFields =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 1.65 +
    Math.sin(x * 0.09 + Math.cos(z * 0.07)) * 0.75 +
    Math.cos((x - z) * 0.05) * 0.85;

  // Main oxidized pyroclastic cinder cone (Islote de Hilario / Montañas del Fuego) at (-48, -44)
  const c1Dist = Math.hypot(x + 48, z + 44);
  const c1Slope = Math.exp(-Math.pow(c1Dist / 28, 2)) * 18.5;
  const c1Crater = -5.5 * (1 - smoothstep(4, 11, c1Dist));

  // Secondary collapsed caldera in east-north quadrant (56, -34)
  const calDist = Math.hypot(x - 56, z + 34);
  const calRim = Math.exp(-Math.pow((calDist - 22) / 6.0, 2)) * 8.2;
  const calBowl = -4.2 * (1 - smoothstep(8, 19, calDist));

  // Volcanic fissure spatter ridge in SW (-44, 58)
  const fissureDist = Math.abs(x + 42 - Math.sin(z * 0.04) * 12);
  const fissureRidge =
    (1 - smoothstep(6, 20, fissureDist)) *
    (1 - smoothstep(28, 56, Math.abs(z - 54))) *
    6.4;

  // Outer Lanzarote caldera horizon
  const radial = Math.hypot(x, z);
  const outer = smoothstep(170, 285, radial);
  const ang = Math.atan2(z, x);
  const volHorizon =
    outer * 40.0 * (1 + 0.38 * Math.sin(ang * 5 + 1.4) + 0.28 * Math.cos(ang * 8));

  return (
    lavaFields * spawnFlat +
    c1Slope +
    c1Crater +
    calRim +
    calBowl +
    fissureRidge +
    volHorizon
  );
}

export const TIMANFAYA_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'timanfaya',
  implemented3d: true,
  biome: 'volcanic_lava',
  name: 'Timanfaya',
  shortName: 'Timanfaya',
  locationLabel: 'Lanzarote, Islas Canarias · España (Sede ESA PANGAEA)',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: TIMANFAYA_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno Reforzado 4x4',
    shortLabel: '4x4 VOLCÁN',
    maxForwardSpeedMs: 18.0,
    maxReverseSpeedMs: 7.2,
    driveAccelMs2: 11.0,
    reverseAccelMs2: 6.5,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0xef4444,
  },
  palette: {
    baseSandHex: '#353232', // Dark fresh basaltic aa lava field
    ridgeHex: '#733022', // Oxidized red-brown pyroclastic cinder cone
    salarHex: '#524d4a', // Smooth pahoehoe vesicular lava lobes
    quebradaHex: '#211f21', // Deep black obsidian/scoria lapilli shadow
    duneHex: '#4f3b31', // Tephra & volcanic ash drift
    skyHorizonHex: 0xcad7e3,
    skyMidHex: 0x6494c4,
    skyZenithHex: 0x1a4a7d,
    fogHex: 0xc2d0dc,
    fogDensity: 0.0044,
    sunHex: 0xfff6e5,
    sunIntensity: 2.35,
    hemiSkyHex: 0xa6cae8,
    hemiGroundHex: 0x45352e,
    rockPaletteHex: [0x262426, 0x3b3533, 0x6e2d20, 0x4d4a4c],
  },
  landforms: [
    { id: 'tim-cone', label: 'Cono Piroclástico Hilario', x: -48, z: -44, radiusX: 32, radiusZ: 32, kind: 'ridge' },
    { id: 'tim-caldera', label: 'Caldera Secundaria', x: 56, z: -34, radiusX: 28, radiusZ: 28, kind: 'quebrada' },
    { id: 'tim-malpais', label: 'Mar de Lava Basáltica Aa', x: 18, z: 48, radiusX: 46, radiusZ: 34, kind: 'salar' },
    { id: 'tim-fissure', label: 'Fisura Eruptiva Suroeste', x: -44, z: 54, radiusX: 28, radiusZ: 32, kind: 'duna' },
  ],
  pois: [
    {
      id: 'tim-3d-cone',
      name: 'Edificio Piroclástico Oxidado',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Escoria Basáltica Roja por Oxidación Magmática',
      rockType: 'Tefra y bombas volcánicas de las erupciones de 1730–1736',
      x: -30,
      z: -28,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Escoria oxidada Montañas del Fuego-01',
      outcropTintHex: 0x7d3221,
      veinTintHex: 0xc96242,
      simulatedReadings: {
        surfaceTempC: 31.5,
        soilMoisturePct: 0.6,
        salinityPpt: 5,
        mineralSignature: 'Plagioclasa + augita + óxidos férricos térmicos (simulado)',
        altitudeSimM: 432,
      },
      verifiedContext:
        'Durante el programa PANGAEA de la ESA, los astronautas entrenan aquí a distinguir oxidación magmática seca de alteración acuosa en entornos marcianos y lunares.',
      description:
        'Ladera rojiza de ceniza y escoria porosa rodeada por bloques basálticos oscuros.',
    },
    {
      id: 'tim-3d-malpais',
      name: 'Mar de Lava Basáltica Aa (Malpaís)',
      poiCategory: 'Mineral',
      rockTitle: 'Basalto Alcalino Vesicular Rico en Olivino',
      rockType: 'Colada de bloques afilados (tipo aa)',
      x: 24,
      z: 48,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Basalto olivínico Malpaís-02',
      outcropTintHex: 0x2a292b,
      veinTintHex: 0x6b7c42,
      simulatedReadings: {
        surfaceTempC: 34.8,
        soilMoisturePct: 0.4,
        salinityPpt: 4,
        mineralSignature: 'Olivino + piroxeno augita + ilmenita Fe-Ti (simulado)',
        altitudeSimM: 318,
      },
      verifiedContext:
        'La composición basáltica fresca de Timanfaya (plagioclasa, piroxeno y olivino) es muy próxima a las muestras lunares de los mares (Maria) y planicies de Gusev.',
      description:
        'Campo rugoso de bloques oscuros vesiculares con nódulos verdosos de olivino.',
    },
    {
      id: 'tim-3d-caldera',
      name: 'Depresión de Caldera Secundaria',
      poiCategory: 'Sector geológico',
      rockTitle: 'Borde de Cráter Colapsado en Ceniza Negra',
      rockType: 'Lapilli suelto y capas de escoria',
      x: 54,
      z: -32,
      discoverRadiusM: 17,
      interactRadiusM: 6.2,
      sampleName: 'Lapilli basáltico Caldera-03',
      outcropTintHex: 0x3b3532,
      veinTintHex: 0x8f523d,
      simulatedReadings: {
        surfaceTempC: 33.2,
        soilMoisturePct: 0.5,
        salinityPpt: 6,
        mineralSignature: 'Vidrio basáltico negro + magnetita (simulado)',
        altitudeSimM: 375,
      },
      verifiedContext:
        'Las laderas sueltas de lapilli permiten evaluar estabilidad y rutas de descenso controlado hacia bordes de cráteres lunares y marcianos.',
      description:
        'Depresión circular de laderas inestables rodeada por un anillo de escoria.',
    },
    {
      id: 'tim-3d-pahoehoe',
      name: 'Colada Cordada Pahoehoe',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Superficie de Lava Fluida Solidificada',
      rockType: 'Basalto toleítico de textura cordada',
      x: 16,
      z: -56,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Corteza pahoehoe Lanzarote-04',
      outcropTintHex: 0x454347,
      veinTintHex: 0x9aa3ad,
      simulatedReadings: {
        surfaceTempC: 30.4,
        soilMoisturePct: 0.45,
        salinityPpt: 4,
        mineralSignature: 'Plagioclasa cálcica + vidrio volcánico (simulado)',
        altitudeSimM: 345,
      },
      verifiedContext:
        'Las coladas lisas y cordadas forman techos sobre tubos de lava, considerados candidatos principales para futuros refugios subterráneos en la Luna.',
      description:
        'Lóbulos oscuros más continuos y ondulados entre afloramientos fracturados.',
    },
    {
      id: 'tim-3d-fissure',
      name: 'Fisura Eruptiva y Hornito Suroeste',
      poiCategory: 'Mineral',
      rockTitle: 'Depósito Geotérmico y Azufre Sublimado',
      rockType: 'Basalto alterado por gases volcánicos',
      x: -44,
      z: 52,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Costra fumarólica Hilario-05',
      outcropTintHex: 0x4f3e34,
      veinTintHex: 0xd9a441,
      simulatedReadings: {
        surfaceTempC: 48.5,
        soilMoisturePct: 0.3,
        salinityPpt: 15,
        mineralSignature: 'Sulfatos fumarólicos + óxidos Fe-Ti (simulado)',
        altitudeSimM: 388,
      },
      verifiedContext:
        'Las anomalías geotérmicas superficiales (> 300 °C a pocos metros) hacen de Timanfaya un entorno único para ensayar sensores térmicos infrarrojos.',
      description:
        'Cresta volcánica alineada con grietas cálidas y mineralización amarillenta puntual.',
    },
  ],
  footCorridors: [
    { id: 'tim-corridor-lavatube', x: -32, z: -34, yaw: 0.85, gapWidth: 2.45, wallLength: 8.2 },
  ],
  mission: {
    id: 'timanfaya_basalt_investigation',
    title: 'MUESTREO BASÁLTICO EN TIMANFAYA',
    subtitle: 'ANÁLOGO VOLCÁNICO LUNAR/MARCIANO · MISIÓN OPCIONAL',
  },
  heightFn: getTimanfayaTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const coneDist = Math.hypot(x + 48, z + 44);
    const ridgeWeight = Math.max(smoothstep(4.5, 16, y), 1 - smoothstep(14, 34, coneDist));
    const calDist = Math.hypot(x - 56, z + 34);
    const quebradaWeight = (1 - smoothstep(12, 26, calDist)) * 0.85;
    const salarWeight = (1 - smoothstep(18, 46, Math.hypot(x - 16, z + 56))) * 0.7;
    const duneWeight = (1 - smoothstep(12, 34, Math.hypot(x + 44, z - 54))) * 0.65;
    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 883412,
  obstacleCount: 150,
  textureSeed: 66712,
};

// ============================================================================
// 5. CAMPO VOLCÁNICO DE ARIZONA — ESTADOS UNIDOS
// ============================================================================
const ARIZONA_SPAWN = { x: 0, z: 22, yaw: Math.PI };

export function getArizonaTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(7, 24, Math.hypot(x - ARIZONA_SPAWN.x, z - ARIZONA_SPAWN.z));

  // Colorado Plateau gentle limestone/sandstone undulation
  const plateau =
    Math.sin(x * 0.017) * Math.cos(z * 0.019) * 1.1 +
    Math.cos((x + z) * 0.012) * 0.8;

  // Symmetrical SP Crater cinder cone in NW (-46, -54) + lobate basalt lava tongue running north-eastward
  const spDist = Math.hypot(x + 46, z + 54);
  const spCone = Math.exp(-Math.pow(spDist / 26, 2)) * 21.0;
  const spSummitBowl = -5.8 * (1 - smoothstep(4, 10.5, spDist));

  // Steep-sided basaltic lava tongue extending from (-32,-52) toward (12,-58)
  const tongueCenterZ = -54 + Math.sin(x * 0.05) * 6;
  const tongueMask =
    (1 - smoothstep(7, 16, Math.abs(z - tongueCenterZ))) *
    smoothstep(-42, -24, x) *
    (1 - smoothstep(8, 22, x));
  const lavaTongue = tongueMask * 3.8;

  // Barringer-inspired impact crater bowl with raised overturned rim in SE (54, 48)
  const impDist = Math.hypot(x - 54, z - 48);
  const impRim = Math.exp(-Math.pow((impDist - 26) / 5.2, 2)) * 7.8;
  const impBowl = -6.2 * (1 - smoothstep(10, 23, impDist));

  // Outer San Francisco Volcanic Field horizon beyond r = 172 m
  const radial = Math.hypot(x, z);
  const outer = smoothstep(170, 285, radial);
  const ang = Math.atan2(z, x);
  const peaks = outer * 36.0 * (1 + 0.35 * Math.sin(ang * 4 + 0.9) + 0.2 * Math.cos(ang * 9));

  return (
    plateau * spawnFlat +
    spCone +
    spSummitBowl +
    lavaTongue +
    impRim +
    impBowl +
    peaks
  );
}

export const ARIZONA_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'arizona',
  implemented3d: true,
  biome: 'volcanic_crater',
  name: 'Campo volcánico de Arizona',
  shortName: 'Arizona',
  locationLabel: 'San Francisco Volcanic Field & Cráter Barringer · EE. UU.',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: ARIZONA_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno de Investigación 4x4',
    shortLabel: '4x4 JETT',
    maxForwardSpeedMs: 18.5,
    maxReverseSpeedMs: 7.5,
    driveAccelMs2: 11.4,
    reverseAccelMs2: 6.8,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0x38bdf8,
  },
  palette: {
    baseSandHex: '#8d7a64', // Colorado Plateau dusty tephra + tan bedrock
    ridgeHex: '#332f2e', // Black basaltic SP Crater cinder cone
    salarHex: '#c4b193', // Pale shocked Kaibab sandstone/limestone rim
    quebradaHex: '#252326', // Dark lobate basalt lava tongue
    duneHex: '#574e47', // Fine dark volcanic ash plain
    skyHorizonHex: 0xd0dcea,
    skyMidHex: 0x5d8ec2,
    skyZenithHex: 0x153966,
    fogHex: 0xc9d6e4,
    fogDensity: 0.004,
    sunHex: 0xfff8eb,
    sunIntensity: 2.4,
    hemiSkyHex: 0xa4c8eb,
    hemiGroundHex: 0x6b5c4d,
    rockPaletteHex: [0x2b292b, 0x453f3c, 0xa89278, 0x705b49],
  },
  landforms: [
    { id: 'ari-sp-cone', label: 'Cono SP Crater', x: -46, z: -54, radiusX: 30, radiusZ: 30, kind: 'ridge' },
    { id: 'ari-lava-tongue', label: 'Colada Basáltica Norte', x: -6, z: -54, radiusX: 28, radiusZ: 16, kind: 'quebrada' },
    { id: 'ari-barringer', label: 'Cráter de Impacto (Barringer Análogo)', x: 54, z: 48, radiusX: 32, radiusZ: 32, kind: 'salar' },
    { id: 'ari-tephra', label: 'Llanura de Tefra Artemis JETT', x: -48, z: 46, radiusX: 38, radiusZ: 34, kind: 'duna' },
  ],
  pois: [
    {
      id: 'ari-3d-sp-cone',
      name: 'Base y Ladera del Cono SP Crater',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Ceniza Basáltica y Escoria Vesicular (~30°)',
      rockType: 'Tefra volcánica suelta en ángulo de reposo',
      x: -26,
      z: -36,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Escoria vesicular SP Crater-01',
      outcropTintHex: 0x3b3533,
      veinTintHex: 0x8c7058,
      simulatedReadings: {
        surfaceTempC: 24.5,
        soilMoisturePct: 1.2,
        salinityPpt: 4,
        mineralSignature: 'Vidrio basáltico (52%) + plagioclasa + olivino (simulado)',
        altitudeSimM: 2110,
      },
      verifiedContext:
        'SP Crater ha sido escenario de entrenamiento desde las misiones Apollo hasta las campañas lunares Artemis JETT de la NASA por sus laderas de ceniza suelta.',
      description:
        'Pendiente cónica uniforme cubierta por escoria oscura vesicular con bloques sueltos.',
    },
    {
      id: 'ari-3d-tongue',
      name: 'Lengua Frontal de Colada Basáltica',
      poiCategory: 'Mineral',
      rockTitle: 'Basalto Oscuro en Contacto con Meseta',
      rockType: 'Colada lávica lobulada de gran espesor',
      x: 4,
      z: -48,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Basalto de colada SP Norte-02',
      outcropTintHex: 0x29282b,
      veinTintHex: 0x76828f,
      simulatedReadings: {
        surfaceTempC: 26.8,
        soilMoisturePct: 0.9,
        salinityPpt: 3,
        mineralSignature: 'Piroxeno + plagioclasa cálcica + magnetita (simulado)',
        altitudeSimM: 1965,
      },
      verifiedContext:
        'El límite abrupto entre coladas basálticas oscuras y la meseta clara enseña a los exploradores a cartografiar contactos litológicos como en Taurus-Littrow.',
      description:
        'Escarpado margen de bloques basálticos apilados dominando la planicie clara adyacente.',
    },
    {
      id: 'ari-3d-impact',
      name: 'Borde de Cráter de Impacto (Análogo Barringer)',
      poiCategory: 'Sector geológico',
      rockTitle: 'Arenisca Chocada y Brecha de Impacto',
      rockType: 'Estratos invertidos de caliza Kaibab y arenisca Coconino',
      x: 34,
      z: 36,
      discoverRadiusM: 17,
      interactRadiusM: 6.2,
      sampleName: 'Brecha de impacto Arizona-03',
      outcropTintHex: 0xbda788,
      veinTintHex: 0xf0e4cf,
      simulatedReadings: {
        surfaceTempC: 23.1,
        soilMoisturePct: 0.7,
        salinityPpt: 11,
        mineralSignature: 'Cuarzo chocado + dolomita Kaibab (simulado)',
        altitudeSimM: 1995,
      },
      verifiedContext:
        'El Cráter Barringer en Arizona entrenó a las tripulaciones Apollo para reconocer eyección invertida y brechas de impacto antes de alunizar.',
      description:
        'Anillo elevado de estratos claros fracturados rodeando una depresión simétrica.',
    },
    {
      id: 'ari-3d-tephra',
      name: 'Llanura de Tefra Artemis JETT',
      poiCategory: 'Sedimento',
      rockTitle: 'Manto de Ceniza Fina Análogo al Regolito',
      rockType: 'Polvo y lapilli basáltico fino',
      x: -44,
      z: 44,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Tefra fina JETT-04',
      outcropTintHex: 0x524942,
      veinTintHex: 0x9c8e82,
      simulatedReadings: {
        surfaceTempC: 25.4,
        soilMoisturePct: 1.0,
        salinityPpt: 5,
        mineralSignature: 'Ceniza basáltica fina + fragmentos vítreos (simulado)',
        altitudeSimM: 1915,
      },
      verifiedContext:
        'La NASA ejecuta pruebas nocturnas con iluminación rasante (campañas JETT3 y JETT5) sobre estos mantos oscuros para simular el Polo Sur lunar.',
      description:
        'Llanura oscura finamente granulada con excelente visibilidad de huellas y rodadas.',
    },
    {
      id: 'ari-3d-plateau',
      name: 'Estratos Basales de Meseta del Colorado',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Caliza Kaibab bajo Manto Volcánico',
      rockType: 'Roca carbonatada estratificada del Pérmico',
      x: 56,
      z: -24,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Sustrato meseta Kaibab-05',
      outcropTintHex: 0xb59c7a,
      veinTintHex: 0xebdcc3,
      simulatedReadings: {
        surfaceTempC: 22.8,
        soilMoisturePct: 1.3,
        salinityPpt: 16,
        mineralSignature: 'Carbonatos + cuarzo detrítico basal (simulado)',
        altitudeSimM: 1898,
      },
      verifiedContext:
        'La superposición de vulcanismo joven sobre estratos antiguos permite entrenar secuencias temporales en geología planetaria.',
      description:
        'Lajas claras horizontales expuestas allí donde la colada basáltica no cubrió el valle.',
    },
  ],
  footCorridors: [
    { id: 'ari-corridor-ejecta', x: 48, z: 18, yaw: -0.4, gapWidth: 2.55, wallLength: 8.0 },
  ],
  mission: {
    id: 'arizona_impact_investigation',
    title: 'GEOLOGÍA DE IMPACTO EN ARIZONA',
    subtitle: 'ANÁLOGO LUNAR ARTEMIS JETT · MISIÓN OPCIONAL',
  },
  heightFn: getArizonaTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const spDist = Math.hypot(x + 46, z + 54);
    const ridgeWeight = Math.max(smoothstep(5.5, 19, y), 1 - smoothstep(14, 34, spDist));
    const impDist = Math.hypot(x - 54, z - 48);
    const salarWeight = 1 - smoothstep(16, 36, impDist);
    const tongueMask = (1 - smoothstep(7, 16, Math.abs(z + 54))) * smoothstep(-40, -24, x) * (1 - smoothstep(8, 22, x));
    const quebradaWeight = Math.max(tongueMask, 1 - smoothstep(10, 22, spDist)) * 0.9;
    const duneWeight = (1 - smoothstep(16, 44, Math.hypot(x + 48, z - 46))) * 0.8;
    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 914552,
  obstacleCount: 135,
  textureSeed: 77410,
};

// ============================================================================
// 6. ROCAS COLORADAS — CHUBUT, ARGENTINA
// ============================================================================
const ROCAS_SPAWN = { x: 0, z: 18, yaw: Math.PI };

function steppedMesa(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  height: number,
): number {
  const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
  const raw = 1 - smoothstep(0.55, 1.05, d);
  // Subtle sedimentary terrace steps
  const stepped = raw * 0.72 + Math.round(raw * 4) * 0.07;
  return stepped * height;
}

export function getRocasColoradasTerrainHeight(x: number, z: number): number {
  const spawnFlat = smoothstep(7, 25, Math.hypot(x - ROCAS_SPAWN.x, z - ROCAS_SPAWN.z));

  // Patagonian wind-swept pebble steppe plain rising slightly inland (west)
  const steppe =
    Math.sin(x * 0.02) * Math.cos(z * 0.022) * 1.1 +
    smoothstep(-10, -135, x) * 3.8;

  // Stratified red sedimentary mesas ("Valle Lunar" / Grupo Chubut)
  const mesaNW = steppedMesa(x, z, -52, -46, 34, 26, 15.5);
  const mesaNE = steppedMesa(x, z, 50, -48, 28, 24, 13.5);
  const promontorySW = steppedMesa(x, z, -48, 50, 24, 20, 11.0);

  // Eroded dendritic cañadones & badland cárcavas winding between the mesas
  const canyonX = 12 + Math.sin(z * 0.045) * 14;
  const canyonDist = Math.abs(x - canyonX);
  const canyonMask = (1 - smoothstep(5, 17, canyonDist)) * (1 - smoothstep(42, 85, Math.abs(z)));
  const canadonCut = -3.4 * canyonMask;

  // Fine badland gully fluting on slopes
  const badlandFlute =
    Math.sin(x * 0.19 + z * 0.08) * 0.35 * smoothstep(2.5, 11, mesaNW + mesaNE + promontorySW);

  // Outer Patagonian meseta & coastal cliff rim beyond r = 170 m
  const radial = Math.hypot(x, z);
  const outer = smoothstep(170, 285, radial);
  const ang = Math.atan2(z, x);
  const mesetaRing =
    outer * 38.0 * (1 + 0.34 * Math.sin(ang * 5 - 0.6) + 0.18 * Math.cos(ang * 10));

  return (
    (steppe + badlandFlute) * spawnFlat +
    mesaNW +
    mesaNE +
    promontorySW +
    canadonCut +
    mesetaRing
  );
}

export const ROCASCOLORADAS_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'rocascoloradas',
  implemented3d: true,
  biome: 'patagonian_badlands',
  name: 'Rocas Coloradas',
  shortName: 'Rocas Coloradas',
  locationLabel: 'ANP Rocas Coloradas · Chubut, Patagonia Argentina',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: ROCAS_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno de Investigación 4x4',
    shortLabel: '4x4 PATAGONIA',
    maxForwardSpeedMs: 18.5,
    maxReverseSpeedMs: 7.5,
    driveAccelMs2: 11.2,
    reverseAccelMs2: 6.8,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0xef4444,
  },
  palette: {
    baseSandHex: '#9e6b54', // Arid Patagonian clay-gravel soil
    ridgeHex: '#a33728', // Deep iron-rich red Grupo Chubut claystones
    salarHex: '#d6c3a5', // Pale volcanic tuff / Salamanca bentonite horizon
    quebradaHex: '#633328', // Incised red canyon floor
    duneHex: '#b88565', // Coastal Patagonian silt & sand drift
    skyHorizonHex: 0xcbdcf0,
    skyMidHex: 0x6296c9,
    skyZenithHex: 0x18487a,
    fogHex: 0xc7d7ea,
    fogDensity: 0.004,
    sunHex: 0xfff5e3,
    sunIntensity: 2.35,
    hemiSkyHex: 0xb3d5f5,
    hemiGroundHex: 0x804736,
    rockPaletteHex: [0xa13829, 0x733529, 0xc79e7c, 0x875644],
  },
  landforms: [
    { id: 'roc-mesa-nw', label: 'Mesetas Rojas (Grupo Chubut)', x: -52, z: -46, radiusX: 38, radiusZ: 30, kind: 'ridge' },
    { id: 'roc-valle-lunar', label: 'Cañadones del Valle Lunar', x: 12, z: 0, radiusX: 28, radiusZ: 54, kind: 'quebrada' },
    { id: 'roc-tobas', label: 'Horizonte de Tobas Pálidas', x: 50, z: -48, radiusX: 32, radiusZ: 28, kind: 'salar' },
    { id: 'roc-costa', label: 'Terraza Costera Patagónica', x: 56, z: 54, radiusX: 36, radiusZ: 30, kind: 'duna' },
  ],
  pois: [
    {
      id: 'roc-3d-arcilitas',
      name: 'Estratos Rojos de Arcilita Oxidada',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Arcilitas Rojas y Paleosuelos del Grupo Chubut',
      rockType: 'Roca sedimentaria continental rica en óxidos de hierro',
      x: -26,
      z: -32,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Arcilita oxidada Grupo Chubut-01',
      outcropTintHex: 0xa63829,
      veinTintHex: 0xdfbaa0,
      simulatedReadings: {
        surfaceTempC: 19.4,
        soilMoisturePct: 2.1,
        salinityPpt: 22,
        mineralSignature: 'Esmectita + caolinita + hematita continental (simulado)',
        altitudeSimM: 148,
      },
      verifiedContext:
        'Las arcillas y óxidos férricos de Rocas Coloradas se derivan de cenizas volcánicas alteradas, análogas a las secuencias ricas en filosilicatos de Mawrth Vallis y Gale.',
      description:
        'Pared escalonada de tonalidad carmesí intensa con franjas ocres por erosión diferencial.',
    },
    {
      id: 'roc-3d-badlands',
      name: 'Cañadones y Cárcavas del Valle Lunar',
      poiCategory: 'Sector geológico',
      rockTitle: 'Red de Erosión Fluvio-Eólica en Badlands',
      rockType: 'Limolitas friables disectadas por escorrentía efímera',
      x: 12,
      z: -14,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Limolita de cañadón Valle Lunar-02',
      outcropTintHex: 0x7d3d2f,
      veinTintHex: 0xc99c80,
      simulatedReadings: {
        surfaceTempC: 21.0,
        soilMoisturePct: 1.8,
        salinityPpt: 19,
        mineralSignature: 'Limo cuarzo-feldespático + arcillas expansivas (simulado)',
        altitudeSimM: 88,
      },
      verifiedContext:
        'Los cañadones secos de Chubut modelan valles disectados por flujo antiguo seguidos por intensa deflación eólica patagónica (40–80 km/h).',
      description:
        'Corredor excavado entre paredes arcillosas con crestas esculpidas por lluvia estacional y viento.',
    },
    {
      id: 'roc-3d-tobas',
      name: 'Promontorio de Tobas Volcánicas Pálidas',
      poiCategory: 'Mineral',
      rockTitle: 'Toba Cenicienta y Carbonatos Nodulares',
      rockType: 'Ceniza volcánica continental compactada',
      x: 42,
      z: -34,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Toba silicificada Chubut-03',
      outcropTintHex: 0xd1bfa1,
      veinTintHex: 0xf7efe1,
      simulatedReadings: {
        surfaceTempC: 18.6,
        soilMoisturePct: 1.5,
        salinityPpt: 26,
        mineralSignature: 'Vidrio tobáceo alterado + esmectita + calcita (simulado)',
        altitudeSimM: 126,
      },
      verifiedContext:
        'Los horizontes claros de toba alterada contrastan con las arcilitas rojas, facilitando el mapeo estratigráfico remoto sin cobertura arbórea.',
      description:
        'Afloramiento pálido intercalado en la base de la meseta noreste.',
    },
    {
      id: 'roc-3d-paleocauce',
      name: 'Paleocauce Invertido Patagónico',
      poiCategory: 'Formación rocosa',
      rockTitle: 'Arenisca Fluvial Cementada Resistente',
      rockType: 'Antiguo cauce de río preservado en relieve positivo',
      x: -34,
      z: 38,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Arenisca de paleocauce Río Chico-04',
      outcropTintHex: 0x91563e,
      veinTintHex: 0xdcb48d,
      simulatedReadings: {
        surfaceTempC: 20.2,
        soilMoisturePct: 1.4,
        salinityPpt: 15,
        mineralSignature: 'Cuarzo fluvial + cemento férrico-silíceo (simulado)',
        altitudeSimM: 112,
      },
      verifiedContext:
        'En Rocas Coloradas y en Marte (como en Aeolis Dorsa y Jezero) los antiguos cauces cementados resisten más la erosión que las llanuras vecinas, quedando invertidos.',
      description:
        'Cresta alargada de arenisca gruesa que sobresale sobre arcillas más blandas erosionadas.',
    },
    {
      id: 'roc-3d-terrace',
      name: 'Terraza Costera de Rodados Patagónicos',
      poiCategory: 'Sedimento',
      rockTitle: 'Gravas Redondeadas y Matriz Limosa',
      rockType: 'Rodados patagónicos sobre sedimentos costeros',
      x: 52,
      z: 50,
      discoverRadiusM: 16,
      interactRadiusM: 6.2,
      sampleName: 'Conglomerado rodados Golfo San Jorge-05',
      outcropTintHex: 0x8a6d5c,
      veinTintHex: 0xc9b9ad,
      simulatedReadings: {
        surfaceTempC: 17.8,
        soilMoisturePct: 2.6,
        salinityPpt: 38,
        mineralSignature: 'Clastos volcánicos rodados + sales marinas traza (simulado)',
        altitudeSimM: 34,
      },
      verifiedContext:
        'Las gravas redondeadas cementadas sobre sedimentos finos ponen a prueba la tracción mixta y el muestreo mecánico en terrenos heterogéneos.',
      description:
        'Planicie pedregosa abierta hacia el sector atlántico con clastos bien redondeados.',
    },
  ],
  footCorridors: [
    { id: 'roc-corridor-petrified', x: -36, z: 34, yaw: 0.35, gapWidth: 2.5, wallLength: 8.2 },
  ],
  mission: {
    id: 'rocascoloradas_sediment_investigation',
    title: 'SEDIMENTOLOGÍA EN ROCAS COLORADAS',
    subtitle: 'PATAGONIA ARGENTINA · MISIÓN OPCIONAL',
  },
  heightFn: getRocasColoradasTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const ridgeWeight = smoothstep(3.8, 13.5, y);
    const tobaDist = Math.hypot(x - 50, z + 48);
    const salarWeight = (1 - smoothstep(14, 30, tobaDist)) * 0.72;
    const canyonX = 12 + Math.sin(z * 0.045) * 14;
    const quebradaWeight =
      (1 - smoothstep(5, 17, Math.abs(x - canyonX))) *
      (1 - smoothstep(42, 85, Math.abs(z))) *
      0.85;
    const duneWeight = (1 - smoothstep(16, 40, Math.hypot(x - 56, z - 54))) * 0.65;
    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 309821,
  obstacleCount: 135,
  textureSeed: 44198,
};
