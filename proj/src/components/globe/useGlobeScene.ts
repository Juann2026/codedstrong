import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { TargetBodyId } from '../../types/space';
import { latLngToVector3 } from '../../utils/simulationEngine';
import { disposeSceneResources, optimizeTextureUpload } from '../../utils/threeDispose';

export type GlobeMode = 'earth' | TargetBodyId;

export interface GlobeMarker {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  imageUrl: string;
  description: string;
  accentColor?: string;
}

export interface GlobeActions {
  focusLatLng: (lat: number, lng: number) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
  toggleClouds: (visible: boolean) => void;
  syncMarkers: (nextMarkers: GlobeMarker[]) => void;
}

const MODE_VISUALS: Record<
  GlobeMode,
  {
    webp: string;
    jpg: string;
    tintHex: number;
    fallbackHex: number;
    atmoHex: number;
    atmoIntensity: number;
    roughness: number;
    hasAtmo: boolean;
  }
> = {
  earth: {
    webp: '/assets/textures/earth_day.webp',
    jpg: '/assets/textures/earth_day.jpg',
    tintHex: 0xffffff,
    fallbackHex: 0x16325b,
    atmoHex: 0x38bdf8,
    atmoIntensity: 0.62,
    roughness: 0.65,
    hasAtmo: true,
  },
  mars: {
    webp: '/assets/textures/mars_surface.webp',
    jpg: '/assets/textures/mars_surface.jpg',
    tintHex: 0xffffff,
    fallbackHex: 0x9c4830,
    atmoHex: 0xe07a5f,
    atmoIntensity: 0.36,
    roughness: 0.92,
    hasAtmo: true,
  },
  moon: {
    webp: '/assets/textures/moon_surface.webp',
    jpg: '/assets/textures/moon_surface.jpg',
    tintHex: 0xffffff,
    fallbackHex: 0x6e737b,
    atmoHex: 0x94a3b8,
    atmoIntensity: 0,
    roughness: 0.94,
    hasAtmo: false,
  },
};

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

async function decodeImageWithFallback(primaryUrl: string, fallbackUrl: string): Promise<HTMLImageElement> {
  const tryLoad = async (url: string) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  };
  try {
    return await tryLoad(primaryUrl);
  } catch {
    return await tryLoad(fallbackUrl);
  }
}

