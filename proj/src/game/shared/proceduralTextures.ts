import * as THREE from 'three';

function hash2D(x: number, y: number, seed: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Procedural mineral/rock albedo + bump maps so geological formations show strata,
 * pitted basalt vesicles, or granular fractures instead of flat untextured polygons.
 */
export function createProceduralRockTextures(
  seed: number,
  baseHex = 0x8a7d72,
  veinHex = 0xc5b8a8,
): { albedoMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const baseColor = new THREE.Color(baseHex);
  const veinColor = new THREE.Color(veinHex);

  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    // Sedimentary strata horizontal modulation + fracture warp
    const warp = Math.sin(y * 0.09 + seed * 0.1) * 3.5;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const strata = 0.5 + 0.5 * Math.sin((y + warp + Math.sin(x * 0.04) * 5) * 0.24);
      const grain = hash2D(x * 0.45, y * 0.45, seed);
      const pit = hash2D(x * 0.14, y * 0.14, seed + 17);

      const mixFactor = Math.max(0, Math.min(1, strata * 0.42 + grain * 0.28 + (pit > 0.88 ? 0.25 : 0)));
      const r = Math.round((baseColor.r * (1 - mixFactor * 0.35) + veinColor.r * mixFactor * 0.35) * 255);
      const g = Math.round((baseColor.g * (1 - mixFactor * 0.35) + veinColor.g * mixFactor * 0.35) * 255);
      const b = Math.round((baseColor.b * (1 - mixFactor * 0.35) + veinColor.b * mixFactor * 0.35) * 255);

      aImg.data[idx] = Math.max(0, Math.min(255, r));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      aImg.data[idx + 3] = 255;

      const bumpVal = Math.max(
        0,
        Math.min(255, Math.round((0.45 + strata * 0.24 + (grain - 0.5) * 0.32 - (pit < 0.12 ? 0.22 : 0)) * 255)),
      );
      bImg.data[idx] = bumpVal;
      bImg.data[idx + 1] = bumpVal;
      bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;

  return { albedoMap, bumpMap };
}

/**
 * Generates 3 faceted procedural rock BufferGeometries matching the 3 primary rock families:
 * - boulder: rounded displaced dodecahedron with flat base seating
 * - stratified: stepped sedimentary/layered outcrop block
 * - angularSlab: fractured angular basalt/evaporite shard
 */
export function buildProceduralRockGeometries(seed = 101): {
  boulder: THREE.BufferGeometry;
  stratified: THREE.BufferGeometry;
  angularSlab: THREE.BufferGeometry;
} {
  const sculpt = (
    base: THREE.BufferGeometry,
    seedOffset: number,
    mode: 'boulder' | 'stratified' | 'slab',
  ): THREE.BufferGeometry => {
    const geom = base.toNonIndexed();
    const pos = geom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const n1 = Math.sin(x * 3.1 + seedOffset) * Math.cos(z * 2.9 - seedOffset * 0.5);
      const n2 = Math.cos(y * 4.3 + x * 2.1 + seedOffset * 0.25);

      if (mode === 'boulder') {
        const factor = 1 + n1 * 0.16 + n2 * 0.1;
        x *= factor;
        y *= factor * 0.78;
        z *= factor;
        if (y < -0.35) y = -0.35 + (y + 0.35) * 0.3;
      } else if (mode === 'stratified') {
        const layerStep = Math.round((y + 0.6) * 4) / 4 - 0.6;
        const ledge = 1 + Math.sin(layerStep * 9.0 + seedOffset) * 0.16;
        x *= ledge * (1.12 + n1 * 0.08);
        z *= ledge * (0.94 + n2 * 0.08);
        y = y * 0.85 + layerStep * 0.18;
      } else {
        // angularSlab
        const shear = x * 0.18 + z * 0.12;
        x *= 1.15 + n1 * 0.22;
        z *= 0.68 + n2 * 0.15;
        y = y * 0.92 + shear;
      }
      pos.setXYZ(i, x, y, z);
    }
    geom.computeVertexNormals();
    return geom;
  };

  const boulder = sculpt(new THREE.DodecahedronGeometry(1.0, 1), seed * 0.13, 'boulder');
  const stratified = sculpt(new THREE.IcosahedronGeometry(1.0, 1), seed * 0.27, 'stratified');
  const angularSlab = sculpt(new THREE.OctahedronGeometry(1.0, 1), seed * 0.41, 'slab');

  return { boulder, stratified, angularSlab };
}
