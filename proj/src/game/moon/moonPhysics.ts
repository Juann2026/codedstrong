import * as THREE from 'three';
import {
  MOON_LRV_SPAWN,
  MOON_OBSTACLES,
  MOON_POIS,
  MOON_WORLD_PLAYABLE_RADIUS,
  getMoonSlopeDeg,
  getMoonTerrainHeight,
  getMoonTerrainNormal,
  type MoonObstacle,
  type MoonPoiDefinition,
} from './moonTerrain';
import {
  deflectSteepBoundary,
  resolveCircleObstaclesMultiPass,
  resolveOrientedVehicleObstacles,
} from '../shared/collisionSystem';

/**
 * Moon surface gravity reference: 1.622 m/s² (~0.165 g vs Earth 9.81 m/s²).
 * Strongly shapes LRV suspension/slip/slope pull and controlled low-gravity EVA jumping.
 */
export const MOON_GRAVITY_MS2 = 1.622;
export const MOON_GRAVITY_RATIO_EARTH = 0.165;

export const LRV_MAX_FORWARD_SPEED = 13.0; // m/s (simulated Apollo LRV exploration cap)
export const LRV_MAX_REVERSE_SPEED = 4.8; // m/s
export const LRV_DISMOUNT_SPEED_LIMIT = 0.45; // Must stop LRV before EVA exit
export const LRV_BOARD_MAX_DIST = 4.6; // m
export const LRV_RADIUS = 1.48; // Collision radius m
export const LUNAR_ASTRONAUT_RADIUS = 0.52; // Collision radius m (passes through 2.45 m foot corridors)

export interface LrvPhysicsState {
  x: number;
  y: number;
  z: number;
  velY: number;
  airborne: boolean;
  yaw: number;
  speed: number;
  lateralSpeed: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  suspensionBounce: number;
  suspensionVel: number;
  wheelOffsets: [number, number, number, number];
  braking: boolean;
  throttleFactor: number;
  batteryPct: number;
  slopeDeg: number;
  regolithSlipFactor: number; // 0..1 simulated loose regolith wheel slip
  colliding: boolean;
}

export interface LunarAstronautPhysicsState {
  active: boolean;
  x: number;
  y: number; // world Y position (can rise above ground during lunar jump!)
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

export interface MoonInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean; // In LRV: brakes; In EVA astronaut: jump!
  jump: boolean;
  sprint?: boolean;
  crouch?: boolean;
  joyX: number;
  joyY: number;
}

export interface MoonTelemetrySnapshot {
  actorMode: 'lrv' | 'astronaut';
  speedMs: number;
  speedKmh: number;
  batteryPct: number;
  suitOxygenPct: number;
  slopeDeg: number;
  elevationM: number;
  heightAboveGroundM: number;
  isAirborne: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  jumpCount: number;
  x: number;
  z: number;
  headingDeg: number;
  lrvX: number;
  lrvZ: number;
  lrvYaw: number;
  astronautX: number;
  astronautZ: number;
  canDismount: boolean;
  canBoardLrv: boolean;
  distanceToLrvM: number;
  nearestPoi: MoonPoiDefinition | null;
  nearestPoiDistM: number;
  canInteractPoi: boolean;
  isColliding: boolean;
}

function sampleLrvWheelOffsets(
  x: number,
  centerY: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  airborne: boolean,
): [number, number, number, number] {
  if (airborne) {
    return [-0.18, -0.18, -0.18, -0.18];
  }
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const corners: [number, number][] = [
    [-0.88, 1.05],
    [0.88, 1.05],
    [-0.88, -1.05],
    [0.88, -1.05],
  ];
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const [lx, lz] = corners[i];
    const wx = x + rightX * lx + fwdX * lz;
    const wz = z + rightZ * lx + fwdZ * lz;
    const gY = getMoonTerrainHeight(wx, wz);
    const predY = centerY - lz * Math.sin(pitch) - lx * Math.sin(roll);
    out[i] = THREE.MathUtils.clamp(gY - predY, -0.22, 0.22);
  }
  return out;
}

export function createInitialLrvState(): LrvPhysicsState {
  const y = getMoonTerrainHeight(MOON_LRV_SPAWN.x, MOON_LRV_SPAWN.z);
  return {
    x: MOON_LRV_SPAWN.x,
    y,
    z: MOON_LRV_SPAWN.z,
    velY: 0,
    airborne: false,
    yaw: MOON_LRV_SPAWN.yaw,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionBounce: 0,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0],
    braking: false,
    throttleFactor: 0,
    batteryPct: 98,
    slopeDeg: getMoonSlopeDeg(MOON_LRV_SPAWN.x, MOON_LRV_SPAWN.z),
    regolithSlipFactor: 0,
    colliding: false,
  };
}

