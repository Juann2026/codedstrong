import { Compass, MapPin } from 'lucide-react';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CoopPeerState } from '../../types/coop';
import type { AudioControlSettings, GraphicsQualityMode } from '../../types/space';
import { disposeSceneResources } from '../../utils/threeDispose';
import {
  createCoopPeersRig,
  isWebXrSupported,
  toggleRendererWebXr,
} from '../shared/coopPeers3D';
import { WheelSprayParticlePool } from '../shared/fxParticles';
import {
  AutoQualityMonitor,
  resolveGraphicsPreset,
  type ResolvedGraphicsPreset,
} from '../shared/graphicsConfig';
import { soundEngine } from '../shared/soundEngine';
import {
  createLunarAstronautModel,
  createLunarSkyAndEarth,
  createMoonEnvironmentProps,
  createMoonLrvModel,
} from './moonModels';
import {
  LRV_BOARD_MAX_DIST,
  MOON_GRAVITY_MS2,
  canExitLrv,
  createInitialLrvState,
  createInitialLunarAstronautState,
  findNearestMoonPoi,
  resetLrvToSafeGround,
  stepLrvPhysics,
  stepLunarAstronautPhysics,
  type LrvPhysicsState,
  type LunarAstronautPhysicsState,
  type MoonInputState,
  type MoonTelemetrySnapshot,
} from './moonPhysics';
import {
  MOON_CRATERS,
  MOON_OBSTACLES,
  MOON_POIS,
  MOON_WORLD_PLAYABLE_RADIUS,
  buildMoonTerrainMesh,
  createMoonGroundTextures,
  getMoonTerrainHeight,
} from './moonTerrain';

export type MoonCameraMode = 'lrv_third' | 'lrv_first' | 'astronaut_third';

export interface MoonWorldHandle {
  toggleEnterExitLrv: () => { ok: boolean; reason?: string; nextActor: 'lrv' | 'astronaut' };
  cycleCameraMode: () => MoonCameraMode;
  resetLrv: () => void;
  setTouchJoystick: (joyX: number, joyY: number) => void;
  setTouchBrake: (pressed: boolean) => void;
  setTouchSprint: (pressed: boolean) => void;
  setTouchJump: (pressed: boolean) => void;
  setTouchCrouch: (pressed: boolean) => void;
  nudgeCamera: (deltaYawPx: number, deltaPitchPx: number) => void;
  captureSnapshotDataUrl: () => string | null;
  getCurrentTelemetry: () => MoonTelemetrySnapshot;
  supportsWebXR: () => boolean;
  toggleVrSession: () => Promise<boolean>;
}

