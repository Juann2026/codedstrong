import {
  ARIZONA_3D_CONFIG,
  DEATHVALLEY_3D_CONFIG,
  MCMURDO_3D_CONFIG,
  ROCASCOLORADAS_3D_CONFIG,
  TIMANFAYA_3D_CONFIG,
  WADIRUM_3D_CONFIG,
} from './earthScenarios';

export type EarthPoiCategory =
  | 'Formación rocosa'
  | 'Depósito salino'
  | 'Mineral'
  | 'Sedimento'
  | 'Sector geológico';

export interface EarthPoiDefinition {
  id: string;
  name: string;
  poiCategory: EarthPoiCategory;
  rockTitle: string;
  rockType: string;
  x: number;
  z: number;
  discoverRadiusM: number;
  interactRadiusM: number;
  sampleName: string;
  outcropTintHex: number;
  veinTintHex: number;
  simulatedReadings: {
    surfaceTempC: number;
    soilMoisturePct: number;
    salinityPpt: number;
    mineralSignature: string;
    altitudeSimM: number;
  };
  verifiedContext: string;
  description: string;
}

export interface EarthObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  kind:
    | 'boulder'
    | 'outcrop'
    | 'salt_slab'
    | 'serac'
    | 'basalt_spire'
    | 'pillar'
    | 'poi_rock'
    | 'poi_pole'
    | 'landmark';
}

export interface EarthLandformDef {
  id: string;
  label: string;
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  kind: 'salar' | 'ridge' | 'quebrada' | 'duna' | 'landmark';
}

export interface EarthVehicleProfile {
  name: string;
  shortLabel: string;
  maxForwardSpeedMs: number;
  maxReverseSpeedMs: number;
  driveAccelMs2: number;
  reverseAccelMs2: number;
  brakeDecelMs2: number;
  dismountSpeedLimitMs: number;
  wheelRadiusM: number;
  collisionRadiusM: number;
  accentHex: number;
}

export interface EarthTerrainPalette {
  baseSandHex: string;
  ridgeHex: string;
  salarHex: string;
  quebradaHex: string;
  duneHex: string;
  skyHorizonHex: number;
  skyMidHex: number;
  skyZenithHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  rockPaletteHex: number[];
}

export interface TerrestrialMissionSpec {
  id: string;
  title: string;
  subtitle: string;
}

export type EarthBiomeType =
  | 'hyperarid_salar'
  | 'polar_glacier'
  | 'sandstone_canyon'
  | 'evaporite_basin'
  | 'volcanic_lava'
  | 'volcanic_crater'
  | 'patagonian_badlands';

export interface EarthFootCorridorDef {
  id: string;
  x: number;
  z: number;
  yaw: number;
  gapWidth: number;
  wallLength: number;
}

export interface TerrestrialSiteConfig {
  id: string;
  implemented3d: true;
  biome?: EarthBiomeType;
  name: string;
  shortName: string;
  locationLabel: string;
  gravityMs2: number;
  terrainSizeM: number;
  terrainSegments: number;
  playableRadiusM: number;
  spawn: { x: number; z: number; yaw: number };
  vehicle: EarthVehicleProfile;
  palette: EarthTerrainPalette;
  landforms: EarthLandformDef[];
  pois: EarthPoiDefinition[];
  footCorridors?: EarthFootCorridorDef[];
  mission: TerrestrialMissionSpec;
  heightFn: (x: number, z: number) => number;
  vertexBlendFn: (x: number, z: number, y: number) => {
    salarWeight: number;
    ridgeWeight: number;
    quebradaWeight: number;
    duneWeight: number;
  };
  obstacleSeed: number;
  obstacleCount: number;
  textureSeed: number;
}

export interface TerrestrialSiteBlueprint {
  id: string;
  implemented3d: false;
  name: string;
  locationLabel: string;
  gravityMs2: number;
  vehicleName: string;
  terrainTheme: string;
  plannedPoiCategories: EarthPoiCategory[];
  plannedMissionTitle: string;
  environmentalSummary: string;
}