export function createInitialLunarAstronautState(lrv: LrvPhysicsState): LunarAstronautPhysicsState {
  return {
    active: false,
    x: lrv.x - Math.cos(lrv.yaw) * 2.35,
    y: lrv.y,
    groundY: lrv.y,
    z: lrv.z + Math.sin(lrv.yaw) * 2.35,
    yaw: lrv.yaw,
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

export function canExitLrv(lrvSpeedMs: number): boolean {
  return Math.abs(lrvSpeedMs) <= LRV_DISMOUNT_SPEED_LIMIT;
}

export function resetLrvToSafeGround(lrv: LrvPhysicsState): LrvPhysicsState {
  const safeX = THREE.MathUtils.clamp(
    lrv.x,
    -MOON_WORLD_PLAYABLE_RADIUS + 10,
    MOON_WORLD_PLAYABLE_RADIUS - 10,
  );
  const safeZ = THREE.MathUtils.clamp(
    lrv.z,
    -MOON_WORLD_PLAYABLE_RADIUS + 10,
    MOON_WORLD_PLAYABLE_RADIUS - 10,
  );
  const dist = Math.hypot(safeX, safeZ);
  let targetX = safeX;
  let targetZ = safeZ;
  if (dist > MOON_WORLD_PLAYABLE_RADIUS - 12) {
    targetX = MOON_LRV_SPAWN.x;
    targetZ = MOON_LRV_SPAWN.z;
  }
  const resolved = resolveMoonCollisions(targetX, targetZ, LRV_RADIUS + 0.6, MOON_OBSTACLES);
  const y = getMoonTerrainHeight(resolved.x, resolved.z);
  return {
    ...lrv,
    x: resolved.x,
    y,
    z: resolved.z,
    velY: 0,
    airborne: false,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    suspensionBounce: 0.11,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0],
    braking: false,
    throttleFactor: 0,
    colliding: false,
    slopeDeg: getMoonSlopeDeg(resolved.x, resolved.z),
  };
}

export function resolveMoonCollisions(
  x: number,
  z: number,
  actorRadius: number,
  obstacles: MoonObstacle[] = MOON_OBSTACLES,
  opts?: { actorHeightAboveGround?: number },
): { x: number; z: number; collided: boolean } {
  const res = resolveCircleObstaclesMultiPass(
    x,
    z,
    actorRadius,
    MOON_WORLD_PLAYABLE_RADIUS,
    obstacles,
    { actorHeightAboveGround: opts?.actorHeightAboveGround, iterations: 4 },
  );
  return { x: res.x, z: res.z, collided: res.collided };
}

const _normalTmp = new THREE.Vector3();

/**
 * Lunar Roving Vehicle (LRV) physics calibrated for Moon gravity (1.622 m/s² / 0.165 g).
 * Features authentic low-gravity crater hops, wire-mesh lateral drift on sharp turns,
 * longer torsion-bar rebound, oriented dual-axle collisions with tangential slide, and massif cliff deflection.
 */
export function stepLrvPhysics(
  lrv: LrvPhysicsState,
  input: MoonInputState,
  dt: number,
  obstacles: MoonObstacle[] = MOON_OBSTACLES,
): LrvPhysicsState {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  const throttleInput =
    (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + THREE.MathUtils.clamp(input.joyY, -1, 1);
  const throttle = THREE.MathUtils.clamp(throttleInput, -1, 1);

  const steerInput =
    (input.left ? 1 : 0) - (input.right ? 1 : 0) - THREE.MathUtils.clamp(input.joyX, -1, 1);
  const steerCmd = THREE.MathUtils.clamp(steerInput, -1, 1);

  const targetSteer = steerCmd * 0.46;
  const steerAngle = THREE.MathUtils.damp(lrv.steerAngle, targetSteer, 7.2, clampedDt);

  const fwdX = Math.sin(lrv.yaw);
  const fwdZ = Math.cos(lrv.yaw);
  const rightX = Math.cos(lrv.yaw);
  const rightZ = -Math.sin(lrv.yaw);

  const terrainNormal = getMoonTerrainNormal(lrv.x, lrv.z, _normalTmp);
  const forwardSlopeSin = -(terrainNormal.x * fwdX + terrainNormal.z * fwdZ);
  const sideSlopeSin = terrainNormal.x * rightX + terrainNormal.z * rightZ;

  // True lunar slope pull under g = 1.622 m/s² + regolith traction efficiency on steep slopes
  const slopeRatio = Math.min(1, Math.abs(forwardSlopeSin) / 0.45);
  const tractionGrip = 1 - slopeRatio * 0.24; // Loose regolith slip under 0.165 g
  const gravitySlopeAccel = lrv.airborne ? 0 : -MOON_GRAVITY_MS2 * forwardSlopeSin * 1.1;

  // LRV 4x 0.25-hp hub motors: nimble low-weight acceleration, noticeable low-gravity glide inertia
  const driveAccel = lrv.airborne ? 0 : (throttle >= 0 ? throttle * 7.2 : throttle * 4.8) * tractionGrip;
  const rollingDrag = lrv.airborne ? -lrv.speed * 0.12 : -lrv.speed * 0.44; // Longer coasting glide than Earth/Mars

  let nextSpeed = lrv.speed + (driveAccel + gravitySlopeAccel + rollingDrag) * clampedDt;

  if (!lrv.airborne) {
    if (input.brake) {
      // Wire-mesh wheels under 0.165 g decelerate more gently than heavy Earth rubber tires
      const brakeDecel = 17.5 * clampedDt;
      if (Math.abs(nextSpeed) <= brakeDecel) {
        nextSpeed = 0;
      } else {
        nextSpeed -= Math.sign(nextSpeed) * brakeDecel;
      }
    } else if (Math.abs(throttle) < 0.05 && Math.abs(nextSpeed) < 0.12 && Math.abs(forwardSlopeSin) < 0.07) {
      nextSpeed *= Math.max(0, 1 - clampedDt * 4.5);
    }
  }

  nextSpeed = THREE.MathUtils.clamp(nextSpeed, -LRV_MAX_REVERSE_SPEED, LRV_MAX_FORWARD_SPEED);

  // Dual-Axle Ackermann steering feel + distinctive low-g regolith lateral drift
  const effectiveSpeedFactor =
    Math.abs(nextSpeed) > 0.25 ? nextSpeed / LRV_MAX_FORWARD_SPEED : throttle * 0.18;
  const yawRate = steerAngle * (2.75 * effectiveSpeedFactor) * (lrv.airborne ? 0.22 : 1.0);
  const nextYaw = lrv.yaw + yawRate * clampedDt;

  const prevLat = lrv.lateralSpeed ?? 0;
  const nextLat = THREE.MathUtils.damp(
    prevLat + yawRate * nextSpeed * 0.22 * clampedDt,
    0,
    lrv.airborne ? 0.3 : 4.6,
    clampedDt,
  );

  const moveFwdX = Math.sin(nextYaw);
  const moveFwdZ = Math.cos(nextYaw);
  const moveRightX = Math.cos(nextYaw);
  const moveRightZ = -Math.sin(nextYaw);

  const velX = moveFwdX * nextSpeed + moveRightX * nextLat;
  const velZ = moveFwdZ * nextSpeed + moveRightZ * nextLat;
  const rawX = lrv.x + velX * clampedDt;
  const rawZ = lrv.z + velZ * clampedDt;

  const curGround = getMoonTerrainHeight(lrv.x, lrv.z);
  const heightAboveGround = Math.max(0, lrv.y - curGround);
  const col = resolveOrientedVehicleObstacles(
    rawX,
    rawZ,
    nextYaw,
    0.95,
    0.96,
    1.02,
    MOON_WORLD_PLAYABLE_RADIUS,
    obstacles,
    heightAboveGround,
  );

  if (col.collided && (col.normalX !== 0 || col.normalZ !== 0)) {
    const vn = velX * col.normalX + velZ * col.normalZ;
    if (vn < 0) {
      const ratio = Math.min(1, Math.abs(vn) / Math.max(1.5, Math.abs(nextSpeed) + 0.5));
      nextSpeed *= 1 - 0.7 * ratio;
    } else {
      nextSpeed *= 0.45;
    }
  } else if (col.collided) {
    nextSpeed *= 0.3;
  }

  const nextNormal = getMoonTerrainNormal(col.x, col.z, _normalTmp);
  const slopeDegRaw = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, nextNormal.y))));
  const cliffCheck = deflectSteepBoundary(
    col.x,
    col.z,
    lrv.x,
    lrv.z,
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
  const prevY = lrv.y;
  const groundY = getMoonTerrainHeight(finalX, finalZ);
  const slopeDeg = getMoonSlopeDeg(finalX, finalZ);

  // Authentic 1/6g crater-lip airborne launch & slow torsion-bar landing
  let nextVelY = lrv.velY ?? 0;
  let nextAirborne = Boolean(lrv.airborne);
  let nextY = groundY;
  let landingImpulse = 0;

  if (nextAirborne) {
    nextVelY -= MOON_GRAVITY_MS2 * clampedDt;
    nextY = prevY + nextVelY * clampedDt;
    if (nextY <= groundY) {
      landingImpulse = Math.min(0.6, Math.abs(nextVelY) * 0.3);
      nextY = groundY;
      nextVelY = 0;
      nextAirborne = false;
    }
  } else {
    const crestVy = Math.sin(lrv.pitch) * nextSpeed;
    const ballisticY = prevY + crestVy * clampedDt - 0.5 * MOON_GRAVITY_MS2 * clampedDt * clampedDt;
    if (Math.abs(nextSpeed) > 4.6 && ballisticY - groundY > 0.032) {
      nextAirborne = true;
      nextVelY = Math.max(-0.2, crestVy * 0.92);
      nextY = ballisticY;
    } else {
      nextY = groundY;
      nextVelY = 0;
    }
  }

  const bodyLean = THREE.MathUtils.clamp(yawRate * nextSpeed * 0.012, -0.12, 0.12);
  const targetPitch = nextAirborne
    ? THREE.MathUtils.clamp(nextVelY * 0.055, -0.25, 0.25)
    : Math.asin(THREE.MathUtils.clamp(forwardSlopeSin, -0.62, 0.62));
  const targetRoll = nextAirborne
    ? bodyLean * 0.5
    : THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(sideSlopeSin, -0.52, 0.52)) - bodyLean,
        -0.55,
        0.55,
      );
  const nextPitch = THREE.MathUtils.damp(lrv.pitch, targetPitch, nextAirborne ? 4.0 : 7.8, clampedDt);
  const nextRoll = THREE.MathUtils.damp(lrv.roll, targetRoll, nextAirborne ? 4.0 : 7.8, clampedDt);

  // Longer-period torsion-bar suspension rebound under 1/6 g
  const vertDelta = nextY - prevY;
  const microBump = nextAirborne
    ? 0
    : Math.sin(finalX * 1.55 + finalZ * 1.3) * 0.022 * Math.min(1, Math.abs(nextSpeed) / 8);
  let suspVel =
    lrv.suspensionVel -
    vertDelta * 2.75 -
    landingImpulse * 1.8 +
    microBump -
    lrv.suspensionBounce * 22 * clampedDt;
  suspVel *= Math.exp(-4.1 * clampedDt);
  const suspBounce = THREE.MathUtils.clamp(lrv.suspensionBounce + suspVel * clampedDt, -0.18, 0.18);

  const wheelRadius = 0.41;
  const nextWheelSpin = lrv.wheelSpin + (nextSpeed * clampedDt) / wheelRadius;

  const drain = (0.012 + Math.abs(throttle) * 0.065 + Math.max(0, forwardSlopeSin) * 0.05) * clampedDt;
  const nextBattery = Math.max(8, lrv.batteryPct - drain);

  const wheelOffsets = sampleLrvWheelOffsets(
    finalX,
    nextY,
    finalZ,
    nextYaw,
    nextPitch,
    nextRoll,
    nextAirborne,
  );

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
    braking: input.brake || (throttle < -0.1 && nextSpeed > 0.2),
    throttleFactor: throttle,
    batteryPct: nextBattery,
    slopeDeg,
    regolithSlipFactor: Math.min(
      1,
      slopeRatio * (Math.abs(throttle) > 0.2 ? 0.85 : 0.25) + Math.min(0.45, Math.abs(nextLat) * 0.16),
    ),
    colliding: col.collided || cliffCheck.blockedBySlope,
  };
}

