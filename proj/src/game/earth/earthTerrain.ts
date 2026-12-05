import * as THREE from 'three';
import { getSiteLandmarks } from '../shared/realLandmarks';
import type { EarthObstacle, TerrestrialSiteConfig } from './earthConfig';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const _nTmp = new THREE.Vector3();

export function getTerrestrialTerrainNormal(
  config: TerrestrialSiteConfig,
  x: number,
  z: number,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const eps = 0.7;
  const hL = config.heightFn(x - eps, z);
  const hR = config.heightFn(x + eps, z);
  const hD = config.heightFn(x, z - eps);
  const hU = config.heightFn(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getTerrestrialSlopeDeg(
  config: TerrestrialSiteConfig,
  x: number,
  z: number,
): number {
  const n = getTerrestrialTerrainNormal(config, x, z, _nTmp);
  const clampedY = Math.max(-1, Math.min(1, n.y));
  return THREE.MathUtils.radToDeg(Math.acos(clampedY));
}

/**
 * Generates deterministic collidable rocks, stratified outcrops, and salt slabs
 * distributed across the terrestrial basin while keeping spawn and POI cores clear.
 */
export function buildTerrestrialObstacles(config: TerrestrialSiteConfig): EarthObstacle[] {
  const rand = seededRand(config.obstacleSeed);
  const obstacles: EarthObstacle[] = [];
  const maxPlaceRadius = config.playableRadiusM - 12;

  for (let i = 0; i < config.obstacleCount; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 16 + rand() * (maxPlaceRadius - 16);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (Math.hypot(x - config.spawn.x, z - config.spawn.z) < 14) continue;

    let nearPoi = false;
    for (const poi of config.pois) {
      if (Math.hypot(x - poi.x, z - poi.z) < 6.4) {
        nearPoi = true;
        break;
      }
    }
    if (nearPoi) continue;

    // Keep foot-only corridor centerlines clear of random overlapping rocks
    let nearCorridor = false;
    if (config.footCorridors) {
      for (const cor of config.footCorridors) {
        if (Math.hypot(x - cor.x, z - cor.z) < cor.wallLength * 0.85) {
          nearCorridor = true;
          break;
        }
      }
    }
    if (nearCorridor) continue;

    // Keep real-world landmarks clear of random boulders
    const landmarks = getSiteLandmarks(config.id);
    if (landmarks.some((lm) => Math.hypot(x - lm.x, z - lm.z) < 7.5)) continue;

    const blends = config.vertexBlendFn(x, z, config.heightFn(x, z));
    const inSalar = blends.salarWeight > 0.55;
    const isOutcrop = !inSalar && i % 5 === 0;
    const kind: EarthObstacle['kind'] = inSalar
      ? 'salt_slab'
      : isOutcrop
        ? 'outcrop'
        : 'boulder';

    const baseRadius = inSalar
      ? 1.15 + rand() * 0.9
      : isOutcrop
        ? 1.7 + rand() * 1.6
        : 0.8 + rand() * 1.15;
    const height = inSalar
      ? 0.45 + rand() * 0.35
      : baseRadius * (isOutcrop ? 1.05 + rand() * 0.65 : 0.68 + rand() * 0.52);

    obstacles.push({
      id: `${config.id}-obs-${i}`,
      x,
      z,
      radius: baseRadius * 0.88,
      height,
      scaleX: baseRadius * (0.95 + rand() * 0.35),
      scaleY: height,
      scaleZ: baseRadius * (0.85 + rand() * 0.4),
      rotY: rand() * Math.PI * 2,
      kind,
    });
  }

  // Deterministic narrow rock corridors: block the 4x4 (r=1.85 m) while allowing the explorer (r=0.52 m) to walk through
  if (config.footCorridors) {
    config.footCorridors.forEach((cor) => {
      const fwdX = Math.sin(cor.yaw);
      const fwdZ = Math.cos(cor.yaw);
      const rightX = Math.cos(cor.yaw);
      const rightZ = -Math.sin(cor.yaw);
      const rockR = 1.05;
      const halfSpan = cor.gapWidth * 0.5 + rockR; // center-to-wall center: clear aisle = gapWidth (~2.5 m)
      const steps = 4;

      for (let s = 0; s < steps; s++) {
        const along = -cor.wallLength * 0.45 + (s / (steps - 1)) * cor.wallLength * 0.9;
        for (const side of [-1, 1]) {
          const rx = cor.x + fwdX * along + rightX * (side * halfSpan);
          const rz = cor.z + fwdZ * along + rightZ * (side * halfSpan);
          obstacles.push({
            id: `${cor.id}-wall-${s}-${side > 0 ? 'R' : 'L'}`,
            x: rx,
            z: rz,
            radius: rockR,
            height: 1.9 + (s % 2) * 0.45,
            scaleX: rockR * 1.15,
            scaleY: 1.9 + (s % 2) * 0.45,
            scaleZ: rockR * 1.15,
            rotY: cor.yaw + s * 0.7,
            kind: 'outcrop',
          });
        }
      }
      // Back wall cap closing off the far end of the pocket
      const backX = cor.x + fwdX * (cor.wallLength * 0.52);
      const backZ = cor.z + fwdZ * (cor.wallLength * 0.52);
      obstacles.push({
        id: `${cor.id}-cap`,
        x: backX,
        z: backZ,
        radius: 1.35,
        height: 2.35,
        scaleX: 1.8,
        scaleY: 2.35,
        scaleZ: 1.35,
        rotY: cor.yaw,
        kind: 'outcrop',
      });
    });
  }

  const isClearProp = (px: number, pz: number, minPoiDist = 7.5): boolean => {
    if (Math.hypot(px - config.spawn.x, pz - config.spawn.z) < 12) return false;
    for (let p = 0; p < config.pois.length; p++) {
      if (Math.hypot(px - config.pois[p].x, pz - config.pois[p].z) < minPoiDist) return false;
    }
    if (config.footCorridors) {
      for (const cor of config.footCorridors) {
        if (Math.hypot(px - cor.x, pz - cor.z) < cor.wallLength * 0.9) return false;
      }
    }
    const landmarks = getSiteLandmarks(config.id);
    if (landmarks.some((lm) => Math.hypot(px - lm.x, pz - lm.z) < 8.0)) return false;
    return true;
  };

  // Biome-specific geological monoliths synced 1:1 with 3D instanced rendering
  if (config.biome === 'polar_glacier') {
    for (let i = 0; i < 65; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const dist = 16 + ((i * 27.3) % (config.playableRadiusM - 22));
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isClearProp(x, z)) continue;
      const y = config.heightFn(x, z);
      const blend = config.vertexBlendFn(x, z, y);
      if (blend.salarWeight > 0.35 || z > 35) {
        const s = 0.75 + (i % 4) * 0.38;
        obstacles.push({
          id: `${config.id}-serac-${i}`,
          x,
          z,
          radius: s * 0.95,
          height: s * 3.1,
          scaleX: s * 1.2,
          scaleY: s * (0.85 + (i % 3) * 0.25),
          scaleZ: s * 0.9,
          rotY: i * 0.9,
          kind: 'serac',
        });
      }
    }
  } else if (config.biome === 'volcanic_lava') {
    let placed = 0;
    for (let i = 0; i < 80 && placed < 48; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const dist = 18 + ((i * 33.1) % (config.playableRadiusM - 20));
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isClearProp(x, z)) continue;
      const s = 0.75 + (i % 4) * 0.32;
      obstacles.push({
        id: `${config.id}-spire-${i}`,
        x,
        z,
        radius: s * 0.78,
        height: s * 2.4,
        scaleX: s,
        scaleY: s,
        scaleZ: s,
        rotY: i * 1.1,
        kind: 'basalt_spire',
      });
      placed++;
    }
  } else if (config.biome === 'sandstone_canyon' || config.biome === 'patagonian_badlands') {
    let pIdx = 0;
    for (let i = 0; i < 45 && pIdx < 22; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const dist = 46 + ((i * 23.1) % (config.playableRadiusM - 56));
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isClearProp(x, z)) continue;
      const s = 0.95 + (i % 3) * 0.45;
      obstacles.push({
        id: `${config.id}-pillar-${i}`,
        x,
        z,
        radius: s * 1.15,
        height: s * 3.8,
        scaleX: s * 1.1,
        scaleY: s * (0.9 + (i % 3) * 0.3),
        scaleZ: s,
        rotY: i * 0.7,
        kind: 'pillar',
      });
      pIdx++;
    }
  }

  // POI specimen rocks and telemetry poles so vehicles cannot clip through POI landmarks
  config.pois.forEach((poi) => {
    const corridorBlocked = (x: number, z: number) =>
      Boolean(
        config.footCorridors?.some((c) => Math.hypot(x - c.x, z - c.z) < 3.1),
      );
    if (!corridorBlocked(poi.x, poi.z)) {
      obstacles.push({
        id: `${poi.id}-rock-col`,
        x: poi.x,
        z: poi.z,
        radius: 1.05,
        height: 1.15,
        scaleX: 1.38,
        scaleY: 0.78,
        scaleZ: 1.12,
        rotY: 0,
        kind: 'poi_rock',
      });
    }
    const px = poi.x - 1.5;
    const pz = poi.z - 0.7;
    if (!corridorBlocked(px, pz)) {
      obstacles.push({
        id: `${poi.id}-pole-col`,
        x: px,
        z: pz,
        radius: 0.32,
        height: 2.1,
        scaleX: 0.32,
        scaleY: 2.1,
        scaleZ: 0.32,
        rotY: 0,
        kind: 'poi_pole',
      });
    }
  });

  // Real-world destination landmarks (ALMA dish, Polar hut, Sandstone arch legs, etc.)
  getSiteLandmarks(config.id).forEach((lm) => {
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

/**
 * Generates procedural biome-calibrated albedo (SRGBColorSpace) + bump CanvasTextures.
 * Zero external image/file dependencies.
 */
export function createTerrestrialGroundTextures(
  config: TerrestrialSiteConfig,
  maxAnisotropy: number,
): {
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

  cCtx.fillStyle = config.palette.baseSandHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(config.textureSeed);
  const biome = config.biome || 'hyperarid_salar';

  if (biome === 'polar_glacier') {
    // Frost-cracked permafrost polygons & icy wind-scoured streaks
    cCtx.strokeStyle = 'rgba(205, 228, 246, 0.24)';
    cCtx.lineWidth = 1.6;
    for (let i = 0; i < 42; i++) {
      const x1 = rand() * size;
      const y1 = rand() * size;
      const len = 36 + rand() * 70;
      const ang = rand() * Math.PI * 2;
      cCtx.beginPath();
      cCtx.moveTo(x1, y1);
      cCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      cCtx.stroke();
    }
  } else if (biome === 'volcanic_lava' || biome === 'volcanic_crater') {
    // Jagged vesicular basalt ropy swirls & dark scoria texture
    for (let y = 0; y < size; y += 3) {
      const wave = Math.sin(y * 0.17) * 0.5 + 0.5;
      cCtx.fillStyle = wave > 0.5 ? 'rgba(84, 78, 76, 0.22)' : 'rgba(18, 17, 19, 0.26)';
      cCtx.fillRect(0, y, size, 3);
      const bVal = Math.round(92 + wave * 68);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 3);
    }
  } else {
    // Subtle wind-swept desert sand ripples / sedimentary strata streaks
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.13) * 0.5 + 0.5;
      cCtx.fillStyle =
        biome === 'patagonian_badlands' || biome === 'sandstone_canyon'
          ? wave > 0.5
            ? 'rgba(226, 166, 134, 0.16)'
            : 'rgba(110, 48, 34, 0.16)'
          : wave > 0.5
            ? 'rgba(222, 190, 152, 0.15)'
            : 'rgba(132, 92, 66, 0.14)';
      cCtx.fillRect(0, y, size, 2);
      const bVal = Math.round(114 + wave * 34);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 2);
    }
  }

  // Natural gravel, gypsum/salt flecks, or basaltic lapilli grain mottling
  for (let i = 0; i < 4800; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 0.7 + rand() * 3.4;
    const tone = rand();
    if (biome === 'polar_glacier') {
      cCtx.fillStyle =
        tone < 0.45
          ? 'rgba(38, 42, 49, 0.34)'
          : tone < 0.8
            ? 'rgba(110, 118, 128, 0.26)'
            : 'rgba(218, 238, 252, 0.28)';
    } else if (biome === 'volcanic_lava' || biome === 'volcanic_crater') {
      cCtx.fillStyle =
        tone < 0.5
          ? 'rgba(24, 22, 24, 0.36)'
          : tone < 0.84
            ? 'rgba(82, 74, 70, 0.26)'
            : 'rgba(138, 66, 46, 0.22)';
    } else if (biome === 'patagonian_badlands' || biome === 'sandstone_canyon') {
      cCtx.fillStyle =
        tone < 0.35
          ? 'rgba(125, 48, 34, 0.28)'
          : tone < 0.78
            ? 'rgba(214, 146, 108, 0.24)'
            : 'rgba(232, 212, 186, 0.2)';
    } else {
      cCtx.fillStyle =
        tone < 0.3
          ? 'rgba(105, 72, 52, 0.28)'
          : tone < 0.72
            ? 'rgba(210, 173, 134, 0.25)'
            : 'rgba(238, 229, 214, 0.22)';
    }
    cCtx.beginPath();
    cCtx.arc(px, py, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.round(80 + rand() * 155);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.34)`;
    bCtx.beginPath();
    bCtx.arc(px, py, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(34, 34);
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(34, 34);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/**
 * Builds the vertex-colored terrestrial terrain mesh from site configuration.
 */
export function buildTerrestrialTerrainMesh(
  config: TerrestrialSiteConfig,
  groundMap: THREE.CanvasTexture,
  bumpMap: THREE.CanvasTexture,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(
    config.terrainSizeM,
    config.terrainSizeM,
    config.terrainSegments,
    config.terrainSegments,
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(config.palette.baseSandHex);
  const cRidge = new THREE.Color(config.palette.ridgeHex);
  const cSalar = new THREE.Color(config.palette.salarHex);
  const cQuebrada = new THREE.Color(config.palette.quebradaHex);
  const cDune = new THREE.Color(config.palette.duneHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = config.heightFn(x, z);
    pos.setY(i, y);

    const w = config.vertexBlendFn(x, z, y);
    tmp.copy(cSand);
    tmp.lerp(cDune, w.duneWeight * 0.65);
    tmp.lerp(cQuebrada, w.quebradaWeight * 0.68);
    tmp.lerp(cSalar, w.salarWeight * 0.85);
    tmp.lerp(cRidge, w.ridgeWeight * 0.72);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const isPolar = config.biome === 'polar_glacier';
  const isVolcanic = config.biome === 'volcanic_lava' || config.biome === 'volcanic_crater';

  const mat = new THREE.MeshStandardMaterial({
    map: groundMap,
    bumpMap,
    bumpScale: isVolcanic ? 0.2 : 0.14,
    vertexColors: true,
    roughness: isPolar ? 0.72 : 0.92,
    metalness: 0.02,
    envMapIntensity: isPolar ? 0.38 : 0.22,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = `${config.id}_terrain_surface`;
  return mesh;
}
