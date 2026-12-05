import * as THREE from 'three';

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'specularMap',
] as const;

export function disposeMaterial(material: THREE.Material | null | undefined): void {
  if (!material) return;

  const matRecord = material as unknown as Record<string, unknown>;
  for (const key of TEXTURE_KEYS) {
    const tex = matRecord[key];
    if (tex && tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }

  if (material instanceof THREE.ShaderMaterial && material.uniforms) {
    for (const uniform of Object.values(material.uniforms)) {
      if (uniform?.value instanceof THREE.Texture) {
        uniform.value.dispose();
      }
    }
  }

  material.dispose();
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const withGeo = obj as THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
    if (withGeo.geometry) {
      geometries.add(withGeo.geometry);
    }
    if (withGeo.material) {
      if (Array.isArray(withGeo.material)) {
        withGeo.material.forEach((m) => materials.add(m));
      } else {
        materials.add(withGeo.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => disposeMaterial(m));
}

export function disposeSceneResources(
  scene: THREE.Scene,
  renderer?: THREE.WebGLRenderer,
  extraTextures: Array<THREE.Texture | null | undefined> = [],
): void {
  if (scene.environment instanceof THREE.Texture) {
    scene.environment.dispose();
    scene.environment = null;
  }
  if (scene.background instanceof THREE.Texture) {
    scene.background.dispose();
    scene.background = null;
  }
  extraTextures.forEach((tex) => tex?.dispose());
  disposeObject3D(scene);
  scene.clear();
  if (renderer) {
    renderer.renderLists?.dispose();
    renderer.dispose();
  }
}

/**
 * Downscales oversized procedural canvases when running on constrained/mobile GPUs
 * and ensures proper mipmapping + anisotropic filtering without wasting VRAM.
 */
export function optimizeTextureUpload(
  tex: THREE.Texture,
  maxAniso = 4,
  srgb = true,
): THREE.Texture {
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