export function useGlobeScene(params: {
  mode: GlobeMode;
  markers: GlobeMarker[];
  selectedMarkerId: string;
  showClouds: boolean;
  onSelectMarker: (id: string) => void;
}) {
  const { mode, markers, selectedMarkerId, showClouds, onSelectMarker } = params;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [textureReady, setTextureReady] = useState(false);
  const [hoveredMarker, setHoveredMarker] = useState<GlobeMarker | null>(null);

  const selectedRef = useRef(selectedMarkerId);
  selectedRef.current = selectedMarkerId;
  const markersRef = useRef(markers);
  markersRef.current = markers;
  const onSelectRef = useRef(onSelectMarker);
  onSelectRef.current = onSelectMarker;
  const showCloudsRef = useRef(showClouds);
  showCloudsRef.current = showClouds;

  const actionsRef = useRef<GlobeActions | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setTextureReady(false);
    setWebglError(false);

    const visual = MODE_VISUALS[mode] || MODE_VISUALS.earth;
    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    const initialAspect = width / height;
    const defaultDist = initialAspect < 1.45 ? 5.35 : 4.65;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mode === 'earth' ? 1.08 : 1.0;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070c);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, initialAspect, 0.1, 100);
    const initialCamPos = new THREE.Vector3(0, 1.1, defaultDist);
    camera.position.copy(initialCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 8.5;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.7;
    controls.zoomSpeed = 0.85;

    const computeCameraPosForLatLng = (lat: number, lng: number, distance = defaultDist) => {
      const [px, py, pz] = latLngToVector3(lat, lng, 1);
      return new THREE.Vector3(px, py, pz).normalize().multiplyScalar(distance);
    };

    const initialMarker =
      markersRef.current.find((m) => m.id === selectedRef.current) || markersRef.current[0];
    if (initialMarker) {
      camera.position.copy(
        computeCameraPosForLatLng(initialMarker.lat, initialMarker.lng, defaultDist),
      );
      controls.update();
    }

    const hemiLight = new THREE.HemisphereLight(
      visual.atmoHex,
      0x0f172a,
      mode === 'earth' ? 0.58 : 0.42,
    );
    scene.add(hemiLight);

    const sunDir = camera.position
      .clone()
      .normalize()
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.58)
      .add(new THREE.Vector3(0, 0.38, 0))
      .normalize()
      .multiplyScalar(9);
    const sunLight = new THREE.DirectionalLight(0xfff7ed, mode === 'earth' ? 2.1 : 1.9);
    sunLight.position.copy(sunDir);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(visual.atmoHex, mode === 'earth' ? 0.35 : 0.24);
    rimLight.position.copy(sunDir).multiplyScalar(-0.8);
    scene.add(rimLight);

    const starPositions = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      const r = 24 + (i % 7) * 3;
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = Math.acos(1 - 2 * ((i + 0.5) / 600));
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.08,
      transparent: true,
      opacity: 0.75,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    const GLOBE_RADIUS = 1.65;
    const planetGroup = new THREE.Group();
    scene.add(planetGroup);

    const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, isSoftwareGl ? 40 : 60, isSoftwareGl ? 40 : 60);
    const planetMat = new THREE.MeshStandardMaterial({
      color: visual.fallbackHex,
      roughness: visual.roughness,
      metalness: 0.02,
      envMapIntensity: mode === 'earth' ? 0.32 : 0.1,
    });
    const planetMesh = new THREE.Mesh(sphereGeo, planetMat);
    planetGroup.add(planetMesh);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let loadedMainTex: THREE.Texture | null = null;
    let loadedCloudTex: THREE.Texture | null = null;

    let cloudMesh: THREE.Mesh | null = null;
    if (mode === 'earth') {
      const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 44, 44);
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        roughness: 0.9,
        envMapIntensity: 0.1,
      });
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      cloudMesh.visible = showCloudsRef.current;
      planetGroup.add(cloudMesh);

      decodeImageWithFallback('/assets/textures/earth_clouds.webp', '/assets/textures/earth_clouds.jpg')
        .then((cloudImg) => {
          if (disposed) return;
          const tex = optimizeTextureUpload(new THREE.Texture(cloudImg), maxAniso, true);
          loadedCloudTex = tex;
          cloudMat.alphaMap = tex;
          cloudMat.map = tex;
          cloudMat.needsUpdate = true;
          requestRender();
        })
        .catch(() => {
          // Clouds optional if offline or unavailable
        });
    }

    let atmoMesh: THREE.Mesh | null = null;
    if (visual.hasAtmo) {
      const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.075, 44, 44);
      const atmoMat = new THREE.ShaderMaterial({
        uniforms: {
          glowColor: { value: new THREE.Color(visual.atmoHex) },
          intensity: { value: visual.atmoIntensity },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 glowColor;
          uniform float intensity;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float rim = pow(clamp(0.65 - dot(vNormal, -viewDir), 0.0, 1.0), 3.0);
            gl_FragColor = vec4(glowColor, rim * intensity);
          }
        `,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
      planetGroup.add(atmoMesh);
    }

    const markerGroup = new THREE.Group();
    planetGroup.add(markerGroup);
    const interactiveMeshes: THREE.Mesh[] = [];
    const markerMaterials: THREE.Material[] = [];
    const markerVisuals = new Map<string, { head: THREE.Mesh; ring: THREE.Mesh; baseHex: number }>();

    const ringGeo = new THREE.RingGeometry(0.036, 0.056, 24);
    const stemGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.085, 8);
    const headGeo = new THREE.SphereGeometry(0.028, 16, 16);
    const hitGeo = new THREE.SphereGeometry(0.085, 10, 10);

    const _up = new THREE.Vector3(0, 1, 0);
    const _normal = new THREE.Vector3();

    const buildMarkers = (list: GlobeMarker[]) => {
      while (markerGroup.children.length > 0) {
        markerGroup.remove(markerGroup.children[0]);
      }
      interactiveMeshes.length = 0;
      markerVisuals.clear();
      markerMaterials.splice(0).forEach((mat) => mat.dispose());

      list.forEach((m) => {
        const [x, y, z] = latLngToVector3(m.lat, m.lng, GLOBE_RADIUS + 0.006);
        const pinGroup = new THREE.Group();
        pinGroup.position.set(x, y, z);

        _normal.set(x, y, z).normalize();
        pinGroup.quaternion.setFromUnitVectors(_up, _normal);

        const hexColor = m.accentColor ? new THREE.Color(m.accentColor).getHex() : 0x38bdf8;
        const isSelected = m.id === selectedRef.current;

        const ringMat = new THREE.MeshBasicMaterial({
          color: isSelected ? 0xf59e0b : hexColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isSelected ? 0.95 : 0.72,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.004;
        pinGroup.add(ring);

        const stemMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.35,
          metalness: 0.7,
        });
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.y = 0.045;
        pinGroup.add(stem);

        const headMat = new THREE.MeshStandardMaterial({
          color: isSelected ? 0xf59e0b : hexColor,
          emissive: isSelected ? 0xf59e0b : hexColor,
          emissiveIntensity: isSelected ? 0.75 : 0.35,
          roughness: 0.25,
          metalness: 0.2,
        });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 0.095;
        head.scale.setScalar(isSelected ? 1.35 : 1.0);
        pinGroup.add(head);

        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.y = 0.07;
        hitMesh.userData.markerId = m.id;
        pinGroup.add(hitMesh);

        markerMaterials.push(ringMat, stemMat, headMat, hitMat);
        interactiveMeshes.push(hitMesh);
        markerVisuals.set(m.id, { head, ring, baseHex: hexColor });
        markerGroup.add(pinGroup);
      });
    };

    buildMarkers(markersRef.current);

    let flyActive = false;
    const flyTargetPos = new THREE.Vector3();
    let lastTime = performance.now();

    let rafId = 0;
    let timerId = 0;
    let safetyTimerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let textureLoaded = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        timerId = window.setTimeout(cb, 80);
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
          timerId = window.setTimeout(poll, 10);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 60);
        }
      };
      timerId = window.setTimeout(poll, 10);
    }

    function requestRender() {
      if (disposed || renderBusy) {
        if (renderBusy) renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        if (flyActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, flyTargetPos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, flyTargetPos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, flyTargetPos.z, 5.5, dt);
          if (camera.position.distanceTo(flyTargetPos) < 0.04) {
            flyActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    decodeImageWithFallback(visual.webp, visual.jpg)
      .then((img) => {
        if (disposed) return;
        const tex = optimizeTextureUpload(new THREE.Texture(img), maxAniso, true);
        loadedMainTex = tex;
        planetMat.map = tex;
        planetMat.color.setHex(visual.tintHex);
        planetMat.needsUpdate = true;
        textureLoaded = true;
        setTextureReady(true);
        requestRender();
        if (isSoftwareGl) {
          safetyTimerId = window.setTimeout(() => {
            if (!disposed) requestRender();
          }, 160);
        }
      })
      .catch(() => {
        if (disposed) return;
        textureLoaded = true;
        setTextureReady(true);
        requestRender();
      });

    const onControlStart = () => {
      flyActive = false;
    };
    const onControlChange = () => {
      if (textureLoaded) requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.markerId as string;
        const found = markersRef.current.find((m) => m.id === hitId) || null;
        setHoveredMarker(found);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredMarker(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (moved > 6) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.markerId as string;
        onSelectRef.current(hitId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (textureLoaded) requestRender();
    };
    window.addEventListener('resize', onResize);

    actionsRef.current = {
      focusLatLng: (lat: number, lng: number) => {
        const minDist = camera.aspect < 1.45 ? 4.2 : 3.4;
        const maxDist = camera.aspect < 1.45 ? 5.6 : 4.8;
        const dist = THREE.MathUtils.clamp(camera.position.length(), minDist, maxDist);
        flyTargetPos.copy(computeCameraPosForLatLng(lat, lng, dist));
        flyActive = camera.position.distanceTo(flyTargetPos) >= 0.04;
        markerVisuals.forEach((vis, id) => {
          const active = id === selectedRef.current;
          (vis.head.material as THREE.MeshStandardMaterial).color.setHex(
            active ? 0xf59e0b : vis.baseHex,
          );
          (vis.head.material as THREE.MeshStandardMaterial).emissive.setHex(
            active ? 0xf59e0b : vis.baseHex,
          );
          (vis.head.material as THREE.MeshStandardMaterial).emissiveIntensity = active ? 0.8 : 0.35;
          vis.head.scale.setScalar(active ? 1.35 : 1.0);
          (vis.ring.material as THREE.MeshBasicMaterial).color.setHex(
            active ? 0xf59e0b : vis.baseHex,
          );
        });
        if (textureLoaded) requestRender();
      },
      zoomBy: (factor: number) => {
        const len = camera.position.length();
        const nextLen = THREE.MathUtils.clamp(len * factor, controls.minDistance, controls.maxDistance);
        camera.position.setLength(nextLen);
        if (textureLoaded) requestRender();
      },
      resetView: () => {
        const target =
          markersRef.current.find((m) => m.id === selectedRef.current) || markersRef.current[0];
        const resetDist = camera.aspect < 1.45 ? 5.35 : 4.7;
        if (target) {
          flyTargetPos.copy(computeCameraPosForLatLng(target.lat, target.lng, resetDist));
        } else {
          flyTargetPos.copy(initialCamPos);
        }
        flyActive = true;
        if (textureLoaded) requestRender();
      },
      toggleClouds: (visible: boolean) => {
        if (cloudMesh) {
          cloudMesh.visible = visible;
          if (textureLoaded) requestRender();
        }
      },
      syncMarkers: (nextMarkers: GlobeMarker[]) => {
        buildMarkers(nextMarkers);
        if (textureLoaded) requestRender();
      },
    };

    return () => {
      disposed = true;
      actionsRef.current = null;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      clearTimeout(safetyTimerId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);

      markerMaterials.splice(0).forEach((mat) => mat.dispose());
      ringGeo.dispose();
      stemGeo.dispose();
      headGeo.dispose();
      hitGeo.dispose();
      envTarget.dispose();
      disposeSceneResources(scene, renderer, [loadedMainTex, loadedCloudTex]);
    };
  }, [mode]);

  useEffect(() => {
    actionsRef.current?.syncMarkers(markers);
    const marker = markers.find((m) => m.id === selectedMarkerId);
    if (marker && actionsRef.current) {
      actionsRef.current.focusLatLng(marker.lat, marker.lng);
    }
  }, [selectedMarkerId, markers]);

  return {
    mountRef,
    webglError,
    textureReady,
    hoveredMarker,
    actionsRef,
  };
}
