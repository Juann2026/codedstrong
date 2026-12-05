import * as THREE from 'three';
import {
  MARS_OBSTACLES,
  MARS_POIS,
  MARS_ROVER_SPAWN,
  MARS_WORLD_PLAYABLE_RADIUS,
  getMarsSlopeDeg,
  getMarsTerrainHeight,
  getMarsTerrainNormal,
  type MarsObstacle,
  type MarsPoiDefinition,
} from './marsTerrain';
import {
  deflectSteepBoundary,
  resolveCircleObstaclesMultiPass,
  resolveOrientedVehicleObstacles,
} from '../shared/collisionSystem';

/**
 * Mars surface gravity reference: 3.721 m/s² (~0.38 g vs Earth 9.81 m/s²).
 * Used for longitudinal slope gravity component, controlled Mars EVA jumping, and rocker-bogie wheel travel.
 */
export const MARS_GRAVITY_MS2 = 3.721;
export const EARTH_GRAVITY_MS2 = 9.81;

export const ROVER_MAX_FORWARD_SPEED = 11.5; // m/s (simulated exploration scale)
export const ROVER_MAX_REVERSE_SPEED = 4.5; // m/s
export const ROVER_DISMOUNT_SPEED_LIMIT = 0.45; // Must stop rover before EVA exit
export const ROVER_BOARD_MAX_DIST = 4.8; // m
export const ROVER_RADIUS = 1.65; // Collision radius m
export const ASTRONAUT_RADIUS = 0.55; // Collision radius m

export interface RoverPhysicsState {
  x: number;
  y: number;
  z: number;
  velY: number;
  airborne: boolean;
  yaw: number; // radians, 0 faces +Z, PI faces -Z
  speed: number; // forward signed m/s
  lateralSpeed: number; // m/s lateral dust slip
  steerAngle: number; // current front wheel angle radians
  wheelSpin: number; // cumulative rotation radians
  pitch: number; // smoothed terrain pitch radians
  roll: number; // smoothed terrain roll radians
  suspensionBounce: number;
  suspensionVel: number;
  wheelOffsets: [number, number, number, number, number, number]; // FL, FR, ML, MR, RL, RR
  braking: boolean;
  throttleFactor: number;
  batteryPct: number; // 0-100 simulated
  slopeDeg: number;
  colliding: boolean;
}

export interface AstronautPhysicsState {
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

export interface MarsInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  sprint?: boolean;
  jump?: boolean;
  crouch?: boolean;
  joyX: number; // -1..1 (mobile virtual joystick)
  joyY: number; // -1..1 (+1 = forward)
}

export interface MarsTelemetrySnapshot {
  actorMode: 'rover' | 'astronaut';
  speedMs: number;
  speedKmh: number;
  batteryPct: number;
  slopeDeg: number;
  elevationM: number;
  heightAboveGroundM: number;
  isAirborne: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  x: number;
  z: number;
  headingDeg: number;
  roverX: number;
  roverZ: number;
  roverYaw: number;
  astronautX: number;
  astronautZ: number;
  canDismount: boolean;
  canBoardRover: boolean;
  distanceToRoverM: number;
  nearestPoi: MarsPoiDefinition | null;
  nearestPoiDistM: number;
  canInteractPoi: boolean;
  isColliding: boolean;
}

function sampleMarsWheelOffsets(
  x: number,
  centerY: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  airborne: boolean,
): [number, number, number, number, number, number] {
  if (airborne) {
    return [-0.14, -0.14, -0.12, -0.12, -0.14, -0.14];
  }
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  // Matching marsModels 6-wheel placements: x = +/-1.08, z = +1.15, -0.05, -1.25
  const wheelCoords: [number, number][] = [
    [-1.08, 1.15],
    [1.08, 1.15],
    [-1.08, -0.05],
    [1.08, -0.05],
    [-1.08, -1.25],
    [1.08, -1.25],
  ];
  const out: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 6; i++) {
    const [lx, lz] = wheelCoords[i];
    const wx = x + rightX * lx + fwdX * lz;
    const wz = z + rightZ * lx + fwdZ * lz;
    const gY = getMarsTerrainHeight(wx, wz);
    const predY = centerY - lz * Math.sin(pitch) - lx * Math.sin(roll);
    out[i] = THREE.MathUtils.clamp(gY - predY, -0.24, 0.24);
  }
  return out;
}

