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
import {
  AmbientBiomeParticleField,
  WheelSprayParticlePool,
} from '../shared/fxParticles';
import {
  AutoQualityMonitor,
  resolveGraphicsPreset,
  type ResolvedGraphicsPreset,
} from '../shared/graphicsConfig';
import { soundEngine } from '../shared/soundEngine';
import {
  createAstronautModel,
  createMarsEnvironmentProps,
  createMarsRoverModel,
} from './marsModels';
import {
  MARS_GRAVITY_MS2,
  ROVER_BOARD_MAX_DIST,
  canExitRover,
  createInitialAstronautState,
  createInitialRoverState,
  findNearestPoi,
  resetRoverToSafeGround,
  stepAstronautPhysics,
  stepRoverPhysics,
  type AstronautPhysicsState,
  type MarsInputState,
  type MarsTelemetrySnapshot,
  type RoverPhysicsState,
} from './marsPhysics';
import {
  MARS_OBSTACLES,
  MARS_POIS,
  MARS_WORLD_PLAYABLE_RADIUS,
  buildMarsTerrainMesh,
  createMarsGroundTextures,
  getMarsTerrainHeight,
} from './marsTerrain';

export type MarsCameraMode = 'rover_third' | 'rover_first' | 'astronaut_third';

export interface MarsWorldHandle {
  toggleEnterExitRover: () => { ok: boolean; reason?: string; nextActor: 'rover' | 'astronaut' };
  cycleCameraMode: () => MarsCameraMode;
  resetRover: () => void;
  setTouchJoystick: (joyX: number, joyY: number) => void;
  setTouchBrake: (pressed: boolean) => void;
  setTouchSprint: (pressed: boolean) => void;
  setTouchJump: (pressed: boolean) => void;
  setTouchCrouch: (pressed: boolean) => void;
  nudgeCamera: (deltaYawPx: number, deltaPitchPx: number) => void;
  captureSnapshotDataUrl: () => string | null;
  getCurrentTelemetry: () => MarsTelemetrySnapshot;
  supportsWebXR: () => boolean;
  toggleVrSession: () => Promise<boolean>;
}

