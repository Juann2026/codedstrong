import type { AudioControlSettings } from '../../types/space';

export type SoundEnvironmentId =
  | 'atacama'
  | 'mcmurdo'
  | 'wadirum'
  | 'deathvalley'
  | 'timanfaya'
  | 'arizona'
  | 'rocascoloradas'
  | 'mars'
  | 'moon';

export type SoundSurfaceKind =
  | 'salar'
  | 'glacier_ice'
  | 'dune_sand'
  | 'aa_lava'
  | 'badlands'
  | 'gravel'
  | 'mars_regolith'
  | 'lunar_regolith';

export interface EnvironmentAudioProfile {
  hasAtmosphereAudio: boolean;
  ambienceMode: 'vacuum' | 'thin_co2' | 'polar_gale' | 'volcanic_wind' | 'desert_wind';
  filterFreqHz: number;
  baseGain: number;
}

export function getEnvironmentAudioProfile(envId: SoundEnvironmentId): EnvironmentAudioProfile {
  if (envId === 'moon') {
    // Vacuum (~3e-15 atm): sound waves do NOT propagate through exterior space.
    return {
      hasAtmosphereAudio: false,
      ambienceMode: 'vacuum',
      filterFreqHz: 0,
      baseGain: 0,
    };
  }
  if (envId === 'mars') {
    return {
      hasAtmosphereAudio: true,
      ambienceMode: 'thin_co2',
      filterFreqHz: 520,
      baseGain: 0.09,
    };
  }
  if (envId === 'mcmurdo') {
    return {
      hasAtmosphereAudio: true,
      ambienceMode: 'polar_gale',
      filterFreqHz: 680,
      baseGain: 0.14,
    };
  }
  if (envId === 'timanfaya' || envId === 'arizona') {
    return {
      hasAtmosphereAudio: true,
      ambienceMode: 'volcanic_wind',
      filterFreqHz: 380,
      baseGain: 0.11,
    };
  }
  return {
    hasAtmosphereAudio: true,
    ambienceMode: 'desert_wind',
    filterFreqHz: envId === 'rocascoloradas' ? 560 : 440,
    baseGain: envId === 'rocascoloradas' ? 0.13 : 0.1,
  };
}

/**
 * 100% Procedural Web Audio API synthesizer for CODEDSTRONG.
 * Zero external audio files required -> zero 404/network failure risk.
 * Strictly honors lunar vacuum acoustics (zero exterior wind on Moon) while providing crisp UI & internal helmet/suit tactile cues.
 */
