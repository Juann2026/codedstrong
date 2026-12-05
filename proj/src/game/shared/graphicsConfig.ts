import type { GraphicsQualityMode } from '../../types/space';

export type ResolvedQualityTier = 'low' | 'medium' | 'high';

export interface ResolvedGraphicsPreset {
  tier: ResolvedQualityTier;
  mode: GraphicsQualityMode;
  label: string;
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  particleMultiplier: number;
  propDensityScale: number;
  drawDistanceM: number;
  envMapIntensityScale: number;
}

const PRESETS: Record<ResolvedQualityTier, Omit<ResolvedGraphicsPreset, 'mode'>> = {
  low: {
    tier: 'low',
    label: 'Bajo (Rendimiento)',
    maxPixelRatio: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    particleMultiplier: 0.35,
    propDensityScale: 0.55,
    drawDistanceM: 320,
    envMapIntensityScale: 0.75,
  },
  medium: {
    tier: 'medium',
    label: 'Medio (Equilibrado)',
    maxPixelRatio: 1.45,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    particleMultiplier: 0.7,
    propDensityScale: 0.8,
    drawDistanceM: 460,
    envMapIntensityScale: 0.9,
  },
  high: {
    tier: 'high',
    label: 'Alto (Máxima calidad)',
    maxPixelRatio: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    particleMultiplier: 1.0,
    propDensityScale: 1.0,
    drawDistanceM: 640,
    envMapIntensityScale: 1.0,
  },
};

export function resolveGraphicsPreset(
  mode: GraphicsQualityMode = 'auto',
  isSoftwareGl = false,
  autoTierOverride?: ResolvedQualityTier,
): ResolvedGraphicsPreset {
  let tier: ResolvedQualityTier;
  if (mode === 'low' || mode === 'medium' || mode === 'high') {
    tier = mode;
  } else if (isSoftwareGl) {
    tier = 'low';
  } else {
    tier = autoTierOverride || 'high';
  }

  const base = PRESETS[tier];
  return {
    ...base,
    mode,
    // Keep software WebGL fast even if user selects high manually, capped reasonably
    maxPixelRatio: isSoftwareGl ? Math.min(base.maxPixelRatio, 1.0) : base.maxPixelRatio,
    shadowMapSize: isSoftwareGl ? Math.min(base.shadowMapSize, 512) : base.shadowMapSize,
  };
}

/**
 * Lightweight zero-allocation rolling FPS monitor for Automatic Graphics Quality scaling.
 * Avoids thrashing by enforcing a cooldown between tier transitions.
 */
export class AutoQualityMonitor {
  private emaDt = 1 / 60;
  private elapsedSinceCheck = 0;
  private currentTier: ResolvedQualityTier;
  private isSoftwareGl: boolean;

  constructor(initialTier: ResolvedQualityTier = 'high', isSoftwareGl = false) {
    this.currentTier = isSoftwareGl ? 'low' : initialTier;
    this.isSoftwareGl = isSoftwareGl;
  }

  getTier(): ResolvedQualityTier {
    return this.currentTier;
  }

  reset(tier: ResolvedQualityTier): void {
    this.currentTier = this.isSoftwareGl ? 'low' : tier;
    this.emaDt = 1 / 60;
    this.elapsedSinceCheck = 0;
  }

  /**
   * Feed frame dt (seconds). Returns new tier only when a quality step change occurs.
   */
  sampleFrame(dtSec: number): ResolvedQualityTier | null {
    if (this.isSoftwareGl) return null;
    const safeDt = Math.min(0.12, Math.max(0.004, dtSec));
    this.emaDt = this.emaDt * 0.92 + safeDt * 0.08;
    this.elapsedSinceCheck += safeDt;

    if (this.elapsedSinceCheck < 2.4) return null;
    this.elapsedSinceCheck = 0;

    const avgFps = 1 / Math.max(0.005, this.emaDt);

    if (avgFps < 30 && this.currentTier === 'high') {
      this.currentTier = 'medium';
      return this.currentTier;
    }
    if (avgFps < 24 && this.currentTier === 'medium') {
      this.currentTier = 'low';
      return this.currentTier;
    }
    if (avgFps > 54 && this.currentTier === 'low') {
      this.currentTier = 'medium';
      return this.currentTier;
    }
    if (avgFps > 56 && this.currentTier === 'medium') {
      this.currentTier = 'high';
      return this.currentTier;
    }

    return null;
  }
}
