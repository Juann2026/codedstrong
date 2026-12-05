import * as THREE from 'three';
import type {
  EarthObstacle,
  EarthPoiDefinition,
  TerrestrialSiteConfig,
} from './earthConfig';
import { getTerrestrialSlopeDeg, getTerrestrialTerrainNormal } from './earthTerrain';
import {
  deflectSteepBoundary,
  resolveCircleObstaclesMultiPass,
  resolveOrientedVehicleObstacles,
} from '../shared/collisionSystem';

/**
 * Earth reference gravity: 9.81 m/s² (2.64x stronger than Mars 3.721 m/s²).
 * Directly affects slope climb deceleration, downhill acceleration, jumping arc, and 4x4 suspension damping.
 */
export const EARTH_GRAVITY_MS2 = 9.81;
export const EARTH_VEHICLE_BOARD_MAX_DIST = 5.0; // m
export const EARTH_EXPLORER_RADIUS = 0.52; // m

export type EarthSurfaceKind =
  | 'salar'
  | 'glacier_ice'
  | 'dune_sand'
  | 'aa_lava'
  | 'badlands'
  | 'gravel';

export interface EarthVehiclePhysicsState {
  x: number;
  y: number;
  z: number;
  velY: number;
  airborne: boolean;
  yaw: number;
  speed: number; // m/s signed forward
  lateralSpeed: number; // m/s lateral slip/drift
  steerAngle: number; // front-wheel steer angle rad
  wheelSpin: number;
  pitch: number;
  roll: number;
  suspensionBounce: number;
  suspensionVel: number;
  wheelOffsets: [number, number, number, number]; // FL, FR, RL, RR vertical travel m
  surfaceKind: EarthSurfaceKind;
  braking: boolean;
  throttleFactor: number;
  energyPct: number; // simulated fuel / auxiliary battery %
  slopeDeg: number;
  colliding: boolean;
}

export interface EarthExplorerPhysicsState {
  active: boolean;
  x: number;
  y: number;
  groundY: number;
  z: number;
  yaw: number;
  velY: number;
  airborne: boolean;
  airTimeSec: number;
  jumpCount: number;
  crouching: boolean;
  sprinting: boolean;
  moveSpeed: number;
  walkCycle: number;
  landingSquash: number;
  colliding: boolean;
}

export interface EarthInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  sprint?: boolean;
  jump?: boolean;
  crouch?: boolean;
  joyX: number;
  joyY: number;
}

export interface EarthTelemetrySnapshot {
  siteId: string;
  actorMode: 'vehicle' | 'explorer';
  speedMs: number;
  speedKmh: number;
  energyPct: number;
  slopeDeg: number;
  elevationM: number;
  heightAboveGroundM: number;
  isAirborne: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  surfaceKind: EarthSurfaceKind;
  x: number;
  z: number;
  headingDeg: number;
  vehicleX: number;
  vehicleZ: number;
  vehicleYaw: number;
  explorerX: number;
  explorerZ: number;
  canDismount: boolean;
  canBoardVehicle: boolean;
  distanceToVehicleM: number;
  nearestPoi: EarthPoiDefinition | null;
  nearestPoiDistM: number;
  canInteractPoi: boolean;
  isColliding: boolean;
}

export function getEarthSurfaceKind(
  x: number,
  z: number,
  config: TerrestrialSiteConfig,
): EarthSurfaceKind {
  const y = config.heightFn(x, z);
  const blend = config.vertexBlendFn(x, z, y);
  if (config.biome === 'polar_glacier') {
    return blend.salarWeight > 0.38 ? 'glacier_ice' : 'gravel';
  }
  if (config.biome === 'volcanic_lava') {
    return blend.salarWeight > 0.45 ? 'gravel' : 'aa_lava';
  }
  if (config.biome === 'volcanic_crater') {
    return blend.quebradaWeight > 0.42 ? 'aa_lava' : blend.duneWeight > 0.4 ? 'dune_sand' : 'gravel';
  }
  if (blend.salarWeight > 0.45) return 'salar';
  if (blend.duneWeight > 0.45) return 'dune_sand';
  if (config.biome === 'patagonian_badlands' && blend.ridgeWeight > 0.35) return 'badlands';
  return 'gravel';
}

