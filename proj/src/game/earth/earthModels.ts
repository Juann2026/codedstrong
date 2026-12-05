import * as THREE from 'three';
import { EASTER_EGGS_CATALOG, FOOT_ACTIVITIES_BY_SITE } from '../../data/progressionCatalog';
import type { EarthObstacle, TerrestrialSiteConfig } from './earthConfig';
import { createDestinationLandmarks3D } from '../shared/landmarkModels3D';
import {
  buildProceduralRockGeometries,
  createProceduralRockTextures,
} from '../shared/proceduralTextures';

export interface EarthVehicleModelRig {
  root: THREE.Group;
  chassisPivot: THREE.Group;
  wheels: THREE.Group[]; // [FL, RL, FR, RR]
  wheelKnuckles: THREE.Group[]; // [FL, RL, FR, RR]
  frontSteerKnuckles: THREE.Group[]; // [FL, FR]
  brakeLightMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface EarthExplorerModelRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

export interface TerrestrialPropsRig {
  rockInstanced: THREE.InstancedMesh;
  pebbleInstanced: THREE.InstancedMesh;
  biomeGroup: THREE.Group;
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
  grad.addColorStop(0, 'rgba(18, 12, 8, 0.72)');
  grad.addColorStop(0.6, 'rgba(18, 12, 8, 0.28)');
  grad.addColorStop(1, 'rgba(18, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Composite 4x4 Scientific Off-Road Expedition Truck grounded at y = 0 bottom-center.
 * Features expedition cab, roof rack + LED light bar, headlights, rear sample cargo cases,
 * communication mast + parabolic/GPS dish, suspension struts, and 4 articulated knobby wheels.
 */
export function createEarthResearchTruckModel(
  accentHex = 0xf59e0b,
  bodyHex = 0xebe8df,
): EarthVehicleModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'earth_research_truck_root';

  // Soft radial contact shadow directly beneath truck
  const shadowTex = track(createRadialShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(3.5, 5.2));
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

  // PBR materials with clear roughness/metalness contrast
  const bodyWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.22 }),
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42, metalness: 0.28 }),
  );
  const darkFrameMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.56, metalness: 0.72 }),
  );
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x16293d,
      roughness: 0.1,
      metalness: 0.85,
    }),
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.86, metalness: 0.08 }),
  );
  const alloyRimMat = track(
    new THREE.MeshStandardMaterial({ color: 0xa2aab8, roughness: 0.25, metalness: 0.88 }),
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff7d6,
      emissive: 0xffe49c,
      emissiveIntensity: 0.75,
      roughness: 0.15,
    }),
  );
  const tailLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    }),
  );
  const caseOliveMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4d3b, roughness: 0.65, metalness: 0.12 }),
  );
  const instrumentBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      roughness: 0.22,
      metalness: 0.65,
    }),
  );

  // Suspended chassis pivot
  const chassisPivot = new THREE.Group();
  chassisPivot.position.y = 0.54;
  root.add(chassisPivot);

  // 1. Ladder frame chassis + bumpers + skid plate
  const frameGeo = track(new THREE.BoxGeometry(1.78, 0.22, 4.18));
  const frameMesh = new THREE.Mesh(frameGeo, darkFrameMat);
  frameMesh.position.set(0, 0.18, 0);
  frameMesh.castShadow = true;
  chassisPivot.add(frameMesh);

  const frontBumperGeo = track(new THREE.BoxGeometry(1.94, 0.24, 0.26));
  const frontBumper = new THREE.Mesh(frontBumperGeo, darkFrameMat);
  frontBumper.position.set(0, 0.22, 2.12);
  frontBumper.castShadow = true;
  chassisPivot.add(frontBumper);

  // 2. Hood + Front Cab Body
  const hoodGeo = track(new THREE.BoxGeometry(1.86, 0.52, 1.25));
  const hood = new THREE.Mesh(hoodGeo, bodyWhiteMat);
  hood.position.set(0, 0.56, 1.38);
  hood.castShadow = true;
  hood.receiveShadow = true;
  chassisPivot.add(hood);

  // High-visibility expedition stripe along sides
  const stripeGeo = track(new THREE.BoxGeometry(1.9, 0.12, 3.88));
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.position.set(0, 0.52, 0.02);
  chassisPivot.add(stripe);

  const cabGeo = track(new THREE.BoxGeometry(1.84, 0.84, 1.48));
  const cab = new THREE.Mesh(cabGeo, bodyWhiteMat);
  cab.position.set(0, 1.04, 0.24);
  cab.castShadow = true;
  cab.receiveShadow = true;
  chassisPivot.add(cab);

  // Angled Windshield & Side Windows
  const windshieldGeo = track(new THREE.BoxGeometry(1.64, 0.5, 0.08));
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 1.12, 0.99);
  windshield.rotation.x = -0.22;
  chassisPivot.add(windshield);

  const sideWinGeo = track(new THREE.BoxGeometry(1.88, 0.36, 1.12));
  const sideWins = new THREE.Mesh(sideWinGeo, glassMat);
  sideWins.position.set(0, 1.14, 0.22);
  chassisPivot.add(sideWins);

  // 3. Headlights + Rear Tail Lights
  const lampGeo = track(new THREE.BoxGeometry(0.28, 0.14, 0.08));
  const lampL = new THREE.Mesh(lampGeo, headlightMat);
  lampL.position.set(-0.66, 0.6, 2.02);
  chassisPivot.add(lampL);
  const lampR = new THREE.Mesh(lampGeo, headlightMat);
  lampR.position.set(0.66, 0.6, 2.02);
  chassisPivot.add(lampR);

  const tailGeo = track(new THREE.BoxGeometry(0.24, 0.14, 0.08));
  const tailL = new THREE.Mesh(tailGeo, tailLightMat);
  tailL.position.set(-0.74, 0.56, -2.02);
  chassisPivot.add(tailL);
  const tailR = new THREE.Mesh(tailGeo, tailLightMat);
  tailR.position.set(0.74, 0.56, -2.02);
  chassisPivot.add(tailR);

  // 4. Roof Expedition Rack + LED Light Bar + Amber Beacon
  const rackGeo = track(new THREE.BoxGeometry(1.68, 0.08, 1.32));
  const rack = new THREE.Mesh(rackGeo, darkFrameMat);
  rack.position.set(0, 1.5, 0.22);
  rack.castShadow = true;
  chassisPivot.add(rack);

  const ledBarGeo = track(new THREE.BoxGeometry(1.36, 0.09, 0.12));
  const ledBar = new THREE.Mesh(ledBarGeo, headlightMat);
  ledBar.position.set(0, 1.55, 0.84);
  chassisPivot.add(ledBar);

  const beaconGeo = track(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 12));
  const beacon = new THREE.Mesh(beaconGeo, accentMat);
  beacon.position.set(0.62, 1.6, -0.22);
  chassisPivot.add(beacon);

  // Expedition snorkel intake + roof spare recovery tire
  const snorkelVertGeo = track(new THREE.CylinderGeometry(0.045, 0.05, 0.78, 8));
  const snorkel = new THREE.Mesh(snorkelVertGeo, darkFrameMat);
  snorkel.position.set(0.95, 1.08, 0.96);
  snorkel.castShadow = true;
  chassisPivot.add(snorkel);

  const spareTireGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16));
  const spareTire = new THREE.Mesh(spareTireGeo, tireMat);
  spareTire.position.set(-0.24, 1.64, -0.05);
  spareTire.castShadow = true;
  chassisPivot.add(spareTire);

  // 5. Rear Scientific Cargo Bed + Sample Transport Cases + Comms Mast
  const bedWallsGeo = track(new THREE.BoxGeometry(1.86, 0.52, 1.56));
  const bedBox = new THREE.Mesh(bedWallsGeo, bodyWhiteMat);
  bedBox.position.set(0, 0.56, -1.24);
  bedBox.castShadow = true;
  bedBox.receiveShadow = true;
  chassisPivot.add(bedBox);

  // Sealed rock/soil sample transport cases & field canister rack
  const sampleCaseGeo = track(new THREE.BoxGeometry(0.72, 0.34, 0.62));
  const caseA = new THREE.Mesh(sampleCaseGeo, caseOliveMat);
  caseA.position.set(-0.42, 0.94, -1.18);
  caseA.castShadow = true;
  chassisPivot.add(caseA);

  const caseB = new THREE.Mesh(sampleCaseGeo, accentMat);
  caseB.scale.set(0.85, 0.72, 0.9);
  caseB.position.set(0.45, 0.89, -1.32);
  caseB.castShadow = true;
  chassisPivot.add(caseB);

  // Field Spectrometer / Telemetry Console Box
  const consoleGeo = track(new THREE.BoxGeometry(0.48, 0.38, 0.44));
  const consoleBox = new THREE.Mesh(consoleGeo, darkFrameMat);
  consoleBox.position.set(0.46, 0.95, -0.78);
  consoleBox.castShadow = true;
  chassisPivot.add(consoleBox);

  const sensorFaceGeo = track(new THREE.BoxGeometry(0.32, 0.16, 0.04));
  const sensorFace = new THREE.Mesh(sensorFaceGeo, instrumentBlueMat);
  sensorFace.position.set(0.46, 1.0, -0.55);
  chassisPivot.add(sensorFace);

  // Comms Dish + Whip Antenna on rear rollbar
  const rollbarGeo = track(new THREE.BoxGeometry(1.72, 0.62, 0.12));
  const rollbar = new THREE.Mesh(rollbarGeo, darkFrameMat);
  rollbar.position.set(0, 1.12, -0.52);
  rollbar.castShadow = true;
  chassisPivot.add(rollbar);

  const antennaMastGeo = track(new THREE.CylinderGeometry(0.018, 0.024, 0.98, 8));
  const antennaMast = new THREE.Mesh(antennaMastGeo, darkFrameMat);
  antennaMast.position.set(-0.72, 1.88, -0.52);
  chassisPivot.add(antennaMast);

  const gpsDishPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.24, 0.08),
  ];
  const gpsDishGeo = track(new THREE.LatheGeometry(gpsDishPoints, 16));
  const gpsDish = new THREE.Mesh(gpsDishGeo, bodyWhiteMat);
  gpsDish.position.set(0.12, 1.56, 0.15);
  gpsDish.rotation.x = 0.2;
  chassisPivot.add(gpsDish);

  // 6. 4 Knobby All-Terrain Wheels + Suspension Arms + Front-only Steering Knuckles
  const wheelRadius = 0.46;
  const wheelWidth = 0.34;
  const tireGeo = track(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 22));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(0.25, 0.25, wheelWidth + 0.03, 14));
  rimGeo.rotateZ(Math.PI / 2);
  const lugGeo = track(new THREE.BoxGeometry(wheelWidth + 0.02, 0.04, 0.07));
  const strutGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 8));

  const wheelDefs = [
    { x: -1.04, z: 1.38, front: true },  // FL
    { x: -1.04, z: -1.28, front: false }, // RL
    { x: 1.04, z: 1.38, front: true },   // FR
    { x: 1.04, z: -1.28, front: false },  // RR
  ];

  const wheels: THREE.Group[] = [];
  const wheelKnuckles: THREE.Group[] = [];
  const frontSteerKnuckles: THREE.Group[] = [];

  wheelDefs.forEach((wd) => {
    const knuckle = new THREE.Group();
    knuckle.position.set(wd.x, wheelRadius, wd.z);

    const strut = new THREE.Mesh(strutGeo, accentMat);
    strut.position.set(wd.x < 0 ? 0.16 : -0.16, 0.22, 0);
    strut.rotation.z = wd.x < 0 ? -0.25 : 0.25;
    knuckle.add(strut);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, alloyRimMat);
    spinGroup.add(rim);

    // 8 visible off-road tire lugs for unmistakable spin motion
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, tireMat);
      lug.position.set(0, Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius);
      lug.rotation.x = -ang;
      spinGroup.add(lug);
    }

    knuckle.add(spinGroup);
    root.add(knuckle);

    wheels.push(spinGroup);
    wheelKnuckles.push(knuckle);
    if (wd.front) {
      frontSteerKnuckles.push(knuckle);
    }
  });

  return {
    root,
    chassisPivot,
    wheels,
    wheelKnuckles,
    frontSteerKnuckles,
    brakeLightMat: tailLightMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Composite Terrestrial Field Geologist Explorer grounded at y = 0 bottom-center.
 * Dressed in desert expedition field gear (sun hat, breathable khaki jacket + safety vest,
 * cargo trousers, hiking boots, geological backpack, handheld field tablet). NO space suit.
 */
export function createEarthExplorerModel(
  jacketHex = 0xc2a878,
  vestHex = 0xd97706,
  isPolar = false,
): EarthExplorerModelRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = 'earth_explorer_root';

  const shadowTex = track(createRadialShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(1.05, 1.05));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const jacketMat = track(
    new THREE.MeshStandardMaterial({
      color: isPolar ? 0xdc2626 : jacketHex,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const vestMat = track(
    new THREE.MeshStandardMaterial({
      color: isPolar ? 0xf59e0b : vestHex,
      roughness: 0.65,
      metalness: 0.06,
    }),
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: isPolar ? 0x1e293b : 0x4b5340,
      roughness: 0.85,
      metalness: 0.03,
    }),
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.78, metalness: 0.08 }),
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd9a07a, roughness: 0.68, metalness: 0.02 }),
  );
  const hatMat = track(
    new THREE.MeshStandardMaterial({
      color: isPolar ? 0x991b1b : 0x9c8259,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const glassesMat = track(
    new THREE.MeshStandardMaterial({
      color: isPolar ? 0xf97316 : 0x0f172a,
      emissive: isPolar ? 0x9a3412 : 0x000000,
      emissiveIntensity: isPolar ? 0.22 : 0,
      roughness: 0.14,
      metalness: 0.85,
    }),
  );
  const packMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2f3e46, roughness: 0.78, metalness: 0.1 }),
  );
  const tabletMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Torso (expedition jacket + hi-vis safety vest)
  const torsoGeo = track(new THREE.BoxGeometry(isPolar ? 0.46 : 0.42, 0.54, isPolar ? 0.28 : 0.24));
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const vestGeo = track(new THREE.BoxGeometry(isPolar ? 0.48 : 0.44, 0.36, isPolar ? 0.3 : 0.26));
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.position.y = 1.13;
  vest.castShadow = true;
  bodyPivot.add(vest);

  // Geological Field Backpack + rock hammer handle
  const packGeo = track(new THREE.BoxGeometry(0.34, 0.48, 0.18));
  const pack = new THREE.Mesh(packGeo, packMat);
  pack.position.set(0, 1.15, -0.2);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const antennaGeo = track(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8));
  const antenna = new THREE.Mesh(antennaGeo, glassesMat);
  antenna.position.set(0.12, 1.54, -0.22);
  bodyPivot.add(antenna);

  // Head + Polar UV Ski Goggles / Desert Wide-Brim Sun Hat
  const headGeo = track(new THREE.SphereGeometry(0.145, 16, 14));
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 1.54, 0.02);
  head.castShadow = true;
  bodyPivot.add(head);

  const glassesGeo = track(new THREE.BoxGeometry(0.22, isPolar ? 0.075 : 0.055, 0.08));
  const glasses = new THREE.Mesh(glassesGeo, glassesMat);
  glasses.position.set(0, 1.56, 0.13);
  bodyPivot.add(glasses);

  if (isPolar) {
    const hoodGeo = track(new THREE.SphereGeometry(0.178, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68));
    const hood = new THREE.Mesh(hoodGeo, hatMat);
    hood.position.set(0, 1.56, -0.01);
    hood.castShadow = true;
    bodyPivot.add(hood);

    const collarGeo = track(new THREE.TorusGeometry(0.16, 0.048, 8, 16));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, jacketMat);
    collar.position.set(0, 1.43, 0);
    bodyPivot.add(collar);
  } else {
    const hatBrimGeo = track(new THREE.CylinderGeometry(0.3, 0.32, 0.03, 18));
    const hatBrim = new THREE.Mesh(hatBrimGeo, hatMat);
    hatBrim.position.set(0, 1.65, 0.01);
    hatBrim.castShadow = true;
    bodyPivot.add(hatBrim);

    const hatCrownGeo = track(new THREE.CylinderGeometry(0.13, 0.155, 0.13, 16));
    const hatCrown = new THREE.Mesh(hatCrownGeo, hatMat);
    hatCrown.position.set(0, 1.72, 0.01);
    hatCrown.castShadow = true;
    bodyPivot.add(hatCrown);
  }

  // Articulated Arms + Handheld Field Spectrometer/GPS Tablet
  const armGeo = track(new THREE.CylinderGeometry(0.062, 0.055, 0.44, 10));
  const handGeo = track(new THREE.SphereGeometry(0.055, 10, 10));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 1.34, 0);
  const lArmMesh = new THREE.Mesh(armGeo, jacketMat);
  lArmMesh.position.y = -0.22;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.45;
  leftArm.add(lHand);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 1.34, 0);
  const rArmMesh = new THREE.Mesh(armGeo, jacketMat);
  rArmMesh.position.y = -0.22;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.45;
  rightArm.add(rHand);
  const tabletGeo = track(new THREE.BoxGeometry(0.08, 0.03, 0.17));
  const tablet = new THREE.Mesh(tabletGeo, tabletMat);
  tablet.position.set(0, -0.46, 0.1);
  rightArm.add(tablet);
  bodyPivot.add(rightArm);

  // Articulated Legs + Hiking Boots grounded at y = 0
  const legGeo = track(new THREE.CylinderGeometry(0.082, 0.072, 0.66, 10));
  const bootGeo = track(new THREE.BoxGeometry(0.14, 0.13, 0.25));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.82, 0);
  const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
  lLegMesh.position.y = -0.34;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(bootGeo, bootMat);
  lBoot.position.set(0, -0.75, 0.04);
  lBoot.castShadow = true;
  leftLeg.add(lBoot);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.82, 0);
  const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rLegMesh.position.y = -0.34;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);
  const rBoot = new THREE.Mesh(bootGeo, bootMat);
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
 * Instanced desert rocks, evaporite slabs, gravel pebbles, and scientific POI outcrops + beacons.
 */
