import * as THREE from 'three';

export interface SiteLandmarkGroupRig {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

function createSignCanvasTexture(
  bgHex: string,
  borderHex: string,
  title: string,
  subtitle: string,
  accentHex = '#fbbf24',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 108);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 174);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createApolloFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const stripeH = 160 / 13;
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#f8fafc';
    ctx.fillRect(0, i * stripeH, 256, stripeH + 1);
  }
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 106, stripeH * 7);
  ctx.fillStyle = '#ffffff';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6; c++) {
      ctx.fillRect(10 + c * 16, 8 + r * 15, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createColorSwatchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const colors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#f8fafc', '#1e293b'];
  const w = 256 / colors.length;
  colors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(idx * w, 0, w + 1, 128);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds authentic real-world 3D landmarks unique to each of the 9 destinations,
 * properly grounded on `heightFn(x, z)` and fully tracked for WebGL disposal.
 */
export function createDestinationLandmarks3D(
  siteId: string,
  heightFn: (x: number, z: number) => number,
): SiteLandmarkGroupRig {
  const group = new THREE.Group();
  group.name = `real_landmarks_${siteId}`;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const animHooks: Array<(elapsedSec: number) => void> = [];

  const whiteMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.45 }),
  );
  const darkSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.72 }),
  );
  const solarMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.6 }),
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9, metalness: 0.04 }),
  );
  const concreteMat = track(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92, metalness: 0.05 }),
  );

  // --------------------------------------------------------------------------
  // 1. ATACAMA: ALMA Radio Telescope Dish + NASA ARADS Drilling Tripod + Halite Crusts
  // --------------------------------------------------------------------------
  if (siteId === 'atacama') {
    const alma = new THREE.Group();
    const gy = heightFn(22, -4);
    alma.position.set(22, gy - 0.15, -4);

    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.9, 0.4, 12)), concreteMat);
    pad.position.y = 0.2;
    pad.receiveShadow = true;
    alma.add(pad);

    const baseTower = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.05, 1.45, 2.35, 10)),
      whiteMetalMat,
    );
    baseTower.position.y = 1.45;
    baseTower.castShadow = true;
    alma.add(baseTower);

    const yoke = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 1.35, 1.4)), darkSteelMat);
    yoke.position.y = 2.85;
    yoke.castShadow = true;
    alma.add(yoke);

    // Parabolic dish assembly tilted toward sky
    const dishPivot = new THREE.Group();
    dishPivot.position.set(0, 3.45, 0);
    dishPivot.rotation.set(-0.62, -0.45, 0);

    const dishProfile = [
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(0.95, 0.16),
      new THREE.Vector2(1.9, 0.56),
      new THREE.Vector2(2.65, 1.12),
    ];
    const dishGeo = track(new THREE.LatheGeometry(dishProfile, 24));
    const dishMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.28,
        metalness: 0.32,
        side: THREE.DoubleSide,
      }),
    );
    const dishMesh = new THREE.Mesh(dishGeo, dishMat);
    dishMesh.castShadow = true;
    dishMesh.receiveShadow = true;
    dishPivot.add(dishMesh);

    const strutGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 2.15, 6));
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const strut = new THREE.Mesh(strutGeo, darkSteelMat);
      strut.position.set(Math.cos(ang) * 0.95, 1.35, Math.sin(ang) * 0.95);
      strut.rotation.z = Math.cos(ang) * 0.46;
      strut.rotation.x = -Math.sin(ang) * 0.46;
      dishPivot.add(strut);
    }
    const subReflector = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.16, 0.28, 12)),
      whiteMetalMat,
    );
    subReflector.position.set(0, 2.25, 0);
    dishPivot.add(subReflector);

    alma.add(dishPivot);
    group.add(alma);

    // NASA ARADS Soil Drill Tripod (-14, 2)
    const arads = new THREE.Group();
    arads.position.set(-14, heightFn(-14, 2) - 0.05, 2);
    const goldMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.65 }),
    );
    const legGeo = track(new THREE.CylinderGeometry(0.035, 0.045, 1.75, 6));
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(legGeo, darkSteelMat);
      leg.position.set(Math.cos(ang) * 0.45, 0.82, Math.sin(ang) * 0.45);
      leg.rotation.z = Math.cos(ang) * 0.28;
      leg.rotation.x = -Math.sin(ang) * 0.28;
      leg.castShadow = true;
      arads.add(leg);
    }
    const sensorBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.36, 0.48)), goldMat);
    sensorBox.position.y = 1.62;
    sensorBox.castShadow = true;
    arads.add(sensorBox);
    const solar = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.04, 0.56)), solarMat);
    solar.position.set(0, 1.92, -0.15);
    solar.rotation.x = 0.42;
    arads.add(solar);
    group.add(arads);
  }

  // --------------------------------------------------------------------------
  // 2. MCMURDO: Orange Antarctic Polar Refuge Hut + Wind Mast + Bamboo Trail Flags
  // --------------------------------------------------------------------------
  if (siteId === 'mcmurdo') {
    const hut = new THREE.Group();
    hut.position.set(-18, heightFn(-18, -6) - 0.15, -6);
    hut.rotation.y = 0.45;

    const orangeHullMat = track(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36, metalness: 0.28 }),
    );
    const glassMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 }),
    );

    // 4 steel stilts lifting refuge above snowdrift
    const stiltGeo = track(new THREE.CylinderGeometry(0.11, 0.14, 1.05, 8));
    [
      [-1.55, -1.2],
      [1.55, -1.2],
      [-1.55, 1.2],
      [1.55, 1.2],
    ].forEach(([sx, sz]) => {
      const stilt = new THREE.Mesh(stiltGeo, darkSteelMat);
      stilt.position.set(sx, 0.45, sz);
      stilt.castShadow = true;
      hut.add(stilt);
    });

    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(4.1, 0.22, 3.2)), darkSteelMat);
    deck.position.y = 0.95;
    deck.castShadow = true;
    hut.add(deck);

    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(3.75, 2.05, 2.85)), orangeHullMat);
    cabin.position.y = 2.08;
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    hut.add(cabin);

    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(3.95, 0.24, 3.05)), whiteMetalMat);
    roof.position.y = 3.16;
    roof.castShadow = true;
    hut.add(roof);

    const windowFront = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.65, 0.08)), glassMat);
    windowFront.position.set(0, 2.25, 1.44);
    hut.add(windowFront);

    const roofSolar = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.06, 1.2)), solarMat);
    roofSolar.position.set(-0.4, 3.38, 0.2);
    roofSolar.rotation.x = 0.28;
    hut.add(roofSolar);

    group.add(hut);

    // Katabatic Weather Mast + Spinning Anemometer (16, -8)
    const mast = new THREE.Group();
    mast.position.set(16, heightFn(16, -8) - 0.1, -8);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.11, 4.1, 8)), whiteMetalMat);
    pole.position.y = 2.05;
    pole.castShadow = true;
    mast.add(pole);

    const loggerBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.52, 0.35)), orangeHullMat);
    loggerBox.position.set(0, 1.4, 0.18);
    mast.add(loggerBox);

    const spinner = new THREE.Group();
    spinner.position.y = 4.12;
    const armGeo = track(new THREE.BoxGeometry(0.8, 0.03, 0.03));
    const arm1 = new THREE.Mesh(armGeo, darkSteelMat);
    const arm2 = new THREE.Mesh(armGeo, darkSteelMat);
    arm2.rotation.y = Math.PI / 2;
    spinner.add(arm1, arm2);
    mast.add(spinner);
    group.add(mast);

    animHooks.push((t) => {
      spinner.rotation.y = t * 4.5;
    });

    // Antarctic Orange Bamboo Route Trail Flags along glacier approach (visual, slim)
    const flagPoleGeo = track(new THREE.CylinderGeometry(0.02, 0.025, 1.35, 6));
    const flagClothGeo = track(new THREE.BoxGeometry(0.36, 0.22, 0.02));
    [
      [-12, -16],
      [-24, -22],
      [-36, -28],
      [14, -18],
      [28, -26],
    ].forEach(([fx, fz]) => {
      const fg = new THREE.Group();
      fg.position.set(fx, heightFn(fx, fz), fz);
      const fp = new THREE.Mesh(flagPoleGeo, woodMat);
      fp.position.y = 0.65;
      fg.add(fp);
      const fc = new THREE.Mesh(flagClothGeo, orangeHullMat);
      fc.position.set(0.18, 1.18, 0);
      fg.add(fc);
      group.add(fg);
    });
  }

  // --------------------------------------------------------------------------
  // 3. WADI RUM: Drive-Under Natural Sandstone Arch + AMADEE Solar Comm Mast
  // --------------------------------------------------------------------------
  if (siteId === 'wadirum') {
    const sandstoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0xa1442c, roughness: 0.92, metalness: 0.04 }),
    );
    const bandMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd9875b, roughness: 0.88, metalness: 0.04 }),
    );
    const archGroup = new THREE.Group();
    const baseY = Math.min(heightFn(-24.2, -4), heightFn(-15.8, -4));
    archGroup.position.set(-20, baseY - 0.3, -4);

    // West & East Sandstone Legs matching colliders (-24.2, -4) and (-15.8, -4)
    const legColGeo = track(new THREE.DodecahedronGeometry(1.85, 1));
    for (const side of [-4.2, 4.2]) {
      const lower = new THREE.Mesh(legColGeo, sandstoneMat);
      lower.position.set(side, 1.4, 0);
      lower.scale.set(1.05, 1.15, 1.05);
      lower.castShadow = true;
      lower.receiveShadow = true;
      archGroup.add(lower);

      const upper = new THREE.Mesh(legColGeo, bandMat);
      upper.position.set(side * 0.9, 3.6, 0);
      upper.scale.set(0.95, 1.1, 0.9);
      upper.castShadow = true;
      archGroup.add(upper);
    }

    // Elevated overhead sandstone arch span (clearance ~4.4 m!)
    const spanBridge = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.15, 1.35, 9.6, 8)),
      sandstoneMat,
    );
    spanBridge.rotation.z = Math.PI / 2;
    spanBridge.position.set(0, 5.15, 0);
    spanBridge.scale.set(0.85, 1.0, 1.15);
    spanBridge.castShadow = true;
    spanBridge.receiveShadow = true;
    archGroup.add(spanBridge);

    const capStone = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.85, 2.4)), bandMat);
    capStone.position.set(0, 5.75, 0);
    capStone.castShadow = true;
    archGroup.add(capStone);
    group.add(archGroup);

    // AMADEE Solar Comm Relay Mast (16, 4)
    const mast = new THREE.Group();
    mast.position.set(16, heightFn(16, 4) - 0.08, 4);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.09, 3.7, 8)), whiteMetalMat);
    pole.position.y = 1.85;
    pole.castShadow = true;
    mast.add(pole);
    const orangeMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4, metalness: 0.4 }),
    );
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.55, 0.55)), orangeMat);
    box.position.y = 1.1;
    box.castShadow = true;
    mast.add(box);
    const solar = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.06, 0.85)), solarMat);
    solar.position.set(0, 2.7, 0.25);
    solar.rotation.x = 0.5;
    mast.add(solar);
    group.add(mast);
  }

  // --------------------------------------------------------------------------
  // 4. VALLE DE LA MUERTE: "BADWATER -86 m" Sign + Boardwalk + Sailing Stone & Furrow
  // --------------------------------------------------------------------------
  if (siteId === 'deathvalley') {
    const signGroup = new THREE.Group();
    signGroup.position.set(-16, heightFn(-16, 30) - 0.05, 30);
    signGroup.rotation.y = 0.55;

    const postGeo = track(new THREE.BoxGeometry(0.14, 2.35, 0.14));
    const p1 = new THREE.Mesh(postGeo, woodMat);
    p1.position.set(-0.95, 1.15, 0);
    p1.castShadow = true;
    const p2 = new THREE.Mesh(postGeo, woodMat);
    p2.position.set(0.95, 1.15, 0);
    p2.castShadow = true;
    signGroup.add(p1, p2);

    const signTex = track(
      createSignCanvasTexture('#452714', '#facc15', 'BADWATER −86 m', 'DEPRESIÓN SALINA · NIVEL DEL MAR'),
    );
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.3, 1.1, 0.12)),
      track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.72 })),
    );
    signBoard.position.set(0, 1.65, 0);
    signBoard.castShadow = true;
    signGroup.add(signBoard);

    // Timber boardwalk strips leading into the white salt basin
    const plankGeo = track(new THREE.BoxGeometry(2.2, 0.08, 0.42));
    for (let p = 0; p < 6; p++) {
      const plank = new THREE.Mesh(plankGeo, woodMat);
      plank.position.set(0, 0.06, 1.1 + p * 0.56);
      plank.receiveShadow = true;
      signGroup.add(plank);
    }
    group.add(signGroup);

    // Racetrack Playa Sailing Stone + Etched Mud Furrow (18, -14)
    const stoneGroup = new THREE.Group();
    const sy = heightFn(18, -14);
    stoneGroup.position.set(18, sy, -14);
    stoneGroup.rotation.y = 0.4;
    const stoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.88, metalness: 0.08 }),
    );
    const stone = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.85, 0)), stoneMat);
    stone.position.y = 0.38;
    stone.scale.set(1.2, 0.72, 0.95);
    stone.castShadow = true;
    stoneGroup.add(stone);

    // Recessed clay track furrow stretching behind stone
    const furrowMat = track(
      new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.96, metalness: 0.0 }),
    );
    const furrow = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.04, 10.5)), furrowMat);
    furrow.position.set(0, 0.03, -5.4);
    furrow.receiveShadow = true;
    stoneGroup.add(furrow);
    group.add(stoneGroup);
  }

  // --------------------------------------------------------------------------
  // 5. TIMANFAYA: Geothermal Sulfur Fumaroles + Animated Steam + ESA PANGAEA Board
  // --------------------------------------------------------------------------
  if (siteId === 'timanfaya') {
    const sulfurMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        emissive: 0x854d0e,
        emissiveIntensity: 0.25,
        roughness: 0.78,
      }),
    );
    const basaltVentMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.94, metalness: 0.06 }),
    );
    const glowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.4,
        roughness: 0.6,
      }),
    );
    const steamMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.36,
        roughness: 1.0,
        depthWrite: false,
      }),
    );
    const steamGeo = track(new THREE.SphereGeometry(0.45, 8, 8));
    const steamPuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];

    [
      { x: -18, z: -4 },
      { x: 20, z: -14 },
    ].forEach((pos, idx) => {
      const vent = new THREE.Group();
      const gy = heightFn(pos.x, pos.z);
      vent.position.set(pos.x, gy - 0.1, pos.z);

      const cone = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 1.55, 0.95, 9)), basaltVentMat);
      cone.position.y = 0.45;
      cone.castShadow = true;
      vent.add(cone);

      const sulfurRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.7, 0.22, 7, 12)), sulfurMat);
      sulfurRim.rotation.x = Math.PI / 2;
      sulfurRim.position.y = 0.9;
      vent.add(sulfurRim);

      const core = new THREE.Mesh(track(new THREE.CircleGeometry(0.48, 10)), glowMat);
      core.rotation.x = -Math.PI / 2;
      core.position.y = 0.88;
      vent.add(core);
      group.add(vent);

      // Lightweight rising steam puffs
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(steamGeo, steamMat);
        group.add(puff);
        steamPuffs.push({
          mesh: puff,
          baseX: pos.x,
          baseY: gy + 0.95,
          baseZ: pos.z,
          phase: idx * 1.4 + p * 0.25,
        });
      }
    });

    animHooks.push((t) => {
      for (let i = 0; i < steamPuffs.length; i++) {
        const sp = steamPuffs[i];
        const cycle = (t * 0.45 + sp.phase) % 1;
        sp.mesh.position.set(
          sp.baseX + Math.sin(t * 1.2 + i) * 0.25,
          sp.baseY + cycle * 3.4,
          sp.baseZ + Math.cos(t * 0.9 + i) * 0.2,
        );
        const s = 0.65 + cycle * 1.6;
        sp.mesh.scale.setScalar(s);
      }
    });

    // ESA PANGAEA Color Calibration Board (13, 6)
    const pangaea = new THREE.Group();
    pangaea.position.set(13, heightFn(13, 6) - 0.05, 6);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 8)), whiteMetalMat);
    pole.position.y = 0.85;
    pole.castShadow = true;
    pangaea.add(pole);
    const swatchTex = track(createColorSwatchTexture());
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.15, 0.58, 0.08)),
      track(new THREE.MeshStandardMaterial({ map: swatchTex, roughness: 0.4 })),
    );
    board.position.set(0, 1.48, 0);
    board.castShadow = true;
    pangaea.add(board);
    group.add(pangaea);
  }

  // --------------------------------------------------------------------------
  // 6. ARIZONA: Artemis JETT Lunar Night-Ops Camp + Barringer Rim Overlook Deck
  // --------------------------------------------------------------------------
  if (siteId === 'arizona') {
    // NASA Artemis JETT Camp (-22, 6)
    const camp = new THREE.Group();
    camp.position.set(-22, heightFn(-22, 6) - 0.12, 6);
    const tentMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.08 }),
    );
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(2.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      tentMat,
    );
    dome.position.y = 0.05;
    dome.castShadow = true;
    dome.receiveShadow = true;
    camp.add(dome);

    // Tall Night-Ops LED Floodlight Tower beside tent
    const towerPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 8)),
      darkSteelMat,
    );
    towerPole.position.set(1.85, 1.8, 1.1);
    towerPole.castShadow = true;
    camp.add(towerPole);
    const lampMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfde047,
        emissiveIntensity: 1.5,
      }),
    );
    const lampBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.25, 0.2)), lampMat);
    lampBar.position.set(1.85, 3.55, 1.1);
    camp.add(lampBar);
    group.add(camp);

    // Barringer Crater Rim Overlook Deck (28, 22) facing (54, 48)
    const deckGroup = new THREE.Group();
    deckGroup.position.set(28, heightFn(28, 22) - 0.1, 22);
    deckGroup.rotation.y = Math.atan2(54 - 28, 48 - 22);
    const platform = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.28, 2.8)), woodMat);
    platform.position.y = 0.25;
    platform.castShadow = true;
    platform.receiveShadow = true;
    deckGroup.add(platform);

    const railPostGeo = track(new THREE.BoxGeometry(0.1, 1.1, 0.1));
    [-1.6, 0, 1.6].forEach((rx) => {
      const rp = new THREE.Mesh(railPostGeo, darkSteelMat);
      rp.position.set(rx, 0.8, 1.25);
      deckGroup.add(rp);
    });
    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.08, 0.1)), darkSteelMat);
    topRail.position.set(0, 1.32, 1.25);
    deckGroup.add(topRail);

    const plaqueTex = track(
      createSignCanvasTexture('#1e293b', '#38bdf8', 'CRÁTER BARRINGER', 'IMPACTO METEORÍTICO · ANÁLOGO APOLLO', '#38bdf8'),
    );
    const plaque = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.5, 0.72, 0.08)),
      track(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })),
    );
    plaque.position.set(0, 1.15, 1.18);
    plaque.rotation.x = -0.45;
    deckGroup.add(plaque);
    group.add(deckGroup);
  }

  // --------------------------------------------------------------------------
  // 7. ROCAS COLORADAS: Petrified Araucaria Stone Trunks + Coastal Lookout Sign
  // --------------------------------------------------------------------------
  if (siteId === 'rocascoloradas') {
    const barkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x7c3b2c, roughness: 0.92, metalness: 0.04 }),
    );
    const heartMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.68, metalness: 0.08 }),
    );

    [
      { x: -20, z: 4, rot: 0.55, len: 3.1, r: 0.68 },
      { x: -18, z: 30, rot: -0.45, len: 2.8, r: 0.62 },
    ].forEach((log) => {
      const lg = new THREE.Group();
      lg.position.set(log.x, heightFn(log.x, log.z) + log.r * 0.42, log.z);
      lg.rotation.y = log.rot;

      const trunk = new THREE.Mesh(
        track(new THREE.CylinderGeometry(log.r * 0.88, log.r, log.len, 10)),
        barkMat,
      );
      trunk.rotation.z = Math.PI / 2;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      lg.add(trunk);

      const endCap = new THREE.Mesh(
        track(new THREE.CylinderGeometry(log.r * 0.72, log.r * 0.72, log.len + 0.04, 10)),
        heartMat,
      );
      endCap.rotation.z = Math.PI / 2;
      lg.add(endCap);
      group.add(lg);
    });

    // Golfo San Jorge Paleontological Marker (24, 10)
    const sign = new THREE.Group();
    sign.position.set(24, heightFn(24, 10) - 0.05, 10);
    sign.rotation.y = -0.45;
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.95, 0.14)), woodMat);
    post.position.y = 0.95;
    post.castShadow = true;
    sign.add(post);
    const sigTex = track(
      createSignCanvasTexture('#451a17', '#fca5a5', 'ROCAS COLORADAS', 'BOSQUE PETRIFICADO · CHUBUT', '#f87171'),
    );
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.85, 0.9, 0.1)),
      track(new THREE.MeshStandardMaterial({ map: sigTex, roughness: 0.7 })),
    );
    board.position.y = 1.48;
    board.castShadow = true;
    sign.add(board);
    group.add(sign);
  }

  // --------------------------------------------------------------------------
  // 8. MARTE (JEZERO): Ingenuity Helicopter + Perseverance Sample Tube Depot
  // --------------------------------------------------------------------------
  if (siteId === 'mars') {
    // Ingenuity Mars Helicopter at (14, -8)
    const ing = new THREE.Group();
    ing.position.set(14, heightFn(14, -8), -8);

    const goldFoilMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.82 }),
    );
    const carbonMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.55 }),
    );

    // 4 splayed carbon legs
    const legGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, carbonMat);
      leg.position.set(Math.cos(ang) * 0.24, 0.26, Math.sin(ang) * 0.24);
      leg.rotation.z = Math.cos(ang) * 0.58;
      leg.rotation.x = -Math.sin(ang) * 0.58;
      leg.castShadow = true;
      ing.add(leg);
    }

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.26, 0.28)), goldFoilMat);
    body.position.y = 0.54;
    body.castShadow = true;
    ing.add(body);

    const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8)), carbonMat);
    mast.position.y = 0.85;
    ing.add(mast);

    const rotorTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.015, 0.09)), carbonMat);
    rotorTop.position.y = 1.02;
    rotorTop.castShadow = true;
    ing.add(rotorTop);

    const rotorBot = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.015, 0.09)), carbonMat);
    rotorBot.position.y = 0.92;
    rotorBot.rotation.y = Math.PI * 0.42;
    rotorBot.castShadow = true;
    ing.add(rotorBot);

    const solarCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.02, 0.22)), solarMat);
    solarCap.position.y = 1.08;
    ing.add(solarCap);
    group.add(ing);

    animHooks.push((t) => {
      // Gentle idle wind twitch on Mars blades
      rotorTop.rotation.y = Math.sin(t * 0.7) * 0.08;
      rotorBot.rotation.y = Math.PI * 0.42 - Math.sin(t * 0.7) * 0.08;
    });

    // Three Forks Sample Tube Depot (-14, -10)
    const depot = new THREE.Group();
    depot.position.set(-14, heightFn(-14, -10), -10);
    const tubeMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }),
    );
    const tubeGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10));
    [
      [-0.45, -0.2, 0.2],
      [0.0, 0.15, 0.9],
      [0.42, -0.1, 1.5],
      [-0.25, 0.4, 2.1],
      [0.35, 0.38, 0.45],
    ].forEach(([tx, tz, rot]) => {
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.set(tx, 0.06, tz);
      tube.rotation.z = Math.PI / 2;
      tube.rotation.y = rot;
      tube.castShadow = true;
      depot.add(tube);
    });
    const stake = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6)),
      goldFoilMat,
    );
    stake.position.set(-0.75, 0.42, -0.5);
    depot.add(stake);
    group.add(depot);
  }

  // --------------------------------------------------------------------------
  // 9. LA LUNA (TAURUS-LITTROW): Apollo 17 Challenger LM Descent Stage + ALSEP & Flag
  // --------------------------------------------------------------------------
  if (siteId === 'moon') {
    const lm = new THREE.Group();
    lm.position.set(-16, heightFn(-16, -6) - 0.08, -6);
    lm.rotation.y = 0.52;

    const kaptonGoldMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 }),
    );
    const blackFoilMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.7 }),
    );
    const silverFoilMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.26, metalness: 0.82 }),
    );

    // Octagonal Gold Descent Stage Body
    const stageBody = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.65, 1.75, 1.55, 8)),
      kaptonGoldMat,
    );
    stageBody.position.y = 1.55;
    stageBody.castShadow = true;
    stageBody.receiveShadow = true;
    lm.add(stageBody);

    const upperRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.52, 1.65, 0.28, 8)),
      blackFoilMat,
    );
    upperRim.position.y = 2.42;
    upperRim.castShadow = true;
    lm.add(upperRim);

    const nozzle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.28, 0.56, 0.72, 14)),
      silverFoilMat,
    );
    nozzle.position.y = 0.52;
    nozzle.castShadow = true;
    lm.add(nozzle);

    // 4 Splayed Landing Struts & Circular Footpads
    const strutGeo = track(new THREE.CylinderGeometry(0.075, 0.085, 2.05, 8));
    const padGeo = track(new THREE.CylinderGeometry(0.45, 0.52, 0.12, 12));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const strut = new THREE.Mesh(strutGeo, kaptonGoldMat);
      strut.position.set(Math.cos(ang) * 1.9, 0.95, Math.sin(ang) * 1.9);
      strut.rotation.z = Math.cos(ang) * 0.54;
      strut.rotation.x = -Math.sin(ang) * 0.54;
      strut.castShadow = true;
      lm.add(strut);

      const pad = new THREE.Mesh(padGeo, kaptonGoldMat);
      pad.position.set(Math.cos(ang) * 2.45, 0.06, Math.sin(ang) * 2.45);
      pad.castShadow = true;
      pad.receiveShadow = true;
      lm.add(pad);
    }

    // Front Boarding Ladder
    const ladder = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 1.55, 0.08)), silverFoilMat);
    ladder.position.set(0, 1.15, 1.82);
    ladder.rotation.x = -0.35;
    lm.add(ladder);

    group.add(lm);

    // ALSEP Scientific Station & Apollo Lunar Flag (15, -4)
    const alsep = new THREE.Group();
    alsep.position.set(15, heightFn(15, -4) - 0.04, -4);
    alsep.rotation.y = -0.4;

    const flagPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.03, 0.035, 2.4, 8)),
      silverFoilMat,
    );
    flagPole.position.set(0.5, 1.2, 0);
    flagPole.castShadow = true;
    alsep.add(flagPole);

    const crossbar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 8)),
      silverFoilMat,
    );
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(1.06, 2.34, 0);
    alsep.add(crossbar);

    const flagTex = track(createApolloFlagTexture());
    const flagCloth = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.12, 0.68)),
      track(
        new THREE.MeshStandardMaterial({
          map: flagTex,
          roughness: 0.65,
          side: THREE.DoubleSide,
        }),
      ),
    );
    flagCloth.position.set(1.06, 1.99, 0);
    flagCloth.castShadow = true;
    alsep.add(flagCloth);

    // ALSEP Central Station + Retroreflector Array
    const alsepBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.44, 0.56)), whiteMetalMat);
    alsepBox.position.set(-0.45, 0.24, 0.15);
    alsepBox.castShadow = true;
    alsep.add(alsepBox);

    const retroPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.42, 0.1)), solarMat);
    retroPanel.position.set(-0.45, 0.62, 0.15);
    retroPanel.rotation.x = -0.5;
    alsep.add(retroPanel);

    group.add(alsep);
  }

  return {
    group,
    update: (elapsedSec: number) => {
      for (let i = 0; i < animHooks.length; i++) {
        animHooks[i](elapsedSec);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