function getSurfaceTractionParams(surface: EarthSurfaceKind): {
  accelMult: number;
  dragMult: number;
  turnGripMult: number;
  brakeMult: number;
  lateralGrip: number;
  roughnessAmp: number;
} {
  switch (surface) {
    case 'glacier_ice':
      // Ice & frozen saline lake: lower drag, slight tire slip on sharp turns & longer braking distance
      return { accelMult: 0.84, dragMult: 0.58, turnGripMult: 0.72, brakeMult: 0.58, lateralGrip: 4.2, roughnessAmp: 0.012 };
    case 'dune_sand':
      // Deep dry sand: extra rolling resistance + slightly softer climb impulse
      return { accelMult: 0.86, dragMult: 1.52, turnGripMult: 0.88, brakeMult: 1.15, lateralGrip: 7.4, roughnessAmp: 0.015 };
    case 'salar':
      // Firm salt flat: crisp response & high top cruise speed
      return { accelMult: 1.06, dragMult: 0.82, turnGripMult: 1.04, brakeMult: 1.04, lateralGrip: 11.0, roughnessAmp: 0.008 };
    case 'aa_lava':
      // Jagged basalt malpaís: firm crawl grip, noticeable rolling suspension roughness
      return { accelMult: 0.94, dragMult: 1.25, turnGripMult: 0.95, brakeMult: 1.08, lateralGrip: 9.8, roughnessAmp: 0.042 };
    case 'badlands':
      return { accelMult: 0.96, dragMult: 1.12, turnGripMult: 0.92, brakeMult: 0.98, lateralGrip: 8.2, roughnessAmp: 0.026 };
    default:
      return { accelMult: 1.0, dragMult: 1.0, turnGripMult: 1.0, brakeMult: 1.0, lateralGrip: 9.5, roughnessAmp: 0.02 };
  }
}

function sample4x4WheelOffsets(
  x: number,
  centerY: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  airborne: boolean,
  config: TerrestrialSiteConfig,
): [number, number, number, number] {
  if (airborne) {
    return [-0.15, -0.15, -0.15, -0.15];
  }
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // Wheel local offsets matching createEarthVehicleMesh (x +/-0.95, z +/-1.28)
  const corners: [number, number][] = [
    [-0.95, 1.28], // FL
    [0.95, 1.28], // FR
    [-0.95, -1.28], // RL
    [0.95, -1.28], // RR
  ];
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const [lx, lz] = corners[i];
    const wx = x + rightX * lx + fwdX * lz;
    const wz = z + rightZ * lx + fwdZ * lz;
    const groundY = config.heightFn(wx, wz);
    const predictedChassisY = centerY - lz * Math.sin(pitch) - lx * Math.sin(roll);
    out[i] = THREE.MathUtils.clamp(groundY - predictedChassisY, -0.22, 0.22);
  }
  return out;
}

export function createInitialEarthVehicleState(
  config: TerrestrialSiteConfig,
): EarthVehiclePhysicsState {
  const y = config.heightFn(config.spawn.x, config.spawn.z);
  return {
    x: config.spawn.x,
    y,
    z: config.spawn.z,
    velY: 0,
    airborne: false,
    yaw: config.spawn.yaw,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionBounce: 0,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0],
    surfaceKind: getEarthSurfaceKind(config.spawn.x, config.spawn.z, config),
    braking: false,
    throttleFactor: 0,
    energyPct: 98,
    slopeDeg: getTerrestrialSlopeDeg(config, config.spawn.x, config.spawn.z),
    colliding: false,
  };
}