/**
 * Controlled Lunar EVA Astronaut physics with true low-gravity (1.622 m/s²) jumping!
 * - Jump impulse vY = 2.48 m/s -> peak ~1.90 m, air hang time ~3.05 s without floating away uncontrollably.
 * - Distinct lunar lope stride while walking on regolith.
 */
export function stepLunarAstronautPhysics(
  astro: LunarAstronautPhysicsState,
  input: MoonInputState,
  cameraYaw: number,
  dt: number,
  lrv: LrvPhysicsState,
  obstacles: MoonObstacle[] = MOON_OBSTACLES,
): LunarAstronautPhysicsState {
  if (!astro.active) return astro;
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

  const crouching = Boolean(input.crouch) && !astro.airborne;
  const sprinting = Boolean(input.sprint) && !crouching && mag > 0.2;
  const EVA_MAX_SPEED = crouching ? 2.4 : sprinting ? 6.8 : 4.65;
  let moveSpeed = astro.moveSpeed;
  let nextYaw = astro.yaw;
  let nextWalkCycle = astro.walkCycle;

  if (mag > 0.05) {
    moveX /= Math.max(1, mag);
    moveZ /= Math.max(1, mag);
    const targetSpeed = EVA_MAX_SPEED * Math.min(1, mag);
    // Air control is softer than grounded traction
    const accelRate = astro.airborne ? 2.4 : 11.0;
    moveSpeed = THREE.MathUtils.damp(astro.moveSpeed, targetSpeed, accelRate, clampedDt);

    const targetYaw = Math.atan2(moveX, moveZ);
    let diff = targetYaw - astro.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    nextYaw = astro.yaw + diff * Math.min(1, clampedDt * (astro.airborne ? 4.5 : 10));
    if (!astro.airborne) {
      nextWalkCycle += clampedDt * moveSpeed * (sprinting ? 2.15 : 1.85);
    }
  } else {
    const decelRate = astro.airborne ? 0.65 : 12.0;
    moveSpeed = THREE.MathUtils.damp(astro.moveSpeed, 0, decelRate, clampedDt);
  }

  // Forward direction during inertia when airborne vs active input
  const stepDirX = mag > 0.05 ? moveX : Math.sin(nextYaw);
  const stepDirZ = mag > 0.05 ? moveZ : Math.cos(nextYaw);

  let rawX = astro.x + stepDirX * moveSpeed * clampedDt;
  let rawZ = astro.z + stepDirZ * moveSpeed * clampedDt;

  // Keep astronaut from walking straight through parked LRV
  const rdx = rawX - lrv.x;
  const rdz = rawZ - lrv.z;
  const minLrvDist = LRV_RADIUS + LUNAR_ASTRONAUT_RADIUS;
  const rDistSq = rdx * rdx + rdz * rdz;
  let collidedLrv = false;
  if (rDistSq < minLrvDist * minLrvDist) {
    const rDist = Math.sqrt(rDistSq) || 0.001;
    const push = minLrvDist - rDist;
    rawX += (rdx / rDist) * push;
    rawZ += (rdz / rDist) * push;
    collidedLrv = true;
  }

  const heightAboveGround = Math.max(0, astro.y - astro.groundY);
  const col = resolveMoonCollisions(rawX, rawZ, LUNAR_ASTRONAUT_RADIUS, obstacles, {
    actorHeightAboveGround: heightAboveGround,
  });
  const nextNormal = getMoonTerrainNormal(col.x, col.z, _normalTmp);
  const slopeDeg = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, nextNormal.y))));
  const cliff = deflectSteepBoundary(
    col.x,
    col.z,
    astro.x,
    astro.z,
    slopeDeg,
    nextNormal.x,
    nextNormal.z,
    45,
  );
  const finalX = cliff.x;
  const finalZ = cliff.z;
  const groundY = getMoonTerrainHeight(finalX, finalZ);

  // Trigger controlled lunar jump if grounded and Jump (or Space) pressed
  let nextVelY = astro.velY;
  let nextY = astro.y;
  let airborne = astro.airborne;
  let airTimeSec = astro.airTimeSec;
  let jumpCount = astro.jumpCount;
  let landingSquash = THREE.MathUtils.damp(astro.landingSquash, 0, 8.5, clampedDt);

  const wantsJump = input.jump || input.brake;
  if (!airborne && wantsJump) {
    nextVelY = 2.48; // ~1.90 m apex, ~3.05 s controlled hang time under 1.622 m/s²
    airborne = true;
    airTimeSec = 0;
    jumpCount += 1;
  }

  if (airborne) {
    nextVelY -= MOON_GRAVITY_MS2 * clampedDt;
    nextY = astro.y + nextVelY * clampedDt;
    airTimeSec += clampedDt;
    if (nextY <= groundY) {
      nextY = groundY;
      nextVelY = 0;
      airborne = false;
      landingSquash = Math.min(0.24, 0.08 + airTimeSec * 0.05);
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
    colliding: col.collided || collidedLrv || cliff.blockedBySlope,
  };
}

export function findNearestMoonPoi(
  x: number,
  z: number,
  pois: MoonPoiDefinition[] = MOON_POIS,
): { poi: MoonPoiDefinition | null; distanceM: number } {
  let best: MoonPoiDefinition | null = null;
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
