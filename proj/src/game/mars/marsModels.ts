import * as THREE from 'three';
import { EASTER_EGGS_CATALOG, FOOT_ACTIVITIES_BY_SITE } from '../../data/progressionCatalog';
import {
  MARS_OBSTACLES,
  MARS_POIS,
  getMarsTerrainHeight,
  type MarsObstacle,
  type MarsPoiDefinition,
} from './marsTerrain';
import {
  buildProceduralRockGeometries,
  createProceduralRockTextures,
} from '../shared/proceduralTextures';
import { createDestinationLandmarks3D } from '../shared/landmarkModels3D';

export interface RoverModelRig {
  root: THREE.Group;
  chassisPivot: THREE.Group;
  wheels: THREE.Group[]; // [FL, ML, RL, FR, MR, RR]
  wheelKnuckles: THREE.Group[]; // [FL, ML, RL, FR, MR, RR]
  steerKnuckles: THREE.Group[]; // [FL, RL, FR, RR]
  mastHead: THREE.Group;
  brakeLightMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface AstronautModelRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

export interface MarsPropsRig {
  rockInstanced: THREE.InstancedMesh;
  pebbleInstanced: THREE.InstancedMesh;
  shelfInstanced: THREE.InstancedMesh;
  poiGroup: THREE.Group;
  poiBeacons: Map<string, THREE.Mesh>;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 9, 5, 0.72)');
  grad.addColorStop(0.6, 'rgba(18, 9, 5, 0.28)');
  grad.addColorStop(1, 'rgba(18, 9, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Composite 6-wheeled Mars Rover inspired by Perseverance / Curiosity.
 * Grounded at y = 0 bottom-center (bottom of wheel treads = 0).
 */
export function createMarsRoverModel(accentHex = 0xf59e0b): RoverModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'mars_rover_root';

  // Soft contact shadow grounded under rover
  const shadowTex = track(createRadialShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(3.4, 3.9));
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
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  // Materials with realistic PBR roughness/metalness contrast
  const chassisWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.42, metalness: 0.25 }),
  );
  const goldFoilMat = track(
    new THREE.MeshStandardMaterial({
      color: accentHex === 0xf59e0b ? 0xd4a348 : accentHex,
      roughness: 0.24,
      metalness: 0.85,
    }),
  );
  const darkAlloyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.48, metalness: 0.76 }),
  );
  const wheelTireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.68, metalness: 0.52 }),
  );
  const wheelHubMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.28, metalness: 0.85 }),
  );
  const solarDeckMat = track(
    new THREE.MeshStandardMaterial({ color: 0x13223b, roughness: 0.22, metalness: 0.65 }),
  );
  const lensMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.8,
    }),
  );
  const navBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  const brakeLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      roughness: 0.25,
    }),
  );

  // Suspended chassis pivot (moves with suspension & slopes)
  const chassisPivot = new THREE.Group();
  chassisPivot.position.y = 0.68;
  root.add(chassisPivot);

  // 1. Primary Warm Electronics Box (WEB) chassis body
  const bodyGeo = track(new THREE.BoxGeometry(1.52, 0.56, 2.25));
  const bodyMesh = new THREE.Mesh(bodyGeo, chassisWhiteMat);
  bodyMesh.position.set(0, 0.28, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassisPivot.add(bodyMesh);

  // 2. Thermal gold Kapton lower belly & side panels
  const foilGeo = track(new THREE.BoxGeometry(1.58, 0.26, 1.85));
  const foilMesh = new THREE.Mesh(foilGeo, goldFoilMat);
  foilMesh.position.set(0, 0.14, 0.05);
  foilMesh.castShadow = true;
  chassisPivot.add(foilMesh);

  // 3. Top deck & auxiliary solar/energy radiator wings
  const deckGeo = track(new THREE.BoxGeometry(1.66, 0.07, 2.1));
  const deckMesh = new THREE.Mesh(deckGeo, darkAlloyMat);
  deckMesh.position.set(0, 0.59, -0.04);
  deckMesh.castShadow = true;
  chassisPivot.add(deckMesh);

  const solarWingGeo = track(new THREE.BoxGeometry(0.46, 0.04, 1.4));
  const leftWing = new THREE.Mesh(solarWingGeo, solarDeckMat);
  leftWing.position.set(-1.02, 0.56, -0.15);
  leftWing.rotation.z = -0.14;
  leftWing.castShadow = true;
  chassisPivot.add(leftWing);

  const rightWing = new THREE.Mesh(solarWingGeo, solarDeckMat);
  rightWing.position.set(1.02, 0.56, -0.15);
  rightWing.rotation.z = 0.14;
  rightWing.castShadow = true;
  chassisPivot.add(rightWing);

  // 4. Rear MMRTG nuclear/thermal power fin unit (angled backward)
  const rtgGroup = new THREE.Group();
  rtgGroup.position.set(0, 0.42, -1.28);
  rtgGroup.rotation.x = -0.35;
  const rtgCoreGeo = track(new THREE.CylinderGeometry(0.18, 0.2, 0.72, 12));
  rtgCoreGeo.rotateX(Math.PI / 2);
  const rtgCore = new THREE.Mesh(rtgCoreGeo, darkAlloyMat);
  rtgCore.castShadow = true;
  rtgGroup.add(rtgCore);

  const finGeo = track(new THREE.BoxGeometry(0.62, 0.03, 0.58));
  const finA = new THREE.Mesh(finGeo, goldFoilMat);
  finA.rotation.z = Math.PI / 4;
  rtgGroup.add(finA);
  const finB = new THREE.Mesh(finGeo, goldFoilMat);
  finB.rotation.z = -Math.PI / 4;
  rtgGroup.add(finB);
  chassisPivot.add(rtgGroup);

  // 5. Remote Sensing Mast (Mastcam-Z + SuperCam turret) front-right
  const mastPivot = new THREE.Group();
  mastPivot.position.set(0.42, 0.62, 0.72);
  const mastPoleGeo = track(new THREE.CylinderGeometry(0.055, 0.07, 0.92, 12));
  const mastPole = new THREE.Mesh(mastPoleGeo, chassisWhiteMat);
  mastPole.position.y = 0.46;
  mastPole.castShadow = true;
  mastPivot.add(mastPole);

  const mastHead = new THREE.Group();
  mastHead.position.y = 0.96;
  const headBoxGeo = track(new THREE.BoxGeometry(0.44, 0.2, 0.28));
  const headBox = new THREE.Mesh(headBoxGeo, chassisWhiteMat);
  headBox.castShadow = true;
  mastHead.add(headBox);

  const eyeGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 14));
  eyeGeo.rotateX(Math.PI / 2);
  const eyeL = new THREE.Mesh(eyeGeo, lensMat);
  eyeL.position.set(-0.11, 0.01, 0.14);
  mastHead.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, lensMat);
  eyeR.position.set(0.11, 0.01, 0.14);
  mastHead.add(eyeR);

  const superCamGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12));
  superCamGeo.rotateX(Math.PI / 2);
  const superCam = new THREE.Mesh(superCamGeo, darkAlloyMat);
  superCam.position.set(0, 0.06, 0.12);
  mastHead.add(superCam);

  mastPivot.add(mastHead);
  chassisPivot.add(mastPivot);

  // 6. High-Gain Parabolic Dish Antenna + UHF Whip Antenna (rear deck)
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-0.46, 0.78, -0.58);
  dishGroup.rotation.set(-0.42, 0.25, 0);
  const dishStemGeo = track(new THREE.CylinderGeometry(0.03, 0.04, 0.26, 8));
  const dishStem = new THREE.Mesh(dishStemGeo, darkAlloyMat);
  dishStem.position.y = -0.1;
  dishGroup.add(dishStem);

  const dishPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.16, 0.03),
    new THREE.Vector2(0.32, 0.11),
  ];
  const dishGeo = track(new THREE.LatheGeometry(dishPoints, 20));
  const dishMesh = new THREE.Mesh(dishGeo, chassisWhiteMat);
  dishMesh.castShadow = true;
  dishGroup.add(dishMesh);
  chassisPivot.add(dishGroup);

  const whipGeo = track(new THREE.CylinderGeometry(0.012, 0.018, 0.65, 8));
  const whip = new THREE.Mesh(whipGeo, darkAlloyMat);
  whip.position.set(0.54, 0.94, -0.78);
  chassisPivot.add(whip);
  const beaconTipGeo = track(new THREE.SphereGeometry(0.035, 10, 10));
  const beaconTip = new THREE.Mesh(beaconTipGeo, navBeaconMat);
  beaconTip.position.set(0.54, 1.28, -0.78);
  chassisPivot.add(beaconTip);

  // Rear telemetry/brake LED status bar
  const rearLedGeo = track(new THREE.BoxGeometry(0.54, 0.06, 0.04));
  const rearLed = new THREE.Mesh(rearLedGeo, brakeLightMat);
  rearLed.position.set(0, 0.22, -1.14);
  chassisPivot.add(rearLed);

  // 7. Front Stowed Robotic Sampling Arm
  const armGroup = new THREE.Group();
  armGroup.position.set(-0.18, 0.26, 1.18);
  const upperArmGeo = track(new THREE.BoxGeometry(0.11, 0.11, 0.64));
  const upperArm = new THREE.Mesh(upperArmGeo, darkAlloyMat);
  upperArm.position.set(0, 0, 0.22);
  armGroup.add(upperArm);
  const turretGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 12));
  const turret = new THREE.Mesh(turretGeo, goldFoilMat);
  turret.position.set(0.08, -0.02, 0.56);
  armGroup.add(turret);
  chassisPivot.add(armGroup);

  // 8. Rocker-Bogie Suspension Struts + 6 Individual Articulated Wheels
  const wheelRadius = 0.42;
  const wheelWidth = 0.26;
  const wheelTireGeo = track(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 20));
  wheelTireGeo.rotateZ(Math.PI / 2);
  const wheelHubGeo = track(new THREE.CylinderGeometry(0.19, 0.19, wheelWidth + 0.04, 12));
  wheelHubGeo.rotateZ(Math.PI / 2);
  const cleatGeo = track(new THREE.BoxGeometry(wheelWidth + 0.01, 0.035, 0.06));
  const strutGeo = track(new THREE.BoxGeometry(0.07, 0.56, 0.09));

  const wheelPositions: { x: number; z: number; steerable: boolean }[] = [
    { x: -1.06, z: 1.05, steerable: true }, // FL
    { x: -1.1, z: 0.0, steerable: false }, // ML
    { x: -1.06, z: -1.05, steerable: true }, // RL
    { x: 1.06, z: 1.05, steerable: true }, // FR
    { x: 1.1, z: 0.0, steerable: false }, // MR
    { x: 1.06, z: -1.05, steerable: true }, // RR
  ];

  // Crossbar bogie tubes connecting chassis to wheel struts
  const sideTubeGeo = track(new THREE.BoxGeometry(0.08, 0.08, 2.15));
  const leftSideTube = new THREE.Mesh(sideTubeGeo, darkAlloyMat);
  leftSideTube.position.set(-0.92, 0.72, 0);
  root.add(leftSideTube);
  const rightSideTube = new THREE.Mesh(sideTubeGeo, darkAlloyMat);
  rightSideTube.position.set(0.92, 0.72, 0);
  root.add(rightSideTube);

  const wheels: THREE.Group[] = [];
  const wheelKnuckles: THREE.Group[] = [];
  const steerKnuckles: THREE.Group[] = [];

  wheelPositions.forEach((wp) => {
    const knuckle = new THREE.Group();
    knuckle.position.set(wp.x, wheelRadius, wp.z);

    const strut = new THREE.Mesh(strutGeo, darkAlloyMat);
    strut.position.set(wp.x < 0 ? 0.08 : -0.08, 0.22, 0);
    strut.rotation.z = wp.x < 0 ? -0.22 : 0.22;
    strut.castShadow = true;
    knuckle.add(strut);

    const wheelSpinGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelTireGeo, wheelTireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wheelSpinGroup.add(tire);

    const hub = new THREE.Mesh(wheelHubGeo, wheelHubMat);
    wheelSpinGroup.add(hub);

    // 6 chevron tread ribs per wheel so rotation is visibly unmistakable
    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2;
      const cleat = new THREE.Mesh(cleatGeo, wheelHubMat);
      cleat.position.set(0, Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius);
      cleat.rotation.x = -ang;
      wheelSpinGroup.add(cleat);
    }

    knuckle.add(wheelSpinGroup);
    root.add(knuckle);

    wheels.push(wheelSpinGroup);
    wheelKnuckles.push(knuckle);
    if (wp.steerable) {
      steerKnuckles.push(knuckle);
    }
  });

  return {
    root,
    chassisPivot,
    wheels,
    wheelKnuckles,
    steerKnuckles,
    mastHead,
    brakeLightMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Composite EVA Astronaut space-suit explorer grounded at y = 0 bottom-center.
 * Includes articulated arms & legs for walking animation + gold reflective helmet visor.
 */
export function createAstronautModel(
  suitTrimHex = 0x0284c7,
  suitWhiteHex = 0xf1f5f9,
): AstronautModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'mars_astronaut_root';

  const shadowTex = track(createRadialShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(1.15, 1.15));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const suitWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: suitWhiteHex, roughness: 0.62, metalness: 0.06 }),
  );
  const suitTrimMat = track(
    new THREE.MeshStandardMaterial({ color: suitTrimHex, roughness: 0.45, metalness: 0.2 }),
  );
  const jointDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.15 }),
  );
  const visorGoldMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.14, metalness: 0.92 }),
  );
  const scannerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    }),
  );

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Torso
  const torsoGeo = track(new THREE.BoxGeometry(0.46, 0.56, 0.28));
  const torso = new THREE.Mesh(torsoGeo, suitWhiteMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Chest DCM telemetry control box
  const chestBoxGeo = track(new THREE.BoxGeometry(0.26, 0.2, 0.09));
  const chestBox = new THREE.Mesh(chestBoxGeo, suitTrimMat);
  chestBox.position.set(0, 1.18, 0.16);
  bodyPivot.add(chestBox);

  // PLSS Life Support Backpack
  const packGeo = track(new THREE.BoxGeometry(0.4, 0.58, 0.22));
  const pack = new THREE.Mesh(packGeo, suitWhiteMat);
  pack.position.set(0, 1.16, -0.22);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const packAntennaGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8));
  const packAnt = new THREE.Mesh(packAntennaGeo, jointDarkMat);
  packAnt.position.set(0.14, 1.62, -0.25);
  bodyPivot.add(packAnt);

  // Helmet + reflective gold visor
  const helmetGeo = track(new THREE.SphereGeometry(0.21, 18, 16));
  const helmet = new THREE.Mesh(helmetGeo, suitWhiteMat);
  helmet.position.set(0, 1.58, 0.02);
  helmet.castShadow = true;
  bodyPivot.add(helmet);

  const visorGeo = track(new THREE.SphereGeometry(0.175, 16, 14, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.24, Math.PI * 0.52));
  const visor = new THREE.Mesh(visorGeo, visorGoldMat);
  visor.position.set(0, 1.58, 0.06);
  visor.rotation.y = Math.PI / 2;
  bodyPivot.add(visor);

  // Articulated Arms
  const upperArmGeo = track(new THREE.CylinderGeometry(0.075, 0.068, 0.44, 10));
  const gloveGeo = track(new THREE.SphereGeometry(0.07, 10, 10));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.31, 1.34, 0);
  const lArmMesh = new THREE.Mesh(upperArmGeo, suitWhiteMat);
  lArmMesh.position.y = -0.22;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  const lGlove = new THREE.Mesh(gloveGeo, jointDarkMat);
  lGlove.position.y = -0.46;
  leftArm.add(lGlove);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 1.34, 0);
  const rArmMesh = new THREE.Mesh(upperArmGeo, suitWhiteMat);
  rArmMesh.position.y = -0.22;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  const rGlove = new THREE.Mesh(gloveGeo, jointDarkMat);
  rGlove.position.y = -0.46;
  rightArm.add(rGlove);
  // Handheld geological spectrometer wand
  const wandGeo = track(new THREE.BoxGeometry(0.06, 0.06, 0.2));
  const wand = new THREE.Mesh(wandGeo, scannerMat);
  wand.position.set(0, -0.46, 0.12);
  rightArm.add(wand);
  bodyPivot.add(rightArm);

  // Articulated Legs + Boots grounded at y = 0
  const legGeo = track(new THREE.CylinderGeometry(0.095, 0.082, 0.66, 10));
  const bootGeo = track(new THREE.BoxGeometry(0.16, 0.14, 0.28));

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
 * Instanced Martian boulders, scattered pebbles, and 4 scientific POI outcrops + beacons.
 */