export function createInitialEarthExplorerState(
  vehicle: EarthVehiclePhysicsState,
): EarthExplorerPhysicsState {
  return {
    active: false,
    x: vehicle.x + Math.cos(vehicle.yaw) * 2.7,
    y: vehicle.y,
    groundY: vehicle.y,
    z: vehicle.z - Math.sin(vehicle.yaw) * 2.7,
    yaw: vehicle.yaw,
    velY: 0,
    airborne: false,
    airTimeSec: 0,
    jumpCount: 0,
    crouching: false,
    sprinting: false,
    moveSpeed: 0,
    walkCycle: 0,
    landingSquash: 0,
    colliding: false,
  };
}

export function canExitEarthVehicle(
  speedMs: number,
  config: TerrestrialSiteConfig,
): boolean {
  return Math.abs(speedMs) <= config.vehicle.dismountSpeedLimitMs;
}

export function resolveEarthCollisions(
  x: number,
  z: number,
  actorRadius: number,
  playableRadiusM: number,
  obstacles: EarthObstacle[],
  opts?: { actorHeightAboveGround?: number },
): { x: number; z: number; collided: boolean } {
  const res = resolveCircleObstaclesMultiPass(
    x,
    z,
    actorRadius,
    playableRadiusM,
    obstacles,
    { actorHeightAboveGround: opts?.actorHeightAboveGround, iterations: 4 },
  );
  return { x: res.x, z: res.z, collided: res.collided };
}

export function resetEarthVehicleToSafeGround(
  vehicle: EarthVehiclePhysicsState,
  config: TerrestrialSiteConfig,
  obstacles: EarthObstacle[],
): EarthVehiclePhysicsState {
  const limit = config.playableRadiusM - 14;
  let targetX = THREE.MathUtils.clamp(vehicle.x, -limit, limit);
  let targetZ = THREE.MathUtils.clamp(vehicle.z, -limit, limit);
  if (Math.hypot(targetX, targetZ) > config.playableRadiusM - 16) {
    targetX = config.spawn.x;
    targetZ = config.spawn.z;
  }
  const resolved = resolveEarthCollisions(
    targetX,
    targetZ,
    config.vehicle.collisionRadiusM + 0.8,
    config.playableRadiusM,
    obstacles,
  );
  const y = config.heightFn(resolved.x, resolved.z);
  return {
    ...vehicle,
    x: resolved.x,
    y,
    z: resolved.z,
    velY: 0,
    airborne: false,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    suspensionBounce: 0.07,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0],
    surfaceKind: getEarthSurfaceKind(resolved.x, resolved.z, config),
    braking: false,
    throttleFactor: 0,
    colliding: false,
    slopeDeg: getTerrestrialSlopeDeg(config, resolved.x, resolved.z),
  };
}

const _normalTmp = new THREE.Vector3();

/**
 * Terrestrial 4x4 off-road vehicle kinematics under 9.81 m/s² Earth gravity.
 * Includes surface traction, lateral drift/roll weight transfer, ballistic crest hops,
 * multi-axle oriented collision resolution with tangential slide, and cliff deflection.
 */