interface MarsWorldCanvasProps {
  paused: boolean;
  cameraSensitivity: number;
  graphicsQuality?: GraphicsQualityMode;
  audioSettings?: AudioControlSettings;
  collectedSampleIds: string[];
  discoveredPoiIds: string[];
  coopPeers?: CoopPeerState[];
  roverAccentHex?: number;
  astronautTrimHex?: number;
  onTelemetry: (snapshot: MarsTelemetrySnapshot) => void;
  onCameraModeChange: (mode: MarsCameraMode) => void;
  onPoiDiscovered: (poiId: string) => void;
  onInteractRequest: (snapshot: MarsTelemetrySnapshot) => void;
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

// Module-level preallocated math objects for zero per-frame GC
const _camGoalPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _roverQuat = new THREE.Quaternion();
const _roverEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export const MarsWorldCanvas = forwardRef<MarsWorldHandle, MarsWorldCanvasProps>(
  function MarsWorldCanvas(
    {
      paused,
      cameraSensitivity,
      graphicsQuality = 'auto',
      audioSettings,
      collectedSampleIds,
      discoveredPoiIds,
      coopPeers = [],
      roverAccentHex,
      astronautTrimHex,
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

    // Fallback 2D visual snapshot state when WebGL is disabled
    const [fallbackView, setFallbackView] = useState<MarsTelemetrySnapshot | null>(null);

    // Mutable physics & scene refs so React renders never reset 3D world
    const roverRef = useRef<RoverPhysicsState>(createInitialRoverState());
    const astroRef = useRef<AstronautPhysicsState>(createInitialAstronautState(roverRef.current));
    const cameraModeRef = useRef<MarsCameraMode>('rover_third');
    const camOrbitRef = useRef({ yawOffset: 0, pitch: 0.34, distance: 7.4, firstYaw: 0, firstPitch: 0.04 });
    const inputRef = useRef<MarsInputState>({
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

    const buildTelemetry = (): MarsTelemetrySnapshot => {
      const r = roverRef.current;
      const a = astroRef.current;
      const actorMode: 'rover' | 'astronaut' = a.active ? 'astronaut' : 'rover';
      const activeX = a.active ? a.x : r.x;
      const activeZ = a.active ? a.z : r.z;
      const activeY = a.active ? a.y : r.y;
      const activeYaw = a.active ? a.yaw : r.yaw;
      const speedMs = a.active ? a.moveSpeed : r.speed;
      const distToRover = Math.hypot(a.x - r.x, a.z - r.z);
      const nearest = findNearestPoi(activeX, activeZ, MARS_POIS);
      const headingDeg = ((THREE.MathUtils.radToDeg(activeYaw) % 360) + 360) % 360;

      return {
        actorMode,
        speedMs,
        speedKmh: Math.abs(speedMs) * 3.6,
        batteryPct: r.batteryPct,
        slopeDeg: r.slopeDeg,
        elevationM: activeY,
        heightAboveGroundM: a.active ? Math.max(0, a.y - a.groundY) : 0,
        isAirborne: a.active && a.airborne,
        isSprinting: a.active && a.sprinting,
        isCrouching: a.active && a.crouching,
        x: activeX,
        z: activeZ,
        headingDeg,
        roverX: r.x,
        roverZ: r.z,
        roverYaw: r.yaw,
        astronautX: a.x,
        astronautZ: a.z,
        canDismount: !a.active && canExitRover(r.speed),
        canBoardRover: a.active && distToRover <= ROVER_BOARD_MAX_DIST && !a.airborne,
        distanceToRoverM: distToRover,
        nearestPoi: nearest.poi,
        nearestPoiDistM: nearest.distanceM,
        canInteractPoi: nearest.poi !== null && nearest.distanceM <= nearest.poi.interactRadiusM,
        isColliding: a.active ? a.colliding : r.colliding,
      };
    };

    const toggleEnterExitRoverImpl = (): {
      ok: boolean;
      reason?: string;
      nextActor: 'rover' | 'astronaut';
    } => {
      const r = roverRef.current;
      const a = astroRef.current;

      if (!a.active) {
        if (!canExitRover(r.speed)) {
          callbacksRef.current.onNotify('Detén el rover por completo antes de bajar (Espacio)');
          return { ok: false, reason: 'rover_moving', nextActor: 'rover' };
        }
        const sideX = r.x - Math.cos(r.yaw) * 2.55;
        const sideZ = r.z + Math.sin(r.yaw) * 2.55;
        const sideY = getMarsTerrainHeight(sideX, sideZ);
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
          'Modo EVA marciano · [Shift] Correr · [Espacio] Salto 0.38g · [Q/Ctrl] Agacharse',
        );
        callbacksRef.current.onTelemetry(buildTelemetry());
        return { ok: true, nextActor: 'astronaut' };
      }

      if (a.airborne) {
        callbacksRef.current.onNotify('Aterriza en Jezero antes de abordar nuevamente el rover');
        return { ok: false, reason: 'airborne', nextActor: 'astronaut' };
      }

      const dist = Math.hypot(a.x - r.x, a.z - r.z);
      if (dist > ROVER_BOARD_MAX_DIST) {
        callbacksRef.current.onNotify(
          `Acércate al rover para subir (${dist.toFixed(1)} m / máx ${ROVER_BOARD_MAX_DIST} m)`,
        );
        return { ok: false, reason: 'too_far', nextActor: 'astronaut' };
      }

      inputRef.current.crouch = false;
      astroRef.current = { ...a, active: false, moveSpeed: 0, crouching: false, sprinting: false };
      soundEngine.playDoorToggle();
      cameraModeRef.current = 'rover_third';
      camOrbitRef.current.yawOffset = 0;
      camOrbitRef.current.pitch = 0.34;
      callbacksRef.current.onCameraModeChange('rover_third');
      callbacksRef.current.onNotify('Has subido nuevamente al rover marciano');
      callbacksRef.current.onTelemetry(buildTelemetry());
      return { ok: true, nextActor: 'rover' };
    };

    const cycleCameraModeImpl = (): MarsCameraMode => {
      if (astroRef.current.active) {
        camOrbitRef.current.yawOffset = 0;
        camOrbitRef.current.pitch = 0.28;
        cameraModeRef.current = 'astronaut_third';
        callbacksRef.current.onCameraModeChange('astronaut_third');
        callbacksRef.current.onNotify('Cámara EVA en 3ª persona centrada');
        return 'astronaut_third';
      }
      const next: MarsCameraMode =
        cameraModeRef.current === 'rover_third' ? 'rover_first' : 'rover_third';
      cameraModeRef.current = next;
      camOrbitRef.current.firstYaw = 0;
      camOrbitRef.current.firstPitch = 0.02;
      callbacksRef.current.onCameraModeChange(next);
      callbacksRef.current.onNotify(
        next === 'rover_first' ? 'Cámara de mástil / 1ª persona del rover' : 'Cámara de seguimiento 3ª persona',
      );
      return next;
    };

    const resetRoverImpl = () => {
      roverRef.current = resetRoverToSafeGround(roverRef.current);
      callbacksRef.current.onNotify('Posición del rover restablecida en terreno seguro');
      callbacksRef.current.onTelemetry(buildTelemetry());
    };

    useImperativeHandle(ref, () => ({
      toggleEnterExitRover: toggleEnterExitRoverImpl,
      cycleCameraMode: cycleCameraModeImpl,
      resetRover: resetRoverImpl,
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
        if (cameraModeRef.current === 'rover_first') {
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
            toggleEnterExitRoverImpl();
            break;
          case 'KeyC':
            ev.preventDefault();
            cycleCameraModeImpl();
            break;
          case 'KeyR':
            ev.preventDefault();
            resetRoverImpl();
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
      soundEngine.startEnvironment('mars');
      return () => {
        soundEngine.stopContinuousLoops();
      };
    }, []);

    // Main Three.js WebGL Mars World lifecycle (mounts once)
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
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, initialPreset.maxPixelRatio),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = initialPreset.shadowsEnabled;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const marsHorizonHex = 0xc17954;
      scene.background = new THREE.Color(marsHorizonHex);
      scene.fog = new THREE.FogExp2(marsHorizonHex, 0.0068);

      const coopRig = createCoopPeersRig();
      scene.add(coopRig.group);

      // Studio-grade environment reflection for metallic rover gold Kapton & astronaut visor
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Atmospheric Martian sky dome (butterscotch dust horizon -> salmon/amber mid -> dusty zenith)
      const skyGeo = new THREE.SphereGeometry(310, 32, 20);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uHorizon: { value: new THREE.Color(0xc97e57) },
          uMid: { value: new THREE.Color(0x9a5943) },
          uZenith: { value: new THREE.Color(0x3a2422) },
          uSunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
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
            vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            sky = mix(sky, uZenith, smoothstep(0.24, 0.85, h));
            float sunDot = max(0.0, dot(normalize(vWorldDir), uSunDir));
            sky += vec3(0.95, 0.72, 0.5) * pow(sunDot, 28.0) * 0.42;
            sky += vec3(1.0, 0.9, 0.78) * pow(sunDot, 240.0) * 0.75;
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      });
      const skyDome = new THREE.Mesh(skyGeo, skyMat);
      scene.add(skyDome);

      // Lighting rig: Warm solar key light + rust/butterscotch hemisphere bounce
      const hemiLight = new THREE.HemisphereLight(0xe5a47d, 0x572c1e, 0.72);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xffe6cc, 2.15);
      sunLight.position.set(45, 36, -58);
      sunLight.castShadow = initialPreset.shadowsEnabled;
      sunLight.shadow.mapSize.set(initialPreset.shadowMapSize, initialPreset.shadowMapSize);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 140;
      const dShadow = 28;
      sunLight.shadow.camera.left = -dShadow;
      sunLight.shadow.camera.right = dShadow;
      sunLight.shadow.camera.top = dShadow;
      sunLight.shadow.camera.bottom = -dShadow;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight(0xd48b6a, 0.42);
      rimLight.position.set(-40, 22, 48);
      scene.add(rimLight);

      // Terrain mesh + procedural ground textures
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const groundTextures = createMarsGroundTextures(maxAniso);
      const terrainMesh = buildMarsTerrainMesh(groundTextures.map, groundTextures.bumpMap);
      scene.add(terrainMesh);

      // Rocks, pebbles, Jezero delta shelves, and 4 POI outcrops + beacons
      const propsRig = createMarsEnvironmentProps(MARS_OBSTACLES, MARS_POIS);
      scene.add(propsRig.rockInstanced);
      scene.add(propsRig.pebbleInstanced);
      scene.add(propsRig.shelfInstanced);
      scene.add(propsRig.poiGroup);

      // Rover + Astronaut rigs
      const roverRig = createMarsRoverModel(roverAccentHex ?? 0xf59e0b);
      scene.add(roverRig.root);

      const astroRig = createAstronautModel(astronautTrimHex ?? 0x0284c7);
      astroRig.root.visible = false;
      scene.add(astroRig.root);

      // Ambient Martian atmospheric dust & wheel dust trail
      const ambientField = new AmbientBiomeParticleField({
        mode: 'mars_dust',
        colorHex: 0xe6b89c,
        count: 165,
        radiusM: 75,
        maxHeightM: 12,
        size: 0.17,
        windX: 1.5,
        windZ: -0.9,
        fallSpeed: 0.1,
      });
      ambientField.setDensityScale(initialPreset.particleMultiplier);
      if (ambientField.points) scene.add(ambientField.points);

      const wheelSpray = new WheelSprayParticlePool({
        maxParticles: 90,
        colorHex: 0xb96846,
        size: 0.65,
        gravityMs2: 3.721,
      });
      scene.add(wheelSpray.points);

      // Camera initialization behind rover
      const camera = new THREE.PerspectiveCamera(58, width / height, 0.12, initialPreset.drawDistanceM);
      const rInit = roverRef.current;
      camera.position.set(
        rInit.x - Math.sin(rInit.yaw) * 7.4,
        rInit.y + 3.2,
        rInit.z - Math.cos(rInit.yaw) * 7.4,
      );
      camera.lookAt(rInit.x, rInit.y + 1.1, rInit.z);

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

      // Mouse / Pointer camera drag + wheel zoom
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
        if (cameraModeRef.current === 'rover_first') {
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
        if (pausedRef.current || cameraModeRef.current === 'rover_first') return;
        ev.preventDefault();
        const factor = ev.deltaY > 0 ? 1.08 : 0.92;
        const minD = cameraModeRef.current === 'astronaut_third' ? 3.0 : 4.2;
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

      // Expose synchronous canvas capture handler (renders immediately before toDataURL)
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
              roverRef.current = stepRoverPhysics(
                roverRef.current,
                inputRef.current,
                subDt,
                MARS_OBSTACLES,
              );
            } else {
              const totalCamYaw = astroRef.current.yaw + Math.PI + camOrbitRef.current.yawOffset;
              astroRef.current = stepAstronautPhysics(
                astroRef.current,
                inputRef.current,
                totalCamYaw,
                subDt,
                roverRef.current,
                MARS_OBSTACLES,
              );
            }
          }
        }
        const dt = frameDt;

