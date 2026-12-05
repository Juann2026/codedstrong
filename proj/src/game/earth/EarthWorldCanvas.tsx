import { Compass, MapPin } from 'lucide-react';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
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
import {
  AmbientBiomeParticleField,
  WheelSprayParticlePool,
} from '../shared/fxParticles';
import {
  AutoQualityMonitor,
  resolveGraphicsPreset,
  type ResolvedGraphicsPreset,
} from '../shared/graphicsConfig';
import { soundEngine, type SoundEnvironmentId } from '../shared/soundEngine';
import type { TerrestrialSiteConfig } from './earthConfig';
import {
  createEarthExplorerModel,
  createEarthResearchTruckModel,
  createTerrestrialEnvironmentProps,
} from './earthModels';
import {
  EARTH_VEHICLE_BOARD_MAX_DIST,
  canExitEarthVehicle,
  createInitialEarthExplorerState,
  createInitialEarthVehicleState,
  findNearestEarthPoi,
  resetEarthVehicleToSafeGround,
  stepEarthExplorerPhysics,
  stepEarthVehiclePhysics,
  type EarthExplorerPhysicsState,
  type EarthInputState,
  type EarthTelemetrySnapshot,
  type EarthVehiclePhysicsState,
} from './earthPhysics';
import {
  buildTerrestrialObstacles,
  buildTerrestrialTerrainMesh,
  createTerrestrialGroundTextures,
} from './earthTerrain';

export type EarthCameraMode = 'vehicle_third' | 'vehicle_first' | 'explorer_third';

export interface EarthWorldHandle {
  toggleEnterExitVehicle: () => {
    ok: boolean;
    reason?: string;
    nextActor: 'vehicle' | 'explorer';
  };
  cycleCameraMode: () => EarthCameraMode;
  resetVehicle: () => void;
  setTouchJoystick: (joyX: number, joyY: number) => void;
  setTouchBrake: (pressed: boolean) => void;
  setTouchSprint: (pressed: boolean) => void;
  setTouchJump: (pressed: boolean) => void;
  setTouchCrouch: (pressed: boolean) => void;
  nudgeCamera: (deltaYawPx: number, deltaPitchPx: number) => void;
  captureSnapshotDataUrl: () => string | null;
  getCurrentTelemetry: () => EarthTelemetrySnapshot;
  supportsWebXR: () => boolean;
  toggleVrSession: () => Promise<boolean>;
}