export function createInitialRoverState(): RoverPhysicsState {
  const y = getMarsTerrainHeight(MARS_ROVER_SPAWN.x, MARS_ROVER_SPAWN.z);
  return {
    x: MARS_ROVER_SPAWN.x,
    y,
    z: MARS_ROVER_SPAWN.z,
    velY: 0,
    airborne: false,
    yaw: MARS_ROVER_SPAWN.yaw,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionBounce: 0,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0, 0, 0],
    braking: false,
    throttleFactor: 0,
    batteryPct: 96,
    slopeDeg: getMarsSlopeDeg(MARS_ROVER_SPAWN.x, MARS_ROVER_SPAWN.z),
    colliding: false,
  };
}

export function createInitialAstronautState(rover: RoverPhysicsState): AstronautPhysicsState {
  return {
    active: false,
    x: rover.x + Math.cos(rover.yaw) * 2.4,
    y: rover.y,
    groundY: rover.y,
    z: rover.z - Math.sin(rover.yaw) * 2.4,
    yaw: rover.yaw,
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

export function canExitRover(roverSpeedMs: number): boolean {
  return Math.abs(roverSpeedMs) <= ROVER_DISMOUNT_SPEED_LIMIT;
}

export function resetRoverToSafeGround(rover: RoverPhysicsState): RoverPhysicsState {
  const safeX = THREE.MathUtils.clamp(rover.x, -MARS_WORLD_PLAYABLE_RADIUS + 10, MARS_WORLD_PLAYABLE_RADIUS - 10);
  const safeZ = THREE.MathUtils.clamp(rover.z, -MARS_WORLD_PLAYABLE_RADIUS + 10, MARS_WORLD_PLAYABLE_RADIUS - 10);
  const dist = Math.hypot(safeX, safeZ);
  let targetX = safeX;
  let targetZ = safeZ;
  if (dist > MARS_WORLD_PLAYABLE_RADIUS - 12) {
    targetX = MARS_ROVER_SPAWN.x;
    targetZ = MARS_ROVER_SPAWN.z;
  }
  const resolved = resolveObstacleCollisions(targetX, targetZ, ROVER_RADIUS + 0.6, MARS_OBSTACLES);
  const y = getMarsTerrainHeight(resolved.x, resolved.z);
  return {
    ...rover,
    x: resolved.x,
    y,
    z: resolved.z,
    velY: 0,
    airborne: false,
    speed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    suspensionBounce: 0.08,
    suspensionVel: 0,
    wheelOffsets: [0, 0, 0, 0, 0, 0],
    braking: false,
    throttleFactor: 0,
    colliding: false,
    slopeDeg: getMarsSlopeDeg(resolved.x, resolved.z),
  };
}

export function resolveObstacleCollisions(
  x: number,
  z: number,
  actorRadius: number,
  obstacles: MarsObstacle[] = MARS_OBSTACLES,
  opts?: { actorHeightAboveGround?: number },
): { x: number; z: number; collided: boolean } {
  const res = resolveCircleObstaclesMultiPass(
    x,
    z,
    actorRadius,
    MARS_WORLD_PLAYABLE_RADIUS,
    obstacles,
    { actorHeightAboveGround: opts?.actorHeightAboveGround, iterations: 4 },
  );
  return { x: res.x, z: res.z, collided: res.collided };
}

const _normalTmp = new THREE.Vector3();

/**
 * Longitudinal + lateral rover kinematics under Mars gravity (3.721 m/s²).
 * Computes 6-wheel rocker-bogie terrain contact offsets, subtle crest hops,
 * oriented multi-axle collisions with tangential slide, and steep crater wall deflection.
 */
export function stepRoverPhysics(
  rover: RoverPhysicsState,
  input: MarsInputState,
  dt: number,
  obstacles: MarsObstacle[] = MARS_OBSTACLES,
): RoverPhysicsState {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  const throttleInput =
    (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + THREE.MathUtils.clamp(input.joyY, -1, 1);
  const throttle = THREE.MathUtils.clamp(throttleInput, -1, 1);

  const steerInput =
    (input.left ? 1 : 0) - (input.right ? 1 : 0) - THREE.MathUtils.clamp(input.joyX, -1, 1);
  const steerCmd = THREE.MathUtils.clamp(steerInput, -1, 1);

  const targetSteer = steerCmd * 0.44;
  const steerAngle = THREE.MathUtils.damp(rover.steerAngle, targetSteer, 8.5, clampedDt);

  const fwdX = Math.sin(rover.yaw);
  const fwdZ = Math.cos(rover.yaw);
  const rightX = Math.cos(rover.yaw);
  const rightZ = -Math.sin(rover.yaw);

  const terrainNormal = getMarsTerrainNormal(rover.x, rover.z, _normalTmp);
  const forwardSlopeSin = -(terrainNormal.x * fwdX + terrainNormal.z * fwdZ);
  const sideSlopeSin = terrainNormal.x * rightX + terrainNormal.z * rightZ;

  // Martian slope resistance + fine basalt dust traction factor
  const slopeGrip = 1 - Math.min(0.24, Math.abs(forwardSlopeSin) * 0.38);
  const gravitySlopeAccel = rover.airborne ? 0 : -MARS_GRAVITY_MS2 * forwardSlopeSin * 1.15;

  const driveAccel = rover.airborne ? 0 : (throttle >= 0 ? throttle * 6.8 : throttle * 4.6) * slopeGrip;
  const rollingDrag = rover.airborne ? -rover.speed * 0.14 : -rover.speed * 0.72;

  let nextSpeed = rover.speed + (driveAccel + gravitySlopeAccel + rollingDrag) * clampedDt;

  if (!rover.airborne) {
    if (input.brake) {
      const brakeDecel = 26.0 * clampedDt;
      if (Math.abs(nextSpeed) <= brakeDecel) {
        nextSpeed = 0;
      } else {
        nextSpeed -= Math.sign(nextSpeed) * brakeDecel;
      }
    } else if (Math.abs(throttle) < 0.05 && Math.abs(nextSpeed) < 0.12 && Math.abs(forwardSlopeSin) < 0.08) {
      nextSpeed *= Math.max(0, 1 - clampedDt * 5.0);
    }
  }

  nextSpeed = THREE.MathUtils.clamp(nextSpeed, -ROVER_MAX_REVERSE_SPEED, ROVER_MAX_FORWARD_SPEED);

  const effectiveSpeedFactor =
    Math.abs(nextSpeed) > 0.25 ? nextSpeed / ROVER_MAX_FORWARD_SPEED : throttle * 0.16;
  const yawRate = steerAngle * (2.6 * effectiveSpeedFactor) * (rover.airborne ? 0.25 : 1.0);
  const nextYaw = rover.yaw + yawRate * clampedDt;

  // High-traction 6-wheel rocker-bogie lateral stability with subtle dust drift
  const prevLat = rover.lateralSpeed ?? 0;
  const nextLat = THREE.MathUtils.damp(
    prevLat + yawRate * nextSpeed * 0.09 * clampedDt,
    0,
    rover.airborne ? 0.4 : 10.5,
    clampedDt,
  );

  const moveFwdX = Math.sin(nextYaw);
  const moveFwdZ = Math.cos(nextYaw);
  const moveRightX = Math.cos(nextYaw);
  const moveRightZ = -Math.sin(nextYaw);

  const velX = moveFwdX * nextSpeed + moveRightX * nextLat;
  const velZ = moveFwdZ * nextSpeed + moveRightZ * nextLat;
  const rawX = rover.x + velX * clampedDt;
  const rawZ = rover.z + velZ * clampedDt;

  const curGround = getMarsTerrainHeight(rover.x, rover.z);
  const heightAboveGround = Math.max(0, rover.y - curGround);
  const col = resolveOrientedVehicleObstacles(
    rawX,
    rawZ,
    nextYaw,
    1.05,
    1.08,
    1.12,
    MARS_WORLD_PLAYABLE_RADIUS,
    obstacles,
    heightAboveGround,
  );

  if (col.collided && (col.normalX !== 0 || col.normalZ !== 0)) {
    const vn = velX * col.normalX + velZ * col.normalZ;
    if (vn < 0) {
      const ratio = Math.min(1, Math.abs(vn) / Math.max(1.5, Math.abs(nextSpeed) + 0.5));
      nextSpeed *= 1 - 0.72 * ratio;
    } else {
      nextSpeed *= 0.45;
    }
  } else if (col.collided) {
    nextSpeed *= 0.3;
  }

  const nextNormal = getMarsTerrainNormal(col.x, col.z, _normalTmp);
  const slopeDegRaw = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, nextNormal.y))));
  const cliffCheck = deflectSteepBoundary(
    col.x,
    col.z,
    rover.x,
    rover.z,
    slopeDegRaw,
    nextNormal.x,
    nextNormal.z,
    40,
  );
  if (cliffCheck.blockedBySlope) {
    nextSpeed *= 0.55;
  }

  const finalX = cliffCheck.x;
  const finalZ = cliffCheck.z;
  const prevY = rover.y;
  const groundY = getMarsTerrainHeight(finalX, finalZ);
  const slopeDeg = getMarsSlopeDeg(finalX, finalZ);

  // Subtle Mars 0.38g crest hops over crater rims at top cruise speed
  let nextVelY = rover.velY ?? 0;
  let nextAirborne = Boolean(rover.airborne);
  let nextY = groundY;
  let landingImpulse = 0;

  if (nextAirborne) {
    nextVelY -= MARS_GRAVITY_MS2 * clampedDt;
    nextY = prevY + nextVelY * clampedDt;
    if (nextY <= groundY) {
      landingImpulse = Math.min(0.45, Math.abs(nextVelY) * 0.22);
      nextY = groundY;
      nextVelY = 0;
      nextAirborne = false;
    }
  } else {
    const crestVy = Math.sin(rover.pitch) * nextSpeed;
    const ballisticY = prevY + crestVy * clampedDt - 0.5 * MARS_GRAVITY_MS2 * clampedDt * clampedDt;
    if (Math.abs(nextSpeed) > 6.2 && ballisticY - groundY > 0.04) {
      nextAirborne = true;
      nextVelY = Math.max(-0.3, crestVy * 0.8);
      nextY = ballisticY;
    } else {
      nextY = groundY;
      nextVelY = 0;
    }
  }

  const bodyLean = THREE.MathUtils.clamp(yawRate * nextSpeed * 0.008, -0.07, 0.07);
  const targetPitch = nextAirborne
    ? THREE.MathUtils.clamp(nextVelY * 0.04, -0.2, 0.2)
    : Math.asin(THREE.MathUtils.clamp(forwardSlopeSin, -0.65, 0.65));
  const targetRoll = nextAirborne
    ? bodyLean * 0.5
    : THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(sideSlopeSin, -0.55, 0.55)) - bodyLean,
        -0.58,
        0.58,
      );
  const nextPitch = THREE.MathUtils.damp(rover.pitch, targetPitch, 9.0, clampedDt);
  const nextRoll = THREE.MathUtils.damp(rover.roll, targetRoll, 9.0, clampedDt);

  const vertDelta = nextY - prevY;
  const microBump = nextAirborne
    ? 0
    : Math.sin(finalX * 1.45 + finalZ * 1.25) * 0.018 * Math.min(1, Math.abs(nextSpeed) / 7);
  let suspVel =
    rover.suspensionVel -
    vertDelta * 2.2 -
    landingImpulse * 1.6 +
    microBump -
    rover.suspensionBounce * 36 * clampedDt;
  suspVel *= Math.exp(-6.5 * clampedDt);
  const suspBounce = THREE.MathUtils.clamp(rover.suspensionBounce + suspVel * clampedDt, -0.14, 0.14);

  const wheelOffsets = sampleMarsWheelOffsets(
    finalX,
    nextY,
    finalZ,
    nextYaw,
    nextPitch,
    nextRoll,
    nextAirborne,
  );

  const wheelRadius = 0.42;
  const nextWheelSpin = rover.wheelSpin + (nextSpeed * clampedDt) / wheelRadius;

  const drain = (0.015 + Math.abs(throttle) * 0.08 + Math.max(0, forwardSlopeSin) * 0.06) * clampedDt;
  const nextBattery = Math.max(5, rover.batteryPct - drain);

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
    colliding: col.collided || cliffCheck.blockedBySlope,
  };
}