interface MoonWorldCanvasProps {
  paused: boolean;
  cameraSensitivity: number;
  graphicsQuality?: GraphicsQualityMode;
  audioSettings?: AudioControlSettings;
  collectedSampleIds: string[];
  discoveredPoiIds: string[];
  coopPeers?: CoopPeerState[];
  lrvAccentHex?: number;
  astronautTrimHex?: number;
  astronautSuitHex?: number;
  onTelemetry: (snapshot: MoonTelemetrySnapshot) => void;
  onCameraModeChange: (mode: MoonCameraMode) => void;
  onPoiDiscovered: (poiId: string) => void;
  onInteractRequest: (snapshot: MoonTelemetrySnapshot) => void;
  onToggleMap: () => void;
  onToggleJournal: () => void;
  onTogglePause: () => void;
  onNotify: (message: string) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Preallocated math temporaries (zero per-frame GC)
const _camGoalPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _lrvQuat = new THREE.Quaternion();
const _lrvEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export const MoonWorldCanvas = forwardRef<MoonWorldHandle, MoonWorldCanvasProps>(
  function MoonWorldCanvas(
    {
      paused,
      cameraSensitivity,
      graphicsQuality = 'auto',
      audioSettings,
      collectedSampleIds,
      discoveredPoiIds,
      coopPeers = [],
      lrvAccentHex,
      astronautTrimHex,
      astronautSuitHex,
      onTelemetry,
      onCameraModeChange,
      onPoiDiscovered,
      onInteractRequest,
      onToggleMap,
      onToggleJournal,
      onTogglePause,
      onNotify,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const [sceneReady, setSceneReady] = useState(false);
    const [fallbackView, setFallbackView] = useState<MoonTelemetrySnapshot | null>(null);

    const lrvRef = useRef<LrvPhysicsState>(createInitialLrvState());
    const astroRef = useRef<LunarAstronautPhysicsState>(
      createInitialLunarAstronautState(lrvRef.current),
    );
    const cameraModeRef = useRef<MoonCameraMode>('lrv_third');
    const camOrbitRef = useRef({
      yawOffset: 0,
      pitch: 0.18,
      distance: 6.8,
      firstYaw: 0,
      firstPitch: 0.05,
    });
    const inputRef = useRef<MoonInputState>({
      forward: false,
      backward: false,
      left: false,
      right: false,
      brake: false,
      jump: false,
      sprint: false,
      crouch: false,
      joyX: 0,
      joyY: 0,
    });

    const pausedRef = useRef(paused);
    pausedRef.current = paused;
    const sensRef = useRef(cameraSensitivity);
    sensRef.current = cameraSensitivity;
    const qualityModeRef = useRef<GraphicsQualityMode>(graphicsQuality);
    qualityModeRef.current = graphicsQuality;
    const applyQualityFnRef = useRef<((mode: GraphicsQualityMode) => void) | null>(null);
    const resumeRenderFnRef = useRef<(() => void) | null>(null);
    const renderStaticFrameFnRef = useRef<(() => void) | null>(null);
    const toggleVrFnRef = useRef<(() => Promise<boolean>) | null>(null);
    const xrSessionRef = useRef<XRSession | null>(null);
    const collectedRef = useRef(collectedSampleIds);
    collectedRef.current = collectedSampleIds;
    const discoveredRef = useRef(discoveredPoiIds);
    discoveredRef.current = discoveredPoiIds;
    const coopPeersRef = useRef(coopPeers);
    coopPeersRef.current = coopPeers;

    const callbacksRef = useRef({
      onTelemetry,
      onCameraModeChange,
      onPoiDiscovered,
      onInteractRequest,
      onToggleMap,
      onToggleJournal,
      onTogglePause,
      onNotify,
    });
    callbacksRef.current = {
      onTelemetry,
      onCameraModeChange,
      onPoiDiscovered,
      onInteractRequest,
      onToggleMap,
      onToggleJournal,
      onTogglePause,
      onNotify,
    };

    const rendererSnapshotFnRef = useRef<(() => string | null) | null>(null);

    const buildTelemetry = (): MoonTelemetrySnapshot => {
      const r = lrvRef.current;
      const a = astroRef.current;
      const actorMode: 'lrv' | 'astronaut' = a.active ? 'astronaut' : 'lrv';
      const activeX = a.active ? a.x : r.x;
      const activeZ = a.active ? a.z : r.z;
      const activeY = a.active ? a.y : r.y;
      const activeYaw = a.active ? a.yaw : r.yaw;
      const speedMs = a.active ? a.moveSpeed : r.speed;
      const distToLrv = Math.hypot(a.x - r.x, a.z - r.z);
      const nearest = findNearestMoonPoi(activeX, activeZ, MOON_POIS);
      const headingDeg = ((THREE.MathUtils.radToDeg(activeYaw) % 360) + 360) % 360;
      const heightAboveGroundM = a.active ? Math.max(0, a.y - a.groundY) : 0;

      return {
        actorMode,
        speedMs,
        speedKmh: Math.abs(speedMs) * 3.6,
        batteryPct: r.batteryPct,
        suitOxygenPct: 96,
        slopeDeg: r.slopeDeg,
        elevationM: activeY,
        heightAboveGroundM,
        isAirborne: a.active && a.airborne,
        isSprinting: a.active && a.sprinting,
        isCrouching: a.active && a.crouching,
        jumpCount: a.jumpCount,
        x: activeX,
        z: activeZ,
        headingDeg,
        lrvX: r.x,
        lrvZ: r.z,
        lrvYaw: r.yaw,
        astronautX: a.x,
        astronautZ: a.z,
        canDismount: !a.active && canExitLrv(r.speed),
        canBoardLrv: a.active && distToLrv <= LRV_BOARD_MAX_DIST && !a.airborne,
        distanceToLrvM: distToLrv,
        nearestPoi: nearest.poi,
        nearestPoiDistM: nearest.distanceM,
        canInteractPoi: nearest.poi !== null && nearest.distanceM <= nearest.poi.interactRadiusM,
        isColliding: a.active ? a.colliding : r.colliding,
      };
    };

    const toggleEnterExitLrvImpl = (): {
      ok: boolean;
      reason?: string;
      nextActor: 'lrv' | 'astronaut';
    } => {
      const r = lrvRef.current;
      const a = astroRef.current;

      if (!a.active) {
        if (!canExitLrv(r.speed)) {
          callbacksRef.current.onNotify('Detén el Rover Lunar (Espacio) antes de descender en EVA');
          return { ok: false, reason: 'lrv_moving', nextActor: 'lrv' };
        }
        const sideX = r.x - Math.cos(r.yaw) * 2.35;
        const sideZ = r.z + Math.sin(r.yaw) * 2.35;
        const sideY = getMoonTerrainHeight(sideX, sideZ);
        inputRef.current.crouch = false;
        astroRef.current = {
          active: true,
          x: sideX,
          y: sideY,
          groundY: sideY,
          z: sideZ,
          yaw: r.yaw,
          velY: 0,
          airborne: false,
          airTimeSec: 0,
          jumpCount: a.jumpCount,
          crouching: false,
          sprinting: false,
          moveSpeed: 0,
          walkCycle: 0,
          landingSquash: 0,
          colliding: false,
        };
        soundEngine.playDoorToggle();
        cameraModeRef.current = 'astronaut_third';
        camOrbitRef.current.yawOffset = 0;
        camOrbitRef.current.pitch = 0.28;
        callbacksRef.current.onCameraModeChange('astronaut_third');
        callbacksRef.current.onNotify(
          'EVA Lunar · [Shift] Impulso rápido · [Espacio] Salto 0.165g · [Q/Ctrl] Agacharse',
        );
        callbacksRef.current.onTelemetry(buildTelemetry());
        return { ok: true, nextActor: 'astronaut' };
      }

      if (a.airborne) {
        callbacksRef.current.onNotify('Aterriza en la superficie lunar antes de subir al LRV');
        return { ok: false, reason: 'airborne', nextActor: 'astronaut' };
      }

      const dist = Math.hypot(a.x - r.x, a.z - r.z);
      if (dist > LRV_BOARD_MAX_DIST) {
        callbacksRef.current.onNotify(
          `Acércate al LRV para subir (${dist.toFixed(1)} m / máx ${LRV_BOARD_MAX_DIST} m)`,
        );
        return { ok: false, reason: 'too_far', nextActor: 'astronaut' };
      }

      inputRef.current.crouch = false;
      astroRef.current = { ...a, active: false, moveSpeed: 0, velY: 0, airborne: false, crouching: false, sprinting: false };
      soundEngine.playDoorToggle();
      cameraModeRef.current = 'lrv_third';
      camOrbitRef.current.yawOffset = 0;
      camOrbitRef.current.pitch = 0.18;
      callbacksRef.current.onCameraModeChange('lrv_third');
      callbacksRef.current.onNotify('Has abordado nuevamente el Rover Lunar LRV');
      callbacksRef.current.onTelemetry(buildTelemetry());
      return { ok: true, nextActor: 'lrv' };
    };

    const cycleCameraModeImpl = (): MoonCameraMode => {
      if (astroRef.current.active) {
        camOrbitRef.current.yawOffset = 0;
        camOrbitRef.current.pitch = 0.28;
        cameraModeRef.current = 'astronaut_third';
        callbacksRef.current.onCameraModeChange('astronaut_third');
        callbacksRef.current.onNotify('Cámara EVA lunar en 3ª persona centrada');
        return 'astronaut_third';
      }
      const next: MoonCameraMode =
        cameraModeRef.current === 'lrv_third' ? 'lrv_first' : 'lrv_third';
      cameraModeRef.current = next;
      camOrbitRef.current.firstYaw = 0;
      camOrbitRef.current.firstPitch = 0.02;
      callbacksRef.current.onCameraModeChange(next);
      callbacksRef.current.onNotify(
        next === 'lrv_first'
          ? 'Vista en 1ª persona desde el asiento del LRV'
          : 'Cámara de seguimiento 3ª persona del LRV',
      );
      return next;
    };

    const resetLrvImpl = () => {
      lrvRef.current = resetLrvToSafeGround(lrvRef.current);
      callbacksRef.current.onNotify('Posición del LRV restablecida en valle Taurus-Littrow');
      callbacksRef.current.onTelemetry(buildTelemetry());
    };

    useImperativeHandle(ref, () => ({
      toggleEnterExitLrv: toggleEnterExitLrvImpl,
      cycleCameraMode: cycleCameraModeImpl,
      resetLrv: resetLrvImpl,
      setTouchJoystick: (joyX: number, joyY: number) => {
        soundEngine.unlock();
        inputRef.current.joyX = joyX;
        inputRef.current.joyY = joyY;
      },
      setTouchBrake: (pressed: boolean) => {
        soundEngine.unlock();
        inputRef.current.brake = pressed;
      },
      setTouchSprint: (pressed: boolean) => {
        soundEngine.unlock();
        inputRef.current.sprint = pressed;
      },
      setTouchJump: (pressed: boolean) => {
        soundEngine.unlock();
        inputRef.current.jump = pressed;
      },
      setTouchCrouch: (pressed: boolean) => {
        soundEngine.unlock();
        inputRef.current.crouch = pressed;
      },
      nudgeCamera: (dx: number, dy: number) => {
        const s = 0.0045 * sensRef.current;
        if (cameraModeRef.current === 'lrv_first') {
          camOrbitRef.current.firstYaw = THREE.MathUtils.clamp(
            camOrbitRef.current.firstYaw - dx * s,
            -1.35,
            1.35,
          );
          camOrbitRef.current.firstPitch = THREE.MathUtils.clamp(
            camOrbitRef.current.firstPitch - dy * s,
            -0.55,
            0.55,
          );
        } else {
          camOrbitRef.current.yawOffset -= dx * s;
          camOrbitRef.current.pitch = THREE.MathUtils.clamp(
            camOrbitRef.current.pitch + dy * s,
            0.05,
            1.08,
          );
        }
      },
      captureSnapshotDataUrl: () => {
        return rendererSnapshotFnRef.current ? rendererSnapshotFnRef.current() : null;
      },
      getCurrentTelemetry: buildTelemetry,
      supportsWebXR: isWebXrSupported,
      toggleVrSession: async () => {
        if (!toggleVrFnRef.current) return false;
        return toggleVrFnRef.current();
      },
    }));

    // Keyboard controls shared across WebGL & fallback mode
    useEffect(() => {
      const isTypingTarget = (target: EventTarget | null) => {
        if (!(target instanceof HTMLElement)) return false;
        const tag = target.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (isTypingTarget(ev.target)) return;
        soundEngine.unlock();

        if (ev.code === 'Escape') {
          ev.preventDefault();
          callbacksRef.current.onTogglePause();
          return;
        }
        if (ev.code === 'Tab') {
          ev.preventDefault();
          callbacksRef.current.onToggleJournal();
          return;
        }
        if (ev.code === 'KeyM') {
          ev.preventDefault();
          callbacksRef.current.onToggleMap();
          return;
        }

        if (pausedRef.current) return;

        switch (ev.code) {
          case 'KeyW':
          case 'ArrowUp':
            inputRef.current.forward = true;
            break;
          case 'KeyS':
          case 'ArrowDown':
            inputRef.current.backward = true;
            break;
          case 'KeyA':
          case 'ArrowLeft':
            inputRef.current.left = true;
            break;
          case 'KeyD':
          case 'ArrowRight':
            inputRef.current.right = true;
            break;
          case 'ShiftLeft':
          case 'ShiftRight':
            inputRef.current.sprint = true;
            break;
          case 'ControlLeft':
          case 'ControlRight':
            inputRef.current.crouch = true;
            break;
          case 'KeyQ':
            ev.preventDefault();
            if (astroRef.current.active) {
              inputRef.current.crouch = !inputRef.current.crouch;
            }
            break;
          case 'Space':
            ev.preventDefault();
            inputRef.current.brake = true;
            inputRef.current.jump = true;
            break;
          case 'KeyF':
            ev.preventDefault();
            toggleEnterExitLrvImpl();
            break;
          case 'KeyC':
            ev.preventDefault();
            cycleCameraModeImpl();
            break;
          case 'KeyR':
            ev.preventDefault();
            resetLrvImpl();
            break;
          case 'KeyE':
            ev.preventDefault();
            callbacksRef.current.onInteractRequest(buildTelemetry());
            break;
        }
      };

      const onKeyUp = (ev: KeyboardEvent) => {
        switch (ev.code) {
          case 'KeyW':
          case 'ArrowUp':
            inputRef.current.forward = false;
            break;
          case 'KeyS':
          case 'ArrowDown':
            inputRef.current.backward = false;
            break;
          case 'KeyA':
          case 'ArrowLeft':
            inputRef.current.left = false;
            break;
          case 'KeyD':
          case 'ArrowRight':
            inputRef.current.right = false;
            break;
          case 'ShiftLeft':
          case 'ShiftRight':
            inputRef.current.sprint = false;
            break;
          case 'ControlLeft':
          case 'ControlRight':
            inputRef.current.crouch = false;
            break;
          case 'Space':
            inputRef.current.brake = false;
            inputRef.current.jump = false;
            break;
        }
      };

      const onBlur = () => {
        inputRef.current.forward = false;
        inputRef.current.backward = false;
        inputRef.current.left = false;
        inputRef.current.right = false;
        inputRef.current.brake = false;
        inputRef.current.jump = false;
        inputRef.current.sprint = false;
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      };
    }, []);

    useEffect(() => {
      if (audioSettings) soundEngine.updateSettings(audioSettings);
    }, [audioSettings]);

    useEffect(() => {
      soundEngine.setPaused(paused);
      if (paused) {
        inputRef.current.forward = false;
        inputRef.current.backward = false;
        inputRef.current.left = false;
        inputRef.current.right = false;
        inputRef.current.brake = false;
        inputRef.current.jump = false;
        inputRef.current.sprint = false;
      } else {
        resumeRenderFnRef.current?.();
      }
    }, [paused]);

    useEffect(() => {
      applyQualityFnRef.current?.(graphicsQuality);
      if (pausedRef.current) {
        renderStaticFrameFnRef.current?.();
      }
    }, [graphicsQuality]);

    useEffect(() => {
      soundEngine.startEnvironment('moon');
      return () => {
        soundEngine.stopContinuousLoops();
      };
    }, []);

    // Main Three.js WebGL Moon World lifecycle
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglUnavailable(true);
        setSceneReady(true);
        return;
      }

      const width = Math.max(320, container.clientWidth);
      const height = Math.max(320, container.clientHeight);
      const initialPreset = resolveGraphicsPreset(qualityModeRef.current, isSoftwareGl);
      const qualityMonitor = new AutoQualityMonitor(initialPreset.tier, isSoftwareGl);
      let activePreset: ResolvedGraphicsPreset = initialPreset;

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, initialPreset.maxPixelRatio),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = initialPreset.shadowsEnabled;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      // Airless pitch-black lunar sky (zero atmospheric haze)
      scene.background = new THREE.Color(0x010205);

      const coopRig = createCoopPeersRig();
      scene.add(coopRig.group);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Starfield sky & Earth sphere clearly visible over Taurus-Littrow massifs
      const skyEarthRig = createLunarSkyAndEarth();
      scene.add(skyEarthRig.skyGroup);

      // Crisp high-contrast solar directional key light + subtle grey regolith bounce
      const hemiLight = new THREE.HemisphereLight(0x94a3b8, 0x333740, 0.34);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfffaf0, 2.55);
      sunLight.position.set(58, 34, -44);
      sunLight.castShadow = initialPreset.shadowsEnabled;
      sunLight.shadow.mapSize.set(initialPreset.shadowMapSize, initialPreset.shadowMapSize);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 150;
      const dShadow = 30;
      sunLight.shadow.camera.left = -dShadow;
      sunLight.shadow.camera.right = dShadow;
      sunLight.shadow.camera.top = dShadow;
      sunLight.shadow.camera.bottom = -dShadow;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const regolithRim = new THREE.DirectionalLight(0xcbd5e1, 0.25);
      regolithRim.position.set(-36, 12, 46);
      scene.add(regolithRim);

