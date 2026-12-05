import * as THREE from 'three';
import type { CoopPeerState } from '../../types/coop';
import { disposeObject3D } from '../../utils/threeDispose';

export interface CoopPeersRig {
  group: THREE.Group;
  sync: (peers: CoopPeerState[], elapsed: number) => void;
  dispose: () => void;
}

export function createCoopPeersRig(): CoopPeersRig {
  const group = new THREE.Group();
  const markers = new Map<string, { root: THREE.Group; beacon: THREE.Mesh }>();

  const buildMarker = (accentHex: number) => {
    const root = new THREE.Group();
    const hullGeo = new THREE.BoxGeometry(1.4, 0.72, 1.9);
    const hullMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.45,
      metalness: 0.55,
    });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = 0.52;
    root.add(hull);

    const beaconGeo = new THREE.CylinderGeometry(0.08, 0.14, 3.2, 8);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.8,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 2.45;
    root.add(beacon);

    return { root, beacon };
  };

  const sync = (peers: CoopPeerState[], elapsed: number) => {
    const activeIds = new Set<string>();
    for (const peer of peers) {
      activeIds.add(peer.id);
      let entry = markers.get(peer.id);
      if (!entry) {
        entry = buildMarker(peer.accentHex || 0x38bdf8);
        markers.set(peer.id, entry);
        group.add(entry.root);
      }
      entry.root.position.set(peer.x, peer.y, peer.z);
      entry.root.rotation.y = peer.yaw;
      entry.beacon.rotation.y = elapsed * 2.0;
    }

    for (const [id, entry] of markers.entries()) {
      if (!activeIds.has(id)) {
        group.remove(entry.root);
        disposeObject3D(entry.root);
        markers.delete(id);
      }
    }
  };

  const dispose = () => {
    disposeObject3D(group);
    markers.clear();
  };

  return { group, sync, dispose };
}

export function isWebXrSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const navWithXr = navigator as Navigator & {
    xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
  };
  return Boolean(navWithXr.xr && typeof navWithXr.xr.isSessionSupported === 'function');
}

export async function toggleRendererWebXr(
  renderer: THREE.WebGLRenderer,
  sessionRef: { current: XRSession | null },
  onSessionChange: (active: boolean) => void,
): Promise<boolean> {
  if (sessionRef.current) {
    try {
      await sessionRef.current.end();
    } catch {
      /* session already ended */
    }
    sessionRef.current = null;
    renderer.xr.enabled = false;
    onSessionChange(false);
    return false;
  }

  const navWithXr = navigator as Navigator & {
    xr?: {
      isSessionSupported?: (mode: string) => Promise<boolean>;
      requestSession?: (mode: string, opts?: Record<string, unknown>) => Promise<XRSession>;
    };
  };
  if (!navWithXr.xr?.requestSession || !navWithXr.xr?.isSessionSupported) {
    return false;
  }

  try {
    const supported = await navWithXr.xr.isSessionSupported('immersive-vr');
    if (!supported) return false;
    renderer.xr.enabled = true;
    const session = await navWithXr.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor'],
    });
    sessionRef.current = session;
    session.addEventListener('end', () => {
      sessionRef.current = null;
      renderer.xr.enabled = false;
      onSessionChange(false);
    });
    await renderer.xr.setSession(session);
    onSessionChange(true);
    return true;
  } catch {
    renderer.xr.enabled = false;
    onSessionChange(false);
    return false;
  }
}
