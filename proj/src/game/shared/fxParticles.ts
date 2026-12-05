import * as THREE from 'three';

export interface BiomeParticleConfig {
  mode: 'none' | 'desert_dust' | 'polar_snow' | 'volcanic_ash' | 'mars_dust';
  colorHex: number;
  count: number;
  radiusM: number;
  maxHeightM: number;
  size: number;
  windX: number;
  windZ: number;
  fallSpeed: number;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lightweight zero-GC ambient weather/dust particle field (snow in McMurdo, volcanic ash/embers in Timanfaya,
 * arid dust in desert sites & Mars; strictly NONE in Lunar vacuum).
 */
export class AmbientBiomeParticleField {
  public readonly points: THREE.Points | null = null;
  private readonly cfg: BiomeParticleConfig;
  private readonly texture: THREE.CanvasTexture | null = null;
  private readonly positions: Float32Array | null = null;
  private readonly seeds: Float32Array | null = null;
  private activeCount = 0;

  constructor(config: BiomeParticleConfig) {
    this.cfg = config;
    if (config.mode === 'none' || config.count <= 0) return;

    this.texture = createSoftParticleTexture();
    const maxCount = config.count;
    this.activeCount = maxCount;
    this.positions = new Float32Array(maxCount * 3);
    this.seeds = new Float32Array(maxCount);

    for (let i = 0; i < maxCount; i++) {
      this.positions[i * 3] = (Math.random() - 0.5) * config.radiusM * 2;
      this.positions[i * 3 + 1] = 0.4 + Math.random() * config.maxHeightM;
      this.positions[i * 3 + 2] = (Math.random() - 0.5) * config.radiusM * 2;
      this.seeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.PointsMaterial({
      color: config.colorHex,
      map: this.texture,
      size: config.size,
      transparent: true,
      opacity: config.mode === 'polar_snow' ? 0.72 : 0.42,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.name = `ambient_particles_${config.mode}`;
  }

  public setDensityScale(scale: number): void {
    if (!this.points) return;
    const count = Math.max(16, Math.round(this.cfg.count * Math.max(0.2, Math.min(1, scale))));
    if (count !== this.activeCount) {
      this.activeCount = count;
      this.points.geometry.setDrawRange(0, count);
    }
  }

  public update(dt: number, centerX: number, centerZ: number, timeSec: number): void {
    if (!this.points || !this.positions || !this.seeds) return;
    const r = this.cfg.radiusM;
    const maxY = this.cfg.maxHeightM;
    const pos = this.positions;

    for (let i = 0; i < this.activeCount; i++) {
      const idx = i * 3;
      const seed = this.seeds[i];
      let x = pos[idx] + (this.cfg.windX + Math.sin(timeSec + seed) * 0.35) * dt;
      let y = pos[idx + 1] - this.cfg.fallSpeed * dt + Math.cos(timeSec * 0.9 + seed) * 0.18 * dt;
      let z = pos[idx + 2] + (this.cfg.windZ + Math.cos(timeSec + seed) * 0.35) * dt;

      if (x > centerX + r) x -= r * 2;
      else if (x < centerX - r) x += r * 2;
      if (z > centerZ + r) z -= r * 2;
      else if (z < centerZ - r) z += r * 2;

      if (y < 0.2) y = maxY - 0.3;
      else if (y > maxY) y = 0.5;

      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = z;
    }

    (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    if (this.points) {
      this.points.geometry.dispose();
      (this.points.material as THREE.Material).dispose();
    }
    this.texture?.dispose();
  }
}

/**
 * Pooled tire/foot dust-spray emitter (zero runtime allocations).
 * On Moon: simulates ballistic vacuum regolith rooster-tail falling briskly back down without lingering air cloud.
 */
export class WheelSprayParticlePool {
  public readonly points: THREE.Points;
  private readonly maxParticles: number;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly ages: Float32Array;
  private readonly maxAges: Float32Array;
  private readonly material: THREE.PointsMaterial;
  private readonly texture: THREE.CanvasTexture;
  private readonly gravityMs2: number;
  private readonly isVacuumBallistic: boolean;
  private cursor = 0;
  private spawnAccum = 0;

  constructor(options: {
    maxParticles?: number;
    colorHex: number;
    size?: number;
    gravityMs2?: number;
    isVacuumBallistic?: boolean;
  }) {
    this.maxParticles = options.maxParticles ?? 96;
    this.gravityMs2 = options.gravityMs2 ?? 9.81;
    this.isVacuumBallistic = Boolean(options.isVacuumBallistic);
    this.texture = createSoftParticleTexture();

    this.positions = new Float32Array(this.maxParticles * 3);
    this.velocities = new Float32Array(this.maxParticles * 3);
    this.ages = new Float32Array(this.maxParticles);
    this.maxAges = new Float32Array(this.maxParticles);

    for (let i = 0; i < this.maxParticles; i++) {
      this.ages[i] = 999;
      this.maxAges[i] = 0.6;
      this.positions[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.material = new THREE.PointsMaterial({
      color: options.colorHex,
      map: this.texture,
      size: options.size ?? 0.62,
      transparent: true,
      opacity: this.isVacuumBallistic ? 0.58 : 0.45,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.name = 'wheel_spray_pool';
  }

  public setColorHex(hex: number): void {
    this.material.color.setHex(hex);
  }

  public emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life = 0.7): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;

    const pIdx = i * 3;
    this.positions[pIdx] = x;
    this.positions[pIdx + 1] = y;
    this.positions[pIdx + 2] = z;

    this.velocities[pIdx] = vx;
    this.velocities[pIdx + 1] = vy;
    this.velocities[pIdx + 2] = vz;

    this.ages[i] = 0;
    this.maxAges[i] = life;
  }

  public emitVehicleTrail(
    x: number,
    groundY: number,
    z: number,
    yaw: number,
    speedMs: number,
    dt: number,
    densityScale = 1,
  ): void {
    const absSpeed = Math.abs(speedMs);
    if (absSpeed < 1.3) return;
    this.spawnAccum += absSpeed * dt * 3.8 * densityScale;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    while (this.spawnAccum >= 1) {
      this.spawnAccum -= 1;
      const side = Math.random() > 0.5 ? 0.92 : -0.92;
      const wx = x - fwdX * 1.15 + rightX * side + (Math.random() - 0.5) * 0.25;
      const wz = z - fwdZ * 1.15 + rightZ * side + (Math.random() - 0.5) * 0.25;
      const lift = this.isVacuumBallistic ? 1.5 + Math.random() * 0.8 : 0.7 + Math.random() * 0.5;
      const back = -Math.sign(speedMs) * (0.8 + absSpeed * 0.14);
      this.emit(
        wx,
        groundY + 0.18,
        wz,
        fwdX * back + (Math.random() - 0.5) * 0.7,
        lift,
        fwdZ * back + (Math.random() - 0.5) * 0.7,
        this.isVacuumBallistic ? 0.75 : 0.65,
      );
    }
  }

  public update(dt: number): void {
    const grav = this.isVacuumBallistic ? this.gravityMs2 * 1.1 : this.gravityMs2 * 0.22;
    let dirty = false;

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.ages[i] >= this.maxAges[i]) continue;
      dirty = true;
      this.ages[i] += dt;
      const pIdx = i * 3;
      if (this.ages[i] >= this.maxAges[i]) {
        this.positions[pIdx + 1] = -999;
        continue;
      }
      this.velocities[pIdx + 1] -= grav * dt;
      if (!this.isVacuumBallistic) {
        this.velocities[pIdx] *= Math.max(0, 1 - dt * 1.8);
        this.velocities[pIdx + 2] *= Math.max(0, 1 - dt * 1.8);
      }
      this.positions[pIdx] += this.velocities[pIdx] * dt;
      this.positions[pIdx + 1] += this.velocities[pIdx + 1] * dt;
      this.positions[pIdx + 2] += this.velocities[pIdx + 2] * dt;
    }

    if (dirty) {
      (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  public dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}