export type TerrestrialScenarioEntry = TerrestrialSiteConfig | TerrestrialSiteBlueprint;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const ATACAMA_SPAWN = { x: 0, z: 18, yaw: Math.PI };

const ATACAMA_LANDFORMS: EarthLandformDef[] = [
  { id: 'ata-salar-west', label: 'Cuenca Salar', x: -64, z: -42, radiusX: 38, radiusZ: 34, kind: 'salar' },
  { id: 'ata-cordillera-sal', label: 'Cordillera de la Sal', x: 16, z: -78, radiusX: 54, radiusZ: 28, kind: 'ridge' },
  { id: 'ata-quebrada', label: 'Quebrada Seca', x: 58, z: -18, radiusX: 32, radiusZ: 52, kind: 'quebrada' },
  { id: 'ata-duna-mayor', label: 'Sector Duna Mayor', x: -34, z: 68, radiusX: 40, radiusZ: 30, kind: 'duna' },
  { id: 'ata-alma-dish', label: 'Antena ALMA (Análogo)', x: 22, z: -4, radiusX: 5, radiusZ: 5, kind: 'landmark' },
  { id: 'ata-arads-rig', label: 'Sonda NASA ARADS', x: -14, z: 2, radiusX: 4, radiusZ: 4, kind: 'landmark' },
];

/**
 * Deterministic procedural terrain inspired by Atacama Desert (Valle de la Luna,
 * Cordillera de la Sal, Salar basin, quebradas, and Yungay alluvial plains).
 * Note: Procedural simulation calibrated to Atacama relief characteristics (~2 400 m ref.).
 */
export function getAtacamaTerrainHeight(x: number, z: number): number {
  const spawnDist = Math.hypot(x - ATACAMA_SPAWN.x, z - ATACAMA_SPAWN.z);
  const spawnFlat = smoothstep(7, 26, spawnDist);

  // Broad desert plain undulations & alluvial slope rising slightly toward the Andes (+X/-Z)
  const broadRolling =
    Math.sin(x * 0.021) * Math.cos(z * 0.019) * 1.9 +
    Math.cos((x - z) * 0.014) * 1.35 +
    Math.sin(x * 0.055 + 0.8) * Math.sin(z * 0.048 - 0.3) * 0.55;

  // Folded evaporitic ridge (Cordillera de la Sal inspired) in northern quadrant
  const ridgeBandDist = Math.abs(z + 74 - Math.sin(x * 0.032) * 14);
  const cordilleraRidge =
    (1 - smoothstep(8, 36, ridgeBandDist)) *
    (5.8 + 1.8 * Math.sin(x * 0.085) * Math.cos(z * 0.07)) *
    smoothstep(14, 48, Math.abs(x + 12) + 20);

  // Flat evaporitic salar depression in the western sector (-64, -42)
  const salarDist = Math.hypot((x + 64) / 1.12, z + 42);
  const salarMask = 1 - smoothstep(22, 42, salarDist);
  const salarBasin = -2.2 * salarMask;

  // Meandering dry quebrada / canyon running NE-SW around x ~ 55
  const qCenter = 56 + 11 * Math.sin(z * 0.045);
  const qDist = Math.abs(x - qCenter);
  const quebradaMask = (1 - smoothstep(4, 16, qDist)) * (1 - smoothstep(48, 86, Math.abs(z + 10)));
  const quebradaCut = -3.1 * quebradaMask;

  // Smooth eolian dunes in southern corridor (-34, 68)
  const duneDist = Math.hypot((x + 34) / 1.25, z - 68);
  const duneEnv = 1 - smoothstep(18, 48, duneDist);
  const duneCrests =
    duneEnv * (3.2 + 1.45 * Math.sin((x * 0.11 + z * 0.06) * 1.35));

  // Fine desert gravel micro-relief (suppressed inside flat salar)
  const micro =
    (Math.sin(x * 0.24 + z * 0.15) * 0.11 + Math.cos(z * 0.28 - x * 0.11) * 0.08) *
    (1 - salarMask * 0.85);

  // Natural Andean mountain range perimeter beyond r = 172 m (avoids artificial wall box)
  const radial = Math.hypot(x, z);
  const outerRange = smoothstep(168, 285, radial);
  const ang = Math.atan2(z, x);
  const mountainSculpt =
    1 + 0.38 * Math.sin(ang * 6 + radial * 0.025) + 0.22 * Math.cos(ang * 11 - 0.7);
  const andeanHorizon = outerRange * 42.0 * mountainSculpt;

  const interior =
    (broadRolling + micro) * spawnFlat * (1 - salarMask * 0.78) +
    cordilleraRidge +
    salarBasin +
    quebradaCut +
    duneCrests;

  return interior + andeanHorizon;
}