        // Sync 3D Rover transform + per-wheel rocker-bogie offsets + brake LED + steering
        const r = roverRef.current;
        roverRig.root.position.set(r.x, r.y, r.z);
        _roverEuler.set(-r.pitch, r.yaw, -r.roll, 'YXZ');
        _roverQuat.setFromEuler(_roverEuler);
        roverRig.root.quaternion.copy(_roverQuat);
        roverRig.chassisPivot.position.y = 0.68 + r.suspensionBounce;
        roverRig.brakeLightMat.emissiveIntensity = r.braking ? 1.85 : 0.35;
        roverRig.mastHead.rotation.y = THREE.MathUtils.damp(
          roverRig.mastHead.rotation.y,
          cameraModeRef.current === 'rover_first' ? camOrbitRef.current.firstYaw : r.steerAngle * 0.5,
          10,
          dt,
        );

        // wheelKnuckles: [FL(0), ML(1), RL(2), FR(3), MR(4), RR(5)] <-> wheelOffsets: [FL(0), FR(1), ML(2), MR(3), RL(4), RR(5)]
        roverRig.wheelKnuckles[0].position.y = 0.42 + r.wheelOffsets[0];
        roverRig.wheelKnuckles[1].position.y = 0.42 + r.wheelOffsets[2];
        roverRig.wheelKnuckles[2].position.y = 0.42 + r.wheelOffsets[4];
        roverRig.wheelKnuckles[3].position.y = 0.42 + r.wheelOffsets[1];
        roverRig.wheelKnuckles[4].position.y = 0.42 + r.wheelOffsets[3];
        roverRig.wheelKnuckles[5].position.y = 0.42 + r.wheelOffsets[5];

