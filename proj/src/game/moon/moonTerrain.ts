import * as THREE from 'three';
import { getSiteLandmarks } from '../shared/realLandmarks';

export interface MoonPoiDefinition {
  id: string;
  name: string;
  category:
    | 'Formación volcánica'
    | 'Regolito lunar'
    | 'Cráter de impacto'
    | 'Depósito de bloques'
    | 'Investigación geológica';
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
    radiationMsvDay: number;
    mineralSignature: string;
    regolithDensityGcm3: number;
  };
  verifiedContext: string;
  description: string;
}

export interface MoonObstacle {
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
    | 'mare_basalt'
    | 'highland_anorthosite'
    | 'ejecta_block'
    | 'highland_outcrop'
    | 'poi_rock'
    | 'poi_pole'
    | 'landmark';
}

export interface MoonCraterDef {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  depth: number;
  rimHeight: number;
}

export interface MoonFootCorridorDef {
  id: string;
  x: number;
  z: number;
  yaw: number;
  gapWidth: number;
  wallLength: number;
}

export const MOON_WORLD_PLAYABLE_RADIUS = 152;
export const MOON_TERRAIN_SIZE = 520;
export const MOON_TERRAIN_SEGMENTS = 176;
export const MOON_LRV_SPAWN = { x: 0, z: 10, yaw: Math.PI }; // Facing north (-Z) into Taurus-Littrow valley

export const MOON_CRATERS: MoonCraterDef[] = [
  { id: 'camelot-sim', label: 'Cráter Camelot (Sim.)', x: -34, z: -38, radius: 18, depth: 2.7, rimHeight: 1.05 },
  { id: 'shorty-sim', label: 'Cráter Shorty (Sim.)', x: 54, z: -36, radius: 13.5, depth: 2.2, rimHeight: 0.85 },
  { id: 'horatio-sim', label: 'Cráter Horatio (Sim.)', x: -56, z: 46, radius: 16, depth: 2.4, rimHeight: 0.9 },
  { id: 'lara-sim', label: 'Cráter Lara (Sim.)', x: 42, z: 54, radius: 12.5, depth: 1.85, rimHeight: 0.72 },
  { id: 'emory-sim', label: 'Cráter Emory (Sim.)', x: 14, z: -78, radius: 15, depth: 2.1, rimHeight: 0.82 },
];

export const MOON_FOOT_CORRIDORS: MoonFootCorridorDef[] = [
  { id: 'moon-corridor-shorty', x: 46, z: -30, yaw: 0.35, gapWidth: 2.45, wallLength: 7.4 },
  { id: 'moon-corridor-massif', x: -52, z: -64, yaw: -0.45, gapWidth: 2.45, wallLength: 7.2 },
];