interface EarthWorldCanvasProps {
  siteConfig: TerrestrialSiteConfig;
  paused: boolean;
  cameraSensitivity: number;
  graphicsQuality?: GraphicsQualityMode;
  audioSettings?: AudioControlSettings;
  collectedSampleIds: string[];
  discoveredPoiIds: string[];
  coopPeers?: CoopPeerState[];
  vehicleAccentHex?: number;
  vehicleBodyHex?: number;
  explorerJacketHex?: number;
  explorerVestHex?: number;
  onTelemetry: (snapshot: EarthTelemetrySnapshot) => void;
  onCameraModeChange: (mode: EarthCameraMode) => void;
  onPoiDiscovered: (poiId: string) => void;
  onInteractRequest: (snapshot: EarthTelemetrySnapshot) => void;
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

const _camGoalPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _vehQuat = new THREE.Quaternion();
const _vehEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export const EarthWorldCanvas = forwardRef<EarthWorldHandle, EarthWorldCanvasProps>(
  function EarthWorldCanvas(
    {
      siteConfig,
      paused,
      cameraSensitivity,
      graphicsQuality = 'auto',
      audioSettings,
      collectedSampleIds,
      discoveredPoiIds,
      coopPeers = [],
      vehicleAccentHex,
      vehicleBodyHex,
      explorerJacketHex,
      explorerVestHex,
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
    const [fallbackView, setFallbackView] = useState<EarthTelemetrySnapshot | null>(null);

    const obstacles = useMemo(() => buildTerrestrialObstacles(siteConfig), [siteConfig]);

    const vehicleRef = useRef<EarthVehiclePhysicsState>(createInitialEarthVehicleState(siteConfig));
    const explorerRef = useRef<EarthExplorerPhysicsState>(
      createInitialEarthExplorerState(vehicleRef.current),
    );
    const cameraModeRef = useRef<EarthCameraMode>('vehicle_third');
    const camOrbitRef = useRef({
      yawOffset: 0,
      pitch: 0.3,
      distance: 8.4,
      firstYaw: 0,
      firstPitch: 0.02,
      explorerBaseYaw: Math.PI,
    });
    const inputRef = useRef<EarthInputState>({
      forward: false,
      backward: false,
      left: false,
      right: false,
      brake: false,
      sprint: false,
      jump: false,
      crouch: false,
      joyX: 0,
      joyY: 0,
    });

    const configRef = useRef(siteConfig);
    configRef.current = siteConfig;
    const obstaclesRef = useRef(obstacles);
    obstaclesRef.current = obstacles;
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

    const buildTelemetry = (): EarthTelemetrySnapshot => {
      const cfg = configRef.current;
      const v = vehicleRef.current;
      const e = explorerRef.current;
      const actorMode: 'vehicle' | 'explorer' = e.active ? 'explorer' : 'vehicle';
      const activeX = e.active ? e.x : v.x;
      const activeZ = e.active ? e.z : v.z;
      const activeY = e.active ? e.y : v.y;
      const activeYaw = e.active ? e.yaw : v.yaw;
      const speedMs = e.active ? e.moveSpeed : v.speed;
      const distToVehicle = Math.hypot(e.x - v.x, e.z - v.z);
      const nearest = findNearestEarthPoi(activeX, activeZ, cfg.pois);
      const headingDeg = ((THREE.MathUtils.radToDeg(activeYaw) % 360) + 360) % 360;

      return {
        siteId: cfg.id,
        actorMode,
        speedMs,
        speedKmh: Math.abs(speedMs) * 3.6,
        energyPct: v.energyPct,
        slopeDeg: v.slopeDeg,
        elevationM: activeY,
        heightAboveGroundM: e.active ? Math.max(0, e.y - e.groundY) : 0,
        isAirborne: e.active && e.airborne,
        isSprinting: e.active && e.sprinting,
        isCrouching: e.active && e.crouching,
        surfaceKind: v.surfaceKind,
        x: activeX,
        z: activeZ,
        headingDeg,
        vehicleX: v.x,
        vehicleZ: v.z,
        vehicleYaw: v.yaw,
        explorerX: e.x,
        explorerZ: e.z,
        canDismount: !e.active && canExitEarthVehicle(v.speed, cfg),
        canBoardVehicle: e.active && distToVehicle <= EARTH_VEHICLE_BOARD_MAX_DIST && !e.airborne,
        distanceToVehicleM: distToVehicle,
        nearestPoi: nearest.poi,
        nearestPoiDistM: nearest.distanceM,
        canInteractPoi: nearest.poi !== null && nearest.distanceM <= nearest.poi.interactRadiusM,
        isColliding: e.active ? e.colliding : v.colliding,
      };
    };

    const toggleEnterExitVehicleImpl = (): {
      ok: boolean;
      reason?: string;
      nextActor: 'vehicle' | 'explorer';
    } => {
      const cfg = configRef.current;
      const v = vehicleRef.current;
      const e = explorerRef.current;

      if (!e.active) {
        if (!canExitEarthVehicle(v.speed, cfg)) {
          callbacksRef.current.onNotify('Detén el vehículo por completo antes de bajar (Espacio)');
          return { ok: false, reason: 'vehicle_moving', nextActor: 'vehicle' };
        }
        const sideX = v.x - Math.cos(v.yaw) * 2.75;
        const sideZ = v.z + Math.sin(v.yaw) * 2.75;
        const sideY = cfg.heightFn(sideX, sideZ);
        inputRef.current.crouch = false;
        explorerRef.current = {
          active: true,
          x: sideX,
          y: sideY,
          groundY: sideY,
          z: sideZ,
          yaw: v.yaw,
          velY: 0,
          airborne: false,
          airTimeSec: 0,
          jumpCount: e.jumpCount,
          crouching: false,
          sprinting: false,
          moveSpeed: 0,
          walkCycle: 0,
          landingSquash: 0,
          colliding: false,
        };
        soundEngine.playDoorToggle();
        cameraModeRef.current = 'explorer_third';
        camOrbitRef.current.explorerBaseYaw = v.yaw + Math.PI;
        camOrbitRef.current.yawOffset = 0;
        camOrbitRef.current.pitch = 0.26;
        callbacksRef.current.onCameraModeChange('explorer_third');
        callbacksRef.current.onNotify(
          'Exploración a pie · [Shift] Correr · [Espacio] Saltar · [Q/Ctrl] Agacharse',
        );
        callbacksRef.current.onTelemetry(buildTelemetry());
        return { ok: true, nextActor: 'explorer' };
      }

      if (e.airborne) {
        callbacksRef.current.onNotify('Aterriza antes de subir nuevamente al vehículo');
        return { ok: false, reason: 'airborne', nextActor: 'explorer' };
      }

      const dist = Math.hypot(e.x - v.x, e.z - v.z);
      if (dist > EARTH_VEHICLE_BOARD_MAX_DIST) {
        callbacksRef.current.onNotify(
          `Acércate al vehículo todoterreno para subir (${dist.toFixed(1)} m / máx ${EARTH_VEHICLE_BOARD_MAX_DIST} m)`,
        );
        return { ok: false, reason: 'too_far', nextActor: 'explorer' };
      }

      inputRef.current.crouch = false;
      explorerRef.current = { ...e, active: false, moveSpeed: 0, crouching: false, sprinting: false };
      soundEngine.playDoorToggle();
      cameraModeRef.current = 'vehicle_third';
      camOrbitRef.current.yawOffset = 0;
      camOrbitRef.current.pitch = 0.3;
      callbacksRef.current.onCameraModeChange('vehicle_third');
      callbacksRef.current.onNotify('Has subido nuevamente al vehículo de investigación');
      callbacksRef.current.onTelemetry(buildTelemetry());
      return { ok: true, nextActor: 'vehicle' };
    };

    const cycleCameraModeImpl = (): EarthCameraMode => {
      if (explorerRef.current.active) {
        camOrbitRef.current.explorerBaseYaw = explorerRef.current.yaw + Math.PI;
        camOrbitRef.current.yawOffset = 0;
        camOrbitRef.current.pitch = 0.26;
        cameraModeRef.current = 'explorer_third';
        callbacksRef.current.onCameraModeChange('explorer_third');
        callbacksRef.current.onNotify('Cámara del explorador en 3ª persona centrada');
        return 'explorer_third';
      }
      const next: EarthCameraMode =
        cameraModeRef.current === 'vehicle_third' ? 'vehicle_first' : 'vehicle_third';
      cameraModeRef.current = next;
      camOrbitRef.current.firstYaw = 0;
      camOrbitRef.current.firstPitch = 0.02;
      callbacksRef.current.onCameraModeChange(next);
      callbacksRef.current.onNotify(
        next === 'vehicle_first'
          ? 'Cámara de cabina / 1ª persona del vehículo'
          : 'Cámara de seguimiento 3ª persona',
      );
      return next;
    };

    const resetVehicleImpl = () => {
      vehicleRef.current = resetEarthVehicleToSafeGround(
        vehicleRef.current,
        configRef.current,
        obstaclesRef.current,
      );
      callbacksRef.current.onNotify('Posición del vehículo restablecida en terreno seguro');
      callbacksRef.current.onTelemetry(buildTelemetry());
    };

    useImperativeHandle(ref, () => ({
      toggleEnterExitVehicle: toggleEnterExitVehicleImpl,
      cycleCameraMode: cycleCameraModeImpl,
      resetVehicle: resetVehicleImpl,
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
        if (cameraModeRef.current === 'vehicle_first') {
          camOrbitRef.current.firstYaw = THREE.MathUtils.clamp(
            camOrbitRef.current.firstYaw - dx * s,
            -1.35,
            1.35,
          );
          camOrbitRef.current.firstPitch = THREE.MathUtils.clamp(
            camOrbitRef.current.firstPitch - dy * s,
            -0.55,
            0.45,
          );
        } else {
          camOrbitRef.current.yawOffset -= dx * s;
          camOrbitRef.current.pitch = THREE.MathUtils.clamp(
            camOrbitRef.current.pitch + dy * s,
            0.08,
            1.05,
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

    // Keyboard bindings shared with Mars controls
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
            if (explorerRef.current.active) {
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
            toggleEnterExitVehicleImpl();
            break;
          case 'KeyC':
            ev.preventDefault();
            cycleCameraModeImpl();
            break;
          case 'KeyR':
            ev.preventDefault();
            resetVehicleImpl();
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
        inputRef.current.sprint = false;
        inputRef.current.jump = false;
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

    // Sync Audio settings & Pause state
    useEffect(() => {
      if (audioSettings) {
        soundEngine.updateSettings(audioSettings);
      }
    }, [audioSettings]);

    useEffect(() => {
      soundEngine.setPaused(paused);
      if (paused) {
        inputRef.current.forward = false;
        inputRef.current.backward = false;
        inputRef.current.left = false;
        inputRef.current.right = false;
        inputRef.current.brake = false;
        inputRef.current.sprint = false;
        inputRef.current.jump = false;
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
      soundEngine.startEnvironment(siteConfig.id as SoundEnvironmentId);
      return () => {
        soundEngine.stopContinuousLoops();
      };
    }, [siteConfig.id]);

    // Main Three.js WebGL Terrestrial Scene lifecycle
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const cfg = siteConfig;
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
      renderer.toneMappingExposure = 1.05;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, initialPreset.maxPixelRatio),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = initialPreset.shadowsEnabled;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(cfg.palette.skyHorizonHex);
      scene.fog = new THREE.FogExp2(cfg.palette.fogHex, cfg.palette.fogDensity);

      const coopRig = createCoopPeersRig();
      scene.add(coopRig.group);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Clear desert/polar/volcanic terrestrial sky shader
      const skyGeo = new THREE.SphereGeometry(430, 32, 20);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uHorizon: { value: new THREE.Color(cfg.palette.skyHorizonHex) },
          uMid: { value: new THREE.Color(cfg.palette.skyMidHex) },
          uZenith: { value: new THREE.Color(cfg.palette.skyZenithHex) },
          uSunDir: { value: new THREE.Vector3(0.58, 0.56, -0.59).normalize() },
        },
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vWorldDir;
          uniform vec3 uHorizon;
          uniform vec3 uMid;
          uniform vec3 uZenith;
          uniform vec3 uSunDir;
          void main() {
            float h = clamp(vWorldDir.y, 0.0, 1.0);
            vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
            sky = mix(sky, uZenith, smoothstep(0.2, 0.82, h));
            float sunDot = max(0.0, dot(normalize(vWorldDir), uSunDir));
            sky += vec3(1.0, 0.92, 0.74) * pow(sunDot, 36.0) * 0.38;
            sky += vec3(1.0, 0.98, 0.9) * pow(sunDot, 360.0) * 0.95;
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      });
      const skyDome = new THREE.Mesh(skyGeo, skyMat);
      scene.add(skyDome);

      // Lighting rig
      const hemiLight = new THREE.HemisphereLight(
        cfg.palette.hemiSkyHex,
        cfg.palette.hemiGroundHex,
        0.84,
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(cfg.palette.sunHex, cfg.palette.sunIntensity);
      sunLight.position.set(58, 56, -59);
      sunLight.castShadow = initialPreset.shadowsEnabled;
      sunLight.shadow.mapSize.set(initialPreset.shadowMapSize, initialPreset.shadowMapSize);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 160;
      const dShadow = 34;
      sunLight.shadow.camera.left = -dShadow;
      sunLight.shadow.camera.right = dShadow;
      sunLight.shadow.camera.top = dShadow;
      sunLight.shadow.camera.bottom = -dShadow;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(0x9bc4e8, 0.46);
      rimLight.position.set(-46, 26, 52);
      scene.add(rimLight);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const groundTextures = createTerrestrialGroundTextures(cfg, maxAniso);
      const terrainMesh = buildTerrestrialTerrainMesh(
        cfg,
        groundTextures.map,
        groundTextures.bumpMap,
      );
      scene.add(terrainMesh);

      const propsRig = createTerrestrialEnvironmentProps(cfg, obstacles);
      scene.add(propsRig.rockInstanced);
      scene.add(propsRig.pebbleInstanced);
      scene.add(propsRig.biomeGroup);
      scene.add(propsRig.poiGroup);

      const vehicleRig = createEarthResearchTruckModel(
        vehicleAccentHex ?? cfg.vehicle.accentHex,
        vehicleBodyHex ?? 0xebe8df,
      );
      scene.add(vehicleRig.root);

      const explorerRig = createEarthExplorerModel(
        explorerJacketHex ?? 0xc2a878,
        explorerVestHex ?? 0xd97706,
        cfg.biome === 'polar_glacier',
      );
      explorerRig.root.visible = false;
      scene.add(explorerRig.root);

      // Dynamic biome ambient weather particles + pooled wheel/boot spray particles
      const baseGroundHex = new THREE.Color(cfg.palette.baseSandHex).getHex();
      const accentGroundHex = new THREE.Color(cfg.palette.duneHex).getHex();
      const ambientField = new AmbientBiomeParticleField(
        cfg.biome === 'polar_glacier'
          ? {
              mode: 'polar_snow',
              colorHex: 0xf1f5f9,
              count: 190,
              radiusM: 65,
              maxHeightM: 18,
              size: 0.24,
              windX: 2.2,
              windZ: 1.4,
              fallSpeed: 1.4,
            }
          : cfg.biome === 'volcanic_lava' || cfg.biome === 'volcanic_crater'
            ? {
                mode: 'volcanic_ash',
                colorHex: 0xa89f99,
                count: 150,
                radiusM: 70,
                maxHeightM: 14,
                size: 0.19,
                windX: 1.1,
                windZ: -0.9,
                fallSpeed: 0.35,
              }
            : {
                mode: 'desert_dust',
                colorHex: accentGroundHex,
                count: 140,
                radiusM: 75,
                maxHeightM: 12,
                size: 0.16,
                windX: 1.6,
                windZ: 0.7,
                fallSpeed: 0.12,
              },
      );
      ambientField.setDensityScale(initialPreset.particleMultiplier);
      if (ambientField.points) scene.add(ambientField.points);

      const wheelSpray = new WheelSprayParticlePool({
        maxParticles: 96,
        colorHex: baseGroundHex,
        size: 0.68,
        gravityMs2: 9.81,
      });
      scene.add(wheelSpray.points);

      const camera = new THREE.PerspectiveCamera(58, width / height, 0.12, initialPreset.drawDistanceM);
      const vInit = vehicleRef.current;
      camera.position.set(
        vInit.x - Math.sin(vInit.yaw) * 8.4,
        vInit.y + 3.4,
        vInit.z - Math.cos(vInit.yaw) * 8.4,
      );
      camera.lookAt(vInit.x, vInit.y + 1.2, vInit.z);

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
        ambientField.setDensityScale(preset.particleMultiplier);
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
        soundEngine.unlock();
        if (ev.button !== 0 && ev.button !== 2) return;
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
        if (cameraModeRef.current === 'vehicle_first') {
          camOrbitRef.current.firstYaw = THREE.MathUtils.clamp(
            camOrbitRef.current.firstYaw - dx * s,
            -1.35,
            1.35,
          );
          camOrbitRef.current.firstPitch = THREE.MathUtils.clamp(
            camOrbitRef.current.firstPitch - dy * s,
            -0.55,
            0.45,
          );
        } else {
          camOrbitRef.current.yawOffset -= dx * s;
          camOrbitRef.current.pitch = THREE.MathUtils.clamp(
            camOrbitRef.current.pitch + dy * s,
            0.08,
            1.05,
          );
        }
      };

      const onPointerUp = () => {
        draggingCam = false;
        renderer.domElement.style.cursor = 'grab';
      };

      const onWheel = (ev: WheelEvent) => {
        if (pausedRef.current || cameraModeRef.current === 'vehicle_first') return;
        ev.preventDefault();
        const factor = ev.deltaY > 0 ? 1.08 : 0.92;
        const minD = cameraModeRef.current === 'explorer_third' ? 3.0 : 4.8;
        const maxD = cameraModeRef.current === 'explorer_third' ? 9.5 : 16.5;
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
            if (!explorerRef.current.active) {
              vehicleRef.current = stepEarthVehiclePhysics(
                vehicleRef.current,
                inputRef.current,
                subDt,
                configRef.current,
                obstaclesRef.current,
              );
            } else {
              const totalCamYaw = camOrbitRef.current.explorerBaseYaw + camOrbitRef.current.yawOffset;
              explorerRef.current = stepEarthExplorerPhysics(
                explorerRef.current,
                inputRef.current,
                totalCamYaw,
                subDt,
                vehicleRef.current,
                configRef.current,
                obstaclesRef.current,
              );
            }
          }
        }
        const dt = frameDt;

        // Sync 4x4 Expedition Truck transform + per-wheel suspension + brake lights + front steering
        const v = vehicleRef.current;
        vehicleRig.root.position.set(v.x, v.y, v.z);
        _vehEuler.set(-v.pitch, v.yaw, -v.roll, 'YXZ');
        _vehQuat.setFromEuler(_vehEuler);
        vehicleRig.root.quaternion.copy(_vehQuat);
        vehicleRig.chassisPivot.position.y = 0.54 + v.suspensionBounce;
        vehicleRig.brakeLightMat.emissiveIntensity = v.braking ? 1.85 : 0.4;

        // wheelKnuckles order: [FL(0), RL(1), FR(2), RR(3)] <-> wheelOffsets: [FL(0), FR(1), RL(2), RR(3)]
        vehicleRig.wheelKnuckles[0].position.y = 0.46 + v.wheelOffsets[0];
        vehicleRig.wheelKnuckles[1].position.y = 0.46 + v.wheelOffsets[2];
        vehicleRig.wheelKnuckles[2].position.y = 0.46 + v.wheelOffsets[1];
        vehicleRig.wheelKnuckles[3].position.y = 0.46 + v.wheelOffsets[3];

        vehicleRig.wheels.forEach((wg) => {
          wg.rotation.x = v.wheelSpin;
        });
        vehicleRig.frontSteerKnuckles[0].rotation.y = v.steerAngle;
        vehicleRig.frontSteerKnuckles[1].rotation.y = v.steerAngle;

        // Sync Terrestrial Field Explorer transform + walk/sprint/jump/crouch animation + SFX
        const e = explorerRef.current;
        explorerRig.root.visible = e.active;
        if (e.active) {
          explorerRig.root.position.set(e.x, e.y, e.z);
          explorerRig.root.rotation.set(0, e.yaw, 0);

          if (e.airborne) {
            explorerRig.leftLeg.rotation.x = -0.32;
            explorerRig.rightLeg.rotation.x = 0.28;
            explorerRig.leftArm.rotation.x = -0.58;
            explorerRig.rightArm.rotation.x = -0.42;
            explorerRig.bodyPivot.rotation.x = 0.08;
            explorerRig.bodyPivot.position.y = 0;
          } else if (e.crouching) {
            const strideAmp = Math.min(1, e.moveSpeed / 2.6) * 0.34;
            const sWave = Math.sin(e.walkCycle);
            explorerRig.leftLeg.rotation.x = sWave * strideAmp - 0.38;
            explorerRig.rightLeg.rotation.x = -sWave * strideAmp + 0.38;
            explorerRig.leftArm.rotation.x = -sWave * strideAmp * 0.45 + 0.15;
            explorerRig.rightArm.rotation.x = -0.45; // Hold tablet/spectrometer toward ground
            explorerRig.bodyPivot.rotation.x = 0.22;
            explorerRig.bodyPivot.position.y =
              -0.32 + Math.abs(Math.cos(e.walkCycle)) * strideAmp * 0.04;
          } else {
            const strideAmp = Math.min(1, e.moveSpeed / (e.sprinting ? 6.5 : 4.6)) * (e.sprinting ? 0.68 : 0.52);
            const sWave = Math.sin(e.walkCycle);
            explorerRig.leftLeg.rotation.x = sWave * strideAmp;
            explorerRig.rightLeg.rotation.x = -sWave * strideAmp;
            explorerRig.leftArm.rotation.x = -sWave * strideAmp * 0.85;
            explorerRig.rightArm.rotation.x = sWave * strideAmp * 0.7;
            explorerRig.bodyPivot.rotation.x = e.sprinting ? 0.12 : 0;
            explorerRig.bodyPivot.position.y =
              Math.abs(Math.cos(e.walkCycle)) * strideAmp * 0.08 - e.landingSquash;
          }

          if (e.jumpCount > prevJumpCount) {
            soundEngine.playJump();
          }
          if (prevAirborne && !e.airborne) {
            soundEngine.playLand(1.0);
          }
          const curPhase = Math.floor(e.walkCycle / Math.PI);
          if (!e.airborne && e.moveSpeed > 0.9 && curPhase !== prevStepPhase) {
            prevStepPhase = curPhase;
            soundEngine.playFootstep(v.surfaceKind, e.sprinting);
          }
          prevAirborne = e.airborne;
          prevJumpCount = e.jumpCount;
        } else {
          prevAirborne = false;
        }

        const isColliding = e.active ? e.colliding : v.colliding;
        if (isColliding && !prevColliding) {
          soundEngine.playCollisionBump();
        }
        prevColliding = isColliding;

        if (!pausedRef.current) {
          soundEngine.updateMotion(!e.active, v.speed, v.throttleFactor, v.surfaceKind, elapsedAnim);
        }

        // Update particles tinted to current ground surface
        const sprayColorBySurface = {
          salar: 0xe6e0d4,
          glacier_ice: 0xdbeafe,
          dune_sand: accentGroundHex,
          aa_lava: 0x3b3532,
          badlands: baseGroundHex,
          gravel: baseGroundHex,
        };
        wheelSpray.setColorHex(sprayColorBySurface[v.surfaceKind] ?? baseGroundHex);
        if (!pausedRef.current) {
          if (!e.active) {
            wheelSpray.emitVehicleTrail(
              v.x,
              v.y,
              v.z,
              v.yaw,
              v.speed,
              dt,
              activePreset.particleMultiplier,
            );
          }
          wheelSpray.update(dt);
        }

        // Spin & tint POI survey beacons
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

        const activeX = e.active ? e.x : v.x;
        const activeY = e.active ? e.y : v.y;
        const activeZ = e.active ? e.z : v.z;

        if (!pausedRef.current) {
          ambientField.update(dt, activeX, activeZ, elapsedAnim);
        }

        if (cameraModeRef.current === 'vehicle_first' && !e.active) {
          const cabX = Math.sin(v.yaw) * 0.85;
          const cabZ = Math.cos(v.yaw) * 0.85;
          _camGoalPos.set(v.x + cabX, v.y + 1.96 + v.suspensionBounce, v.z + cabZ);
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-18 * dt));

          const lookYaw = v.yaw + camOrbitRef.current.firstYaw;
          const lookDist = 16;
          _camLookAt.set(
            camera.position.x + Math.sin(lookYaw) * lookDist,
            camera.position.y + Math.sin(camOrbitRef.current.firstPitch - v.pitch * 0.5) * lookDist,
            camera.position.z + Math.cos(lookYaw) * lookDist,
          );
          camera.lookAt(_camLookAt);
        } else {
          const orbitYaw = e.active
            ? camOrbitRef.current.explorerBaseYaw + camOrbitRef.current.yawOffset
            : v.yaw + Math.PI + camOrbitRef.current.yawOffset;
          const dist = e.active
            ? Math.min(8.5, Math.max(3.6, camOrbitRef.current.distance * 0.58))
            : camOrbitRef.current.distance;
          const pitch = camOrbitRef.current.pitch;
          const horizDist = Math.cos(pitch) * dist;
          const targetCamX = activeX + Math.sin(orbitYaw) * horizDist;
          const targetCamZ = activeZ + Math.cos(orbitYaw) * horizDist;
          const groundUnderCam = configRef.current.heightFn(targetCamX, targetCamZ);
          const eyeHeight = e.active ? (e.crouching ? 1.05 : 1.5) : 1.55;
          const desiredCamY = activeY + eyeHeight + Math.sin(pitch) * dist;
          const safeCamY = Math.max(groundUnderCam + 0.9, desiredCamY);

          _camGoalPos.set(targetCamX, safeCamY, targetCamZ);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 9, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 9, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 9, dt);

          _camLookAt.set(activeX, activeY + (e.active ? (e.crouching ? 0.92 : 1.35) : 1.2), activeZ);
          camera.lookAt(_camLookAt);
        }

        skyDome.position.set(activeX, 0, activeZ);
        sunLight.position.set(activeX + 58, activeY + 56, activeZ - 59);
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

        skyGeo.dispose();
        skyMat.dispose();
        ambientField.dispose();
        wheelSpray.dispose();
        coopRig.dispose();
        propsRig.dispose();
        vehicleRig.dispose();
        explorerRig.dispose();
        disposeSceneResources(scene, renderer, [
          envTex,
          groundTextures.map,
          groundTextures.bumpMap,
        ]);
      };
    }, [siteConfig, obstacles]);

