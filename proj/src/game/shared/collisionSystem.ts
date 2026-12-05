export interface UnifiedObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  kind?: string;
}

export interface CollisionResolution {
  x: number;
  z: number;
  collided: boolean;
  hitBoundary: boolean;
  hitRock: boolean;
  normalX: number;
  normalZ: number;
  hitRadius: number;
}

export interface CircleCollisionOptions {
  actorHeightAboveGround?: number;
  iterations?: number;
}

/**
 * Multi-pass iterative circle-vs-obstacle + circular playable boundary solver.
 * Iterative passes ensure wedges/narrow corridors between multiple rocks resolve cleanly
 * without tunneling, trapping, or popping through adjacent solid obstacles.
 */
export function resolveCircleObstaclesMultiPass(
  x: number,
  z: number,
  actorRadius: number,
  playableRadiusM: number,
  obstacles: readonly UnifiedObstacle[],
  opts?: CircleCollisionOptions,
): CollisionResolution {
  let nx = x;
  let nz = z;
  let hitRock = false;
  let hitBoundary = false;
  let normalX = 0;
  let normalZ = 0;
  let maxOverlap = 0;

  const clearance = opts?.actorHeightAboveGround;
  const iterations = Math.max(1, Math.min(6, opts?.iterations ?? 4));
  const maxR = Math.max(1, playableRadiusM - actorRadius);

  for (let pass = 0; pass < iterations; pass++) {
    let movedThisPass = false;

    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      // Allow leaping cleanly over low slabs/rocks if the actor is airborne above their top
      if (clearance !== undefined && ob.height > 0 && clearance >= ob.height + 0.12) {
        continue;
      }

      const dx = nx - ob.x;
      const dz = nz - ob.z;
      const minDist = actorRadius + ob.radius;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        let ux = 1;
        let uz = 0;
        if (dist > 0.0001) {
          ux = dx / dist;
          uz = dz / dist;
        } else {
          // Fallback push direction deterministic from obstacle coords if dead center
          const a = Math.atan2(ob.z, ob.x) + Math.PI;
          ux = Math.cos(a);
          uz = Math.sin(a);
        }

        const push = minDist - dist;
        nx += ux * push;
        nz += uz * push;
        hitRock = true;
        movedThisPass = true;

        if (push >= maxOverlap) {
          maxOverlap = push;
          normalX = ux;
          normalZ = uz;
        }
      }
    }

    const rFromOrigin = Math.hypot(nx, nz);
    if (rFromOrigin > maxR) {
      const inv = maxR / rFromOrigin;
      const bx = -(nx / rFromOrigin);
      const bz = -(nz / rFromOrigin);
      nx *= inv;
      nz *= inv;
      hitBoundary = true;
      movedThisPass = true;
      if (maxOverlap < 0.05) {
        normalX = bx;
        normalZ = bz;
      }
    }

    if (!movedThisPass) break;
  }

  return {
    x: nx,
    z: nz,
    collided: hitRock || hitBoundary,
    hitBoundary,
    hitRock,
    normalX,
    normalZ,
    hitRadius: maxOverlap,
  };
}

/**
 * Oriented multi-axle collision solver for elongated 4x4/6-wheel vehicles.
 * Checks front axle, rear axle, and chassis center against obstacles so vehicle noses
 * and tails never clip rocks or walls while still preserving natural tangential slide.
 */
export function resolveOrientedVehicleObstacles(
  x: number,
  z: number,
  yaw: number,
  halfAxleOffset: number,
  axleRadius: number,
  centerRadius: number,
  playableRadiusM: number,
  obstacles: readonly UnifiedObstacle[],
  actorHeightAboveGround?: number,
): CollisionResolution {
  let nx = x;
  let nz = z;
  let hitRock = false;
  let hitBoundary = false;
  let normalX = 0;
  let normalZ = 0;
  let maxPush = 0;

  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const maxR = Math.max(1, playableRadiusM - Math.max(centerRadius, axleRadius));
  const checkPoints: Array<{ ox: number; oz: number; r: number }> = [
    { ox: sinY * halfAxleOffset, oz: cosY * halfAxleOffset, r: axleRadius },
    { ox: -sinY * halfAxleOffset, oz: -cosY * halfAxleOffset, r: axleRadius },
    { ox: 0, oz: 0, r: centerRadius },
  ];

  for (let pass = 0; pass < 4; pass++) {
    let movedThisPass = false;

    for (let p = 0; p < checkPoints.length; p++) {
      const pt = checkPoints[p];
      const px = nx + pt.ox;
      const pz = nz + pt.oz;

      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        if (
          actorHeightAboveGround !== undefined &&
          ob.height > 0 &&
          actorHeightAboveGround >= ob.height + 0.15
        ) {
          continue;
        }

        const dx = px - ob.x;
        const dz = pz - ob.z;
        const minDist = pt.r + ob.radius;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const ux = dist > 0.0001 ? dx / dist : 1;
          const uz = dist > 0.0001 ? dz / dist : 0;
          const push = minDist - dist;
          nx += ux * push;
          nz += uz * push;
          hitRock = true;
          movedThisPass = true;
          if (push >= maxPush) {
            maxPush = push;
            normalX = ux;
            normalZ = uz;
          }
        }
      }
    }

    const rFromOrigin = Math.hypot(nx, nz);
    if (rFromOrigin > maxR) {
      const inv = maxR / rFromOrigin;
      const bx = -(nx / rFromOrigin);
      const bz = -(nz / rFromOrigin);
      nx *= inv;
      nz *= inv;
      hitBoundary = true;
      movedThisPass = true;
      if (maxPush < 0.05) {
        normalX = bx;
        normalZ = bz;
      }
    }

    if (!movedThisPass) break;
  }

  return {
    x: nx,
    z: nz,
    collided: hitRock || hitBoundary,
    hitBoundary,
    hitRock,
    normalX,
    normalZ,
    hitRadius: maxPush,
  };
}

/**
 * Prevents climbing sheer cliffs / vertical crater rims beyond maxSlopeDeg while
 * allowing smooth tangential deflection along the slope contour instead of sticking.
 */
export function deflectSteepBoundary(
  x: number,
  z: number,
  prevX: number,
  prevZ: number,
  slopeDeg: number,
  terrainNormalX: number,
  terrainNormalZ: number,
  maxSlopeDeg = 44,
): { x: number; z: number; blockedBySlope: boolean } {
  if (slopeDeg <= maxSlopeDeg) {
    return { x, z, blockedBySlope: false };
  }

  const moveX = x - prevX;
  const moveZ = z - prevZ;
  const nLen = Math.hypot(terrainNormalX, terrainNormalZ);
  if (nLen < 0.0001) {
    return { x: prevX, z: prevZ, blockedBySlope: true };
  }

  // Terrain horizontal downhill normal points downhill (gx = -dh/dx, gz = -dh/dz)
  const ux = terrainNormalX / nLen;
  const uz = terrainNormalZ / nLen;
  const dot = moveX * ux + moveZ * uz;

  // Moving downhill (dot >= 0) is always allowed so actor never gets stuck on a steep lip
  if (dot >= 0) {
    return { x, z, blockedBySlope: false };
  }

  // Strip uphill component and add subtle downhill slide
  const slideX = moveX - ux * dot + ux * 0.03;
  const slideZ = moveZ - uz * dot + uz * 0.03;
  return {
    x: prevX + slideX,
    z: prevZ + slideZ,
    blockedBySlope: true,
  };
}