      // Lunar terrain mesh + procedural regolith textures
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const groundTextures = createMoonGroundTextures(maxAniso);
      const terrainMesh = buildMoonTerrainMesh(groundTextures.map, groundTextures.bumpMap);
      scene.add(terrainMesh);

      // Boulders, pebbles, highland anorthosite outcrops, 6 POIs, foot stakes & Easter eggs
      const propsRig = createMoonEnvironmentProps(MOON_OBSTACLES, MOON_POIS);
      scene.add(propsRig.rockInstanced);
      scene.add(propsRig.pebbleInstanced);
      scene.add(propsRig.outcropInstanced);
      scene.add(propsRig.poiGroup);

      // Apollo LRV + Lunar EVA Astronaut models
      const lrvRig = createMoonLrvModel(
        lrvAccentHex ?? 0xf59e0b,
        astronautTrimHex ?? 0x0284c7,
      );
      scene.add(lrvRig.root);

      const astroRig = createLunarAstronautModel(
        astronautTrimHex ?? 0x0284c7,
        astronautSuitHex ?? 0xf1f5f9,
      );
      astroRig.root.visible = false;
      scene.add(astroRig.root);

      // Vacuum ballistic regolith wheel rooster-tail particles (NO ambient wind/air cloud on Moon!)
      const wheelSpray = new WheelSprayParticlePool({
        maxParticles: 72,
        colorHex: 0x9ca3af,
        size: 0.44,
        gravityMs2: 1.622,
        isVacuumBallistic: true,
      });
      scene.add(wheelSpray.points);