export function stepEarthVehiclePhysics(
  vehicle: EarthVehiclePhysicsState,
  input: EarthInputState,
  dt: number,
  config: TerrestrialSiteConfig,
  obstacles: EarthObstacle[],
): EarthVehiclePhysicsState {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  const throttleInput =
    (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + THREE.MathUtils.clamp(input.joyY, -1, 1);
  const throttle = THREE.MathUtils.clamp(throttleInput, -1, 1);

  const steerInput =
    (input.left ? 1 : 0) - (input.right ? 1 : 0) - THREE.MathUtils.clamp(input.joyX, -1, 1);
  const steerCmd = THREE.MathUtils.clamp(steerInput, -1, 1);

  const surfaceKind = getEarthSurfaceKind(vehicle.x, vehicle.z, config);
  const surf = getSurfaceTractionParams(surfaceKind);

  const speedRatio = Math.min(1, Math.abs(vehicle.speed) / config.vehicle.maxForwardSpeedMs);
  const maxSteerAngle = THREE.MathUtils.lerp(0.5, 0.3, speedRatio);
  const steerAngle = THREE.MathUtils.damp(vehicle.steerAngle, steerCmd * maxSteerAngle, 9.5, clampedDt);

  const fwdX = Math.sin(vehicle.yaw);
  const fwdZ = Math.cos(vehicle.yaw);
  const rightX = Math.cos(vehicle.yaw);
  const rightZ = -Math.sin(vehicle.yaw);

  const terrainNormal = getTerrestrialTerrainNormal(config, vehicle.x, vehicle.z, _normalTmp);
  const forwardSlopeSin = -(terrainNormal.x * fwdX + terrainNormal.z * fwdZ);
  const sideSlopeSin = terrainNormal.x * rightX + terrainNormal.z * rightZ;

  // Steep slope resistance beyond ~26 deg keeps 4x4 feeling weighty on massif cliffs
  const slopeResistance = Math.abs(forwardSlopeSin) > 0.45 ? 0.55 : 1.0;
  const gravitySlopeAccel = vehicle.airborne ? 0 : -config.gravityMs2 * forwardSlopeSin * 0.92;

  const driveAccel = vehicle.airborne
    ? 0
    : (throttle >= 0
        ? throttle * config.vehicle.driveAccelMs2
        : throttle * config.vehicle.reverseAccelMs2) *
      surf.accelMult *
      slopeResistance;
  const rollingDrag = vehicle.airborne
    ? -vehicle.speed * 0.16
    : (-vehicle.speed * 0.62 - vehicle.speed * Math.abs(vehicle.speed) * 0.012) * surf.dragMult;

  let nextSpeed = vehicle.speed + (driveAccel + gravitySlopeAccel + rollingDrag) * clampedDt;

  if (!vehicle.airborne) {
    if (input.brake) {
      const brakeDecel = config.vehicle.brakeDecelMs2 * surf.brakeMult * clampedDt;
      if (Math.abs(nextSpeed) <= brakeDecel) {
        nextSpeed = 0;
      } else {
        nextSpeed -= Math.sign(nextSpeed) * brakeDecel;
      }
    } else if (
      Math.abs(throttle) < 0.05 &&
      Math.abs(nextSpeed) < 0.16 &&
      Math.abs(forwardSlopeSin) < 0.09
    ) {
      nextSpeed *= Math.max(0, 1 - clampedDt * 6.0);
    }
  }

  nextSpeed = THREE.MathUtils.clamp(
    nextSpeed,
    -config.vehicle.maxReverseSpeedMs,
    config.vehicle.maxForwardSpeedMs,
  );

  const turnAuthority = vehicle.airborne ? 0.25 : surf.turnGripMult;
  const turnFactor =
    (Math.abs(nextSpeed) > 0.3 ? nextSpeed / 3.8 : throttle * 0.25) * turnAuthority;
  const yawRate = steerAngle * turnFactor;
  const nextYaw = vehicle.yaw + yawRate * clampedDt;

  // Lateral slip & tire grip damping (noticeable controlled drift on glacier_ice & dunes)
  const prevLat = vehicle.lateralSpeed ?? 0;
  const centrifugalPush = yawRate * nextSpeed * 0.16;
  const nextLat = THREE.MathUtils.damp(
    prevLat + centrifugalPush * clampedDt,
    0,
    vehicle.airborne ? 0.5 : surf.lateralGrip,
    clampedDt,
  );

  const moveFwdX = Math.sin(nextYaw);
  const moveFwdZ = Math.cos(nextYaw);
  const moveRightX = Math.cos(nextYaw);
  const moveRightZ = -Math.sin(nextYaw);

  const velX = moveFwdX * nextSpeed + moveRightX * nextLat;
  const velZ = moveFwdZ * nextSpeed + moveRightZ * nextLat;
  const rawX = vehicle.x + velX * clampedDt;
  const rawZ = vehicle.z + velZ * clampedDt;

  const currentGround = config.heightFn(vehicle.x, vehicle.z);
  const heightAboveGround = Math.max(0, vehicle.y - currentGround);

  const col = resolveOrientedVehicleObstacles(
    rawX,
    rawZ,
    nextYaw,
    1.18,
    1.05,
    1.08,
    config.playableRadiusM,
    obstacles,
    heightAboveGround,
  );

  if (col.collided && (col.normalX !== 0 || col.normalZ !== 0)) {
    // Strip inward velocity component and keep tangential slide along rocks
    const vn = velX * col.normalX + velZ * col.normalZ;
    if (vn < 0) {
      const impactRatio = Math.min(1, Math.abs(vn) / Math.max(2, Math.abs(nextSpeed) + 0.5));
      nextSpeed *= 1 - 0.72 * impactRatio;
    } else {
      nextSpeed *= 0.45;
    }
  } else if (col.collided) {
    nextSpeed *= 0.3;
  }

  // Steep cliff perimeter deflection (> 42 deg walls cannot be scaled vertically)
  const nextNormal = getTerrestrialTerrainNormal(config, col.x, col.z, _normalTmp);
  const slopeDegRaw = THREE.MathUtils.radToDeg(
    Math.acos(Math.max(-1, Math.min(1, nextNormal.y))),
  );
  const cliffCheck = deflectSteepBoundary(
    col.x,
    col.z,
    vehicle.x,
    vehicle.z,
    slopeDegRaw,
    nextNormal.x,
    nextNormal.z,
    42,
  );
  if (cliffCheck.blockedBySlope) {
    nextSpeed *= 0.55;
  }

  const finalX = cliffCheck.x;
  const finalZ = cliffCheck.z;
  const prevY = vehicle.y;
  const groundY = config.heightFn(finalX, finalZ);
  const slopeDeg = getTerrestrialSlopeDeg(config, finalX, finalZ);

  // Ballistic crest hop & gravity-scaled suspension landing
  let nextVelY = vehicle.velY ?? 0;
  let nextAirborne = Boolean(vehicle.airborne);
  let nextY = groundY;
  let landingImpulse = 0;

  if (nextAirborne) {
    nextVelY -= config.gravityMs2 * clampedDt;
    nextY = prevY + nextVelY * clampedDt;
    if (nextY <= groundY) {
      landingImpulse = Math.min(0.65, Math.abs(nextVelY) * 0.24);
      nextY = groundY;
      nextVelY = 0;
      nextAirborne = false;
    }
  } else {
    const crestVy = Math.sin(vehicle.pitch) * nextSpeed;
    const ballisticY = prevY + crestVy * clampedDt - 0.5 * config.gravityMs2 * clampedDt * clampedDt;
    if (Math.abs(nextSpeed) > 7.2 && ballisticY - groundY > 0.045) {
      nextAirborne = true;
      nextVelY = Math.max(-0.5, crestVy * 0.85);
      nextY = ballisticY;
    } else {
      nextY = groundY;
      nextVelY = 0;
    }
  }

  const bodyLean = THREE.MathUtils.clamp(yawRate * nextSpeed * 0.011, -0.11, 0.11);
  const targetPitch = nextAirborne
    ? THREE.MathUtils.clamp(nextVelY * 0.035, -0.25, 0.25)
    : Math.asin(THREE.MathUtils.clamp(forwardSlopeSin, -0.65, 0.65));
  const targetRoll = nextAirborne
    ? bodyLean * 0.5
    : THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(sideSlopeSin, -0.55, 0.55)) - bodyLean,
        -0.58,
        0.58,
      );
  const nextPitch = THREE.MathUtils.damp(vehicle.pitch, targetPitch, nextAirborne ? 4.5 : 11.0, clampedDt);
  const nextRoll = THREE.MathUtils.damp(vehicle.roll, targetRoll, nextAirborne ? 4.5 : 11.0, clampedDt);

  const vertDelta = nextY - prevY;
  const microBump = nextAirborne
    ? 0
    : Math.sin(finalX * 1.65 + finalZ * 1.35) * surf.roughnessAmp * Math.min(1, Math.abs(nextSpeed) / 9);
  const pitchBrakeDip = input.brake && Math.abs(vehicle.speed) > 1 ? 0.045 : 0;
  let suspVel =
    vehicle.suspensionVel -
    vertDelta * 3.1 -
    landingImpulse * 1.9 +
    microBump -
    (vehicle.suspensionBounce + pitchBrakeDip) * 54 * clampedDt;
  suspVel *= Math.exp(-8.5 * clampedDt);
  const suspBounce = THREE.MathUtils.clamp(
    vehicle.suspensionBounce + suspVel * clampedDt,
    -0.16,
    0.16,
  );

  const wheelOffsets = sample4x4WheelOffsets(
    finalX,
    nextY,
    finalZ,
    nextYaw,
    nextPitch,
    nextRoll,
    nextAirborne,
    config,
  );

  const nextWheelSpin =
    vehicle.wheelSpin + (nextSpeed * clampedDt) / config.vehicle.wheelRadiusM;

  const drain =
    (0.008 + Math.abs(throttle) * 0.055 + Math.max(0, forwardSlopeSin) * 0.04) * clampedDt;
  const nextEnergy = Math.max(5, vehicle.energyPct - drain);

  return {
    x: finalX,
    y: nextY,
    z: finalZ,
    velY: nextVelY,
    airborne: nextAirborne,
    yaw: nextYaw,
    speed: nextSpeed,
    lateralSpeed: nextLat,
    steerAngle,
    wheelSpin: nextWheelSpin,
    pitch: nextPitch,
    roll: nextRoll,
    suspensionBounce: suspBounce,
    suspensionVel: suspVel,
    wheelOffsets,
    surfaceKind,
    braking: input.brake || (throttle < -0.1 && nextSpeed > 0.2),
    throttleFactor: throttle,
    energyPct: nextEnergy,
    slopeDeg,
    colliding: col.collided || cliffCheck.blockedBySlope,
  };
}