export const MOON_POIS: MoonPoiDefinition[] = [
  {
    id: 'moon-poi-camelot-boulders',
    name: 'Depósito de Bloques · Cráter Camelot (Sim.)',
    category: 'Depósito de bloques',
    rockTitle: 'Basalto Vesicular de Mare Ilmenítico',
    rockType: 'Basalto lunar rico en hierro y titanio (TiO₂)',
    x: -18,
    z: -34,
    discoverRadiusM: 15,
    interactRadiusM: 5.8,
    sampleName: 'Basalto vesicular Camelot-01 (Ilmenita/Piroxeno)',
    outcropTintHex: 0x4b4f57,
    veinTintHex: 0x8d95a3,
    simulatedReadings: {
      surfaceTempC: 48.2,
      radiationMsvDay: 1.32,
      mineralSignature: 'Piroxeno + plagioclasa cálcica + ilmenita (simulado)',
      regolithDensityGcm3: 1.78,
    },
    verifiedContext:
      'En la Estación 5 de Apollo 17 (Cráter Camelot, ~650 m de diámetro), Gene Cernan y Harrison Schmitt recolectaron basaltos excavados del subsuelo de Taurus-Littrow (~3 700 Ma).',
    description:
      'Campo de bloques basálticos oscuros fracturados en el flanco oriental del cráter. Ideal para estacionar el LRV, descender en EVA y examinar vesículas volcánicas.',
  },
  {
    id: 'moon-poi-shorty-orange',
    name: 'Formación Volcánica · Suelo Naranja (Shorty Sim.)',
    category: 'Formación volcánica',
    rockTitle: 'Vidrio Piroclástico Lunar Rico en Titanio',
    rockType: 'Esférulas vítreas volcánicas sin meteorización hídrica',
    x: 56,
    z: -34,
    discoverRadiusM: 15,
    interactRadiusM: 5.8,
    sampleName: 'Depósito piroclástico naranja Shorty-02',
    outcropTintHex: 0x9c5530,
    veinTintHex: 0xd98045,
    simulatedReadings: {
      surfaceTempC: 54.6,
      radiationMsvDay: 1.38,
      mineralSignature: 'Vidrio basáltico Ti-rico + olivino + trazas Zn/S (simulado)',
      regolithDensityGcm3: 1.62,
    },
    verifiedContext:
      'En 1972 en el Cráter Shorty, el geólogo Harrison Schmitt descubrió suelo naranja compuesto por microesferas de vidrio volcánico expulsadas por erupciones piroclásticas hace ~3 640 Ma.',
    description:
      'Depósito singular de tono cobrizo-naranja expuesto en el borde interno de un cráter joven. Excelente punto para comparar vulcanismo lunar con Timanfaya y Arizona.',
  },
  {
    id: 'moon-poi-regolith-station',
    name: 'Llanura de Regolito · Sector Mare Serenitatis',
    category: 'Regolito lunar',
    rockTitle: 'Regolito Maduro con Aglutinados Vítreos',
    rockType: 'Polvo anortosítico-basáltico pulverizado por micrometeoritos',
    x: 4,
    z: -24,
    discoverRadiusM: 15,
    interactRadiusM: 5.8,
    sampleName: 'Núcleo de regolito maduro Taurus-03',
    outcropTintHex: 0x676b73,
    veinTintHex: 0xb0b6c0,
    simulatedReadings: {
      surfaceTempC: 42.1,
      radiationMsvDay: 1.29,
      mineralSignature: 'Aglutinados + plagioclasa + vidrio de impacto (simulado)',
      regolithDensityGcm3: 1.54,
    },
    verifiedContext:
      'Sin atmósfera ni agua líquida, millones de años de impactos de micrometeoritos trituran la roca lunar generando regolito electrostático abrasivo de gran importancia para misiones Artemis.',
    description:
      'Sector despejado de regolito gris fino con huellas simuladas y pendientes suaves para probar la respuesta del LRV y los saltos controlados a 1.622 m/s².',
  },
  {
    id: 'moon-poi-impact-rim',
    name: 'Cráter de Impacto Horatio y Rayos de Eyecta',
    category: 'Cráter de impacto',
    rockTitle: 'Brecha Fundida de Impacto',
    rockType: 'Fragmentos angulosos soldados por choque de impacto',
    x: -44,
    z: 36,
    discoverRadiusM: 16,
    interactRadiusM: 5.8,
    sampleName: 'Brecha vítrea de impacto Horatio-04',
    outcropTintHex: 0x737985,
    veinTintHex: 0xd0d5df,
    simulatedReadings: {
      surfaceTempC: 39.4,
      radiationMsvDay: 1.35,
      mineralSignature: 'Plagioclasa chocada + vidrio fundido de impacto (simulado)',
      regolithDensityGcm3: 1.84,
    },
    verifiedContext:
      'Los impactos excavadores mezclan material del manto basáltico con brechas más claras, produciendo rayos de alto albedo visibles desde la órbita lunar (LROC).',
    description:
      'Labio elevado con bloques eyectados de alto contraste lumínico y sombras marcadas por el Sol bajo sin dispersión atmosférica.',
  },
  {
    id: 'moon-poi-massif-talus',
    name: 'Macizo Sur · Investigación Geológica de Tierras Altas',
    category: 'Investigación geológica',
    rockTitle: 'Anortosita Ferroana y Brecha Norítica',
    rockType: 'Corteza lunar primitiva de tierras altas (> 4 200 Ma)',
    x: -54,
    z: -72,
    discoverRadiusM: 16,
    interactRadiusM: 6.0,
    sampleName: 'Anortosita de tierras altas Macizo Sur-05',
    outcropTintHex: 0x9ca3af,
    veinTintHex: 0xf1f5f9,
    simulatedReadings: {
      surfaceTempC: 35.8,
      radiationMsvDay: 1.41,
      mineralSignature: 'Plagioclasa anortítica (~85%) + ortopiroxeno (simulado)',
      regolithDensityGcm3: 1.91,
    },
    verifiedContext:
      'Los macizos que flanquean Taurus-Littrow superan los 2 000 m reales y conservan rocas anortosíticas claras formadas durante el enfriamiento del océano de magma lunar.',
    description:
      'Base del macizo occidental claro en contacto con las coladas oscuras del valle. Zonas inclinadas para evaluar tracción del LRV y exploración a pie.',
  },
  {
    id: 'moon-poi-lee-lincoln',
    name: 'Escarpe Tectónico Lee-Lincoln (Sim.)',
    category: 'Investigación geológica',
    rockTitle: 'Falla Compresiva Lobulada en Regolito',
    rockType: 'Escarpe de contracción cortical lunar',
    x: 68,
    z: 38,
    discoverRadiusM: 16,
    interactRadiusM: 5.8,
    sampleName: 'Registro estratigráfico de escarpe Lee-06',
    outcropTintHex: 0x5c626d,
    veinTintHex: 0xc2c8d2,
    simulatedReadings: {
      surfaceTempC: 46.5,
      radiationMsvDay: 1.33,
      mineralSignature: 'Basalto cizallado + regolito compactado (simulado)',
      regolithDensityGcm3: 1.72,
    },
    verifiedContext:
      'LROC confirmó que escarpes lobulados como Lee-Lincoln en Taurus-Littrow se formaron por contracción global de la Luna al enfriarse su interior.',
    description:
      'Escalón topográfico continuo que cruza el cuadrante oriental del valle, permitiendo comprobar la suspensión y estabilidad del LRV al cruzar desniveles.',
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic procedural terrain inspired by Taurus-Littrow Valley (Apollo 17).
 * Valley mare basin flanked by North/South Massifs, Sculpted Hills, Lee-Lincoln scarp,
 * and nested impact craters with depressed bowls and ejecta rims.
 */
export function getMoonTerrainHeight(x: number, z: number): number {
  const spawnDist = Math.hypot(x - MOON_LRV_SPAWN.x, z - MOON_LRV_SPAWN.z);
  const spawnFlat = smoothstep(5, 22, spawnDist);

  // Broad lunar mare undulation (softer than Earth wind erosion, ancient hummocky surface)
  const mareHummocks =
    Math.sin(x * 0.024) * Math.cos(z * 0.022) * 1.45 +
    Math.cos((x - z) * 0.017) * 1.05 +
    Math.sin(x * 0.064 + 0.7) * Math.sin(z * 0.058 - 0.4) * 0.48;

  // North Massif rise (z < -76, especially NW/NE flanks)
  const northMassif =
    smoothstep(-74, -138, z) *
    (11.5 + 3.2 * Math.sin(x * 0.042 + 0.8)) *
    (0.65 + 0.35 * smoothstep(20, 95, Math.abs(x)));

  // South Massif highlands shoulder (NW/SW corner near (-68, -74) & (-84, 70))
  const southMassifCluster =
    (1 - smoothstep(26, 78, Math.hypot(x + 76, z + 76))) * 9.5;

  // Lee-Lincoln compressive scarp step running N-S on east side (~x = 58..78)
  const scarpLine = 62 + 8 * Math.sin(z * 0.032);
  const leeLincolnStep = smoothstep(scarpLine - 9, scarpLine + 10, x) * 3.1;

  // Fine regolith micro-undulations
  const microRegolith =
    Math.sin(x * 0.25 + z * 0.16) * 0.09 + Math.cos(z * 0.29 - x * 0.14) * 0.07;

  // Impact craters with depressed parabolic bowls & raised ejecta rims
  let craterDelta = 0;
  for (let i = 0; i < MOON_CRATERS.length; i++) {
    const c = MOON_CRATERS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radius * 1.65) {
      const rNorm = d / c.radius;
      if (rNorm < 1) {
        const bowl = -(1 - rNorm * rNorm) * c.depth;
        const rimBlend = smoothstep(0.7, 1.0, rNorm) * c.rimHeight;
        craterDelta += bowl + rimBlend;
      } else {
        const outer = (1 - smoothstep(1.0, 1.62, rNorm)) * c.rimHeight;
        craterDelta += outer;
      }
    }
  }

  // Towering Taurus-Littrow valley massifs & horizon peaks beyond playable r = 122 m
  const radial = Math.hypot(x, z);
  const rimStart = smoothstep(118, 220, radial);
  const ang = Math.atan2(z, x);
  const massifSculpt =
    1 +
    0.42 * Math.sin(ang * 5 + radial * 0.022) +
    0.24 * Math.cos(ang * 9 - 0.6);
  const massifHorizon = rimStart * 38.0 * massifSculpt;

  const interior =
    (mareHummocks + microRegolith) * spawnFlat +
    northMassif +
    southMassifCluster +
    leeLincolnStep +
    craterDelta * spawnFlat;

  return interior + massifHorizon;
}

const _moonNTmp = new THREE.Vector3();

export function getMoonTerrainNormal(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.6;
  const hL = getMoonTerrainHeight(x - eps, z);
  const hR = getMoonTerrainHeight(x + eps, z);
  const hD = getMoonTerrainHeight(x, z - eps);
  const hU = getMoonTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getMoonSlopeDeg(x: number, z: number): number {
  const n = getMoonTerrainNormal(x, z, _moonNTmp);
  const clampedY = Math.max(-1, Math.min(1, n.y));
  return THREE.MathUtils.radToDeg(Math.acos(clampedY));
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Deterministic lunar boulders, ejecta blocks, and narrow footCorridor rock walls
 * (blocking the 4-wheeled LRV while leaving clean ~2.45 m clearance for the EVA astronaut).
 */
export function buildMoonObstacles(): MoonObstacle[] {
  const rand = seededRand(197212); // Apollo 17 Dec 1972 seed
  const obstacles: MoonObstacle[] = [];

  for (let i = 0; i < 115; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 16 + rand() * 130;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (Math.hypot(x - MOON_LRV_SPAWN.x, z - MOON_LRV_SPAWN.z) < 13) continue;

    let nearReserved = false;
    for (const poi of MOON_POIS) {
      if (Math.hypot(x - poi.x, z - poi.z) < 6.0) {
        nearReserved = true;
        break;
      }
    }
    for (const cor of MOON_FOOT_CORRIDORS) {
      if (Math.hypot(x - cor.x, z - cor.z) < 7.5) {
        nearReserved = true;
        break;
      }
    }
    if (getSiteLandmarks('moon').some((lm) => Math.hypot(x - lm.x, z - lm.z) < 7.0)) {
      nearReserved = true;
    }
    if (nearReserved) continue;

    const kindPick = i % 6;
    const kind: MoonObstacle['kind'] =
      kindPick === 0
        ? 'highland_anorthosite'
        : kindPick === 2
          ? 'ejecta_block'
          : 'mare_basalt';

    const baseRadius = kind === 'ejecta_block' ? 1.45 + rand() * 1.4 : 0.75 + rand() * 1.0;
    const height = baseRadius * (kind === 'ejecta_block' ? 0.95 + rand() * 0.6 : 0.65 + rand() * 0.55);

    obstacles.push({
      id: `moon-rock-${i}`,
      x,
      z,
      radius: baseRadius * 0.86,
      height,
      scaleX: baseRadius * (0.9 + rand() * 0.35),
      scaleY: height,
      scaleZ: baseRadius * (0.85 + rand() * 0.4),
      rotY: rand() * Math.PI * 2,
      kind,
    });
  }

  // Build narrow boulder-flanked foot corridors (blocks LRV width, admits EVA astronaut)
  MOON_FOOT_CORRIDORS.forEach((cor) => {
    const fwdX = Math.sin(cor.yaw);
    const fwdZ = Math.cos(cor.yaw);
    const rightX = Math.cos(cor.yaw);
    const rightZ = -Math.sin(cor.yaw);

    const wallOffset = cor.gapWidth * 0.5 + 0.9;
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const along = (s - (steps - 1) / 2) * (cor.wallLength / steps);
      for (const side of [-1, 1]) {
        const bx = cor.x + fwdX * along + rightX * wallOffset * side;
        const bz = cor.z + fwdZ * along + rightZ * wallOffset * side;
        obstacles.push({
          id: `${cor.id}-wall-${side > 0 ? 'r' : 'l'}-${s}`,
          x: bx,
          z: bz,
          radius: 0.92,
          height: 1.7,
          scaleX: 1.05,
          scaleY: 1.55 + (s % 2) * 0.25,
          scaleZ: 1.05,
          rotY: cor.yaw + s * 0.6,
          kind: 'ejecta_block',
        });
      }
    }
  });

  // Highland massif anorthosite outcrops synced 1:1 with 3D instances
  let oCount = 0;
  for (let i = 0; i < 55 && oCount < 24; i++) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const dist = 58 + ((i * 25.3) % 72);
    const ox = Math.cos(ang) * dist;
    const oz = Math.sin(ang) * dist;
    if (MOON_POIS.some((p) => Math.hypot(ox - p.x, oz - p.z) < 9.0)) continue;
    if (MOON_FOOT_CORRIDORS.some((c) => Math.hypot(ox - c.x, oz - c.z) < 8.5)) continue;
    const s = 0.8 + (i % 4) * 0.32;
    obstacles.push({
      id: `moon-outcrop-${i}`,
      x: ox,
      z: oz,
      radius: s * 1.45,
      height: s * 1.25,
      scaleX: s * 1.4,
      scaleY: s * 0.65,
      scaleZ: s,
      rotY: ang,
      kind: 'highland_outcrop',
    });
    oCount++;
  }

  // POI specimen rocks and telemetry poles
  MOON_POIS.forEach((poi) => {
    obstacles.push({
      id: `${poi.id}-rock-col`,
      x: poi.x,
      z: poi.z,
      radius: 1.02,
      height: 0.95,
      scaleX: 1.3,
      scaleY: 0.72,
      scaleZ: 1.08,
      rotY: 0,
      kind: 'poi_rock',
    });
    obstacles.push({
      id: `${poi.id}-pole-col`,
      x: poi.x - 1.35,
      z: poi.z - 0.6,
      radius: 0.32,
      height: 2.0,
      scaleX: 0.32,
      scaleY: 2.0,
      scaleZ: 0.32,
      rotY: 0,
      kind: 'poi_pole',
    });
  });

  getSiteLandmarks('moon').forEach((lm) => {
    lm.colliders.forEach((col) => {
      obstacles.push({
        id: col.id,
        x: col.x,
        z: col.z,
        radius: col.radius,
        height: col.height,
        scaleX: col.radius,
        scaleY: col.height,
        scaleZ: col.radius,
        rotY: 0,
        kind: 'landmark',
      });
    });
  });

  return obstacles;
}

export const MOON_OBSTACLES: MoonObstacle[] = buildMoonObstacles();

/**
 * Generates procedural lunar regolith albedo (sRGB) + fine impact-pitted bump texture.
 * Zero external image dependencies.
 */
export function createMoonGroundTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Neutral grey lunar regolith base
  cCtx.fillStyle = '#757980';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(72017);

  // Subtle dusty mare regolith blotches
  for (let i = 0; i < 3600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 0.8 + rand() * 3.8;
    const pick = rand();
    if (pick < 0.35) {
      cCtx.fillStyle = 'rgba(64, 68, 74, 0.28)';
    } else if (pick < 0.72) {
      cCtx.fillStyle = 'rgba(138, 143, 152, 0.22)';
    } else {
      cCtx.fillStyle = 'rgba(176, 182, 192, 0.16)';
    }
    cCtx.beginPath();
    cCtx.arc(px, py, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.round(85 + rand() * 145);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.34)`;
    bCtx.beginPath();
    bCtx.arc(px, py, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Micro-impact dimples across regolith for unmistakable lunar close-up texture
  for (let i = 0; i < 160; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const cr = 3 + rand() * 11;
    const rimGrad = cCtx.createRadialGradient(cx, cy, cr * 0.2, cx, cy, cr);
    rimGrad.addColorStop(0, 'rgba(48, 51, 56, 0.32)');
    rimGrad.addColorStop(0.76, 'rgba(92, 96, 104, 0.14)');
    rimGrad.addColorStop(0.92, 'rgba(182, 188, 198, 0.22)');
    rimGrad.addColorStop(1, 'rgba(182, 188, 198, 0)');
    cCtx.fillStyle = rimGrad;
    cCtx.beginPath();
    cCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    cCtx.fill();

    const bumpGrad = bCtx.createRadialGradient(cx, cy, cr * 0.15, cx, cy, cr);
    bumpGrad.addColorStop(0, 'rgba(40,40,40,0.48)');
    bumpGrad.addColorStop(0.85, 'rgba(195,195,195,0.34)');
    bumpGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bumpGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(30, 30);
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(30, 30);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/**
 * Builds Taurus-Littrow procedural terrain mesh with dark basaltic mare floor,
 * brighter highland anorthosite massifs, ejecta rays, and pyroclastic orange soil accent at Shorty crater.
 */
export function buildMoonTerrainMesh(
  groundMap: THREE.CanvasTexture,
  bumpMap: THREE.CanvasTexture,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(
    MOON_TERRAIN_SIZE,
    MOON_TERRAIN_SIZE,
    MOON_TERRAIN_SEGMENTS,
    MOON_TERRAIN_SEGMENTS,
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cMareBasalt = new THREE.Color('#5a5e66');
  const cRegolith = new THREE.Color('#7f858f');
  const cAnorthosite = new THREE.Color('#adb3bd');
  const cShortyOrange = new THREE.Color('#a45a33');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getMoonTerrainHeight(x, z);
    pos.setY(i, y);

    const highlandWeight = smoothstep(5, 24, y);
    const basinWeight = Math.max(0, Math.min(1, (-y + 1.2) * 0.32));
    const shortyDist = Math.hypot(x - 56, z + 34);
    const orangeWeight = 1 - smoothstep(4, 15, shortyDist);

    tmp.copy(cRegolith);
    tmp.lerp(cMareBasalt, basinWeight * 0.65);
    tmp.lerp(cAnorthosite, highlandWeight * 0.72);
    tmp.lerp(cShortyOrange, orangeWeight * 0.58);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    map: groundMap,
    bumpMap,
    bumpScale: 0.19,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.14,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'moon_terrain_surface';
  return mesh;
}