      const camera = new THREE.PerspectiveCamera(58, width / height, 0.12, initialPreset.drawDistanceM);
      const rInit = lrvRef.current;
      camera.position.set(
        rInit.x - Math.sin(rInit.yaw) * 6.8,
        rInit.y + 2.4,
        rInit.z - Math.cos(rInit.yaw) * 6.8,
      );
      camera.lookAt(rInit.x, rInit.y + 1.38, rInit.z);

      const applyPresetToScene = (preset: ResolvedGraphicsPreset) => {
        activePreset = preset;
        renderer.setPixelRatio(
          isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, preset.maxPixelRatio),
        );
        renderer.shadowMap.enabled = preset.shadowsEnabled;
        sunLight.castShadow = preset.shadowsEnabled;
        if (
          sunLight.shadow.mapSize.x !== preset.shadowMapSize ||
          sunLight.shadow.mapSize.y !== preset.shadowMapSize
        ) {
          sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
          sunLight.shadow.map?.dispose();
          sunLight.shadow.map = null;
        }
        if (camera.far !== preset.drawDistanceM) {
          camera.far = preset.drawDistanceM;
          camera.updateProjectionMatrix();
        }
      };

      applyQualityFnRef.current = (mode: GraphicsQualityMode) => {
        const nextPreset = resolveGraphicsPreset(mode, isSoftwareGl);
        qualityMonitor.reset(nextPreset.tier);
        applyPresetToScene(nextPreset);
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let draggingCam = false;
      let lastPtr = { x: 0, y: 0 };

      const onPointerDown = (ev: PointerEvent) => {
        if (pausedRef.current) return;
        if (ev.button !== 0 && ev.button !== 2) return;
        soundEngine.unlock();
        draggingCam = true;
        lastPtr = { x: ev.clientX, y: ev.clientY };
        renderer.domElement.style.cursor = 'grabbing';
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (!draggingCam || pausedRef.current) return;
        const dx = ev.clientX - lastPtr.x;
        const dy = ev.clientY - lastPtr.y;
        lastPtr = { x: ev.clientX, y: ev.clientY };

        const s = 0.005 * sensRef.current;
        if (cameraModeRef.current === 'lrv_first') {
          camOrbitRef.current.firstYaw = THREE.MathUtils.clamp(
            camOrbitRef.current.firstYaw - dx * s,
            -1.35,
            1.35,
          );
          camOrbitRef.current.firstPitch = THREE.MathUtils.clamp(
            camOrbitRef.current.firstPitch - dy * s,
            -0.55,
            0.55,
          );
        } else {
          camOrbitRef.current.yawOffset -= dx * s;
          camOrbitRef.current.pitch = THREE.MathUtils.clamp(
            camOrbitRef.current.pitch + dy * s,
            0.05,
            1.08,
          );
        }
      };

      const onPointerUp = () => {
        draggingCam = false;
        renderer.domElement.style.cursor = 'grab';
      };

      const onWheel = (ev: WheelEvent) => {
        if (pausedRef.current || cameraModeRef.current === 'lrv_first') return;
        ev.preventDefault();
        const factor = ev.deltaY > 0 ? 1.08 : 0.92;
        const minD = cameraModeRef.current === 'astronaut_third' ? 3.0 : 4.0;
        const maxD = cameraModeRef.current === 'astronaut_third' ? 9.5 : 14.5;
        camOrbitRef.current.distance = THREE.MathUtils.clamp(
          camOrbitRef.current.distance * factor,
          minD,
          maxD,
        );
      };

      renderer.domElement.style.cursor = 'grab';
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

      const onResize = () => {
        if (!container || disposed) return;
        const w = Math.max(320, container.clientWidth);
        const h = Math.max(320, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (pausedRef.current) renderer.render(scene, camera);
      };
      window.addEventListener('resize', onResize);

      rendererSnapshotFnRef.current = () => {
        try {
          renderer.render(scene, camera);
          return renderer.domElement.toDataURL('image/jpeg', 0.72);
        } catch {
          return null;
        }
      };

      let disposed = false;
      let frameId = 0;
      let loopStopped = false;
      let lastTime = performance.now();
      let lastTelemetryPush = 0;
      let elapsedAnim = 0;
      let prevAirborne = false;
      let prevJumpCount = 0;
      let prevStepPhase = 0;
      let prevColliding = false;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const pollStart = performance.now();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          const timedOut = performance.now() - pollStart > 220;
          if (state === gl.UNSIGNALED && !timedOut) {
            gl.flush();
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      }

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const frameDt = Math.min(0.22, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;

        if (!pausedRef.current) {
          elapsedAnim += frameDt;
          if (qualityModeRef.current === 'auto') {
            const nextTier = qualityMonitor.sampleFrame(frameDt);
            if (nextTier) {
              applyPresetToScene(resolveGraphicsPreset('auto', isSoftwareGl, nextTier));
            }
          }

          const subSteps = Math.max(1, Math.ceil(frameDt / 0.033));
          const subDt = frameDt / subSteps;

          for (let s = 0; s < subSteps; s++) {
            if (!astroRef.current.active) {
              lrvRef.current = stepLrvPhysics(
                lrvRef.current,
                inputRef.current,
                subDt,
                MOON_OBSTACLES,
              );
            } else {
              const totalCamYaw = astroRef.current.yaw + Math.PI + camOrbitRef.current.yawOffset;
              astroRef.current = stepLunarAstronautPhysics(
                astroRef.current,
                inputRef.current,
                totalCamYaw,
                subDt,
                lrvRef.current,
                MOON_OBSTACLES,
              );
            }
          }
        }
        const dt = frameDt;

        // Sync LRV 3D transform + driver seat toggle + 4-wheel suspension & steering
        const r = lrvRef.current;
        const a = astroRef.current;
        lrvRig.root.position.set(r.x, r.y, r.z);
        _lrvEuler.set(-r.pitch, r.yaw, -r.roll, 'YXZ');
        _lrvQuat.setFromEuler(_lrvEuler);
        lrvRig.root.quaternion.copy(_lrvQuat);
        lrvRig.chassisPivot.position.y = 0.45 + r.suspensionBounce;
        lrvRig.brakeLightMat.emissiveIntensity = r.braking ? 1.85 : 0.3;
        lrvRig.driverFigure.visible = !a.active && cameraModeRef.current !== 'lrv_first';
        lrvRig.tvMastHead.rotation.y = THREE.MathUtils.damp(
          lrvRig.tvMastHead.rotation.y,
          cameraModeRef.current === 'lrv_first' ? camOrbitRef.current.firstYaw : r.steerAngle * 0.6,
          9,
          dt,
        );

        // wheelKnuckles: [FL(0), RL(1), FR(2), RR(3)] <-> wheelOffsets: [FL(0), FR(1), RL(2), RR(3)]
        lrvRig.wheelKnuckles[0].position.y = 0.41 + r.wheelOffsets[0];
        lrvRig.wheelKnuckles[1].position.y = 0.41 + r.wheelOffsets[2];
        lrvRig.wheelKnuckles[2].position.y = 0.41 + r.wheelOffsets[1];
        lrvRig.wheelKnuckles[3].position.y = 0.41 + r.wheelOffsets[3];

        lrvRig.wheels.forEach((wg) => {
          wg.rotation.x = r.wheelSpin;
        });
        lrvRig.steerKnuckles[0].rotation.y = r.steerAngle;
        lrvRig.steerKnuckles[1].rotation.y = -r.steerAngle * 0.7;
        lrvRig.steerKnuckles[2].rotation.y = r.steerAngle;
        lrvRig.steerKnuckles[3].rotation.y = -r.steerAngle * 0.7;

        // Sync Lunar Astronaut EVA transform + jump / crouch / sprint lunar lope pose
        astroRig.root.visible = a.active;
        if (a.active) {
          astroRig.root.position.set(a.x, a.y, a.z);
          astroRig.root.rotation.set(0, a.yaw, 0);

          if (a.airborne) {
            astroRig.leftLeg.rotation.x = -0.28;
            astroRig.rightLeg.rotation.x = 0.22;
            astroRig.leftArm.rotation.x = -0.65;
            astroRig.rightArm.rotation.x = -0.45;
            astroRig.bodyPivot.rotation.x = 0.05;
            astroRig.bodyPivot.position.y = 0;
          } else if (a.crouching) {
            const strideAmp = Math.min(1, a.moveSpeed / 2.5) * 0.34;
            const sWave = Math.sin(a.walkCycle);
            astroRig.leftLeg.rotation.x = sWave * strideAmp - 0.36;
            astroRig.rightLeg.rotation.x = -sWave * strideAmp + 0.36;
            astroRig.leftArm.rotation.x = -sWave * strideAmp * 0.45 + 0.14;
            astroRig.rightArm.rotation.x = -0.45;
            astroRig.bodyPivot.rotation.x = 0.22;
            astroRig.bodyPivot.position.y =
              -0.32 + Math.abs(Math.cos(a.walkCycle)) * strideAmp * 0.04;
          } else {
            const strideAmp = Math.min(1, a.moveSpeed / (a.sprinting ? 6.0 : 4.2)) * (a.sprinting ? 0.68 : 0.54);
            const sWave = Math.sin(a.walkCycle);
            astroRig.leftLeg.rotation.x = sWave * strideAmp;
            astroRig.rightLeg.rotation.x = -sWave * strideAmp;
            astroRig.leftArm.rotation.x = -sWave * strideAmp * 0.85;
            astroRig.rightArm.rotation.x = sWave * strideAmp * 0.7;
            astroRig.bodyPivot.rotation.x = a.sprinting ? 0.12 : 0;
            astroRig.bodyPivot.position.y =
              Math.abs(Math.cos(a.walkCycle)) * strideAmp * 0.1 - a.landingSquash;
          }

          if (a.jumpCount > prevJumpCount) {
            soundEngine.playJump();
          }
          if (prevAirborne && !a.airborne) {
            soundEngine.playLand(0.65);
          }
          const curPhase = Math.floor(a.walkCycle / Math.PI);
          if (!a.airborne && a.moveSpeed > 0.8 && curPhase !== prevStepPhase) {
            prevStepPhase = curPhase;
            soundEngine.playFootstep('lunar_regolith', a.sprinting);
          }
          prevAirborne = a.airborne;
          prevJumpCount = a.jumpCount;
        } else {
          prevAirborne = false;
        }

        const isColliding = a.active ? a.colliding : r.colliding;
        if (isColliding && !prevColliding) {
          soundEngine.playCollisionBump();
        }
        prevColliding = isColliding;

        if (!pausedRef.current) {
          soundEngine.updateMotion(!a.active, r.speed, r.throttleFactor, 'lunar_regolith', elapsedAnim);
          if (!a.active) {
            wheelSpray.emitVehicleTrail(
              r.x,
              r.y,
              r.z,
              r.yaw,
              r.speed,
              dt,
              activePreset.particleMultiplier,
            );
          }
          wheelSpray.update(dt);
        }

        // POI survey beacon spin & status tinting
        propsRig.poiBeacons.forEach((beacon, poiId) => {
          beacon.rotation.y = elapsedAnim * 1.4;
          const mat = beacon.material as THREE.MeshStandardMaterial;
          if (collectedRef.current.includes(poiId)) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
          } else if (discoveredRef.current.includes(poiId)) {
            mat.color.setHex(0xf59e0b);
            mat.emissive.setHex(0xd97706);
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
          }
        });

        if (!pausedRef.current) {
          propsRig.update(elapsedAnim);
          coopRig.sync(coopPeersRef.current, elapsedAnim);
        }

        skyEarthRig.earthMesh.rotation.y = elapsedAnim * 0.015;

        const activeX = a.active ? a.x : r.x;
        const activeY = a.active ? a.y : r.y;
        const activeZ = a.active ? a.z : r.z;

        if (!pausedRef.current && !a.active) {
          /* Ballistic regolith particles stay updated in paused/unpaused block above */
        }

        if (cameraModeRef.current === 'lrv_first' && !a.active) {
          const localX = -0.36;
          const localZ = 0.08;
          const driverWorldX = localX * Math.cos(r.yaw) + localZ * Math.sin(r.yaw);
          const driverWorldZ = -localX * Math.sin(r.yaw) + localZ * Math.cos(r.yaw);
          _camGoalPos.set(
            r.x + driverWorldX,
            r.y + 1.44 + r.suspensionBounce,
            r.z + driverWorldZ,
          );
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-18 * dt));

          const lookYaw = r.yaw + camOrbitRef.current.firstYaw;
          const lookDist = 14;
          _camLookAt.set(
            camera.position.x + Math.sin(lookYaw) * lookDist,
            camera.position.y + Math.sin(camOrbitRef.current.firstPitch - r.pitch * 0.45) * lookDist,
            camera.position.z + Math.cos(lookYaw) * lookDist,
          );
          camera.lookAt(_camLookAt);
        } else {
          const baseYaw = a.active ? a.yaw : r.yaw;
          const orbitYaw = baseYaw + Math.PI + camOrbitRef.current.yawOffset;
          const dist = a.active
            ? Math.min(8.5, Math.max(3.6, camOrbitRef.current.distance * 0.68))
            : camOrbitRef.current.distance;
          const pitch = camOrbitRef.current.pitch;
          const horizDist = Math.cos(pitch) * dist;
          const targetCamX = activeX + Math.sin(orbitYaw) * horizDist;
          const targetCamZ = activeZ + Math.cos(orbitYaw) * horizDist;
          const groundUnderCam = getMoonTerrainHeight(targetCamX, targetCamZ);
          const eyeHeight = a.active ? (a.crouching ? 1.05 : 1.52) : 1.2;
          const desiredCamY = activeY + eyeHeight + Math.sin(pitch) * dist;
          const safeCamY = Math.max(groundUnderCam + 0.85, desiredCamY);

          _camGoalPos.set(targetCamX, safeCamY, targetCamZ);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 9, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 9, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 9, dt);

          _camLookAt.set(activeX, activeY + (a.active ? (a.crouching ? 0.95 : 1.42) : 1.38), activeZ);
          camera.lookAt(_camLookAt);
        }

        skyEarthRig.skyGroup.position.set(activeX, 0, activeZ);
        sunLight.position.set(activeX + 58, activeY + 34, activeZ - 44);
        sunLight.target.position.set(activeX, activeY, activeZ);
        sunLight.target.updateMatrixWorld();

        renderer.render(scene, camera);

        if (now - lastTelemetryPush > 70) {
          lastTelemetryPush = now;
          const snap = buildTelemetry();
          if (snap.nearestPoi && snap.nearestPoiDistM <= snap.nearestPoi.discoverRadiusM) {
            if (!discoveredRef.current.includes(snap.nearestPoi.id)) {
              soundEngine.playDiscoveryChime();
              callbacksRef.current.onPoiDiscovered(snap.nearestPoi.id);
            }
          }
          callbacksRef.current.onTelemetry(snap);
        }

        if (pausedRef.current) {
          loopStopped = true;
          return;
        }
        if (renderer.xr.isPresenting) return;
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      toggleVrFnRef.current = () =>
        toggleRendererWebXr(renderer, xrSessionRef, (active) => {
          if (disposed) return;
          if (active) {
            renderer.setAnimationLoop(tick);
          } else {
            renderer.setAnimationLoop(null);
            lastTime = performance.now();
            tick();
          }
        });

      renderStaticFrameFnRef.current = () => {
        if (!disposed) renderer.render(scene, camera);
      };
      resumeRenderFnRef.current = () => {
        if (disposed || !loopStopped || pausedRef.current) return;
        loopStopped = false;
        lastTime = performance.now();
        tick();
      };

      setSceneReady(true);
      callbacksRef.current.onTelemetry(buildTelemetry());
      tick();

      return () => {
        disposed = true;
        toggleVrFnRef.current = null;
        if (xrSessionRef.current) {
          void xrSessionRef.current.end().catch(() => {});
          xrSessionRef.current = null;
        }
        renderer.setAnimationLoop(null);
        applyQualityFnRef.current = null;
        resumeRenderFnRef.current = null;
        renderStaticFrameFnRef.current = null;
        rendererSnapshotFnRef.current = null;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('wheel', onWheel);

        skyEarthRig.dispose();
        wheelSpray.dispose();
        coopRig.dispose();
        propsRig.dispose();
        lrvRig.dispose();
        astroRig.dispose();
        disposeSceneResources(scene, renderer, [
          envTex,
          groundTextures.map,
          groundTextures.bumpMap,
        ]);
      };
    }, []);

    // Fallback interactive 2D simulation loop if WebGL is disabled
    useEffect(() => {
      if (!webglUnavailable) return;
      let timer = 0;
      let last = performance.now();
      const stepFallback = () => {
        const now = performance.now();
        const frameDt = Math.min(0.22, Math.max(0.004, (now - last) / 1000));
        last = now;
        if (!pausedRef.current) {
          const subSteps = Math.max(1, Math.ceil(frameDt / 0.033));
          const subDt = frameDt / subSteps;
          for (let s = 0; s < subSteps; s++) {
            if (!astroRef.current.active) {
              lrvRef.current = stepLrvPhysics(
                lrvRef.current,
                inputRef.current,
                subDt,
                MOON_OBSTACLES,
              );
            } else {
              astroRef.current = stepLunarAstronautPhysics(
                astroRef.current,
                inputRef.current,
                astroRef.current.yaw + Math.PI,
                subDt,
                lrvRef.current,
                MOON_OBSTACLES,
              );
            }
          }
        }
        const snap = buildTelemetry();
        if (snap.nearestPoi && snap.nearestPoiDistM <= snap.nearestPoi.discoverRadiusM) {
          if (!discoveredRef.current.includes(snap.nearestPoi.id)) {
            callbacksRef.current.onPoiDiscovered(snap.nearestPoi.id);
          }
        }
        setFallbackView(snap);
        callbacksRef.current.onTelemetry(snap);
        if (pausedRef.current) return;
        timer = window.setTimeout(stepFallback, 60);
      };
      stepFallback();
      return () => clearTimeout(timer);
    }, [webglUnavailable, paused]);

    const toRadarPct = (coord: number) =>
      ((coord + MOON_WORLD_PLAYABLE_RADIUS) / (MOON_WORLD_PLAYABLE_RADIUS * 2)) * 100;

    return (
      <div
        className="relative h-full w-full overflow-hidden bg-[#010205]"
        data-testid="moon-world-viewport"
        data-scene-ready={sceneReady ? 'true' : 'false'}
        data-webgl-fallback={webglUnavailable ? 'true' : 'false'}
      >
        <p className="sr-only">
          {`Escena 3D lunar interactiva en el Valle Taurus-Littrow (${MOON_GRAVITY_MS2} m/s²). Usa WASD o flechas para conducir el LRV Apollo 17 o saltar en baja gravedad, F para bajar a pie y E para recoger muestras.`}
        </p>
        {!webglUnavailable ? (
          <div ref={mountRef} className="h-full w-full touch-none" />
        ) : (
          /* Graceful 2D Topographical Fallback if WebGL unavailable */
          <div className="relative h-full w-full bg-[#05070C] flex flex-col items-center justify-center p-6">
            <div className="mb-3 rounded border border-sky-500/40 bg-[#0B101A] px-3 py-1.5 text-xs text-sky-300">
              WebGL no disponible · Modo cartográfico lunar 2D activo (g = {MOON_GRAVITY_MS2} m/s²)
            </div>
            <div
              className="relative w-full max-w-[540px] aspect-square rounded-full border-2 border-slate-600/70 bg-gradient-to-b from-[#3f434c] to-[#1f2329] overflow-hidden"
              data-testid="moon-2d-fallback"
            >
              {MOON_CRATERS.map((c) => {
                const sizePct = (c.radius / MOON_WORLD_PLAYABLE_RADIUS) * 100;
                return (
                  <div
                    key={c.id}
                    style={{
                      left: `${toRadarPct(c.x)}%`,
                      top: `${toRadarPct(c.z)}%`,
                      width: `${sizePct}%`,
                      height: `${sizePct}%`,
                    }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-slate-400/40 bg-black/25"
                  />
                );
              })}
              {MOON_POIS.map((poi) => (
                <div
                  key={poi.id}
                  style={{ left: `${toRadarPct(poi.x)}%`, top: `${toRadarPct(poi.z)}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                >
                  <MapPin className="h-4 w-4 text-sky-400" />
                  <span className="mt-0.5 rounded bg-black/80 px-1 text-[9px] text-slate-200 whitespace-nowrap">
                    {poi.name}
                  </span>
                </div>
              ))}
              {fallbackView && (
                <>
                  <div
                    style={{
                      left: `${toRadarPct(fallbackView.lrvX)}%`,
                      top: `${toRadarPct(fallbackView.lrvZ)}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-sm border border-white bg-amber-500"
                    title="LRV"
                  />
                  {fallbackView.actorMode === 'astronaut' && (
                    <div
                      style={{
                        left: `${toRadarPct(fallbackView.astronautX)}%`,
                        top: `${toRadarPct(fallbackView.astronautZ)}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full border border-white bg-sky-400"
                      title="Astronauta EVA"
                    />
                  )}
                </>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[11px] font-mono text-slate-300">
                <Compass className="h-3.5 w-3.5" />
                <span>Gravedad lunar simulada: {MOON_GRAVITY_MS2} m/s² (0.165 g)</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