    // Fallback interactive 2D simulation loop when WebGL is disabled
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
            if (!explorerRef.current.active) {
              vehicleRef.current = stepEarthVehiclePhysics(
                vehicleRef.current,
                inputRef.current,
                subDt,
                configRef.current,
                obstaclesRef.current,
              );
            } else {
              explorerRef.current = stepEarthExplorerPhysics(
                explorerRef.current,
                inputRef.current,
                camOrbitRef.current.explorerBaseYaw + camOrbitRef.current.yawOffset,
                subDt,
                vehicleRef.current,
                configRef.current,
                obstaclesRef.current,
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
      ((coord + siteConfig.playableRadiusM) / (siteConfig.playableRadiusM * 2)) * 100;

    return (
      <div
        className="relative h-full w-full overflow-hidden bg-[#2b2016]"
        data-testid="earth-world-viewport"
        data-site-id={siteConfig.id}
        data-scene-ready={sceneReady ? 'true' : 'false'}
        data-webgl-fallback={webglUnavailable ? 'true' : 'false'}
      >
        <p className="sr-only">
          {`Escena 3D interactiva de ${siteConfig.name} (${siteConfig.gravityMs2} m/s²). Usa WASD o flechas para desplazarte, F para subir o bajar del vehículo 4x4, E para analizar puntos cercanos y M para abrir el mapa táctico.`}
        </p>
        {!webglUnavailable ? (
          <div ref={mountRef} className="h-full w-full touch-none" />
        ) : (
          <div className="relative h-full w-full bg-[#1a140e] flex flex-col items-center justify-center p-6">
            <div className="mb-3 rounded border border-amber-500/40 bg-[#0B101A] px-3 py-1.5 text-xs text-amber-300">
              WebGL no disponible en este navegador · Modo cartográfico 2D activo (mismos controles y físicas)
            </div>
            <div
              className="relative w-full max-w-[540px] aspect-square rounded-full border-2 border-amber-700/60 bg-gradient-to-b from-[#6d5037] to-[#3b291c] overflow-hidden"
              data-testid="earth-2d-fallback"
            >
              {siteConfig.pois.map((poi) => (
                <div
                  key={poi.id}
                  style={{ left: `${toRadarPct(poi.x)}%`, top: `${toRadarPct(poi.z)}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                >
                  <MapPin className="h-4 w-4 text-sky-400" />
                  <span className="mt-0.5 rounded bg-black/75 px-1 text-[9px] text-slate-200 whitespace-nowrap">
                    {poi.name}
                  </span>
                </div>
              ))}
              {fallbackView && (
                <>
                  <div
                    style={{
                      left: `${toRadarPct(fallbackView.vehicleX)}%`,
                      top: `${toRadarPct(fallbackView.vehicleZ)}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-sm border border-white bg-amber-500"
                    title="Vehículo 4x4"
                  />
                  {fallbackView.actorMode === 'explorer' && (
                    <div
                      style={{
                        left: `${toRadarPct(fallbackView.explorerX)}%`,
                        top: `${toRadarPct(fallbackView.explorerZ)}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full border border-white bg-sky-400"
                      title="Explorador a pie"
                    />
                  )}
                </>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[11px] font-mono text-amber-200/80">
                <Compass className="h-3.5 w-3.5" />
                <span>Gravedad terrestre: {siteConfig.gravityMs2} m/s²</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