const ATACAMA_POIS: EarthPoiDefinition[] = [
  {
    id: 'ata-3d-evaporites',
    name: 'Crestas de Estratos Evaporíticos',
    poiCategory: 'Formación rocosa',
    rockTitle: 'Estrato Plegado de Yeso y Halita',
    rockType: 'Roca evaporítica sedimentaria laminada',
    x: 8,
    z: -36,
    discoverRadiusM: 16,
    interactRadiusM: 6.2,
    sampleName: 'Núcleo de yeso laminado Valle de la Luna-01',
    outcropTintHex: 0xc29370,
    veinTintHex: 0xf1ebe1,
    simulatedReadings: {
      surfaceTempC: 29.4,
      soilMoisturePct: 0.4,
      salinityPpt: 148,
      mineralSignature: 'CaSO₄·2H₂O (yeso) + NaCl + arcilla detrítica (simulado)',
      altitudeSimM: 2418,
    },
    verifiedContext:
      'En el Valle de la Luna (Cordillera de la Sal, ~2 400 m), el plegamiento tectónico expuso capas de yeso y halita análogas a los depósitos sulfatados estudiados en Marte.',
    description:
      'Afloramiento inclinado con láminas claras de yeso y anhidrita intercaladas con limos rojizos. Ideal para estacionar el vehículo todoterreno, bajar a pie e inspeccionar la estratigrafía.',
  },
  {
    id: 'ata-3d-salar',
    name: 'Salar de Costra Poligonal',
    poiCategory: 'Depósito salino',
    rockTitle: 'Costra Evaporítica Poligonal de Halita',
    rockType: 'Cloruros (NaCl) y sulfatos hidratados',
    x: -60,
    z: -40,
    discoverRadiusM: 18,
    interactRadiusM: 6.5,
    sampleName: 'Costra cristalina de halita Salar-02',
    outcropTintHex: 0xd9d2c5,
    veinTintHex: 0xffffff,
    simulatedReadings: {
      surfaceTempC: 31.8,
      soilMoisturePct: 0.9,
      salinityPpt: 312,
      mineralSignature: 'Halita (NaCl) + anhidrita + salmuera traza (simulado)',
      altitudeSimM: 2376,
    },
    verifiedContext:
      'Las cuencas endorreicas de Atacama concentran sales altamente higroscópicas que permiten ensayar taladros robóticos y espectrómetros Raman de NASA (proyectos ARADS y Zoë).',
    description:
      'Fondo llano de salar cubierto por polígonos rugosos de cloruro sódico endurecido sobre sedimentos finos.',
  },
  {
    id: 'ata-3d-alluvial',
    name: 'Quebrada y Abanico Aluvial',
    poiCategory: 'Sedimento',
    rockTitle: 'Conglomerado Aluvial de Piedemonte',
    rockType: 'Gravas angulares y arenisca ferruginosa',
    x: 56,
    z: -16,
    discoverRadiusM: 16,
    interactRadiusM: 6.2,
    sampleName: 'Sedimento detrítico aluvial Quebrada-03',
    outcropTintHex: 0x9b684b,
    veinTintHex: 0xcba585,
    simulatedReadings: {
      surfaceTempC: 27.6,
      soilMoisturePct: 0.3,
      salinityPpt: 44,
      mineralSignature: 'Silicatos feldespáticos + óxidos Fe (simulado)',
      altitudeSimM: 2394,
    },
    verifiedContext:
      'Las quebradas secas de Atacama preservan huellas de antiguos flujos torrenciales esporádicos durante millones de años, sirviendo de análogo a paleocanales marcianos.',
    description:
      'Barranca seca excavada en sedimentos aluviales mal seleccionados con bloques transportados desde el piedemonte andino.',
  },
  {
    id: 'ata-3d-dunes',
    name: 'Corredor de Duna Mayor',
    poiCategory: 'Sector geológico',
    rockTitle: 'Cresta de Arena Eólica y Basamento Salino',
    rockType: 'Arena silícea fina + fragmentos líticos',
    x: -30,
    z: 62,
    discoverRadiusM: 17,
    interactRadiusM: 6.2,
    sampleName: 'Muestra granulométrica Duna Mayor-04',
    outcropTintHex: 0xb78b63,
    veinTintHex: 0xdec4a4,
    simulatedReadings: {
      surfaceTempC: 33.5,
      soilMoisturePct: 0.2,
      salinityPpt: 28,
      mineralSignature: 'Cuarzo detrítico + plagioclasa + mica (simulado)',
      altitudeSimM: 2432,
    },
    verifiedContext:
      'La transición entre dunas móviles y sustratos salinos cementados permite calibrar algoritmos de control de tracción y deslizamiento en arena sin cobertura vegetal.',
    description:
      'Dunas arenosas extensas con crestas modeladas por vientos diurnos del suroeste y afloramiento basal firme junto al margen.',
  },
  {
    id: 'ata-3d-nitrates',
    name: 'Sector Hiperárido de Nitratos (Yungay)',
    poiCategory: 'Mineral',
    rockTitle: 'Caliche de Nitratos y Sulfatos Oxidados',
    rockType: 'Costra hiperárida rica en nitratos y percloratos',
    x: 46,
    z: 56,
    discoverRadiusM: 16,
    interactRadiusM: 6.2,
    sampleName: 'Caliche hiperárido Yungay-05 (Nitratos/Sulfatos)',
    outcropTintHex: 0xa6694a,
    veinTintHex: 0xe6d4b8,
    simulatedReadings: {
      surfaceTempC: 28.9,
      soilMoisturePct: 0.15,
      salinityPpt: 196,
      mineralSignature: 'Nitratos (NO₃⁻) + sulfatos + percloratos traza (simulado)',
      altitudeSimM: 2410,
    },
    verifiedContext:
      'El núcleo hiperárido de Yungay recibe < 2 mm de lluvia al año y acumula nitratos y percloratos naturales, convirtiéndose en referencia astrobiológica clave de NASA para Marte.',
    description:
      'Suelo pedregoso rojizo altamente oxidado con nódulos blanquecinos cementados en superficie por sales acumuladas sin lavado pluvial.',
  },
];

