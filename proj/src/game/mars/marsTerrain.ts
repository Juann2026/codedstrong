import * as THREE from 'three';
import { getSiteLandmarks } from '../shared/realLandmarks';

export interface MarsPoiDefinition {
  id: string;
  name: string;
  rockTitle: string;
  rockType: string;
  x: number;
  z: number;
  discoverRadiusM: number;
  interactRadiusM: number;
  sampleName: string;
  simulatedReadings: {
    surfaceTempC: number;
    radiationMsvDay: number;
    mineralSignature: string;
    dustOpacityTau: number;
  };
  verifiedContext: string;
  description: string;
}

export interface MarsObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  kind: 'boulder' | 'outcrop' | 'ridge_rock' | 'delta_shelf' | 'poi_rock' | 'poi_pole' | 'landmark';
}

export interface MarsCraterDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  depth: number;
  rimHeight: number;
}

export const MARS_WORLD_PLAYABLE_RADIUS = 136;
export const MARS_TERRAIN_SIZE = 440;
export const MARS_TERRAIN_SEGMENTS = 160;
export const MARS_ROVER_SPAWN = { x: 0, z: 6, yaw: Math.PI }; // Facing north (-Z) toward delta/POIs

export const MARS_CRATERS: MarsCraterDef[] = [
  { id: 'belva-sim', x: -38, z: -42, radius: 19, depth: 2.8, rimHeight: 1.05 },
  { id: 'kodiak-rim', x: 46, z: -28, radius: 14, depth: 2.1, rimHeight: 0.8 },
  { id: 'south-basin', x: -24, z: 48, radius: 16, depth: 2.2, rimHeight: 0.75 },
  { id: 'east-pit', x: 58, z: 38, radius: 12, depth: 1.6, rimHeight: 0.65 },
];