export function createTerrestrialEnvironmentProps(
  config: TerrestrialSiteConfig,
  obstacles: EarthObstacle[],
): TerrestrialPropsRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const geoms = buildProceduralRockGeometries(config.obstacleSeed);
  const rockGeo = track(geoms.boulder);
  const outcropGeo = track(geoms.stratified);
  const slabGeo = track(geoms.angularSlab);

  const rockTex = createProceduralRockTextures(
    config.textureSeed,
    0xc8c2ba,
    0xf4eee6,
  );
  track(rockTex.albedoMap);
  track(rockTex.bumpMap);

  const rockMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rockTex.albedoMap,
      bumpMap: rockTex.bumpMap,
      bumpScale: 0.16,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const boulderObs = obstacles.filter((o) => o.kind === 'boulder');
  const outcropObs = obstacles.filter((o) => o.kind === 'outcrop');
  const slabObs = obstacles.filter((o) => o.kind === 'salt_slab');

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
  const palette = config.palette.rockPaletteHex;

  boulderObs.forEach((ob, idx) => {
    const groundY = config.heightFn(ob.x, ob.z);
    dummy.position.set(ob.x, groundY + ob.scaleY * 0.34, ob.z);
    dummy.rotation.set(0.06 * Math.sin(idx), ob.rotY, 0.06 * Math.cos(idx));
    dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
    dummy.updateMatrix();
    rockInstanced.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(palette[idx % palette.length]);
    rockInstanced.setColorAt(idx, cTmp);
  });
  rockInstanced.instanceMatrix.needsUpdate = true;
  if (rockInstanced.instanceColor) rockInstanced.instanceColor.needsUpdate = true;
  rockInstanced.computeBoundingSphere();

  const pebbleCount = 300;
  const pebbleGeo = track(new THREE.DodecahedronGeometry(0.18, 0));
  const pebbleInstanced = new THREE.InstancedMesh(pebbleGeo, rockMat, pebbleCount);
  pebbleInstanced.receiveShadow = true;
  for (let i = 0; i < pebbleCount; i++) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const dist = 9 + ((i * 31.7) % (config.playableRadiusM - 16));
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    const py = config.heightFn(px, pz);
    const s = 0.6 + (i % 5) * 0.25;
    dummy.position.set(px, py + 0.04, pz);
    dummy.rotation.set(i * 0.35, i * 0.9, 0);
    dummy.scale.set(s * 1.25, s * 0.62, s);
    dummy.updateMatrix();
    pebbleInstanced.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(palette[(i + 1) % palette.length]);
    pebbleInstanced.setColorAt(i, cTmp);
  }
  pebbleInstanced.instanceMatrix.needsUpdate = true;
  if (pebbleInstanced.instanceColor) pebbleInstanced.instanceColor.needsUpdate = true;
  pebbleInstanced.computeBoundingSphere();

  const poiGroup = new THREE.Group();
  const poiBeacons = new Map<string, THREE.Mesh>();

  const targetRockGeo = track(new THREE.DodecahedronGeometry(0.92, 1));
  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.8 }),
  );
  const poleGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 2.1, 8));
  const beaconHeadGeo = track(new THREE.OctahedronGeometry(0.24, 0));

  const poiBoxGeo = track(new THREE.BoxGeometry(0.42, 0.24, 0.34));
  const poiBoxMat = track(
    new THREE.MeshStandardMaterial({
      color:
        config.biome === 'polar_glacier'
          ? 0xf97316
          : config.biome === 'volcanic_lava' || config.biome === 'volcanic_crater'
            ? 0xef4444
            : config.biome === 'hyperarid_salar' || config.biome === 'evaporite_basin'
              ? 0xf59e0b
              : 0x38bdf8,
      roughness: 0.45,
      metalness: 0.35,
    }),
  );

  config.pois.forEach((poi) => {
    const g = new THREE.Group();
    const gy = config.heightFn(poi.x, poi.z);
    g.position.set(poi.x, gy, poi.z);

    const specMat = track(
      new THREE.MeshStandardMaterial({
        color: poi.outcropTintHex,
        roughness: 0.82,
        metalness: 0.08,
      }),
    );
    const veinMat = track(
      new THREE.MeshStandardMaterial({
        color: poi.veinTintHex,
        roughness: 0.56,
        metalness: 0.12,
      }),
    );

    const rockBase = new THREE.Mesh(targetRockGeo, specMat);
    rockBase.scale.set(1.38, 0.78, 1.12);
    rockBase.position.y = 0.42;
    rockBase.castShadow = true;
    rockBase.receiveShadow = true;
    g.add(rockBase);

    const mineralVein = new THREE.Mesh(targetRockGeo, veinMat);
    mineralVein.scale.set(0.75, 0.42, 0.68);
    mineralVein.position.set(0.26, 0.62, 0.18);
    mineralVein.castShadow = true;
    g.add(mineralVein);

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(-1.5, 1.0, -0.7);
    pole.castShadow = true;
    g.add(pole);

    // Biome-specific portable field sensor case beside pole
    const sensorCase = new THREE.Mesh(poiBoxGeo, poiBoxMat);
    sensorCase.position.set(-1.12, 0.12, -0.78);
    sensorCase.castShadow = true;
    g.add(sensorCase);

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
    beaconHead.position.set(-1.5, 2.18, -0.7);
    g.add(beaconHead);

    poiBeacons.set(poi.id, beaconHead);
    poiGroup.add(g);
  });

  // On-foot exclusive micro-activity markers (low field tripod stakes so narrow corridors read naturally)
  const footActivities = FOOT_ACTIVITIES_BY_SITE[config.id] || [];
  if (footActivities.length > 0) {
    const stakeGeo = track(new THREE.CylinderGeometry(0.025, 0.03, 1.05, 8));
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
    footActivities.forEach((act) => {
      const gy = config.heightFn(act.x, act.z);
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

  // Discreet hidden Easter egg tribute markers (small plinth + commemorative plaque, no giant beacon)
  const siteEggs = EASTER_EGGS_CATALOG.filter((e) => e.siteId === config.id);
  if (siteEggs.length > 0) {
    const plinthGeo = track(new THREE.BoxGeometry(0.55, 0.65, 0.4));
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
    siteEggs.forEach((egg) => {
      const gy = config.heightFn(egg.x, egg.z);
      const eg = new THREE.Group();
      eg.position.set(egg.x, gy, egg.z);
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.32;
      plinth.castShadow = true;
      eg.add(plinth);
      const plaque = new THREE.Mesh(plaqueGeo, goldMat);
      plaque.position.set(0, 0.72, 0.08);
      plaque.rotation.x = -0.35;
      eg.add(plaque);
      poiGroup.add(eg);
    });
  }

  const biomeGroup = new THREE.Group();
  biomeGroup.name = `biome_decor_${config.biome}`;

  // Authentic Biome-Specific Geological Landforms & Sparse Flora (InstancedMesh -> low draw calls)
  const isClearOfTrack = (px: number, pz: number) => {
    if (Math.hypot(px - config.spawn.x, pz - config.spawn.z) < 11) return false;
    for (let i = 0; i < config.pois.length; i++) {
      if (Math.hypot(px - config.pois[i].x, pz - config.pois[i].z) < 7.5) return false;
    }
    return true;
  };

  // Stratified outcrops & angular salt slabs synced to registered obstacle coordinates
  if (outcropObs.length > 0) {
    const outcropInst = new THREE.InstancedMesh(outcropGeo, rockMat, outcropObs.length);
    outcropInst.castShadow = true;
    outcropInst.receiveShadow = true;
    outcropObs.forEach((ob, idx) => {
      const groundY = config.heightFn(ob.x, ob.z);
      dummy.position.set(ob.x, groundY + ob.scaleY * 0.36, ob.z);
      dummy.rotation.set(0.05 * Math.sin(idx), ob.rotY, 0.05 * Math.cos(idx));
      dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
      dummy.updateMatrix();
      outcropInst.setMatrixAt(idx, dummy.matrix);
      cTmp.setHex(palette[(idx + 1) % palette.length]);
      outcropInst.setColorAt(idx, cTmp);
    });
    outcropInst.instanceMatrix.needsUpdate = true;
    if (outcropInst.instanceColor) outcropInst.instanceColor.needsUpdate = true;
    outcropInst.computeBoundingSphere();
    biomeGroup.add(outcropInst);
  }

  if (slabObs.length > 0) {
    const slabInst = new THREE.InstancedMesh(slabGeo, rockMat, slabObs.length);
    slabInst.castShadow = true;
    slabInst.receiveShadow = true;
    slabObs.forEach((ob, idx) => {
      const groundY = config.heightFn(ob.x, ob.z);
      dummy.position.set(ob.x, groundY + ob.scaleY * 0.3, ob.z);
      dummy.rotation.set(0.08 * Math.sin(idx), ob.rotY, 0.08 * Math.cos(idx));
      dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
      dummy.updateMatrix();
      slabInst.setMatrixAt(idx, dummy.matrix);
      cTmp.setHex(palette[palette.length - 1]);
      slabInst.setColorAt(idx, cTmp);
    });
    slabInst.instanceMatrix.needsUpdate = true;
    if (slabInst.instanceColor) slabInst.instanceColor.needsUpdate = true;
    slabInst.computeBoundingSphere();
    biomeGroup.add(slabInst);
  }

  const seracObs = obstacles.filter((o) => o.kind === 'serac');
  const spireObs = obstacles.filter((o) => o.kind === 'basalt_spire');
  const pillarObs = obstacles.filter((o) => o.kind === 'pillar');

  if (config.biome === 'polar_glacier' && seracObs.length > 0) {
    // Glacial ice seracs synced 1:1 with registered physics obstacles
    const iceGeo = track(new THREE.ConeGeometry(1.1, 3.6, 5));
    const iceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4eefa,
        bumpMap: rockTex.bumpMap,
        bumpScale: 0.09,
        roughness: 0.18,
        metalness: 0.08,
        envMapIntensity: 0.9,
      }),
    );
    const iceInst = new THREE.InstancedMesh(iceGeo, iceMat, seracObs.length);
    iceInst.castShadow = true;
    iceInst.receiveShadow = true;
    seracObs.forEach((ob, idx) => {
      const y = config.heightFn(ob.x, ob.z);
      dummy.position.set(ob.x, y + ob.scaleY * 1.15, ob.z);
      dummy.rotation.set(0.12 * Math.sin(idx), ob.rotY, 0.12 * Math.cos(idx));
      dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
      dummy.updateMatrix();
      iceInst.setMatrixAt(idx, dummy.matrix);
    });
    iceInst.instanceMatrix.needsUpdate = true;
    biomeGroup.add(iceInst);
  } else if (config.biome === 'volcanic_lava') {
    // Basaltic aa spires synced 1:1 with registered physics obstacles
    if (spireObs.length > 0) {
      const spireGeo = track(new THREE.CylinderGeometry(0.28, 0.85, 2.6, 6));
      const spireMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x262326,
          bumpMap: rockTex.bumpMap,
          bumpScale: 0.18,
          roughness: 0.93,
          metalness: 0.08,
        }),
      );
      const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, spireObs.length);
      spireInst.castShadow = true;
      spireInst.receiveShadow = true;
      spireObs.forEach((ob, idx) => {
        const y = config.heightFn(ob.x, ob.z);
        dummy.position.set(ob.x, y + ob.scaleY * 0.8, ob.z);
        dummy.rotation.set(0.1 * Math.sin(idx), ob.rotY, 0.1 * Math.cos(idx));
        dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
        dummy.updateMatrix();
        spireInst.setMatrixAt(idx, dummy.matrix);
      });
      spireInst.instanceMatrix.needsUpdate = true;
      biomeGroup.add(spireInst);
    }

    const emberMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b2319,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        roughness: 0.85,
      }),
    );
    const ventGeo = track(new THREE.RingGeometry(0.15, 0.55, 10));
    ventGeo.rotateX(-Math.PI / 2);
    for (let v = 0; v < 8; v++) {
      const ang = (v / 8) * Math.PI * 2 + 0.4;
      const vx = Math.cos(ang) * 44;
      const vz = Math.sin(ang) * 44;
      const vy = config.heightFn(vx, vz);
      const vent = new THREE.Mesh(ventGeo, emberMat);
      vent.position.set(vx, vy + 0.08, vz);
      biomeGroup.add(vent);
    }
  } else {
    // Authentic biome-calibrated flora (Atacama Llareta domes, Arizona sagebrush, Patagonian coirón)
    const isLlareta = config.biome === 'hyperarid_salar';
    const isSage = config.biome === 'volcanic_crater';
    const tuftGeo = isLlareta
      ? track(new THREE.SphereGeometry(0.48, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55))
      : isSage
        ? track(new THREE.DodecahedronGeometry(0.36, 1))
        : track(new THREE.ConeGeometry(0.26, 0.64, 5));
    const tuftHex =
      config.biome === 'patagonian_badlands'
        ? 0xc4a254 // Golden coirón tussock grass
        : config.biome === 'volcanic_crater'
          ? 0x7c8f76 // Silvery Colorado Plateau sagebrush
          : isLlareta
            ? 0x6f8c3a // Olive-lime Andean Llareta cushion
            : 0x6b6f47;
    const tuftMat = track(
      new THREE.MeshStandardMaterial({ color: tuftHex, roughness: 0.94, metalness: 0.0 }),
    );
    const maxTufts = isLlareta ? 26 : 56;
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, maxTufts);
    tuftInst.castShadow = true;
    tuftInst.receiveShadow = true;
    let tuftPlaced = 0;
    for (let i = 0; i < 160 && tuftPlaced < maxTufts; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const minDist = isLlareta ? config.playableRadiusM * 0.52 : 20;
      const dist = minDist + ((i * 29.7) % Math.max(20, config.playableRadiusM - minDist - 12));
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isClearOfTrack(x, z)) continue;
      const y = config.heightFn(x, z);
      const blend = config.vertexBlendFn(x, z, y);
      if (blend.salarWeight > 0.48) continue;
      const s = 0.7 + (i % 4) * 0.3;
      dummy.position.set(x, y + (isLlareta ? 0.02 : 0.22 * s), z);
      dummy.rotation.set(0.08 * Math.sin(i), i * 1.3, 0.08 * Math.cos(i));
      dummy.scale.set(
        s * (isLlareta ? 1.45 : isSage ? 1.2 : 1.1),
        s * (isLlareta ? 0.68 : isSage ? 0.95 : 1.05),
        s * (isLlareta ? 1.35 : 1.0),
      );
      dummy.updateMatrix();
      tuftInst.setMatrixAt(tuftPlaced++, dummy.matrix);
    }
    tuftInst.count = tuftPlaced;
    tuftInst.instanceMatrix.needsUpdate = true;
    biomeGroup.add(tuftInst);

    if ((config.biome === 'sandstone_canyon' || config.biome === 'patagonian_badlands') && pillarObs.length > 0) {
      const pillarGeo = track(new THREE.CylinderGeometry(0.9, 1.35, 4.2, 7));
      const pillarMat = track(
        new THREE.MeshStandardMaterial({
          color: config.biome === 'sandstone_canyon' ? 0xb45338 : 0x9b4734,
          map: rockTex.albedoMap,
          bumpMap: rockTex.bumpMap,
          bumpScale: 0.18,
          roughness: 0.92,
          metalness: 0.02,
        }),
      );
      const pillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarObs.length);
      pillarInst.castShadow = true;
      pillarInst.receiveShadow = true;
      pillarObs.forEach((ob, idx) => {
        const y = config.heightFn(ob.x, ob.z);
        dummy.position.set(ob.x, y + ob.scaleY * 1.6, ob.z);
        dummy.rotation.set(0.04 * Math.sin(idx), ob.rotY, 0.04 * Math.cos(idx));
        dummy.scale.set(ob.scaleX, ob.scaleY, ob.scaleZ);
        dummy.updateMatrix();
        pillarInst.setMatrixAt(idx, dummy.matrix);
      });
      pillarInst.instanceMatrix.needsUpdate = true;
      biomeGroup.add(pillarInst);
    }
  }

  // Real-world landmarks unique to this terrestrial analog site
  const landmarksRig = createDestinationLandmarks3D(config.id, config.heightFn);
  biomeGroup.add(landmarksRig.group);
  disposables.push(landmarksRig);

  return {
    rockInstanced,
    pebbleInstanced,
    biomeGroup,
    poiGroup,
    poiBeacons,
    update: landmarksRig.update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
