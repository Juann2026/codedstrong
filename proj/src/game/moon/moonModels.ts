import * as THREE from 'three';
import { EASTER_EGGS_CATALOG, FOOT_ACTIVITIES_BY_SITE } from '../../data/progressionCatalog';
import {
  MOON_OBSTACLES,
  MOON_POIS,
  getMoonTerrainHeight,
  type MoonObstacle,
  type MoonPoiDefinition,
} from './moonTerrain';
import {
  buildProceduralRockGeometries,
  createProceduralRockTextures,
} from '../shared/proceduralTextures';
import { createDestinationLandmarks3D } from '../shared/landmarkModels3D';

export interface LrvModelRig {
  root: THREE.Group;
  chassisPivot: THREE.Group;
  driverFigure: THREE.Group;
  wheels: THREE.Group[]; // [FL, RL, FR, RR]
  wheelKnuckles: THREE.Group[]; // [FL, RL, FR, RR]
  steerKnuckles: THREE.Group[]; // [FL, RL, FR, RR]
  tvMastHead: THREE.Group;
  brakeLightMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface LunarAstronautModelRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

export interface LunarSkyEarthRig {
  skyGroup: THREE.Group;
  earthMesh: THREE.Mesh;
  dispose: () => void;
}

export interface MoonPropsRig {
  rockInstanced: THREE.InstancedMesh;
  pebbleInstanced: THREE.InstancedMesh;
  outcropInstanced: THREE.InstancedMesh;
  poiGroup: THREE.Group;
  poiBeacons: Map<string, THREE.Mesh>;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

function createLunarContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLrvInstrumentPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Speedometer & Heading dial graphics
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(68, 64, 34, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(128, 26, 98, 22);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('LRV · 0.165g', 132, 42);

  ctx.fillStyle = '#34d399';
  ctx.fillRect(128, 62, 62, 16);
  ctx.fillRect(128, 88, 84, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEarthSphereTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean blue base
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#dbeafe');
  oceanGrad.addColorStop(0.14, '#1d4ed8');
  oceanGrad.addColorStop(0.5, '#0f3b8c');
  oceanGrad.addColorStop(0.86, '#1e40af');
  oceanGrad.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Stylized procedural continents (Americas / Africa-Eurasia style forms)
  ctx.fillStyle = '#4d7c4f';
  const blobs = [
    [135, 90, 44, 28],
    [165, 145, 30, 46],
    [300, 82, 52, 32],
    [315, 134, 36, 44],
    [388, 108, 48, 34],
    [418, 166, 26, 18],
  ];
  blobs.forEach(([cx, cy, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#b69b6d';
  ctx.beginPath();
  ctx.ellipse(314, 108, 28, 16, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Swirling clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 79) % w);
    const cy = 28 + ((i * 43) % (h - 56));
    const rx = 24 + (i % 5) * 12;
    const ry = 5 + (i % 3) * 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 4) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Airless pitch-black lunar sky dome with distant crisp starfield & visible Earth globe.
 */
export function createLunarSkyAndEarth(): LunarSkyEarthRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const skyGroup = new THREE.Group();
  skyGroup.name = 'lunar_sky_and_earth';

  // Starfield points on large distant sphere (100% crisp dots against 0x010205 sky)
  const starCount = 650;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = ((i * 9301 + 49297) % 233280) / 233280;
    const v = ((i * 7141 + 54773) % 134456) / 134456;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(Math.max(0.06, v)); // Upper hemisphere & above horizon
    const r = 320;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 1.05,
      sizeAttenuation: false,
      fog: false,
    }),
  );
  const stars = new THREE.Points(starGeo, starMat);
  skyGroup.add(stars);