class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private tireSource: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  private currentEnv: SoundEnvironmentId = 'atacama';
  private paused = false;
  private settings: AudioControlSettings = {
    enabled: true,
    masterVolume: 0.65,
    ambientVolume: 0.55,
    sfxVolume: 0.75,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.settings.enabled) return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.masterGain = this.ctx.createGain();
        this.ambientGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.ambientGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.buildPinkNoiseBuffer(this.ctx);
        this.applyVolumeGains();
      } catch {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    return buffer;
  }

  private applyVolumeGains(): void {
    if (!this.ctx || !this.masterGain || !this.ambientGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const effectiveMaster = this.settings.enabled && !this.paused ? this.settings.masterVolume : 0;
    this.masterGain.gain.setTargetAtTime(effectiveMaster, now, 0.05);
    this.ambientGain.gain.setTargetAtTime(this.settings.ambientVolume, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.05);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(next?: AudioControlSettings): void {
    if (!next) return;
    this.settings = {
      enabled: next.enabled,
      masterVolume: Math.max(0, Math.min(1, next.masterVolume)),
      ambientVolume: Math.max(0, Math.min(1, next.ambientVolume)),
      sfxVolume: Math.max(0, Math.min(1, next.sfxVolume)),
    };
    if (this.settings.enabled) {
      this.ensureContext();
    }
    this.applyVolumeGains();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.applyVolumeGains();
  }

  public startEnvironment(envId: SoundEnvironmentId): void {
    this.currentEnv = envId;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || !this.sfxGain || !this.noiseBuffer) return;

    this.stopContinuousLoops();

    const profile = getEnvironmentAudioProfile(envId);
    if (profile.hasAtmosphereAudio) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = profile.filterFreqHz;
      filter.Q.value = envId === 'mars' ? 2.4 : 1.1;

      const loopGain = ctx.createGain();
      loopGain.gain.value = profile.baseGain;

      src.connect(filter);
      filter.connect(loopGain);
      loopGain.connect(this.ambientGain);
      src.start();

      this.ambientSource = src;
      this.ambientFilter = filter;
    }

    // Vehicle motor loop (silenced by default via engineGain = 0 until vehicle moves)
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const eGain = ctx.createGain();
    osc.type = envId === 'mars' || envId === 'moon' ? 'triangle' : 'sawtooth';
    subOsc.type = 'sine';
    osc.frequency.value = envId === 'moon' || envId === 'mars' ? 110 : 54;
    subOsc.frequency.value = 32;

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = envId === 'moon' || envId === 'mars' ? 680 : 240;

    eGain.gain.value = 0;
    osc.connect(motorFilter);
    subOsc.connect(motorFilter);
    motorFilter.connect(eGain);
    eGain.connect(this.sfxGain);
    osc.start();
    subOsc.start();
    this.engineOsc = osc;
    this.engineSubOsc = subOsc;
    this.engineGain = eGain;

    // Surface-wheel contact rolling noise
    if (envId !== 'moon') {
      // On Moon vacuum exterior tire crunch doesn't travel acoustically; only subtle chassis vibration hum in engineOsc!
      const tSrc = ctx.createBufferSource();
      tSrc.buffer = this.noiseBuffer;
      tSrc.loop = true;
      const tFilter = ctx.createBiquadFilter();
      tFilter.type = 'bandpass';
      tFilter.frequency.value = 320;
      tFilter.Q.value = 1.4;
      const tGain = ctx.createGain();
      tGain.gain.value = 0;
      tSrc.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(this.sfxGain);
      tSrc.start();
      this.tireSource = tSrc;
      this.tireFilter = tFilter;
      this.tireGain = tGain;
    }
  }

  public stopContinuousLoops(): void {
    try {
      this.ambientSource?.stop();
    } catch {
      /* ignore */
    }
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
    } catch {
      /* ignore */
    }
    try {
      this.tireSource?.stop();
    } catch {
      /* ignore */
    }
    this.ambientSource = null;
    this.ambientFilter = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.tireSource = null;
    this.tireFilter = null;
    this.tireGain = null;
  }

  public updateMotion(
    isVehicleActive: boolean,
    speedMs: number,
    throttleFactor: number,
    surface: SoundSurfaceKind,
    timeSec: number,
  ): void {
    if (!this.ctx || !this.settings.enabled || this.paused) return;
    const now = this.ctx.currentTime;

    if (this.ambientFilter) {
      const profile = getEnvironmentAudioProfile(this.currentEnv);
      const gust = Math.sin(timeSec * 0.45) * 0.18 + Math.cos(timeSec * 0.19) * 0.12;
      this.ambientFilter.frequency.setTargetAtTime(
        Math.max(180, profile.filterFreqHz * (1 + gust)),
        now,
        0.15,
      );
    }

    const absSpeed = Math.abs(speedMs);
    if (this.engineOsc && this.engineSubOsc && this.engineGain) {
      if (isVehicleActive) {
        const isElectric = this.currentEnv === 'mars' || this.currentEnv === 'moon';
        const baseFreq = isElectric ? 120 + absSpeed * 16 : 48 + absSpeed * 4.8 + Math.abs(throttleFactor) * 18;
        this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
        this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
        // Moon: internal chassis hub transmission vibration (quiet!) vs Earth engine
        const vol =
          absSpeed > 0.25 || Math.abs(throttleFactor) > 0.1
            ? isElectric
              ? Math.min(this.currentEnv === 'moon' ? 0.028 : 0.055, 0.015 + absSpeed * 0.004)
              : Math.min(0.085, 0.025 + absSpeed * 0.0045)
            : 0.0;
        this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.tireGain && this.tireFilter) {
      if (isVehicleActive && absSpeed > 0.6) {
        const freqBySurface: Record<SoundSurfaceKind, number> = {
          salar: 780,
          glacier_ice: 1050,
          dune_sand: 420,
          aa_lava: 290,
          badlands: 520,
          gravel: 610,
          mars_regolith: 490,
          lunar_regolith: 360,
        };
        this.tireFilter.frequency.setTargetAtTime(freqBySurface[surface] || 500, now, 0.08);
        this.tireGain.gain.setTargetAtTime(Math.min(0.08, absSpeed * 0.0042), now, 0.08);
      } else {
        this.tireGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.enabled || this.paused) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playFootstep(surface: SoundSurfaceKind, isRunning = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer || !this.settings.enabled || this.paused) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value =
      surface === 'glacier_ice' || surface === 'salar'
        ? 1100
        : surface === 'lunar_regolith'
          ? 240 // Internal boot vibration through suit in vacuum
          : isRunning
            ? 560
            : 420;
    filter.Q.value = 1.6;
    const g = ctx.createGain();
    const peak = surface === 'lunar_regolith' ? 0.045 : isRunning ? 0.1 : 0.07;
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 0.8, 0.11);
  }

  public playJump(): void {
    this.playTone(150, 320, 0.16, 'sine', 0.08);
  }

  public playLand(intensity = 1): void {
    this.playTone(130, 52, 0.18, 'triangle', Math.min(0.14, 0.07 * intensity));
  }

  public playScannerPing(): void {
    this.playTone(620, 940, 0.24, 'sine', 0.09);
  }

  public playCameraShutter(): void {
    this.playTone(980, 340, 0.07, 'square', 0.06);
  }

  public playSampleCollect(): void {
    this.playTone(523.25, 659.25, 0.16, 'triangle', 0.1);
    setTimeout(() => this.playTone(783.99, 1046.5, 0.24, 'triangle', 0.09), 110);
  }

  public playDiscoveryChime(): void {
    this.playTone(440, 660, 0.2, 'sine', 0.08);
  }

  public playDoorToggle(): void {
    this.playTone(220, 140, 0.12, 'triangle', 0.07);
  }

  public playCollisionBump(): void {
    this.playTone(110, 48, 0.15, 'triangle', 0.1);
  }

  public playInstrumentRead(): void {
    this.playTone(720, 860, 0.1, 'sine', 0.06);
  }
}

export const soundEngine = new ProceduralSoundEngine();