export const MARS_POIS: MarsPoiDefinition[] = [
  {
    id: 'poi-delta-outcrop',
    name: 'Afloramiento Estratificado del Delta',
    rockTitle: 'Bloque Sedimentario "Kodiak-Sim"',
    rockType: 'Arenisca arcillosa con láminas de carbonato',
    x: 4,
    z: -34,
    discoverRadiusM: 14,
    interactRadiusM: 5.5,
    sampleName: 'Núcleo sedimentario Jezero-01 (Carbonato/Arcilla)',
    simulatedReadings: {
      surfaceTempC: -34,
      radiationMsvDay: 0.68,
      mineralSignature: 'Esmectita Fe/Mg + carbonatos hidratados (simulado)',
      dustOpacityTau: 0.52,
    },
    verifiedContext:
      'En el Cráter Jezero real (18.38° N, 77.58° E), Perseverance documentó estratos deltaicos depositados por un antiguo río hace ~3 500 millones de años.',
    description:
      'Escarpe estratificado de bajo buzamiento en el frente del paleodelta. Zona óptima para estacionar el rover, descender como astronauta e inspeccionar las láminas sedimentarias.',
  },
  {
    id: 'poi-belva-crater',
    name: 'Borde del Cráter Belva (Simulado)',
    rockTitle: 'Brecha de Impacto Basáltica',
    rockType: 'Basalto olivínico fracturado con eyecta',
    x: -23,
    z: -30,
    discoverRadiusM: 14,
    interactRadiusM: 5.5,
    sampleName: 'Fragmento de brecha de impacto Belva-02',
    simulatedReadings: {
      surfaceTempC: -41,
      radiationMsvDay: 0.71,
      mineralSignature: 'Plagioclasa + piroxeno + olivino (simulado)',
      dustOpacityTau: 0.56,
    },
    verifiedContext:
      'Los bordes de cráteres en Marte exponen rocas excavadas del subsuelo profundo por energía de impacto, permitiendo estudiar capas sin perforación profunda.',
    description:
      'Pendiente ascendente hacia el labio oriental del cráter. Ideal para comprobar la respuesta del rover en rampas marcianas y examinar eyecta rocosa.',
  },
  {
    id: 'poi-hematite-ridge',
    name: 'Cresta de Concreciones de Hematita',
    rockTitle: 'Nódulos Férricos en Matriz Sulfatada',
    rockType: 'Basalto oxidado y sulfatos evaporíticos',
    x: 34,
    z: -16,
    discoverRadiusM: 14,
    interactRadiusM: 5.5,
    sampleName: 'Muestra férrica rica en hematita oxidada-03',
    simulatedReadings: {
      surfaceTempC: -29,
      radiationMsvDay: 0.66,
      mineralSignature: 'Óxidos de Fe³⁺ (hematita) + CaSO₄ (simulado)',
      dustOpacityTau: 0.49,
    },
    verifiedContext:
      'Múltiples misiones de la NASA (Opportunity, Curiosity) hallaron concreciones de hematita y vetas de sulfato asociadas a antigua circulación de fluidos.',
    description:
      'Promontorio rojizo elevado con bloques angulosos y costras claras ricas en sulfatos simulados sobre sustrato basáltico.',
  },
  {
    id: 'poi-basalt-dunes',
    name: 'Corredor de Óndulas Basálticas',
    rockTitle: 'Afloramiento de Arena Consolidada y Escoria',
    rockType: 'Regolito oscuro basáltico eólico',
    x: -14,
    z: 36,
    discoverRadiusM: 14,
    interactRadiusM: 5.5,
    sampleName: 'Regolito basáltico eólico Jezero-04',
    simulatedReadings: {
      surfaceTempC: -46,
      radiationMsvDay: 0.7,
      mineralSignature: 'Basalto máfico + perclorato trazas (simulado)',
      dustOpacityTau: 0.61,
    },
    verifiedContext:
      'Las óndulas y dunas oscuras observadas por HiRISE y los rovers requieren control de tracción cuidadoso debido al deslizamiento de arena fina.',
    description:
      'Depresión con arena basáltica oscura modelada por vientos marcianos tenues y afloramiento de roca vesicular junto al sendero.',
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic procedural Mars terrain height in meters at world (x, z).
 * Represents a simulated Jezero-inspired crater basin surrounded by mesas & mountain ridges.
 */
export function getMarsTerrainHeight(x: number, z: number): number {
  // Smooth landing pad zone around spawn (0, 6) so initial spawn sits level
  const spawnDist = Math.hypot(x - MARS_ROVER_SPAWN.x, z - MARS_ROVER_SPAWN.z);
  const spawnFlat = smoothstep(5, 22, spawnDist);

  // Broad undulating plains + delta terrace rise to the north (-Z)
  const rolling =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 1.45 +
    Math.sin(x * 0.075 + 1.1) * Math.sin(z * 0.068 - 0.5) * 0.55 +
    Math.cos((x + z) * 0.019) * 1.15;

  // Delta shelf plateau in northern quadrant (z < -28)
  const deltaTerrace = smoothstep(-24, -68, z) * 3.8 * (0.75 + 0.25 * Math.cos(x * 0.04));

  // Subtle dry paleochannel meandering around x = 8..18
  const channelCenter = 12 * Math.sin(z * 0.035) - 4;
  const channelDist = Math.abs(x - channelCenter);
  const channelCarve = (1 - smoothstep(2, 13, channelDist)) * -0.95 * smoothstep(-8, -45, z);

  // Fine surface micro-undulations (gentle enough for smooth wheel contact)
  const ripple = Math.sin(x * 0.26 + z * 0.14) * 0.12 + Math.cos(z * 0.31 - x * 0.12) * 0.09;

  // Craters with depressed bowl & raised ejecta rim
  let craterDelta = 0;
  for (let i = 0; i < MARS_CRATERS.length; i++) {
    const c = MARS_CRATERS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radius * 1.6) {
      const rNorm = d / c.radius;
      if (rNorm < 1) {
        // Parabolic bowl
        const bowl = -(1 - rNorm * rNorm) * c.depth;
        const rimBlend = smoothstep(0.72, 1.0, rNorm) * c.rimHeight;
        craterDelta += bowl + rimBlend;
      } else {
        // Outer ejecta apron tapering down to 0
        const outer = (1 - smoothstep(1.0, 1.58, rNorm)) * c.rimHeight;
        craterDelta += outer;
      }
    }
  }

  // Surrounding Jezero-style crater rim / mountain ring beyond r = 105 m (natural horizon barrier)
  const radial = Math.hypot(x, z);
  const rimStart = smoothstep(102, 185, radial);
  const ridgeDetail =
    1 +
    0.32 * Math.sin(Math.atan2(z, x) * 7 + radial * 0.03) +
    0.18 * Math.cos(Math.atan2(z, x) * 13);
  const mountainRim = rimStart * 28.0 * ridgeDetail;

  const baseHeight = (rolling + ripple) * spawnFlat + deltaTerrace + channelCarve + craterDelta * spawnFlat;
  return baseHeight + mountainRim;
}

const _nTmp = new THREE.Vector3();

export function getMarsTerrainNormal(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.6;
  const hL = getMarsTerrainHeight(x - eps, z);
  const hR = getMarsTerrainHeight(x + eps, z);
  const hD = getMarsTerrainHeight(x, z - eps);
  const hU = getMarsTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getMarsSlopeDeg(x: number, z: number): number {
  const n = getMarsTerrainNormal(x, z, _nTmp);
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
 * Deterministic collidable rocks + outcrops distributed naturally across the playable basin,
 * keeping spawn and POI interaction cores clear.
 */
export function buildMarsObstacles(): MarsObstacle[] {
  const rand = seededRand(202604);
  const obstacles: MarsObstacle[] = [];

  for (let i = 0; i < 95; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 16 + rand() * 116;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    // Keep landing pad clear
    if (Math.hypot(x - MARS_ROVER_SPAWN.x, z - MARS_ROVER_SPAWN.z) < 12) continue;

    // Keep immediate 4.5 m ring around POIs & Mars landmarks clear for parking/walking
    let nearPoi = false;
    for (const poi of MARS_POIS) {
      if (Math.hypot(x - poi.x, z - poi.z) < 5.2) {
        nearPoi = true;
        break;
      }
    }
    if (nearPoi) continue;
    if (getSiteLandmarks('mars').some((lm) => Math.hypot(x - lm.x, z - lm.z) < 6.5)) continue;

    const isOutcrop = i % 5 === 0;
    const baseRadius = isOutcrop ? 1.55 + rand() * 1.45 : 0.75 + rand() * 1.05;
    const height = baseRadius * (isOutcrop ? 0.95 + rand() * 0.65 : 0.65 + rand() * 0.55);

    obstacles.push({
      id: `mars-rock-${i}`,
      x,
      z,
      radius: baseRadius * 0.88,
      height,
      scaleX: baseRadius * (0.9 + rand() * 0.35),
      scaleY: height,
      scaleZ: baseRadius * (0.85 + rand() * 0.4),
      rotY: rand() * Math.PI * 2,
      kind: isOutcrop ? 'outcrop' : 'boulder',
    });
  }

  // Register stratified Jezero sedimentary delta ledges so they have 1:1 physical hitboxes
  let shelfCount = 0;
  for (let i = 0; i < 60 && shelfCount < 26; i++) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const dist = 36 + ((i * 21.7) % 86);
    const sx = Math.cos(ang) * dist;
    const sz = Math.sin(ang) * dist;
    if (MARS_POIS.some((p) => Math.hypot(sx - p.x, sz - p.z) < 8.5)) continue;
    const sc = 0.8 + (i % 4) * 0.25;
    obstacles.push({
      id: `mars-shelf-${i}`,
      x: sx,
      z: sz,
      radius: sc * 1.32,
      height: sc * 0.65,
      scaleX: sc * 1.15,
      scaleY: sc * 0.75,
      scaleZ: sc,
      rotY: ang + 0.5,
      kind: 'delta_shelf',
    });
    shelfCount++;
  }

  // POI specimen rocks and telemetry poles
  MARS_POIS.forEach((poi) => {
    obstacles.push({
      id: `${poi.id}-rock-col`,
      x: poi.x,
      z: poi.z,
      radius: 0.98,
      height: 0.95,
      scaleX: 1.25,
      scaleY: 0.72,
      scaleZ: 1.05,
      rotY: 0,
      kind: 'poi_rock',
    });
    obstacles.push({
      id: `${poi.id}-pole-col`,
      x: poi.x - 1.35,
      z: poi.z - 0.6,
      radius: 0.32,
      height: 1.9,
      scaleX: 0.32,
      scaleY: 1.9,
      scaleZ: 0.32,
      rotY: 0,
      kind: 'poi_pole',
    });
  });

  getSiteLandmarks('mars').forEach((lm) => {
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

export const MARS_OBSTACLES: MarsObstacle[] = buildMarsObstacles();

/**
 * Generates procedural Mars regolith CanvasTexture (albedo in sRGB) + bump texture.
 * Zero external files/404s.
 */
export function createMarsGroundTextures(maxAnisotropy: number): {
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

  // Base iron-oxide regolith
  cCtx.fillStyle = '#9f4e31';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(88421);

  // Subtle wind-blown aeolian ripple bands
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.11) * 0.5 + 0.5;
    cCtx.fillStyle = wave > 0.5 ? 'rgba(182, 99, 62, 0.14)' : 'rgba(92, 42, 28, 0.14)';
    cCtx.fillRect(0, y, size, 2);
    const bVal = Math.round(115 + wave * 32);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Mottled basalt & oxidized dust patches
  for (let i = 0; i < 4200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 0.8 + rand() * 3.8;
    const tone = rand();
    if (tone < 0.35) {
      cCtx.fillStyle = 'rgba(72, 39, 31, 0.28)'; // Basalt dark grains
    } else if (tone < 0.78) {
      cCtx.fillStyle = 'rgba(186, 102, 61, 0.24)'; // Rust ochre dust
    } else {
      cCtx.fillStyle = 'rgba(208, 148, 104, 0.22)'; // Pale silt pebbles
    }
    cCtx.beginPath();
    cCtx.arc(px, py, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.round(90 + rand() * 140);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.arc(px, py, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(26, 26);
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(26, 26);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/**
 * Builds the procedural Mars terrain mesh with vertex-color geological strata & crater tinting.
 */
export function buildMarsTerrainMesh(
  groundMap: THREE.CanvasTexture,
  bumpMap: THREE.CanvasTexture,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(
    MARS_TERRAIN_SIZE,
    MARS_TERRAIN_SIZE,
    MARS_TERRAIN_SEGMENTS,
    MARS_TERRAIN_SEGMENTS,
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cDust = new THREE.Color('#c26b44');
  const cBasalt = new THREE.Color('#5a3529');
  const cDelta = new THREE.Color('#d29a72');
  const cRidge = new THREE.Color('#8a432b');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getMarsTerrainHeight(x, z);
    pos.setY(i, y);

    const radial = Math.hypot(x, z);
    const northDeltaBlend = smoothstep(-20, -65, z) * (1 - smoothstep(100, 145, radial));
    const lowChannel = Math.max(0, Math.min(1, (-y + 1.0) * 0.35));
    const ridgeBlend = smoothstep(8, 28, y);

    tmp.copy(cDust);
    tmp.lerp(cBasalt, lowChannel * 0.55);
    tmp.lerp(cDelta, northDeltaBlend * 0.5);
    tmp.lerp(cRidge, ridgeBlend * 0.65);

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
    bumpScale: 0.16,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'mars_terrain_surface';
  return mesh;
}