  // Earth visible in lunar sky (positioned visibly above Taurus-Littrow NW/N horizon!)
  const earthTex = track(createEarthSphereTexture());
  const earthGeo = track(new THREE.SphereGeometry(11.5, 32, 24));
  const earthMat = track(
    new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.72,
      metalness: 0.05,
      emissive: new THREE.Color(0x1e40af),
      emissiveMap: earthTex,
      emissiveIntensity: 0.45,
      fog: false,
    }),
  );
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthMesh.position.set(-54, 70, -185);
  earthMesh.rotation.z = 0.32;
  skyGroup.add(earthMesh);

  // Subtle blue atmospheric halo behind Earth
  const haloGeo = track(new THREE.SphereGeometry(12.2, 24, 18));
  const haloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const earthHalo = new THREE.Mesh(haloGeo, haloMat);
  earthHalo.position.copy(earthMesh.position);
  skyGroup.add(earthHalo);

  return {
    skyGroup,
    earthMesh,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Composite 10+ part Apollo Lunar Roving Vehicle (LRV) with open tubular chassis,
 * wire-mesh wheels with fenders, folding-style suspension arms, instrument console,
 * gold parabolic S-band dish antenna, TV camera mast, tool rack, and seated driver.
 * Grounded at y = 0 bottom-center.
 */
export function createMoonLrvModel(
  accentHex = 0xf59e0b,
  suitTrimHex = 0x0284c7,
): LrvModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'apollo_lrv_root';

  const shadowTex = track(createLunarContactShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(2.9, 3.6));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const aluminumMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.34, metalness: 0.78 }),
  );
  const darkFrameMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.65 }),
  );
  const goldFoilMat = track(
    new THREE.MeshStandardMaterial({
      color: accentHex === 0xf59e0b ? 0xd9a038 : accentHex,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const meshTireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.45 }),
  );
  const fenderMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.48, metalness: 0.2 }),
  );
  const seatMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.08 }),
  );
  const panelTex = track(createLrvInstrumentPanelTexture());
  const panelMat = track(
    new THREE.MeshStandardMaterial({
      map: panelTex,
      emissiveMap: panelTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.3,
    }),
  );
  const brakeLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0x991b1b,
      emissiveIntensity: 0.3,
      roughness: 0.25,
    }),
  );

  const chassisPivot = new THREE.Group();
  chassisPivot.position.y = 0.45;
  root.add(chassisPivot);

  // 1. Open spaceframe platform floor & side rail tubes
  const floorGeo = track(new THREE.BoxGeometry(1.36, 0.08, 2.55));
  const floorMesh = new THREE.Mesh(floorGeo, aluminumMat);
  floorMesh.position.set(0, 0.08, 0);
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  chassisPivot.add(floorMesh);

  const railGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 2.58, 10));
  railGeo.rotateX(Math.PI / 2);
  [-0.7, 0.7].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, aluminumMat);
    rail.position.set(rx, 0.14, 0);
    rail.castShadow = true;
    chassisPivot.add(rail);
  });

  // 2. Front gold Kapton avionics/battery bays
  const bayGeo = track(new THREE.BoxGeometry(1.18, 0.28, 0.56));
  const frontBay = new THREE.Mesh(bayGeo, goldFoilMat);
  frontBay.position.set(0, 0.24, 0.88);
  frontBay.castShadow = true;
  chassisPivot.add(frontBay);

  // 3. Open seats (left commander + right lunar module pilot seat)
  const seatBaseGeo = track(new THREE.BoxGeometry(0.46, 0.08, 0.44));
  const seatBackGeo = track(new THREE.BoxGeometry(0.44, 0.48, 0.07));
  [-0.36, 0.36].forEach((sx) => {
    const sb = new THREE.Mesh(seatBaseGeo, seatMat);
    sb.position.set(sx, 0.22, -0.14);
    sb.castShadow = true;
    chassisPivot.add(sb);

    const sback = new THREE.Mesh(seatBackGeo, aluminumMat);
    sback.position.set(sx, 0.48, -0.35);
    sback.rotation.x = -0.16;
    sback.castShadow = true;
    chassisPivot.add(sback);
  });

  // 4. Center steering T-stick & angled telemetry instrument console
  const stickPoleGeo = track(new THREE.CylinderGeometry(0.024, 0.03, 0.46, 8));
  const stickPole = new THREE.Mesh(stickPoleGeo, darkFrameMat);
  stickPole.position.set(0, 0.36, 0.26);
  stickPole.rotation.x = -0.18;
  chassisPivot.add(stickPole);

  const tGripGeo = track(new THREE.BoxGeometry(0.18, 0.04, 0.04));
  const tGrip = new THREE.Mesh(tGripGeo, accentHex ? goldFoilMat : darkFrameMat);
  tGrip.position.set(0, 0.58, 0.22);
  chassisPivot.add(tGrip);

  const consoleGeo = track(new THREE.BoxGeometry(0.46, 0.24, 0.14));
  const consoleBox = new THREE.Mesh(consoleGeo, panelMat);
  consoleBox.position.set(0, 0.56, 0.46);
  consoleBox.rotation.x = -0.55;
  consoleBox.castShadow = true;
  chassisPivot.add(consoleBox);

  // 5. Front High-Gain Parabolic S-Band Mesh Dish + TV Camera Mast (right-offset so commander seat POV is clear)
  const dishMastGeo = track(new THREE.CylinderGeometry(0.026, 0.034, 0.54, 8));
  const dishMast = new THREE.Mesh(dishMastGeo, aluminumMat);
  dishMast.position.set(0.32, 0.62, 1.02);
  dishMast.castShadow = true;
  chassisPivot.add(dishMast);

  const dishPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0.035),
    new THREE.Vector2(0.34, 0.12),
  ];
  const dishGeo = track(new THREE.LatheGeometry(dishPoints, 20));
  const dishMesh = new THREE.Mesh(dishGeo, goldFoilMat);
  dishMesh.position.set(0.32, 0.92, 1.04);
  dishMesh.rotation.set(0.55, -0.35, -0.15);
  dishMesh.castShadow = true;
  chassisPivot.add(dishMesh);

  // TV Camera Mast Head (far front-right)
  const tvMastGeo = track(new THREE.CylinderGeometry(0.022, 0.028, 0.46, 8));
  const tvMastPole = new THREE.Mesh(tvMastGeo, aluminumMat);
  tvMastPole.position.set(0.58, 0.56, 0.94);
  chassisPivot.add(tvMastPole);

  const tvMastHead = new THREE.Group();
  tvMastHead.position.set(0.58, 0.84, 0.94);
  const tvBodyGeo = track(new THREE.BoxGeometry(0.18, 0.14, 0.22));
  const tvBody = new THREE.Mesh(tvBodyGeo, goldFoilMat);
  tvBody.castShadow = true;
  tvMastHead.add(tvBody);
  const tvLensGeo = track(new THREE.CylinderGeometry(0.048, 0.048, 0.1, 12));
  tvLensGeo.rotateX(Math.PI / 2);
  const tvLens = new THREE.Mesh(tvLensGeo, darkFrameMat);
  tvLens.position.set(0, 0, 0.12);
  tvMastHead.add(tvLens);
  chassisPivot.add(tvMastHead);

  // 6. Rear Geological Equipment Rack & Whip Antenna
  const rackGeo = track(new THREE.BoxGeometry(1.16, 0.32, 0.48));
  const rearRack = new THREE.Mesh(rackGeo, darkFrameMat);
  rearRack.position.set(0, 0.28, -0.96);
  rearRack.castShadow = true;
  chassisPivot.add(rearRack);

  const bagGeo = track(new THREE.BoxGeometry(0.34, 0.24, 0.34));
  const sampleBox = new THREE.Mesh(bagGeo, goldFoilMat);
  sampleBox.position.set(-0.28, 0.52, -0.96);
  chassisPivot.add(sampleBox);

  const whipGeo = track(new THREE.CylinderGeometry(0.012, 0.016, 0.85, 8));
  const whip = new THREE.Mesh(whipGeo, aluminumMat);
  whip.position.set(0.52, 0.78, -1.04);
  chassisPivot.add(whip);

  const rearIndicatorGeo = track(new THREE.BoxGeometry(0.42, 0.05, 0.04));
  const rearIndicator = new THREE.Mesh(rearIndicatorGeo, brakeLightMat);
  rearIndicator.position.set(0, 0.28, -1.21);
  chassisPivot.add(rearIndicator);

  // 7. Seated Astronaut Commander Figure inside left seat (hidden when player dismounts!)
  const driverFigure = new THREE.Group();
  driverFigure.position.set(-0.36, 0.32, -0.12);
  const suitWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, metalness: 0.06 }),
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({ color: suitTrimHex, roughness: 0.45, metalness: 0.2 }),
  );
  const visorMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.14, metalness: 0.92 }),
  );
  const dTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.46, 0.24)), suitWhiteMat);
  dTorso.position.y = 0.28;
  dTorso.castShadow = true;
  driverFigure.add(dTorso);
  const dPack = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.44, 0.18)), suitWhiteMat);
  dPack.position.set(0, 0.28, -0.18);
  driverFigure.add(dPack);
  const dRcu = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.16, 0.06)), trimMat);
  dRcu.position.set(0, 0.3, 0.13);
  driverFigure.add(dRcu);
  const dHelmet = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 16, 14)), suitWhiteMat);
  dHelmet.position.set(0, 0.64, 0.02);
  dHelmet.castShadow = true;
  driverFigure.add(dHelmet);
  const dVisor = new THREE.Mesh(
    track(
      new THREE.SphereGeometry(
        0.15,
        14,
        12,
        -Math.PI * 0.4,
        Math.PI * 0.8,
        Math.PI * 0.22,
        Math.PI * 0.54,
      ),
    ),
    visorMat,
  );
  dVisor.position.set(0, 0.64, 0.06);
  dVisor.rotation.y = Math.PI / 2;
  driverFigure.add(dVisor);
  chassisPivot.add(driverFigure);

  // 8. Four Articulated Wire-Mesh Wheels + Fenders + Torsion Suspension Wishbones
  const wheelRadius = 0.41;
  const wheelWidth = 0.23;
  const tireGeo = track(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 20));
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.18, 0.18, wheelWidth + 0.04, 12));
  hubGeo.rotateZ(Math.PI / 2);
  const cleatGeo = track(new THREE.BoxGeometry(wheelWidth + 0.01, 0.03, 0.055));
  const fenderGeo = track(
    new THREE.CylinderGeometry(wheelRadius + 0.08, wheelRadius + 0.08, wheelWidth + 0.05, 14, 1, true, -0.6, 1.3),
  );
  fenderGeo.rotateZ(Math.PI / 2);
  const armGeo = track(new THREE.BoxGeometry(0.32, 0.055, 0.07));

  const wheelCoords = [
    { x: -0.96, z: 0.94 }, // FL
    { x: -0.96, z: -0.94 }, // RL
    { x: 0.96, z: 0.94 }, // FR
    { x: 0.96, z: -0.94 }, // RR
  ];

  const wheels: THREE.Group[] = [];
  const wheelKnuckles: THREE.Group[] = [];
  const steerKnuckles: THREE.Group[] = [];

  wheelCoords.forEach((wc) => {
    const knuckle = new THREE.Group();
    knuckle.position.set(wc.x, wheelRadius, wc.z);

    // Wishbone suspension arm
    const arm = new THREE.Mesh(armGeo, aluminumMat);
    arm.position.set(wc.x < 0 ? 0.18 : -0.18, 0.08, 0);
    arm.rotation.z = wc.x < 0 ? -0.18 : 0.18;
    knuckle.add(arm);

    // Lunar dust fender above wheel
    const fender = new THREE.Mesh(fenderGeo, fenderMat);
    fender.rotation.x = Math.PI * 0.42;
    knuckle.add(fender);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, meshTireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    const hub = new THREE.Mesh(hubGeo, goldFoilMat);
    spinGroup.add(hub);

    // Chevron treads for crisp wheel motion read
    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2;
      const cleat = new THREE.Mesh(cleatGeo, aluminumMat);
      cleat.position.set(0, Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius);
      cleat.rotation.x = -ang;
      spinGroup.add(cleat);
    }

    knuckle.add(spinGroup);
    root.add(knuckle);

    wheels.push(spinGroup);
    wheelKnuckles.push(knuckle);
    steerKnuckles.push(knuckle);
  });

  return {
    root,
    chassisPivot,
    driverFigure,
    wheels,
    wheelKnuckles,
    steerKnuckles,
    tvMastHead,
    brakeLightMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Apollo/Artemis Lunar EVA Astronaut with white pressure garment, PLSS backpack,
 * gold reflective sun visor, chest RCU control unit, boots, and geological hammer/tongs.
 */
export function createLunarAstronautModel(
  suitTrimHex = 0x0284c7,
  suitWhiteHex = 0xf1f5f9,
): LunarAstronautModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'lunar_astronaut_root';

  const shadowTex = track(createLunarContactShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(1.2, 1.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const suitWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: suitWhiteHex, roughness: 0.62, metalness: 0.05 }),
  );
  const suitTrimMat = track(
    new THREE.MeshStandardMaterial({ color: suitTrimHex, roughness: 0.44, metalness: 0.2 }),
  );
  const jointDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.15 }),
  );
  const visorGoldMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.12, metalness: 0.94 }),
  );
  const toolSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }),
  );

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.56, 0.28)), suitWhiteMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Chest RCU + camera mount
  const rcu = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.22, 0.1)), suitTrimMat);
  rcu.position.set(0, 1.18, 0.16);
  bodyPivot.add(rcu);

  // PLSS Backpack
  const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.6, 0.23)), suitWhiteMat);
  pack.position.set(0, 1.16, -0.22);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const packAnt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8)),
    toolSteelMat,
  );
  packAnt.position.set(0.14, 1.64, -0.25);
  bodyPivot.add(packAnt);

  // Helmet + Gold Visor
  const helmet = new THREE.Mesh(track(new THREE.SphereGeometry(0.215, 18, 16)), suitWhiteMat);
  helmet.position.set(0, 1.58, 0.02);
  helmet.castShadow = true;
  bodyPivot.add(helmet);

  const visor = new THREE.Mesh(
    track(
      new THREE.SphereGeometry(
        0.18,
        16,
        14,
        -Math.PI * 0.42,
        Math.PI * 0.84,
        Math.PI * 0.24,
        Math.PI * 0.52,
      ),
    ),
    visorGoldMat,
  );
  visor.position.set(0, 1.58, 0.06);
  visor.rotation.y = Math.PI / 2;
  bodyPivot.add(visor);

  // Arms + Lunar Geological Hammer in right hand
  const upperArmGeo = track(new THREE.CylinderGeometry(0.075, 0.068, 0.44, 10));
  const gloveGeo = track(new THREE.SphereGeometry(0.07, 10, 10));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.31, 1.34, 0);
  const lArmMesh = new THREE.Mesh(upperArmGeo, suitWhiteMat);
  lArmMesh.position.y = -0.22;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  const lGlove = new THREE.Mesh(gloveGeo, suitTrimMat);
  lGlove.position.y = -0.46;
  leftArm.add(lGlove);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 1.34, 0);
  const rArmMesh = new THREE.Mesh(upperArmGeo, suitWhiteMat);
  rArmMesh.position.y = -0.22;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  const rGlove = new THREE.Mesh(gloveGeo, suitTrimMat);
  rGlove.position.y = -0.46;
  rightArm.add(rGlove);
  // Lunar geological hammer / sample scoop
  const hammerShaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8)),
    toolSteelMat,
  );
  hammerShaft.rotation.x = Math.PI / 2;
  hammerShaft.position.set(0, -0.46, 0.14);
  rightArm.add(hammerShaft);
  const hammerHead = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.12, 0.04, 0.045)),
    toolSteelMat,
  );
  hammerHead.position.set(0, -0.46, 0.28);
  rightArm.add(hammerHead);
  bodyPivot.add(rightArm);

  // Legs + Lunar overshoes
  const legGeo = track(new THREE.CylinderGeometry(0.095, 0.082, 0.66, 10));
  const bootGeo = track(new THREE.BoxGeometry(0.17, 0.15, 0.29));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.82, 0);
  const lLegMesh = new THREE.Mesh(legGeo, suitWhiteMat);
  lLegMesh.position.y = -0.34;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(bootGeo, jointDarkMat);
  lBoot.position.set(0, -0.75, 0.04);
  lBoot.castShadow = true;
  leftLeg.add(lBoot);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.82, 0);
  const rLegMesh = new THREE.Mesh(legGeo, suitWhiteMat);
  rLegMesh.position.y = -0.34;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);
  const rBoot = new THREE.Mesh(bootGeo, jointDarkMat);
  rBoot.position.set(0, -0.75, 0.04);
  rBoot.castShadow = true;
  rightLeg.add(rBoot);
  bodyPivot.add(rightLeg);

  return {
    root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Instanced lunar boulders & highland/basalt fragments + 6 POI outcrops +
 * foot activity stakes + Lunar Easter egg tribute plinths.
 */
export function createMoonEnvironmentProps(
  obstacles: MoonObstacle[] = MOON_OBSTACLES,
  pois: MoonPoiDefinition[] = MOON_POIS,
): MoonPropsRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const geoms = buildProceduralRockGeometries(197212);
  const rockGeo = track(geoms.boulder);
  const ejectaGeo = track(geoms.angularSlab);
  const stratifiedGeo = track(geoms.stratified);

  const rockTex = createProceduralRockTextures(72017, 0xd8dce4, 0xffffff);
  track(rockTex.albedoMap);
  track(rockTex.bumpMap);

  const rockMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rockTex.albedoMap,
      bumpMap: rockTex.bumpMap,
      bumpScale: 0.17,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const baseObs = obstacles.filter(
    (o) => o.kind === 'mare_basalt' || o.kind === 'highland_anorthosite',
  );
  const ejectaObs = obstacles.filter((o) => o.kind === 'ejecta_block');
  const highlandOutcropObs = obstacles.filter((o) => o.kind === 'highland_outcrop');

  const rockInstanced = new THREE.InstancedMesh(
    rockGeo,
    rockMat,
    Math.max(1, baseObs.length),
  );
  rockInstanced.castShadow = true;
  rockInstanced.receiveShadow = true;
  rockInstanced.count = baseObs.length;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  baseObs.forEach((ob, idx) => {
    const gy = getMoonTerrainHeight(ob.x, ob.z);
    dummy.position.set(ob.x, gy + ob.scaleY * 0.34, ob.z);
    dummy.rotation.set(0.08 * Math.sin(idx), ob.rotY, 0.08 * Math.cos(idx));
    dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
    dummy.updateMatrix();
    rockInstanced.setMatrixAt(idx, dummy.matrix);

    const tint = ob.kind === 'highland_anorthosite' ? 0xa1a7b3 : 0x4b4f57;
    cTmp.setHex(tint);
    rockInstanced.setColorAt(idx, cTmp);
  });
  rockInstanced.instanceMatrix.needsUpdate = true;
  if (rockInstanced.instanceColor) rockInstanced.instanceColor.needsUpdate = true;
  rockInstanced.computeBoundingSphere();

  // Scattered small non-colliding lunar cobbles
  const pebbleCount = 260;
  const pebbleGeo = track(new THREE.DodecahedronGeometry(0.18, 0));
  const pebbleInstanced = new THREE.InstancedMesh(pebbleGeo, rockMat, pebbleCount);
  pebbleInstanced.receiveShadow = true;
  const pebPalette = [0x4c5058, 0x6f747e, 0x989ea8, 0x5c6068];
  for (let i = 0; i < pebbleCount; i++) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const dist = 8 + ((i * 31.7) % 136);
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    const py = getMoonTerrainHeight(px, pz);
    const s = 0.6 + (i % 5) * 0.25;
    dummy.position.set(px, py + 0.04, pz);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(s * 1.2, s * 0.62, s);
    dummy.updateMatrix();
    pebbleInstanced.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(pebPalette[i % pebPalette.length]);
    pebbleInstanced.setColorAt(i, cTmp);
  }
  pebbleInstanced.instanceMatrix.needsUpdate = true;
  if (pebbleInstanced.instanceColor) pebbleInstanced.instanceColor.needsUpdate = true;
  pebbleInstanced.computeBoundingSphere();

  // Scientific POI outcrops + beacons
  const poiGroup = new THREE.Group();
  const poiBeacons = new Map<string, THREE.Mesh>();

  const targetRockGeo = track(new THREE.DodecahedronGeometry(0.86, 1));
  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.82 }),
  );
  const poleGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 2.0, 8));
  const beaconHeadGeo = track(new THREE.OctahedronGeometry(0.24, 0));

  const gnomonGeo = track(new THREE.BoxGeometry(0.24, 0.05, 0.12));
  const gnomonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.75 }),
  );

  pois.forEach((poi) => {
    const g = new THREE.Group();
    const gy = getMoonTerrainHeight(poi.x, poi.z);
    g.position.set(poi.x, gy, poi.z);

    const baseMat = track(
      new THREE.MeshStandardMaterial({
        color: poi.outcropTintHex,
        roughness: 0.84,
        metalness: 0.08,
      }),
    );
    const veinMat = track(
      new THREE.MeshStandardMaterial({
        color: poi.veinTintHex,
        roughness: 0.62,
        metalness: 0.14,
      }),
    );

    const rockBase = new THREE.Mesh(targetRockGeo, baseMat);
    rockBase.scale.set(1.3, 0.72, 1.08);
    rockBase.position.y = 0.38;
    rockBase.castShadow = true;
    rockBase.receiveShadow = true;
    g.add(rockBase);

    const vein = new THREE.Mesh(targetRockGeo, veinMat);
    vein.scale.set(0.68, 0.42, 0.62);
    vein.position.set(0.24, 0.56, 0.16);
    vein.castShadow = true;
    g.add(vein);

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(-1.35, 0.95, -0.6);
    pole.castShadow = true;
    g.add(pole);

    // Apollo-style gnomon photometric calibration bar
    const gnomonBar = new THREE.Mesh(gnomonGeo, gnomonMat);
    gnomonBar.position.set(-1.05, 0.55, -0.45);
    gnomonBar.rotation.z = 0.2;
    g.add(gnomonBar);

    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.35,
      }),
    );
    const beaconHead = new THREE.Mesh(beaconHeadGeo, beaconMat);
    beaconHead.position.set(-1.35, 2.06, -0.6);
    g.add(beaconHead);

    poiBeacons.set(poi.id, beaconHead);
    poiGroup.add(g);
  });

  // Lunar on-foot exclusive activity stakes
  const moonFootActs = FOOT_ACTIVITIES_BY_SITE.moon || [];
  if (moonFootActs.length > 0) {
    const stakeGeo = track(new THREE.CylinderGeometry(0.025, 0.03, 1.05, 8));
    const capGeo = track(new THREE.OctahedronGeometry(0.15, 0));
    const footMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.6,
        roughness: 0.3,
        metalness: 0.4,
      }),
    );
    moonFootActs.forEach((act) => {
      const gy = getMoonTerrainHeight(act.x, act.z);
      const fg = new THREE.Group();
      fg.position.set(act.x, gy, act.z);
      const pole = new THREE.Mesh(stakeGeo, poleMat);
      pole.position.y = 0.52;
      pole.castShadow = true;
      fg.add(pole);
      const cap = new THREE.Mesh(capGeo, footMat);
      cap.position.y = 1.12;
      fg.add(cap);
      poiGroup.add(fg);
    });
  }

  // Lunar Easter egg commemorative plinths (clearly labeled fictional tributes)
  const moonEggs = EASTER_EGGS_CATALOG.filter((e) => e.siteId === 'moon');
  if (moonEggs.length > 0) {
    const plinthGeo = track(new THREE.BoxGeometry(0.56, 0.64, 0.42));
    const plaqueGeo = track(new THREE.BoxGeometry(0.45, 0.28, 0.06));
    const plinthMat = track(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 }),
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.4,
        roughness: 0.2,
        metalness: 0.88,
      }),
    );
    moonEggs.forEach((egg) => {
      const gy = getMoonTerrainHeight(egg.x, egg.z);
      const eg = new THREE.Group();
      eg.position.set(egg.x, gy, egg.z);
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.32;
      plinth.castShadow = true;
      eg.add(plinth);
      const plaque = new THREE.Mesh(plaqueGeo, goldMat);
      plaque.position.set(0, 0.7, 0.08);
      plaque.rotation.x = -0.35;
      eg.add(plaque);
      poiGroup.add(eg);
    });
  }

  // Angular lunar ejecta blocks (including foot corridor walls) synced 1:1
  if (ejectaObs.length > 0) {
    const ejectaInst = new THREE.InstancedMesh(ejectaGeo, rockMat, ejectaObs.length);
    ejectaInst.castShadow = true;
    ejectaInst.receiveShadow = true;
    ejectaObs.forEach((ob, idx) => {
      const gy = getMoonTerrainHeight(ob.x, ob.z);
      dummy.position.set(ob.x, gy + ob.scaleY * 0.36, ob.z);
      dummy.rotation.set(0.08 * Math.sin(idx), ob.rotY, 0.08 * Math.cos(idx));
      dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
      dummy.updateMatrix();
      ejectaInst.setMatrixAt(idx, dummy.matrix);
      cTmp.setHex(0x7b808a);
      ejectaInst.setColorAt(idx, cTmp);
    });
    ejectaInst.instanceMatrix.needsUpdate = true;
    if (ejectaInst.instanceColor) ejectaInst.instanceColor.needsUpdate = true;
    ejectaInst.computeBoundingSphere();
    poiGroup.add(ejectaInst);
  }

  // Taurus-Littrow highland massif anorthositic outcrops synced 1:1 with colliders
  const outcropMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9aa0ac,
      map: rockTex.albedoMap,
      bumpMap: rockTex.bumpMap,
      bumpScale: 0.16,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );
  const outcropInstanced = new THREE.InstancedMesh(
    stratifiedGeo,
    outcropMat,
    Math.max(1, highlandOutcropObs.length),
  );
  outcropInstanced.castShadow = true;
  outcropInstanced.receiveShadow = true;
  outcropInstanced.count = highlandOutcropObs.length;
  highlandOutcropObs.forEach((ob, idx) => {
    const oy = getMoonTerrainHeight(ob.x, ob.z);
    dummy.position.set(ob.x, oy + ob.scaleY * 0.48, ob.z);
    dummy.rotation.set(0.1 * Math.sin(idx), ob.rotY, 0.1 * Math.cos(idx));
    dummy.scale.set(ob.scaleX * 1.35, ob.scaleY * 1.4, ob.scaleZ * 1.35);
    dummy.updateMatrix();
    outcropInstanced.setMatrixAt(idx, dummy.matrix);
  });
  outcropInstanced.instanceMatrix.needsUpdate = true;
  outcropInstanced.computeBoundingSphere();

  const moonLandmarks = createDestinationLandmarks3D('moon', getMoonTerrainHeight);
  poiGroup.add(moonLandmarks.group);
  disposables.push(moonLandmarks);

  return {
    rockInstanced,
    pebbleInstanced,
    outcropInstanced,
    poiGroup,
    poiBeacons,
    update: moonLandmarks.update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