export function createMarsEnvironmentProps(
  obstacles: MarsObstacle[] = MARS_OBSTACLES,
  pois: MarsPoiDefinition[] = MARS_POIS,
): MarsPropsRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const geoms = buildProceduralRockGeometries(202604);
  const rockGeo = track(geoms.boulder);
  const outcropGeo = track(geoms.stratified);

  const rockTex = createProceduralRockTextures(8842, 0xd4c8be, 0xf2e4d8);
  track(rockTex.albedoMap);
  track(rockTex.bumpMap);

  const rockMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rockTex.albedoMap,
      bumpMap: rockTex.bumpMap,
      bumpScale: 0.16,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );

  const boulderObs = obstacles.filter((o) => o.kind === 'boulder');
  const outcropObs = obstacles.filter((o) => o.kind === 'outcrop' || o.kind === 'ridge_rock');
  const shelfObs = obstacles.filter((o) => o.kind === 'delta_shelf');

  const rockInstanced = new THREE.InstancedMesh(
    rockGeo,
    rockMat,
    Math.max(1, boulderObs.length),
  );
  rockInstanced.castShadow = true;
  rockInstanced.receiveShadow = true;
  rockInstanced.count = boulderObs.length;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const rockPalette = [0x6e3a29, 0x543228, 0x874b33, 0x4b2f28];

  boulderObs.forEach((ob, idx) => {
    const groundY = getMarsTerrainHeight(ob.x, ob.z);
    dummy.position.set(ob.x, groundY + ob.scaleY * 0.36, ob.z);
    dummy.rotation.set(0.08 * Math.sin(idx), ob.rotY, 0.08 * Math.cos(idx));
    dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
    dummy.updateMatrix();
    rockInstanced.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(rockPalette[idx % rockPalette.length]);
    rockInstanced.setColorAt(idx, cTmp);
  });
  rockInstanced.instanceMatrix.needsUpdate = true;
  if (rockInstanced.instanceColor) rockInstanced.instanceColor.needsUpdate = true;
  rockInstanced.computeBoundingSphere();

  // Scattered small non-colliding pebbles for ground scale feel
  const pebbleCount = 240;
  const pebbleGeo = track(new THREE.DodecahedronGeometry(0.18, 0));
  const pebbleInstanced = new THREE.InstancedMesh(pebbleGeo, rockMat, pebbleCount);
  pebbleInstanced.receiveShadow = true;
  for (let i = 0; i < pebbleCount; i++) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const dist = 8 + ((i * 29.3) % 120);
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    const py = getMarsTerrainHeight(px, pz);
    const s = 0.65 + (i % 5) * 0.24;
    dummy.position.set(px, py + 0.05, pz);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(s * 1.2, s * 0.65, s);
    dummy.updateMatrix();
    pebbleInstanced.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(rockPalette[(i + 1) % rockPalette.length]);
    pebbleInstanced.setColorAt(i, cTmp);
  }
  pebbleInstanced.instanceMatrix.needsUpdate = true;
  if (pebbleInstanced.instanceColor) pebbleInstanced.instanceColor.needsUpdate = true;
  pebbleInstanced.computeBoundingSphere();

  // Scientific POI target outcrops & surveyor beacons
  const poiGroup = new THREE.Group();
  const poiBeacons = new Map<string, THREE.Mesh>();

  const targetRockGeo = track(new THREE.DodecahedronGeometry(0.82, 1));
  const specimenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa45d3b,
      roughness: 0.78,
      metalness: 0.12,
    }),
  );
  const veinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6ccb2,
      roughness: 0.55,
      metalness: 0.15,
    }),
  );
  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.8 }),
  );
  const poleGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 8));
  const beaconHeadGeo = track(new THREE.OctahedronGeometry(0.22, 0));

  const calPlateGeo = track(new THREE.BoxGeometry(0.32, 0.04, 0.24));
  const calPlateMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.6 }),
  );

  pois.forEach((poi) => {
    const g = new THREE.Group();
    const gy = getMarsTerrainHeight(poi.x, poi.z);
    g.position.set(poi.x, gy, poi.z);

    // Distinct stratified target rock outcrop for EVA sampling
    const rockBase = new THREE.Mesh(targetRockGeo, specimenMat);
    rockBase.scale.set(1.25, 0.72, 1.05);
    rockBase.position.y = 0.38;
    rockBase.castShadow = true;
    rockBase.receiveShadow = true;
    g.add(rockBase);

    const mineralVein = new THREE.Mesh(targetRockGeo, veinMat);
    mineralVein.scale.set(0.68, 0.42, 0.62);
    mineralVein.position.set(0.22, 0.56, 0.15);
    mineralVein.castShadow = true;
    g.add(mineralVein);

    // Adjacent telemetry survey stake (1.8 m offset) + Mars rover calibration target plate
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(-1.35, 0.9, -0.6);
    pole.castShadow = true;
    g.add(pole);

    const calPlate = new THREE.Mesh(calPlateGeo, calPlateMat);
    calPlate.position.set(-1.35, 1.4, -0.45);
    calPlate.rotation.x = 0.35;
    g.add(calPlate);

    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.35,
      }),
    );
    const beaconHead = new THREE.Mesh(beaconHeadGeo, beaconMat);
    beaconHead.position.set(-1.35, 1.98, -0.6);
    g.add(beaconHead);

    poiBeacons.set(poi.id, beaconHead);
    poiGroup.add(g);
  });

  // Mars EVA-only foot activity stakes
  const marsFootActs = FOOT_ACTIVITIES_BY_SITE.mars || [];
  if (marsFootActs.length > 0) {
    const stakeGeo = track(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 8));
    const capGeo = track(new THREE.OctahedronGeometry(0.14, 0));
    const footMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.4,
      }),
    );
    marsFootActs.forEach((act) => {
      const gy = getMarsTerrainHeight(act.x, act.z);
      const fg = new THREE.Group();
      fg.position.set(act.x, gy, act.z);
      const pole = new THREE.Mesh(stakeGeo, poleMat);
      pole.position.y = 0.5;
      pole.castShadow = true;
      fg.add(pole);
      const cap = new THREE.Mesh(capGeo, footMat);
      cap.position.y = 1.08;
      fg.add(cap);
      poiGroup.add(fg);
    });
  }

  // Discreet hidden Mars Easter egg tribute plinths
  const marsEggs = EASTER_EGGS_CATALOG.filter((e) => e.siteId === 'mars');
  if (marsEggs.length > 0) {
    const plinthGeo = track(new THREE.BoxGeometry(0.55, 0.62, 0.4));
    const plaqueGeo = track(new THREE.BoxGeometry(0.44, 0.28, 0.06));
    const plinthMat = track(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.65 }),
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.85,
      }),
    );
    marsEggs.forEach((egg) => {
      const gy = getMarsTerrainHeight(egg.x, egg.z);
      const eg = new THREE.Group();
      eg.position.set(egg.x, gy, egg.z);
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.31;
      plinth.castShadow = true;
      eg.add(plinth);
      const plaque = new THREE.Mesh(plaqueGeo, goldMat);
      plaque.position.set(0, 0.68, 0.08);
      plaque.rotation.x = -0.35;
      eg.add(plaque);
      poiGroup.add(eg);
    });
  }

  // Stratified Martian outcrops synced 1:1 with colliders
  if (outcropObs.length > 0) {
    const outcropInst = new THREE.InstancedMesh(outcropGeo, rockMat, outcropObs.length);
    outcropInst.castShadow = true;
    outcropInst.receiveShadow = true;
    outcropObs.forEach((ob, idx) => {
      const groundY = getMarsTerrainHeight(ob.x, ob.z);
      dummy.position.set(ob.x, groundY + ob.scaleY * 0.36, ob.z);
      dummy.rotation.set(0.05 * Math.sin(idx), ob.rotY, 0.05 * Math.cos(idx));
      dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
      dummy.updateMatrix();
      outcropInst.setMatrixAt(idx, dummy.matrix);
      cTmp.setHex(rockPalette[(idx + 2) % rockPalette.length]);
      outcropInst.setColorAt(idx, cTmp);
    });
    outcropInst.instanceMatrix.needsUpdate = true;
    if (outcropInst.instanceColor) outcropInst.instanceColor.needsUpdate = true;
    outcropInst.computeBoundingSphere();
    poiGroup.add(outcropInst);
  }

  // Stratified Jezero sedimentary delta ledges synced 1:1 with delta_shelf colliders
  const shelfGeo = track(new THREE.BoxGeometry(2.8, 0.55, 2.2));
  const shelfMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8f4e37,
      map: rockTex.albedoMap,
      bumpMap: rockTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.91,
      metalness: 0.04,
    }),
  );
  const shelfInstanced = new THREE.InstancedMesh(
    shelfGeo,
    shelfMat,
    Math.max(1, shelfObs.length),
  );
  shelfInstanced.castShadow = true;
  shelfInstanced.receiveShadow = true;
  shelfInstanced.count = shelfObs.length;
  shelfObs.forEach((ob, idx) => {
    const sy = getMarsTerrainHeight(ob.x, ob.z);
    dummy.position.set(ob.x, sy + 0.14, ob.z);
    dummy.rotation.set(0.04 * Math.sin(idx), ob.rotY, 0.04 * Math.cos(idx));
    dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
    dummy.updateMatrix();
    shelfInstanced.setMatrixAt(idx, dummy.matrix);
  });
  shelfInstanced.instanceMatrix.needsUpdate = true;
  shelfInstanced.computeBoundingSphere();

  const marsLandmarks = createDestinationLandmarks3D('mars', getMarsTerrainHeight);
  poiGroup.add(marsLandmarks.group);
  disposables.push(marsLandmarks);

  return {
    rockInstanced,
    pebbleInstanced,
    shelfInstanced,
    poiGroup,
    poiBeacons,
    update: marsLandmarks.update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