/**
 * Astronaut EVA third-person movement on Mars (3.721 m/s² / 0.38 g):
 * Supports walking, EVA sprint (Shift), Mars controlled jump (Space: ~1.17 m apex, ~1.58 s air hang),
 * landing squash, and crouch-inspect (Q / Control).
 */
export function stepAstronautPhysics(
  astro: AstronautPhysicsState,
  input: MarsInputState,
  cameraYaw: number,
  dt: number,
  rover: RoverPhysicsState,
  obstacles: MarsObstacle[] = MARS_OBSTACLES,
): AstronautPhysicsState {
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
  const EVA_MAX_SPEED = crouching ? 2.2 : sprinting ? 6.2 : 4.2;

  let moveSpeed = astro.moveSpeed;
  let nextYaw = astro.yaw;
  let nextWalkCycle = astro.walkCycle;

  if (mag > 0.05) {
    moveX /= Math.max(1, mag);
    moveZ /= Math.max(1, mag);
    const targetSpeed = EVA_MAX_SPEED * Math.min(1, mag);
    moveSpeed = THREE.MathUtils.damp(
      astro.moveSpeed,
      targetSpeed,
      astro.airborne ? 3.2 : 12.0,
      clampedDt,
    );

    const targetYaw = Math.atan2(moveX, moveZ);
    let diff = targetYaw - astro.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    nextYaw = astro.yaw + diff * Math.min(1, clampedDt * (astro.airborne ? 6 : 10));
    if (!astro.airborne) {
      nextWalkCycle += clampedDt * moveSpeed * (sprinting ? 2.3 : 2.1);
    }
  } else {
    moveSpeed = THREE.MathUtils.damp(
      astro.moveSpeed,
      0,
      astro.airborne ? 1.0 : 12.0,
      clampedDt,
    );
  }

  const stepDirX = mag > 0.05 ? moveX : Math.sin(nextYaw);
  const stepDirZ = mag > 0.05 ? moveZ : Math.cos(nextYaw);

  let rawX = astro.x + stepDirX * moveSpeed * clampedDt;
  let rawZ = astro.z + stepDirZ * moveSpeed * clampedDt;

  const rdx = rawX - rover.x;
  const rdz = rawZ - rover.z;
  const minRoverDist = ROVER_RADIUS + ASTRONAUT_RADIUS;
  const rDistSq = rdx * rdx + rdz * rdz;
  let collidedRover = false;
  if (rDistSq < minRoverDist * minRoverDist) {
    const rDist = Math.sqrt(rDistSq) || 0.001;
    const push = minRoverDist - rDist;
    rawX += (rdx / rDist) * push;
    rawZ += (rdz / rDist) * push;
    collidedRover = true;
  }

  const heightAboveGround = Math.max(0, astro.y - astro.groundY);
  const col = resolveObstacleCollisions(rawX, rawZ, ASTRONAUT_RADIUS, obstacles, {
    actorHeightAboveGround: heightAboveGround,
  });
  const nextNormal = getMarsTerrainNormal(col.x, col.z, _normalTmp);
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
  const groundY = getMarsTerrainHeight(finalX, finalZ);

  let nextVelY = astro.velY;
  let nextY = astro.y;
  let airborne = astro.airborne;
  let airTimeSec = astro.airTimeSec;
  let jumpCount = astro.jumpCount;
  let landingSquash = THREE.MathUtils.damp(astro.landingSquash, 0, 9.0, clampedDt);

  const wantsJump = Boolean(input.jump || input.brake);
  if (!airborne && wantsJump) {
    nextVelY = 2.95; // Mars 0.38g jump: ~1.17 m peak, ~1.58 s controlled hang time
    airborne = true;
    airTimeSec = 0;
    jumpCount += 1;
  }

  if (airborne) {
    nextVelY -= MARS_GRAVITY_MS2 * clampedDt;
    nextY = astro.y + nextVelY * clampedDt;
    airTimeSec += clampedDt;
    if (nextY <= groundY) {
      nextY = groundY;
      nextVelY = 0;
      airborne = false;
      landingSquash = Math.min(0.24, 0.08 + airTimeSec * 0.09);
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
    colliding: col.collided || collidedRover || cliff.blockedBySlope,
  };
}

export function findNearestPoi(
  x: number,
  z: number,
  pois: MarsPoiDefinition[] = MARS_POIS,
): { poi: MarsPoiDefinition | null; distanceM: number } {
  let best: MarsPoiDefinition | null = null;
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