export const ATACAMA_3D_CONFIG: TerrestrialSiteConfig = {
  id: 'atacama',
  implemented3d: true,
  biome: 'hyperarid_salar',
  name: 'Desierto de Atacama',
  shortName: 'Atacama',
  locationLabel: 'Región de Antofagasta · Valle de la Luna / Yungay, Chile',
  gravityMs2: 9.81,
  terrainSizeM: 640,
  terrainSegments: 180,
  playableRadiusM: 205,
  spawn: ATACAMA_SPAWN,
  vehicle: {
    name: 'Vehículo Todoterreno de Investigación 4x4',
    shortLabel: '4x4 EXPEDICIÓN',
    maxForwardSpeedMs: 18.5,
    maxReverseSpeedMs: 7.5,
    driveAccelMs2: 11.2,
    reverseAccelMs2: 6.8,
    brakeDecelMs2: 34.0,
    dismountSpeedLimitMs: 0.6,
    wheelRadiusM: 0.46,
    collisionRadiusM: 1.85,
    accentHex: 0xf59e0b,
  },
  palette: {
    baseSandHex: '#b98962',
    ridgeHex: '#8d563c',
    salarHex: '#ddd7ca',
    quebradaHex: '#734b38',
    duneHex: '#cda074',
    skyHorizonHex: 0xd8c3a5,
    skyMidHex: 0x709dc7,
    skyZenithHex: 0x1b4575,
    fogHex: 0xd3bda0,
    fogDensity: 0.0044,
    sunHex: 0xfff3dc,
    sunIntensity: 2.35,
    hemiSkyHex: 0x9fc6ea,
    hemiGroundHex: 0x875d42,
    rockPaletteHex: [0x8b5b43, 0x6f4a39, 0xa87657, 0xc4b8a6],
  },
  landforms: ATACAMA_LANDFORMS,
  pois: ATACAMA_POIS,
  footCorridors: [
    { id: 'ata-corridor-cleft', x: 19, z: -29, yaw: 0.4, gapWidth: 2.55, wallLength: 7.5 },
  ],
  mission: {
    id: 'atacama_geological_investigation',
    title: 'INVESTIGACIÓN GEOLÓGICA EN ATACAMA',
    subtitle: 'EXPLORACIÓN LIBRE · MISIÓN OPCIONAL',
  },
  heightFn: getAtacamaTerrainHeight,
  vertexBlendFn: (x, z, y) => {
    const salarDist = Math.hypot((x + 64) / 1.12, z + 42);
    const salarWeight = 1 - smoothstep(20, 42, salarDist);

    const qCenter = 56 + 11 * Math.sin(z * 0.045);
    const qDist = Math.abs(x - qCenter);
    const quebradaWeight =
      (1 - smoothstep(4, 15, qDist)) * (1 - smoothstep(46, 84, Math.abs(z + 10)));

    const duneDist = Math.hypot((x + 34) / 1.25, z - 68);
    const duneWeight = 1 - smoothstep(16, 46, duneDist);

    const ridgeWeight = smoothstep(3.5, 22, y);

    return { salarWeight, ridgeWeight, quebradaWeight, duneWeight };
  },
  obstacleSeed: 409211,
  obstacleCount: 135,
  textureSeed: 91732,
};

/**
 * Unified reusable registry of all 7 terrestrial analog sites — all 7 playable in 3D (Etapas 3 & 4).
 */
export const TERRESTRIAL_SCENARIO_REGISTRY: Record<string, TerrestrialScenarioEntry> = {
  atacama: ATACAMA_3D_CONFIG,
  mcmurdo: MCMURDO_3D_CONFIG,
  wadirum: WADIRUM_3D_CONFIG,
  deathvalley: DEATHVALLEY_3D_CONFIG,
  timanfaya: TIMANFAYA_3D_CONFIG,
  arizona: ARIZONA_3D_CONFIG,
  rocascoloradas: ROCASCOLORADAS_3D_CONFIG,
};

export function isTerrestrial3DPlayable(siteId: string): boolean {
  const entry = TERRESTRIAL_SCENARIO_REGISTRY[siteId];
  return Boolean(entry && entry.implemented3d);
}

export function getTerrestrial3DConfig(siteId: string): TerrestrialSiteConfig | null {
  const entry = TERRESTRIAL_SCENARIO_REGISTRY[siteId];
  return entry && entry.implemented3d ? entry : null;
}