        roverRig.wheels.forEach((wg) => {
          wg.rotation.x = r.wheelSpin;
        });
        roverRig.steerKnuckles[0].rotation.y = r.steerAngle;
        roverRig.steerKnuckles[1].rotation.y = -r.steerAngle * 0.65;
        roverRig.steerKnuckles[2].rotation.y = r.steerAngle;
        roverRig.steerKnuckles[3].rotation.y = -r.steerAngle * 0.65;

        // Sync 3D Astronaut transform + Mars 0.38g jump/sprint/crouch pose + SFX
        const a = astroRef.current;
        astroRig.root.visible = a.active;
        if (a.active) {
          astroRig.root.position.set(a.x, a.y, a.z);
          astroRig.root.rotation.set(0, a.yaw, 0);

          if (a.airborne) {
            astroRig.leftLeg.rotation.x = -0.28;
            astroRig.rightLeg.rotation.x = 0.24;
            astroRig.leftArm.rotation.x = -0.62;
            astroRig.rightArm.rotation.x = -0.46;
            astroRig.bodyPivot.rotation.x = 0.06;
            astroRig.bodyPivot.position.y = 0;
          } else if (a.crouching) {
            const strideAmp = Math.min(1, a.moveSpeed / 2.4) * 0.34;
            const sWave = Math.sin(a.walkCycle);
            astroRig.leftLeg.rotation.x = sWave * strideAmp - 0.36;
            astroRig.rightLeg.rotation.x = -sWave * strideAmp + 0.36;
            astroRig.leftArm.rotation.x = -sWave * strideAmp * 0.45 + 0.14;
            astroRig.rightArm.rotation.x = -0.45;
            astroRig.bodyPivot.rotation.x = 0.22;
            astroRig.bodyPivot.position.y =
              -0.32 + Math.abs(Math.cos(a.walkCycle)) * strideAmp * 0.04;
          } else {
            const strideAmp = Math.min(1, a.moveSpeed / (a.sprinting ? 5.6 : 4.0)) * (a.sprinting ? 0.66 : 0.52);
            const sWave = Math.sin(a.walkCycle);
            astroRig.leftLeg.rotation.x = sWave * strideAmp;
            astroRig.rightLeg.rotation.x = -sWave * strideAmp;
            astroRig.leftArm.rotation.x = -sWave * strideAmp * 0.85;
            astroRig.rightArm.rotation.x = sWave * strideAmp * 0.7;
            astroRig.bodyPivot.rotation.x = a.sprinting ? 0.12 : 0;
            astroRig.bodyPivot.position.y =
              Math.abs(Math.cos(a.walkCycle)) * strideAmp * 0.08 - a.landingSquash;
          }

          if (a.jumpCount > prevJumpCount) {
            soundEngine.playJump();
          }
          if (prevAirborne && !a.airborne) {
            soundEngine.playLand(0.85);
          }
          const curPhase = Math.floor(a.walkCycle / Math.PI);
          if (!a.airborne && a.moveSpeed > 0.8 && curPhase !== prevStepPhase) {
            prevStepPhase = curPhase;
            soundEngine.playFootstep('mars_regolith', a.sprinting);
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
          soundEngine.updateMotion(!a.active, r.speed, r.throttleFactor, 'mars_regolith', elapsedAnim);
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

        // Gentle beacon spin & tint based on collected/discovered state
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

        const activeX = a.active ? a.x : r.x;
        const activeY = a.active ? a.y : r.y;
        const activeZ = a.active ? a.z : r.z;

        if (!pausedRef.current) {
          ambientField.update(dt, activeX, activeZ, elapsedAnim);
        }

        if (cameraModeRef.current === 'rover_first' && !a.active) {
          const mastLocalX = Math.sin(r.yaw) * 0.75 + Math.cos(r.yaw) * 0.35;
          const mastLocalZ = Math.cos(r.yaw) * 0.75 - Math.sin(r.yaw) * 0.35;
          _camGoalPos.set(r.x + mastLocalX, r.y + 2.25 + r.suspensionBounce, r.z + mastLocalZ);
          camera.position.lerp(_camGoalPos, 1 - Math.exp(-18 * dt));

          const lookYaw = r.yaw + camOrbitRef.current.firstYaw;
          const lookDist = 14;
          _camLookAt.set(
            camera.position.x + Math.sin(lookYaw) * lookDist,
            camera.position.y + Math.sin(camOrbitRef.current.firstPitch - r.pitch * 0.5) * lookDist,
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
          const groundUnderCam = getMarsTerrainHeight(targetCamX, targetCamZ);
          const eyeHeight = a.active ? (a.crouching ? 1.05 : 1.55) : 1.35;
          const desiredCamY = activeY + eyeHeight + Math.sin(pitch) * dist;
          const safeCamY = Math.max(groundUnderCam + 0.9, desiredCamY);

          _camGoalPos.set(targetCamX, safeCamY, targetCamZ);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 9, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 9, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 9, dt);

          _camLookAt.set(activeX, activeY + (a.active ? (a.crouching ? 0.92 : 1.35) : 1.05), activeZ);
          camera.lookAt(_camLookAt);
        }

        skyDome.position.set(activeX, 0, activeZ);
        sunLight.position.set(activeX + 45, activeY + 36, activeZ - 58);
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
        roverRig.dispose();
        astroRig.dispose();
        disposeSceneResources(scene, renderer, [
          envTex,
          groundTextures.map,
          groundTextures.bumpMap,
        ]);
      };
    }, []);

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
            if (!astroRef.current.active) {
              roverRef.current = stepRoverPhysics(
                roverRef.current,
                inputRef.current,
                subDt,
                MARS_OBSTACLES,
              );
            } else {
              astroRef.current = stepAstronautPhysics(
                astroRef.current,
                inputRef.current,
                astroRef.current.yaw + Math.PI,
                subDt,
                roverRef.current,
                MARS_OBSTACLES,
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
      ((coord + MARS_WORLD_PLAYABLE_RADIUS) / (MARS_WORLD_PLAYABLE_RADIUS * 2)) * 100;

    return (
      <div
        className="relative h-full w-full overflow-hidden bg-[#2b1712]"
        data-testid="mars-world-viewport"
        data-scene-ready={sceneReady ? 'true' : 'false'}
        data-webgl-fallback={webglUnavailable ? 'true' : 'false'}
      >
        <p className="sr-only">
          {`Escena 3D interactiva de Marte en el Cráter Jezero (${MARS_GRAVITY_MS2} m/s²). Usa WASD o flechas para conducir el rover Perseverance o caminar en EVA, F para alternar entre rover y astronauta, y E para recoger muestras.`}
        </p>
        {!webglUnavailable ? (
          <div ref={mountRef} className="h-full w-full touch-none" />
        ) : (
          /* Graceful 2D Topographical Fallback if WebGL unavailable */
          <div className="relative h-full w-full bg-[#1b0f0c] flex flex-col items-center justify-center p-6">
            <div className="mb-3 rounded border border-amber-500/40 bg-[#0B101A] px-3 py-1.5 text-xs text-amber-300">
              WebGL no disponible en este navegador · Modo cartográfico 2D activo (mismos controles y físicas)
            </div>
            <div
              className="relative w-full max-w-[540px] aspect-square rounded-full border-2 border-amber-700/60 bg-gradient-to-b from-[#5d2d1e] to-[#341812] overflow-hidden"
              data-testid="mars-2d-fallback"
            >
              {MARS_POIS.map((poi) => (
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
                      left: `${toRadarPct(fallbackView.roverX)}%`,
                      top: `${toRadarPct(fallbackView.roverZ)}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-sm border border-white bg-amber-500"
                    title="Rover"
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
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[11px] font-mono text-amber-200/80">
                <Compass className="h-3.5 w-3.5" />
                <span>Gravedad simulada: {MARS_GRAVITY_MS2} m/s²</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