/**
 * Terrestrial geological explorer on foot (9.81 m/s² Earth gravity):
 * Supports walking, sprinting (Shift), crouching/kneeling inspection (Q/Ctrl), and 1g jumping (Space).
 */
export function stepEarthExplorerPhysics(
  explorer: EarthExplorerPhysicsState,
  input: EarthInputState,
  cameraYaw: number,
  dt: number,
  vehicle: EarthVehiclePhysicsState,
  config: TerrestrialSiteConfig,
  obstacles: EarthObstacle[],
): EarthExplorerPhysicsState {
  if (!explorer.active) return explorer;
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  const forwardCmd = THREE.MathUtils.clamp(
    (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY,
    -1,
    1,
  );
  const strafeCmd = THREE.MathUtils.clamp(
    (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX,
    -1,
    1,
  );

  const camFwdX = -Math.sin(cameraYaw);
  const camFwdZ = -Math.cos(cameraYaw);
  const camRightX = Math.cos(cameraYaw);
  const camRightZ = -Math.sin(cameraYaw);

  let moveX = camFwdX * forwardCmd + camRightX * strafeCmd;
  let moveZ = camFwdZ * forwardCmd + camRightZ * strafeCmd;
  const mag = Math.hypot(moveX, moveZ);

  const crouching = Boolean(input.crouch) && !explorer.airborne;
  const sprinting = Boolean(input.sprint) && !crouching && mag > 0.2;
  const WALK_MAX_SPEED = crouching ? 2.5 : sprinting ? 7.6 : 4.8;

  let moveSpeed = explorer.moveSpeed;
  let nextYaw = explorer.yaw;
  let nextWalkCycle = explorer.walkCycle;

  if (mag > 0.05) {
    moveX /= Math.max(1, mag);
    moveZ /= Math.max(1, mag);
    const targetSpeed = WALK_MAX_SPEED * Math.min(1, mag);
    moveSpeed = THREE.MathUtils.damp(
      explorer.moveSpeed,
      targetSpeed,
      explorer.airborne ? 4.5 : 14.0,
      clampedDt,
    );

    const targetYaw = Math.atan2(moveX, moveZ);
    let diff = targetYaw - explorer.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    nextYaw = explorer.yaw + diff * Math.min(1, clampedDt * 12);
    if (!explorer.airborne) {
      nextWalkCycle += clampedDt * moveSpeed * (sprinting ? 2.45 : 2.25);
    }
  } else {
    moveSpeed = THREE.MathUtils.damp(
      explorer.moveSpeed,
      0,
      explorer.airborne ? 1.5 : 14.0,
      clampedDt,
    );
  }

  const stepDirX = mag > 0.05 ? moveX : Math.sin(nextYaw);
  const stepDirZ = mag > 0.05 ? moveZ : Math.cos(nextYaw);

  let rawX = explorer.x + stepDirX * moveSpeed * clampedDt;
  let rawZ = explorer.z + stepDirZ * moveSpeed * clampedDt;

  // Collide cleanly with parked 4x4 truck
  const vdx = rawX - vehicle.x;
  const vdz = rawZ - vehicle.z;
  const minVehDist = config.vehicle.collisionRadiusM + EARTH_EXPLORER_RADIUS;
  const vDistSq = vdx * vdx + vdz * vdz;
  let collidedVehicle = false;
  if (vDistSq < minVehDist * minVehDist) {
    const vDist = Math.sqrt(vDistSq) || 0.001;
    const push = minVehDist - vDist;
    rawX += (vdx / vDist) * push;
    rawZ += (vdz / vDist) * push;
    collidedVehicle = true;
  }

  const heightAboveGround = Math.max(0, explorer.y - explorer.groundY);
  const col = resolveEarthCollisions(
    rawX,
    rawZ,
    EARTH_EXPLORER_RADIUS,
    config.playableRadiusM,
    obstacles,
    { actorHeightAboveGround: heightAboveGround },
  );

  const nextNormal = getTerrestrialTerrainNormal(config, col.x, col.z, _normalTmp);
  const slopeDeg = THREE.MathUtils.radToDeg(
    Math.acos(Math.max(-1, Math.min(1, nextNormal.y))),
  );
  const cliff = deflectSteepBoundary(
    col.x,
    col.z,
    explorer.x,
    explorer.z,
    slopeDeg,
    nextNormal.x,
    nextNormal.z,
    46,
  );
  const finalX = cliff.x;
  const finalZ = cliff.z;
  const groundY = config.heightFn(finalX, finalZ);

  let nextVelY = explorer.velY;
  let nextY = explorer.y;
  let airborne = explorer.airborne;
  let airTimeSec = explorer.airTimeSec;
  let jumpCount = explorer.jumpCount;
  let landingSquash = THREE.MathUtils.damp(explorer.landingSquash, 0, 10.5, clampedDt);

  const wantsJump = Boolean(input.jump || input.brake);
  if (!airborne && wantsJump) {
    nextVelY = 4.35; // Earth 1g jump ~0.96 m height, ~0.89 s hang time
    airborne = true;
    airTimeSec = 0;
    jumpCount += 1;
  }

  if (airborne) {
    nextVelY -= EARTH_GRAVITY_MS2 * clampedDt;
    nextY = explorer.y + nextVelY * clampedDt;
    airTimeSec += clampedDt;
    if (nextY <= groundY) {
      nextY = groundY;
      nextVelY = 0;
      airborne = false;
      landingSquash = Math.min(0.24, 0.09 + airTimeSec * 0.14);
      airTimeSec = 0;
    }
  } else {
    nextY = groundY;
    nextVelY = 0;
  }

  return {
    active: true,
    x: finalX,
    y: nextY,
    groundY,
    z: finalZ,
    yaw: nextYaw,
    velY: nextVelY,
    airborne,
    airTimeSec,
    jumpCount,
    crouching,
    sprinting,
    moveSpeed,
    walkCycle: nextWalkCycle,
    landingSquash,
    colliding: col.collided || collidedVehicle || cliff.blockedBySlope,
  };
}

export function findNearestEarthPoi(
  x: number,
  z: number,
  pois: EarthPoiDefinition[],
): { poi: EarthPoiDefinition | null; distanceM: number } {
  let best: EarthPoiDefinition | null = null;
  let bestDist = Infinity;
  for (const p of pois) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { poi: best, distanceM: bestDist };
}
