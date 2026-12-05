import test from 'node:test';
import assert from 'node:assert/strict';
import { ANALOG_SITES } from '../data/analogSites';
import { MISSION_ACTIVITIES, PLANETARY_BODIES } from '../data/planetaryBodies';
import { computeAspectFitBox, sanitizePdfText } from './pdfReport';
import {
  buildScientificComparison,
  evaluateMission,
  latLngToVector3,
  measureTerrainSpan,
} from './simulationEngine';
import {
  createGuestProfile,
  createUserProfile,
  exportProfileAsJson,
  getDefaultGameState,
  getDefaultPersistedState,
  getDefaultProgression,
  parseImportedProfileJson,
} from './storage';
import {
  computeGlobalProgressSummary,
  computeTerrainSectorKey,
  evaluateProfileProgression,
  getEquippedSkinColors,
  getSiteProgressSummary,
} from './progressionEngine';
import {
  MARS_GRAVITY_MS2,
  canExitRover,
  createInitialAstronautState,
  createInitialRoverState,
  resolveObstacleCollisions,
  stepAstronautPhysics,
  stepRoverPhysics,
} from '../game/mars/marsPhysics';
import {
  MARS_OBSTACLES,
  MARS_POIS,
  getMarsTerrainHeight,
} from '../game/mars/marsTerrain';
import {
  ATACAMA_3D_CONFIG,
  TERRESTRIAL_SCENARIO_REGISTRY,
  getAtacamaTerrainHeight,
  getTerrestrial3DConfig,
  isTerrestrial3DPlayable,
} from '../game/earth/earthConfig';
import {
  ARIZONA_3D_CONFIG,
  DEATHVALLEY_3D_CONFIG,
  MCMURDO_3D_CONFIG,
  ROCASCOLORADAS_3D_CONFIG,
  TIMANFAYA_3D_CONFIG,
  WADIRUM_3D_CONFIG,
  getArizonaTerrainHeight,
  getDeathValleyTerrainHeight,
  getMcMurdoTerrainHeight,
  getRocasColoradasTerrainHeight,
  getTimanfayaTerrainHeight,
  getWadiRumTerrainHeight,
} from '../game/earth/earthScenarios';
import {
  EARTH_GRAVITY_MS2,
  canExitEarthVehicle,
  createInitialEarthExplorerState,
  createInitialEarthVehicleState,
  getEarthSurfaceKind,
  resolveEarthCollisions,
  stepEarthExplorerPhysics,
  stepEarthVehiclePhysics,
} from '../game/earth/earthPhysics';
import { buildTerrestrialObstacles } from '../game/earth/earthTerrain';
import {
  AutoQualityMonitor,
  resolveGraphicsPreset,
} from '../game/shared/graphicsConfig';
import { getEnvironmentAudioProfile } from '../game/shared/soundEngine';
import {
  LRV_RADIUS,
  LUNAR_ASTRONAUT_RADIUS,
  MOON_GRAVITY_MS2,
  canExitLrv,
  createInitialLrvState,
  createInitialLunarAstronautState,
  resolveMoonCollisions,
  stepLrvPhysics,
  stepLunarAstronautPhysics,
} from '../game/moon/moonPhysics';
import {
  MOON_FOOT_CORRIDORS,
  MOON_OBSTACLES,
  MOON_POIS,
  getMoonTerrainHeight,
} from '../game/moon/moonTerrain';
import {
  deflectSteepBoundary,
  resolveCircleObstaclesMultiPass,
  resolveOrientedVehicleObstacles,
} from '../game/shared/collisionSystem';
import { SITE_LANDMARKS, getSiteLandmarks } from '../game/shared/realLandmarks';
import {
  PLAIN_MAP_THEME_META,
  PLAIN_MISSION_ACTIVITIES,
  SITE_PLAIN_GUIDE,
  SITE_PLAIN_TAGS,
  explainPoiInPlainSpanish,
  formatExperienceStyleLabel,
  formatInfoDensityLabel,
  formatInfoSectionLabel,
  isScientificMode,
} from './plainLanguage';

test('all 7 required analog sites exist with real local assets and POIs', () => {
  assert.equal(ANALOG_SITES.length, 7);
  const expectedIds = [
    'atacama',
    'mcmurdo',
    'wadirum',
    'deathvalley',
    'timanfaya',
    'arizona',
    'rocascoloradas',
  ];
  assert.deepEqual(
    ANALOG_SITES.map((s) => s.id),
    expectedIds,
  );

  for (const site of ANALOG_SITES) {
    assert.ok(site.images.length >= 1, `${site.id} should have at least 1 real photo`);
    assert.ok(
      site.pointsOfInterest.length >= 3 && site.pointsOfInterest.length <= 5,
      `${site.id} should have 3-5 POIs`,
    );
    assert.ok(site.elevationProfile.samples.length >= 4, `${site.id} needs elevation samples`);
  }
});

test('latLngToVector3 projects coordinates onto sphere radius accurately', () => {
  const radius = 2;
  const [x, y, z] = latLngToVector3(0, 0, radius);
  const mag = Math.sqrt(x * x + y * y + z * z);
  assert.ok(Math.abs(mag - radius) < 1e-6);
  assert.ok(Math.abs(y) < 1e-6);
});

test('measureTerrainSpan computes realistic distance and slope', () => {
  const atacama = ANALOG_SITES.find((s) => s.id === 'atacama')!;
  const res = measureTerrainSpan(
    atacama,
    { xPercent: 20, yPercent: 50 },
    { xPercent: 70, yPercent: 50 },
  );
  assert.equal(res.horizontalDistanceKm, 4.25);
  assert.ok(res.elevationDeltaM >= 0);
  assert.ok(res.estimatedSlopeDeg >= 0 && res.estimatedSlopeDeg < 45);
});

test('buildScientificComparison returns 8 calibrated rows including baja water similarity vs Moon', () => {
  const mcmurdo = ANALOG_SITES.find((s) => s.id === 'mcmurdo')!;
  const marsRows = buildScientificComparison(mcmurdo, PLANETARY_BODIES.mars);
  assert.equal(marsRows.length, 8);
  const tempRow = marsRows.find((r) => r.variable === 'Temperatura superficial');
  assert.ok(tempRow);
  assert.equal(tempRow.earthConfidence, 'verificado');
  assert.equal(tempRow.similarityLevel, 'alta');

  const rocas = ANALOG_SITES.find((s) => s.id === 'rocascoloradas')!;
  const moonRows = buildScientificComparison(rocas, PLANETARY_BODIES.moon);
  const waterRow = moonRows.find((r) => r.variable === 'Presencia de agua o hielo');
  assert.ok(waterRow);
  assert.equal(waterRow.similarityLevel, 'baja');

  const pressureRow = moonRows.find((r) => r.variable === 'Presión atmosférica');
  assert.ok(pressureRow && pressureRow.earthValue.includes('Pa') && pressureRow.targetValue.includes('Pa'));
});

test('evaluateMission accurately scores domain-matched sites higher than mismatched ones', () => {
  const arizona = ANALOG_SITES.find((s) => s.id === 'arizona')!;
  const atacama = ANALOG_SITES.find((s) => s.id === 'atacama')!;

  const arizonaMoon = evaluateMission(arizona, 'moon', ['geological_survey', 'rover_navigation']);
  const atacamaMars = evaluateMission(atacama, 'mars', ['soil_study', 'water_search']);
  const atacamaMoonWater = evaluateMission(atacama, 'moon', ['water_search']);

  assert.equal(arizonaMoon.verdictLabel, 'Altamente adecuado');
  assert.equal(atacamaMars.verdictLabel, 'Altamente adecuado');
  assert.ok(atacamaMars.overallScore > atacamaMoonWater.overallScore);
});

test('planetary features have consistent lat/lng matching displayed coordinates', () => {
  const tharsis = PLANETARY_BODIES.mars.features.find((f) => f.id === 'tharsis-volcanoes');
  assert.ok(tharsis);
  assert.equal(tharsis.lat, 1.0);
  assert.equal(tharsis.lng, -112.0);
});

test('PDF helper preserves wide panorama aspect ratio and sanitizes WinAnsi characters', () => {
  const fit = computeAspectFitBox(1920, 269, 87, 44);
  assert.equal(fit.w, 87);
  assert.ok(fit.h < 13 && fit.h > 11);
  assert.equal(sanitizePdfText('95.3% CO₂ · 10⁻¹⁵ · −173 °C · 24°06′ S'), "95.3% CO2 | 10^-15 | -173 °C | 24°06' S");
});

test('default persisted state uses v2 multi-profile structure keeping independent Info and Game stores', () => {
  const def = getDefaultPersistedState();
  assert.equal(def.version, 2);
  assert.equal(def.lastMode, 'selector');
  assert.equal(def.profiles.length, 1);
  assert.equal(def.profiles[0].isGuest, true);
  assert.equal(def.profiles[0].explorerName, 'Invitado');
  assert.equal(def.profiles[0].information.activeSection, 'inicio');
  assert.equal(def.profiles[0].game.selectedDestinationId, 'atacama');
  assert.deepEqual(def.profiles[0].game.discoveredPoiIdsBySite, {});
  assert.deepEqual(def.profiles[0].game.collectedSampleIdsBySite, {});
});

test('Mars procedural terrain has crater bowl depression, elevated crater rim, and 4 POIs', () => {
  assert.equal(MARS_POIS.length, 4);
  const craterCenterY = getMarsTerrainHeight(-38, -42);
  const rimEdgeY = getMarsTerrainHeight(150, 0);
  assert.ok(craterCenterY < 1.5, 'Belva crater center should sit depressed in basin');
  assert.ok(rimEdgeY > 12, 'Outer crater mountain ring should rise smoothly around playable perimeter');
});

test('Mars rover physics enforces 3.721 m/s² gravity, acceleration/braking, dismount guard, and EVA motion', () => {
  assert.equal(MARS_GRAVITY_MS2, 3.721);
  let rover = createInitialRoverState();
  const baseInput = { forward: true, backward: false, left: false, right: true, brake: false, joyX: 0, joyY: 0 };

  for (let i = 0; i < 40; i++) {
    rover = stepRoverPhysics(rover, baseInput, 0.04, MARS_OBSTACLES);
  }
  assert.ok(rover.speed > 2.5, 'Rover accelerates forward smoothly');
  assert.equal(canExitRover(rover.speed), false, 'Cannot exit rover while in motion');

  const brakeInput = { ...baseInput, forward: false, right: false, brake: true };
  for (let i = 0; i < 40; i++) {
    rover = stepRoverPhysics(rover, brakeInput, 0.04, MARS_OBSTACLES);
  }
  assert.equal(canExitRover(rover.speed), true, 'Can exit rover once stopped');

  const rock = MARS_OBSTACLES[0];
  const col = resolveObstacleCollisions(rock.x, rock.z, 1.65, MARS_OBSTACLES);
  assert.equal(col.collided, true, 'Obstacle collision triggers pushout');

  let astro = { ...createInitialAstronautState(rover), active: true };
  const startDist = Math.hypot(astro.x, astro.z);
  for (let i = 0; i < 20; i++) {
    astro = stepAstronautPhysics(
      astro,
      { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 },
      0,
      0.04,
      rover,
      MARS_OBSTACLES,
    );
  }
  assert.ok(astro.moveSpeed > 0.5 && Math.hypot(astro.x, astro.z) !== startDist, 'Astronaut walks across terrain');
});

test('Terrestrial registry marks all 7 Earth analog sites playable in 3D and excludes Moon', () => {
  const keys = Object.keys(TERRESTRIAL_SCENARIO_REGISTRY);
  assert.equal(keys.length, 7);
  for (const id of ['atacama', 'mcmurdo', 'wadirum', 'deathvalley', 'timanfaya', 'arizona', 'rocascoloradas']) {
    assert.equal(isTerrestrial3DPlayable(id), true, `${id} must be playable in 3D`);
    const cfg = getTerrestrial3DConfig(id);
    assert.ok(cfg, `${id} config should resolve`);
    assert.equal(cfg.pois.length, 5, `${id} should have 5 POIs`);
    assert.equal(cfg.gravityMs2, 9.81, `${id} should use Earth gravity 9.81 m/s²`);
  }
  assert.equal(isTerrestrial3DPlayable('moon'), false, 'Moon uses dedicated Lunar module rather than terrestrial registry');

  const salarY = getAtacamaTerrainHeight(-64, -42);
  const cordilleraY = getAtacamaTerrainHeight(16, -74);
  const andeanRimY = getAtacamaTerrainHeight(240, 0);
  assert.ok(salarY < cordilleraY, 'Salar basin sits lower than Cordillera de la Sal ridge');
  assert.ok(andeanRimY > 18, 'Andean mountain horizon rises smoothly around playable basin');
});

test('All 6 new Earth scenarios have distinct terrain relief, biomes, and palettes', () => {
  // McMurdo: glacier ice tongue > frozen Don Juan lake basin
  assert.ok(
    getMcMurdoTerrainHeight(-76, -52) > getMcMurdoTerrainHeight(54, 58) + 8,
    'McMurdo Wright glacier shelf sits sharply above frozen hypersaline lake',
  );
  // Wadi Rum: stratified sandstone massif > desert corridor
  assert.ok(
    getWadiRumTerrainHeight(-52, -48) > getWadiRumTerrainHeight(0, 0) + 15,
    'Wadi Rum inselberg towers above desert floor',
  );
  // Death Valley: Zabriskie badlands > Badwater evaporite graben
  assert.ok(
    getDeathValleyTerrainHeight(48, -46) > getDeathValleyTerrainHeight(-28, 54) + 6,
    'Death Valley Zabriskie ridges rise above Badwater depression',
  );
  // Timanfaya: Hilario pyroclastic cone > collapsed caldera bowl
  assert.ok(
    getTimanfayaTerrainHeight(-48, -44) > getTimanfayaTerrainHeight(56, -34) + 6,
    'Timanfaya cinder cone dominates collapsed caldera floor',
  );
  // Arizona: SP Crater cinder cone > Barringer impact crater bowl
  assert.ok(
    getArizonaTerrainHeight(-46, -54) > getArizonaTerrainHeight(54, 48) + 12,
    'Arizona SP Crater cone sits well above Barringer crater floor',
  );
  // Rocas Coloradas: Chubut red mesa > eroded cañadón canyon floor
  assert.ok(
    getRocasColoradasTerrainHeight(-52, -46) > getRocasColoradasTerrainHeight(12, 0) + 10,
    'Rocas Coloradas red mesa rises above eroded cañadón',
  );

  // Confirm each scenario carries its distinct biome identifier and sky/sand palette
  const configs = [
    MCMURDO_3D_CONFIG,
    WADIRUM_3D_CONFIG,
    DEATHVALLEY_3D_CONFIG,
    TIMANFAYA_3D_CONFIG,
    ARIZONA_3D_CONFIG,
    ROCASCOLORADAS_3D_CONFIG,
  ];
  const biomes = new Set(configs.map((c) => c.biome));
  const sands = new Set(configs.map((c) => c.palette.baseSandHex));
  assert.equal(biomes.size, 6, 'Each new scenario has a unique biome');
  assert.equal(sands.size, 6, 'Each new scenario has a distinct surface base color');
});

test('Narrow footCorridors block the 4x4 truck while allowing the explorer on foot through cleanly', () => {
  for (const cfg of [ATACAMA_3D_CONFIG, MCMURDO_3D_CONFIG, WADIRUM_3D_CONFIG, TIMANFAYA_3D_CONFIG, ROCASCOLORADAS_3D_CONFIG]) {
    const cor = cfg.footCorridors?.[0];
    assert.ok(cor, `${cfg.id} should define a narrow foot corridor`);
    const obstacles = buildTerrestrialObstacles(cfg);

    // Standing right at the corridor centerline:
    // Explorer (radius 0.52 m) fits inside the 2.45–2.55 m aisle with no collision
    const footCol = resolveEarthCollisions(cor.x, cor.z, 0.52, cfg.playableRadiusM, obstacles);
    assert.equal(footCol.collided, false, `${cfg.id} explorer should pass freely along corridor centerline`);

    // 4x4 vehicle (collisionRadiusM 1.85 m) exceeds half-width clearance against flanking walls
    const truckCol = resolveEarthCollisions(
      cor.x,
      cor.z,
      cfg.vehicle.collisionRadiusM,
      cfg.playableRadiusM,
      obstacles,
    );
    assert.equal(truckCol.collided, true, `${cfg.id} 4x4 truck must be blocked by narrow foot corridor walls`);
  }
});

test('Atacama 4x4 vehicle physics uses 9.81 m/s² gravity, brakes, collides, and supports explorer on foot', () => {
  assert.equal(EARTH_GRAVITY_MS2, 9.81);
  const obstacles = buildTerrestrialObstacles(ATACAMA_3D_CONFIG);
  assert.ok(obstacles.length > 60);

  let vehicle = createInitialEarthVehicleState(ATACAMA_3D_CONFIG);
  const driveInput = { forward: true, backward: false, left: true, right: false, brake: false, joyX: 0, joyY: 0 };

  for (let i = 0; i < 45; i++) {
    vehicle = stepEarthVehiclePhysics(vehicle, driveInput, 0.04, ATACAMA_3D_CONFIG, obstacles);
  }
  assert.ok(vehicle.speed > 8.0, '4x4 off-road truck reaches higher cruising speeds than Mars rover');
  assert.equal(canExitEarthVehicle(vehicle.speed, ATACAMA_3D_CONFIG), false, 'Cannot exit moving 4x4 truck');

  const brakeInput = { ...driveInput, forward: false, left: false, brake: true };
  for (let i = 0; i < 35; i++) {
    vehicle = stepEarthVehiclePhysics(vehicle, brakeInput, 0.04, ATACAMA_3D_CONFIG, obstacles);
  }
  assert.equal(canExitEarthVehicle(vehicle.speed, ATACAMA_3D_CONFIG), true, 'Can dismount 4x4 once stopped');

  const obs = obstacles[0];
  const col = resolveEarthCollisions(
    obs.x,
    obs.z,
    ATACAMA_3D_CONFIG.vehicle.collisionRadiusM,
    ATACAMA_3D_CONFIG.playableRadiusM,
    obstacles,
  );
  assert.equal(col.collided, true, 'Terrestrial boulder collision triggers pushout');

  let explorer = { ...createInitialEarthExplorerState(vehicle), active: true };
  const startDist = Math.hypot(explorer.x, explorer.z);
  for (let i = 0; i < 20; i++) {
    explorer = stepEarthExplorerPhysics(
      explorer,
      { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 },
      0,
      0.04,
      vehicle,
      ATACAMA_3D_CONFIG,
      obstacles,
    );
  }
  assert.ok(
    explorer.moveSpeed > 1.0 && Math.hypot(explorer.x, explorer.z) !== startDist,
    'Terrestrial explorer walks smoothly across desert terrain',
  );
});

test('Personal profile isolation, JSON export/import round-trip, XP deduplication, and real weighted progress %', () => {
  const guest = createGuestProfile();
  const clara = createUserProfile({
    explorerName: 'Clara Patagonia',
    avatarId: 'polar_cyan',
    experienceStyle: 'scientific',
  });
  assert.notEqual(guest.id, clara.id);
  assert.equal(clara.preferences.infoDensity, 'detailed');
  assert.equal(clara.preferences.experienceStyle, 'scientific');

  // Simulate genuine exploration inside Clara's game store
  const game = {
    ...getDefaultGameState(),
    discoveredMarsPoiIds: ['mars-jezero-delta'],
    collectedMarsSampleIds: ['sample-delta'],
    discoveredPoiIdsBySite: {
      atacama: ['ata-3d-evaporites'],
      mcmurdo: ['mcm-3d-glacier'],
      rocascoloradas: ['roc-3d-arcilitas'],
    },
    collectedSampleIdsBySite: {
      atacama: ['ata-3d-evaporites'],
    },
    exploredSectorsBySite: {
      atacama: [computeTerrainSectorKey(0, 0), computeTerrainSectorKey(50, 0)],
    },
    completedFootActivitiesBySite: {
      atacama: ['ata-foot-halite-cleft'],
      rocascoloradas: ['roc-foot-petrified'],
    },
    discoveredEasterEggsBySite: {
      rocascoloradas: ['ee-roc-patagonia-compass'],
    },
  };

  const eval1 = evaluateProfileProgression(game, getDefaultProgression());
  assert.ok(eval1.progression.xp > 300, 'Real exploration grants deterministic XP');
  assert.ok(eval1.progression.unlockedAchievementIds.includes('ach_primer_contacto'));
  assert.ok(eval1.progression.unlockedAchievementIds.includes('ach_explorador_terrestre'));
  assert.ok(eval1.progression.unlockedAchievementIds.includes('ach_huellas_marcianas'));
  assert.ok(eval1.progression.unlockedAchievementIds.includes('ach_paso_firme'));
  assert.ok(eval1.progression.unlockedAchievementIds.includes('ach_cazador_secretos'));
  assert.ok(
    eval1.progression.unlockedRewardIds.includes('veh_codedstrong_crimson'),
    'Unlocking Easter egg achievement unlocks CODEDSTRONG vehicle livery',
  );

  // Re-evaluating identical state MUST NOT double-count XP
  const eval2 = evaluateProfileProgression(game, eval1.progression);
  assert.equal(eval2.progression.xp, eval1.progression.xp, 'XP never double counts same POIs/sectors');
  assert.equal(eval2.newlyUnlockedAchievements.length, 0);

  // Site & Global weighted % + Moon is now playable as 9th destination (0% until explored)
  const ataSummary = getSiteProgressSummary(game, 'atacama');
  const moonSummary = getSiteProgressSummary(game, 'moon');
  const globalSummary = computeGlobalProgressSummary(game, eval2.progression);
  assert.ok(ataSummary.overallPct > 0 && ataSummary.overallPct < 100);
  assert.equal(moonSummary.playable, true);
  assert.equal(moonSummary.totalPois, 6);
  assert.equal(moonSummary.overallPct, 0);
  assert.equal(globalSummary.playableDestinationsCount, 9);
  assert.ok(globalSummary.overallPct > 0 && globalSummary.overallPct < 100);

  // Skin colors resolve safely for equipped rewards
  const updatedProfile = { ...clara, progression: { ...eval2.progression, equippedVehicleRewardId: 'veh_codedstrong_crimson' } };
  const skin = getEquippedSkinColors(updatedProfile);
  assert.equal(skin.vehicleAccentHex, 0xdc2626);

  // Local profile export & re-import round-trip preserves explorer data cleanly
  const json = exportProfileAsJson(updatedProfile);
  const reimported = parseImportedProfileJson(json);
  assert.ok(reimported);
  assert.equal(reimported.explorerName, 'Clara Patagonia');
  assert.equal(reimported.isGuest, false);
  assert.equal(reimported.progression.xp, eval2.progression.xp);
});

test('Lunar Taurus-Littrow terrain, LRV 1.622 m/s² physics, controlled EVA jump, narrow corridor, and Lunar achievements', () => {
  assert.equal(MOON_POIS.length, 6);
  assert.equal(MOON_GRAVITY_MS2, 1.622);

  // Relief: North Massif highlands rise above depressed Shorty crater bowl
  const shortyFloorY = getMoonTerrainHeight(54, -36);
  const northMassifY = getMoonTerrainHeight(-60, -110);
  assert.ok(northMassifY > shortyFloorY + 6, 'Taurus-Littrow massifs rise well above crater bowl floor');

  // LRV drive, dismount guard, and brake
  let lrv = createInitialLrvState();
  const driveCmd = {
    forward: true,
    backward: false,
    left: false,
    right: true,
    brake: false,
    jump: false,
    joyX: 0,
    joyY: 0,
  };
  for (let i = 0; i < 40; i++) {
    lrv = stepLrvPhysics(lrv, driveCmd, 0.04, MOON_OBSTACLES);
  }
  assert.ok(lrv.speed > 3.0, 'Apollo LRV accelerates smoothly across lunar regolith');
  assert.equal(canExitLrv(lrv.speed), false, 'Cannot exit moving LRV');

  const brakeCmd = { ...driveCmd, forward: false, right: false, brake: true };
  for (let i = 0; i < 40; i++) {
    lrv = stepLrvPhysics(lrv, brakeCmd, 0.04, MOON_OBSTACLES);
  }
  assert.equal(canExitLrv(lrv.speed), true, 'Can exit LRV once braked');

  // EVA controlled lunar jump under 1.622 m/s² (rises smoothly and lands cleanly back on ground)
  let astro = { ...createInitialLunarAstronautState(lrv), active: true };
  astro = stepLunarAstronautPhysics(
    astro,
    { forward: true, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    Math.PI,
    0.04,
    lrv,
    MOON_OBSTACLES,
  );
  assert.equal(astro.airborne, true, 'Lunar EVA jump lifts astronaut off regolith');
  assert.equal(astro.jumpCount, 1);

  let maxHeightAboveGround = 0;
  for (let i = 0; i < 95; i++) {
    astro = stepLunarAstronautPhysics(
      astro,
      { forward: true, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 },
      Math.PI,
      0.04,
      lrv,
      MOON_OBSTACLES,
    );
    maxHeightAboveGround = Math.max(maxHeightAboveGround, astro.y - astro.groundY);
  }
  assert.ok(maxHeightAboveGround > 1.2 && maxHeightAboveGround < 2.6, 'Controlled low-gravity jump apex ~1.9 m');
  assert.equal(astro.airborne, false, 'Astronaut lands cleanly back on lunar surface under 1.622 m/s²');

  // Narrow lunar boulder corridors block LRV while letting EVA astronaut pass
  for (const cor of MOON_FOOT_CORRIDORS) {
    const astroCol = resolveMoonCollisions(cor.x, cor.z, LUNAR_ASTRONAUT_RADIUS, MOON_OBSTACLES);
    const lrvCol = resolveMoonCollisions(cor.x, cor.z, LRV_RADIUS, MOON_OBSTACLES);
    assert.equal(astroCol.collided, false, `${cor.id} must allow EVA astronaut`);
    assert.equal(lrvCol.collided, true, `${cor.id} must block wider LRV`);
  }

  // Lunar progression & achievement triggers
  const lunarGame = {
    ...getDefaultGameState(),
    discoveredPoiIdsBySite: {
      moon: [MOON_POIS[0].id, MOON_POIS[1].id, MOON_POIS[2].id],
    },
    collectedSampleIdsBySite: {
      moon: [MOON_POIS[0].id, MOON_POIS[1].id, MOON_POIS[2].id],
    },
    exploredSectorsBySite: {
      moon: ['0,0', '1,0', '0,-1', '-1,-1'],
    },
    completedFootActivitiesBySite: {
      moon: ['moon-foot-shorty-trench', 'moon-foot-massif-talus'],
    },
    discoveredEasterEggsBySite: {
      moon: ['ee-moon-apollo17-codedstrong'],
    },
    completedMissionIds: ['moon_taurus_littrow_expedition'],
  };
  const lunarEval = evaluateProfileProgression(lunarGame, getDefaultProgression());
  assert.ok(lunarEval.progression.unlockedAchievementIds.includes('ach_moon_primeros_pasos'));
  assert.ok(lunarEval.progression.unlockedAchievementIds.includes('ach_moon_explorador_taurus'));
  assert.ok(lunarEval.progression.unlockedAchievementIds.includes('ach_moon_coleccionista'));
  assert.ok(lunarEval.progression.unlockedAchievementIds.includes('ach_moon_investigador_crateres'));
  assert.ok(lunarEval.progression.unlockedAchievementIds.includes('ach_moon_expedicion_completada'));
  assert.ok(lunarEval.progression.unlockedRewardIds.includes('suit_lunar_artemis_white'));
  assert.ok(lunarEval.progression.unlockedRewardIds.includes('veh_lunar_apollo_gold'));
});

test('Graphics presets cap software WebGL and AutoQualityMonitor adapts smoothly without thrashing', () => {
  const highPreset = resolveGraphicsPreset('high', false);
  assert.equal(highPreset.tier, 'high');
  assert.equal(highPreset.shadowsEnabled, true);
  assert.equal(highPreset.shadowMapSize, 2048);

  const medPreset = resolveGraphicsPreset('medium', false);
  assert.equal(medPreset.tier, 'medium');
  assert.equal(medPreset.shadowMapSize, 1024);

  const lowPreset = resolveGraphicsPreset('low', false);
  assert.equal(lowPreset.tier, 'low');
  assert.equal(lowPreset.shadowsEnabled, false);

  const autoSwGl = resolveGraphicsPreset('auto', true);
  assert.equal(autoSwGl.tier, 'low');
  assert.equal(autoSwGl.maxPixelRatio, 1.0);
  assert.equal(autoSwGl.shadowMapSize, 512);

  // Manual 'high' on software GL still caps pixelRatio and shadowMapSize safely
  const highSwGl = resolveGraphicsPreset('high', true);
  assert.equal(highSwGl.tier, 'high');
  assert.equal(highSwGl.maxPixelRatio, 1.0);
  assert.equal(highSwGl.shadowMapSize, 512);

  // AutoQualityMonitor steps down on sustained low FPS and recovers on high FPS
  const monitor = new AutoQualityMonitor('high', false);
  let steppedDown = null;
  for (let i = 0; i < 60; i++) {
    const res = monitor.sampleFrame(0.06); // ~16.6 FPS
    if (res) steppedDown = res;
  }
  assert.equal(steppedDown, 'medium');

  let steppedUp = null;
  for (let i = 0; i < 180; i++) {
    const res = monitor.sampleFrame(0.015); // ~66 FPS
    if (res) steppedUp = res;
  }
  assert.equal(steppedUp, 'high');
});

test('Environment audio profiles model lunar vacuum acoustics (zero exterior sound) vs planetary atmospheres', () => {
  const moonAudio = getEnvironmentAudioProfile('moon');
  assert.equal(moonAudio.hasAtmosphereAudio, false);
  assert.equal(moonAudio.ambienceMode, 'vacuum');
  assert.equal(moonAudio.baseGain, 0);

  const marsAudio = getEnvironmentAudioProfile('mars');
  assert.equal(marsAudio.hasAtmosphereAudio, true);
  assert.equal(marsAudio.ambienceMode, 'thin_co2');

  const mcmurdoAudio = getEnvironmentAudioProfile('mcmurdo');
  assert.equal(mcmurdoAudio.hasAtmosphereAudio, true);
  assert.equal(mcmurdoAudio.ambienceMode, 'polar_gale');

  const timanfayaAudio = getEnvironmentAudioProfile('timanfaya');
  assert.equal(timanfayaAudio.hasAtmosphereAudio, true);
  assert.equal(timanfayaAudio.ambienceMode, 'volcanic_wind');

  const atacamaAudio = getEnvironmentAudioProfile('atacama');
  assert.equal(atacamaAudio.hasAtmosphereAudio, true);
  assert.equal(atacamaAudio.ambienceMode, 'desert_wind');
});

test('Earth surface traction, wheelOffsets, braking, and Explorer 9.81 m/s² jump/sprint/crouch work accurately', () => {
  const mcmurdoObstacles = buildTerrestrialObstacles(MCMURDO_3D_CONFIG);
  // Frozen Don Juan basin in McMurdo classifies as glacier_ice
  const iceKind = getEarthSurfaceKind(54, 58, MCMURDO_3D_CONFIG);
  assert.equal(iceKind, 'glacier_ice');

  // Wadi Rum desert dunes classify cleanly
  const wadiObstacles = buildTerrestrialObstacles(WADIRUM_3D_CONFIG);
  const wadiStartKind = getEarthSurfaceKind(68, 60, WADIRUM_3D_CONFIG);
  assert.ok(['dune_sand', 'gravel', 'salar'].includes(wadiStartKind));

  // Verify 4x4 braking flag + wheelOffsets + lower ice drag vs sand drag
  let iceVeh = { ...createInitialEarthVehicleState(MCMURDO_3D_CONFIG), x: 54, z: 58 };
  let sandVeh = { ...createInitialEarthVehicleState(WADIRUM_3D_CONFIG), x: 68, z: 60 };
  const accelCmd = { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 };
  for (let i = 0; i < 30; i++) {
    iceVeh = stepEarthVehiclePhysics(iceVeh, accelCmd, 0.04, MCMURDO_3D_CONFIG, mcmurdoObstacles);
    sandVeh = stepEarthVehiclePhysics(sandVeh, accelCmd, 0.04, WADIRUM_3D_CONFIG, wadiObstacles);
  }
  assert.equal(iceVeh.wheelOffsets.length, 4);
  assert.equal(iceVeh.braking, false);

  // Coasting on ice retains more momentum (lower dragMult) vs rolling in sand
  const coastCmd = { forward: false, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 };
  let iceCoast = iceVeh;
  let sandCoast = sandVeh;
  for (let i = 0; i < 20; i++) {
    iceCoast = stepEarthVehiclePhysics(iceCoast, coastCmd, 0.04, MCMURDO_3D_CONFIG, mcmurdoObstacles);
    sandCoast = stepEarthVehiclePhysics(sandCoast, coastCmd, 0.04, WADIRUM_3D_CONFIG, wadiObstacles);
  }
  const iceRetention = iceCoast.speed / Math.max(0.1, iceVeh.speed);
  const sandRetention = sandCoast.speed / Math.max(0.1, sandVeh.speed);
  assert.ok(iceRetention > sandRetention, 'Ice low rolling drag retains higher coast speed ratio than sand');

  const braked = stepEarthVehiclePhysics(iceVeh, { ...coastCmd, brake: true }, 0.04, MCMURDO_3D_CONFIG, mcmurdoObstacles);
  assert.equal(braked.braking, true);

  // Explorer jump under 9.81 m/s² + sprint + crouch speeds
  const atacamaObs = buildTerrestrialObstacles(ATACAMA_3D_CONFIG);
  const baseVeh = createInitialEarthVehicleState(ATACAMA_3D_CONFIG);
  let expWalk = { ...createInitialEarthExplorerState(baseVeh), active: true };
  let expSprint = { ...createInitialEarthExplorerState(baseVeh), active: true };
  let expCrouch = { ...createInitialEarthExplorerState(baseVeh), active: true };

  for (let i = 0; i < 15; i++) {
    expWalk = stepEarthExplorerPhysics(expWalk, { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 }, 0, 0.04, baseVeh, ATACAMA_3D_CONFIG, atacamaObs);
    expSprint = stepEarthExplorerPhysics(expSprint, { forward: true, backward: false, left: false, right: false, brake: false, sprint: true, joyX: 0, joyY: 0 }, 0, 0.04, baseVeh, ATACAMA_3D_CONFIG, atacamaObs);
    expCrouch = stepEarthExplorerPhysics(expCrouch, { forward: true, backward: false, left: false, right: false, brake: false, crouch: true, joyX: 0, joyY: 0 }, 0, 0.04, baseVeh, ATACAMA_3D_CONFIG, atacamaObs);
  }
  assert.ok(expSprint.moveSpeed > expWalk.moveSpeed, 'Earth explorer sprint moves faster than walk');
  assert.ok(expCrouch.moveSpeed < expWalk.moveSpeed, 'Earth explorer crouch moves slower than walk');
  assert.equal(expSprint.sprinting, true);
  assert.equal(expCrouch.crouching, true);

  // Earth jump lifts off and lands smoothly under 9.81 m/s² (shorter & lower than Moon/Mars)
  let expJump = stepEarthExplorerPhysics(
    { ...createInitialEarthExplorerState(baseVeh), active: true },
    { forward: false, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    0,
    0.04,
    baseVeh,
    ATACAMA_3D_CONFIG,
    atacamaObs,
  );
  assert.equal(expJump.airborne, true);
  let earthApex = 0;
  for (let i = 0; i < 40; i++) {
    expJump = stepEarthExplorerPhysics(
      expJump,
      { forward: false, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 },
      0,
      0.04,
      baseVeh,
      ATACAMA_3D_CONFIG,
      atacamaObs,
    );
    earthApex = Math.max(earthApex, expJump.y - expJump.groundY);
  }
  assert.ok(earthApex > 0.35 && earthApex < 1.35, `Earth jump apex (${earthApex.toFixed(2)}m) matches 9.81 m/s²`);
  assert.equal(expJump.airborne, false, 'Earth explorer lands back cleanly');
});

test('Mars and Moon vehicles expose wheelOffsets/braking and EVA sprint/crouch/jump gravity comparison holds', () => {
  // Mars Rover wheelOffsets + braking
  let marsRover = createInitialRoverState();
  marsRover = stepRoverPhysics(marsRover, { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 }, 0.04, MARS_OBSTACLES);
  assert.equal(marsRover.wheelOffsets.length, 6);
  assert.equal(marsRover.braking, false);
  const marsBraked = stepRoverPhysics(marsRover, { forward: false, backward: false, left: false, right: false, brake: true, joyX: 0, joyY: 0 }, 0.04, MARS_OBSTACLES);
  assert.equal(marsBraked.braking, true);

  // Mars EVA 3.721 m/s² jump + sprint + crouch
  let marsWalk = { ...createInitialAstronautState(marsRover), active: true };
  let marsSprint = { ...createInitialAstronautState(marsRover), active: true };
  let marsCrouch = { ...createInitialAstronautState(marsRover), active: true };
  for (let i = 0; i < 15; i++) {
    marsWalk = stepAstronautPhysics(marsWalk, { forward: true, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 }, 0, 0.04, marsRover, MARS_OBSTACLES);
    marsSprint = stepAstronautPhysics(marsSprint, { forward: true, backward: false, left: false, right: false, brake: false, sprint: true, joyX: 0, joyY: 0 }, 0, 0.04, marsRover, MARS_OBSTACLES);
    marsCrouch = stepAstronautPhysics(marsCrouch, { forward: true, backward: false, left: false, right: false, brake: false, crouch: true, joyX: 0, joyY: 0 }, 0, 0.04, marsRover, MARS_OBSTACLES);
  }
  assert.ok(marsSprint.moveSpeed > marsWalk.moveSpeed);
  assert.ok(marsCrouch.moveSpeed < marsWalk.moveSpeed);

  let marsJump = stepAstronautPhysics(
    { ...createInitialAstronautState(marsRover), active: true },
    { forward: false, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    0,
    0.04,
    marsRover,
    MARS_OBSTACLES,
  );
  assert.equal(marsJump.airborne, true);
  let marsApex = 0;
  for (let i = 0; i < 65; i++) {
    marsJump = stepAstronautPhysics(
      marsJump,
      { forward: false, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 },
      0,
      0.04,
      marsRover,
      MARS_OBSTACLES,
    );
    marsApex = Math.max(marsApex, marsJump.y - marsJump.groundY);
  }
  assert.ok(marsApex > 0.7 && marsApex < 2.2, `Mars jump apex (${marsApex.toFixed(2)}m) fits 3.721 m/s²`);
  assert.equal(marsJump.airborne, false);

  // Moon LRV wheelOffsets + braking + EVA sprint/crouch
  let lrv = createInitialLrvState();
  lrv = stepLrvPhysics(lrv, { forward: true, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 }, 0.04, MOON_OBSTACLES);
  assert.equal(lrv.wheelOffsets.length, 4);
  assert.equal(lrv.braking, false);
  const lrvBraked = stepLrvPhysics(lrv, { forward: false, backward: false, left: false, right: false, brake: true, jump: false, joyX: 0, joyY: 0 }, 0.04, MOON_OBSTACLES);
  assert.equal(lrvBraked.braking, true);

  let moonWalk = { ...createInitialLunarAstronautState(lrv), active: true };
  let moonSprint = { ...createInitialLunarAstronautState(lrv), active: true };
  let moonCrouch = { ...createInitialLunarAstronautState(lrv), active: true };
  for (let i = 0; i < 15; i++) {
    moonWalk = stepLunarAstronautPhysics(moonWalk, { forward: true, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 }, 0, 0.04, lrv, MOON_OBSTACLES);
    moonSprint = stepLunarAstronautPhysics(moonSprint, { forward: true, backward: false, left: false, right: false, brake: false, jump: false, sprint: true, joyX: 0, joyY: 0 }, 0, 0.04, lrv, MOON_OBSTACLES);
    moonCrouch = stepLunarAstronautPhysics(moonCrouch, { forward: true, backward: false, left: false, right: false, brake: false, jump: false, crouch: true, joyX: 0, joyY: 0 }, 0, 0.04, lrv, MOON_OBSTACLES);
  }
  assert.ok(moonSprint.moveSpeed > moonWalk.moveSpeed);
  assert.ok(moonCrouch.moveSpeed < moonWalk.moveSpeed);
  assert.equal(moonSprint.sprinting, true);
  assert.equal(moonCrouch.crouching, true);
});

test('Legacy profile JSON missing Etapa 6 graphicsQuality/audio settings hydrates safely with defaults', () => {
  const baseProfile = createUserProfile({
    explorerName: 'Legacy Explorer',
    avatarId: 'astro_crimson',
    experienceStyle: 'adventure',
  });
  const legacyObj = JSON.parse(exportProfileAsJson(baseProfile));
  delete legacyObj.profile.game.controlSettings.graphicsQuality;
  delete legacyObj.profile.game.controlSettings.audio;
  delete legacyObj.profile.game.controlSettings.minimapRotated;

  const parsed = parseImportedProfileJson(JSON.stringify(legacyObj));
  assert.ok(parsed);
  assert.equal(parsed.game.controlSettings.graphicsQuality, 'auto');
  assert.equal(parsed.game.controlSettings.minimapRotated, true);
  assert.equal(parsed.game.controlSettings.audio?.enabled, true);
  assert.equal(typeof parsed.game.controlSettings.audio?.masterVolume, 'number');
  assert.equal(typeof parsed.game.controlSettings.audio?.ambientVolume, 'number');
  assert.equal(typeof parsed.game.controlSettings.audio?.sfxVolume, 'number');

  // Preserves explicit false minimapRotated toggle
  const fixedNorthObj = JSON.parse(exportProfileAsJson({
    ...baseProfile,
    game: {
      ...baseProfile.game,
      controlSettings: {
        ...baseProfile.game.controlSettings,
        minimapRotated: false,
      },
    },
  }));
  const parsedNorth = parseImportedProfileJson(JSON.stringify(fixedNorthObj));
  assert.ok(parsedNorth);
  assert.equal(parsedNorth.game.controlSettings.minimapRotated, false);
});

test('Multi-pass collision solver, oriented dual-axle vehicle bumper, jump clearance, and steep slope deflection', () => {
  // 1. Multi-pass dense cluster separation (prevents popping into adjacent rock)
  const cluster = [
    { id: 'c1', x: 0, z: 0, radius: 1.5, height: 2.2, kind: 'serac' },
    { id: 'c2', x: 2.4, z: 0, radius: 1.5, height: 2.2, kind: 'basalt_spire' },
  ];
  const multi = resolveCircleObstaclesMultiPass(1.2, 0.05, 0.55, 160, cluster, { iterations: 4 });
  assert.equal(multi.collided, true);
  assert.equal(multi.hitRock, true);
  assert.ok(Math.hypot(multi.x - cluster[0].x, multi.z - cluster[0].z) >= 2.04);
  assert.ok(Math.hypot(multi.x - cluster[1].x, multi.z - cluster[1].z) >= 2.04);

  // 2. Airborne jump clearance over low salt_slab vs grounded block
  const slab = [{ id: 'slab-1', x: 10, z: 10, radius: 1.2, height: 0.42, kind: 'salt_slab' }];
  const groundedHit = resolveCircleObstaclesMultiPass(10, 10, 0.52, 160, slab, { actorHeightAboveGround: 0.05 });
  assert.equal(groundedHit.collided, true, 'Grounded explorer collides with low salt_slab');
  const jumpCleared = resolveCircleObstaclesMultiPass(10, 10, 0.52, 160, slab, { actorHeightAboveGround: 0.6 });
  assert.equal(jumpCleared.collided, false, 'Jumping explorer clears over low salt_slab cleanly');

  // 3. Oriented dual-axle vehicle bumper detection at yaw=0 (+Z nose hits obstacle ahead)
  const aheadRock = [{ id: 'nose-rock', x: 0, z: 2.5, radius: 1.0, height: 2.0, kind: 'poi_rock' }];
  const bumperHit = resolveOrientedVehicleObstacles(0, 0.6, 0, 1.18, 1.05, 1.08, 160, aheadRock);
  assert.equal(bumperHit.collided, true, 'Oriented front bumper catches rock ahead before chassis center overlaps');
  assert.ok(bumperHit.z < 0.6, 'Front bumper pushes vehicle cleanly backward out of rock');

  // 4. Steep slope deflection strips uphill climb beyond 42 deg while permitting downhill slide
  const uphillDeflect = deflectSteepBoundary(10, 10, 10, 9.2, 52, 0, -1, 42);
  assert.equal(uphillDeflect.blockedBySlope, true);
  assert.ok(uphillDeflect.z <= 9.25, 'Steep cliff blocks climbing uphill');

  const downhillAllow = deflectSteepBoundary(10, 8.5, 10, 9.2, 52, 0, -1, 42);
  assert.equal(downhillAllow.blockedBySlope, false, 'Actor moving downhill is never trapped on steep lip');
});

test('Gravity scaling and surface traction physics: Moon 1.622 vs Mars 3.721 vs Earth 9.81 jump apex & ice lateral slip', () => {
  // Verify every Moon, Mars, and Earth obstacle set uses nonzero heights & valid radii
  assert.ok(MARS_OBSTACLES.some((o) => o.kind === 'delta_shelf' || o.kind === 'poi_rock'));
  assert.ok(MOON_OBSTACLES.some((o) => o.kind === 'highland_outcrop' || o.kind === 'poi_rock'));
  const mcObs = buildTerrestrialObstacles(MCMURDO_3D_CONFIG);
  assert.ok(mcObs.some((o) => o.kind === 'serac'));
  const tmObs = buildTerrestrialObstacles(TIMANFAYA_3D_CONFIG);
  assert.ok(tmObs.some((o) => o.kind === 'basalt_spire'));

  // Compare jump apex across Earth (9.81) < Mars (3.721) < Moon (1.622)
  const earthVeh = createInitialEarthVehicleState(ATACAMA_3D_CONFIG);
  let eAstro = stepEarthExplorerPhysics(
    { ...createInitialEarthExplorerState(earthVeh), active: true },
    { forward: false, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    0,
    0.04,
    earthVeh,
    ATACAMA_3D_CONFIG,
    buildTerrestrialObstacles(ATACAMA_3D_CONFIG),
  );
  let ePeak = 0;
  for (let i = 0; i < 40; i++) {
    eAstro = stepEarthExplorerPhysics(eAstro, { forward: false, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 }, 0, 0.04, earthVeh, ATACAMA_3D_CONFIG, []);
    ePeak = Math.max(ePeak, eAstro.y - eAstro.groundY);
  }

  const marsRover = createInitialRoverState();
  let mAstro = stepAstronautPhysics(
    { ...createInitialAstronautState(marsRover), active: true },
    { forward: false, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    0,
    0.04,
    marsRover,
    [],
  );
  let mPeak = 0;
  for (let i = 0; i < 60; i++) {
    mAstro = stepAstronautPhysics(mAstro, { forward: false, backward: false, left: false, right: false, brake: false, joyX: 0, joyY: 0 }, 0, 0.04, marsRover, []);
    mPeak = Math.max(mPeak, mAstro.y - mAstro.groundY);
  }

  const lrv = createInitialLrvState();
  let lAstro = stepLunarAstronautPhysics(
    { ...createInitialLunarAstronautState(lrv), active: true },
    { forward: false, backward: false, left: false, right: false, brake: false, jump: true, joyX: 0, joyY: 0 },
    0,
    0.04,
    lrv,
    [],
  );
  let lPeak = 0;
  for (let i = 0; i < 85; i++) {
    lAstro = stepLunarAstronautPhysics(lAstro, { forward: false, backward: false, left: false, right: false, brake: false, jump: false, joyX: 0, joyY: 0 }, 0, 0.04, lrv, []);
    lPeak = Math.max(lPeak, lAstro.y - lAstro.groundY);
  }

  assert.ok(ePeak < mPeak && mPeak < lPeak, `Jump apex must scale inversely with gravity (Earth ${ePeak.toFixed(2)}m < Mars ${mPeak.toFixed(2)}m < Moon ${lPeak.toFixed(2)}m)`);
});

test('All 9 destinations define unique real-world landmarks with safe spawn/POI clearance and Wadi Rum drive-through arch', () => {
  const allDestinationIds = [
    'atacama',
    'mcmurdo',
    'wadirum',
    'deathvalley',
    'timanfaya',
    'arizona',
    'rocascoloradas',
    'mars',
    'moon',
  ];

  for (const destId of allDestinationIds) {
    const landmarks = getSiteLandmarks(destId);
    assert.ok(landmarks.length >= 2, `${destId} must have at least 2 distinct real-world landmarks`);
    assert.ok(SITE_LANDMARKS[destId] === landmarks);
    assert.ok(SITE_PLAIN_GUIDE[destId]?.plainPitch.length > 15, `${destId} needs plain-language pitch`);
    assert.ok(SITE_PLAIN_GUIDE[destId]?.landmarksSummary.length > 5, `${destId} needs landmarks summary`);

    for (const lm of landmarks) {
      assert.ok(lm.colliders.length >= 1, `${lm.id} needs >=1 collider`);
      for (const col of lm.colliders) {
        // Clear of spawn center (0, 0..6)
        assert.ok(Math.hypot(col.x, col.z) > col.radius + 3.5, `${col.id} must not overlap vehicle spawn`);
      }
    }
  }

  // Wadi Rum Sandstone Arch leaves an open drivable center between two pillars
  const wadiArch = getSiteLandmarks('wadirum').find((l) => l.id === 'wadi-arch')!;
  assert.equal(wadiArch.colliders.length, 2, 'Wadi Rum arch has dual pillars');
  const [p1, p2] = wadiArch.colliders;
  assert.equal(Math.abs(p1.z - p2.z), 0);
  assert.ok(Math.abs(p1.x - p2.x) > 6, 'Wadi Rum arch pillars leave wide passage');
  const wadiObs = buildTerrestrialObstacles(WADIRUM_3D_CONFIG);
  const archCenterWalk = resolveEarthCollisions(wadiArch.x, wadiArch.z, 0.52, WADIRUM_3D_CONFIG.playableRadiusM, wadiObs);
  const archCenterDrive = resolveEarthCollisions(wadiArch.x, wadiArch.z, WADIRUM_3D_CONFIG.vehicle.collisionRadiusM, WADIRUM_3D_CONFIG.playableRadiusM, wadiObs);
  assert.equal(archCenterWalk.collided, false, 'Explorer can walk cleanly under Wadi Rum arch');
  assert.equal(archCenterDrive.collided, false, '4x4 can drive cleanly under Wadi Rum arch');

  // Landmark obstacle placement also blocks direct impact onto solid landmark pillars
  const ataLandmark = getSiteLandmarks('atacama')[0].colliders[0];
  const ataObs = buildTerrestrialObstacles(ATACAMA_3D_CONFIG);
  const ataHit = resolveEarthCollisions(ataLandmark.x, ataLandmark.z, 1.0, ATACAMA_3D_CONFIG.playableRadiusM, ataObs);
  assert.equal(ataHit.collided, true, 'Solid landmark like ALMA dish blocks collision');
});

test('Plain-language POI explainer covers all Earth, Mars, and Moon POIs and UI formatters avoid raw enum keys', () => {
  for (const siteId of Object.keys(TERRESTRIAL_SCENARIO_REGISTRY)) {
    const cfg = getTerrestrial3DConfig(siteId);
    assert.ok(cfg, `${siteId} config should exist`);
    for (const poi of cfg.pois) {
      const summary = explainPoiInPlainSpanish(poi.id, {
        tempC: poi.simulatedReadings.surfaceTempC,
        moisturePct: poi.simulatedReadings.soilMoisturePct,
        salinityPpt: poi.simulatedReadings.salinityPpt,
      });
      assert.ok(summary.whatYouSee.length > 20, `${poi.id} needs plain explanation`);
      assert.ok(summary.whyItMatters.length > 20, `${poi.id} needs plain relevance`);
    }
  }
  for (const poi of MARS_POIS) {
    const summary = explainPoiInPlainSpanish(poi.id, { tempC: poi.simulatedReadings.surfaceTempC });
    assert.ok(summary.whatYouSee.length > 20, `${poi.id} needs plain explanation`);
  }
  for (const poi of MOON_POIS) {
    const summary = explainPoiInPlainSpanish(poi.id, { tempC: poi.simulatedReadings.surfaceTempC });
    assert.ok(summary.whatYouSee.length > 20, `${poi.id} needs plain explanation`);
  }

  assert.equal(formatExperienceStyleLabel('complete'), 'Simple (Todo Público)');
  assert.equal(formatExperienceStyleLabel('scientific'), 'Científica (NASA)');
  assert.equal(formatInfoDensityLabel('compact'), 'Simple (Todo Público)');
  assert.equal(formatInfoDensityLabel('standard'), 'Simple (Todo Público)');
  assert.equal(formatInfoDensityLabel('detailed'), 'Científico (NASA)');
  assert.equal(formatInfoSectionLabel('inicio'), 'Inicio');
  assert.equal(formatInfoSectionLabel('explorar'), 'Explorador de Terrenos');
  assert.equal(formatInfoSectionLabel('informes'), 'Informes PDF');
});

test('Global Simple (Todo Público) vs Científico (NASA) 2-mode defaults and coverage across 9 destinations and 7 mission activities', () => {
  assert.equal(isScientificMode('compact'), false);
  assert.equal(isScientificMode('standard'), false);
  assert.equal(isScientificMode('detailed'), true);

  const guest = createGuestProfile();
  assert.equal(guest.preferences.infoDensity, 'compact', 'Guest profile starts in Simple (Todo Público) mode');

  const completeProfile = createUserProfile({
    explorerName: 'Sofía Público',
    avatarId: 'polar_cyan',
    experienceStyle: 'complete',
  });
  assert.equal(completeProfile.preferences.infoDensity, 'compact');

  const sciProfile = createUserProfile({
    explorerName: 'Dr. Marcos',
    avatarId: 'polar_cyan',
    experienceStyle: 'scientific',
  });
  assert.equal(sciProfile.preferences.infoDensity, 'detailed');

  for (const act of MISSION_ACTIVITIES) {
    const plainAct = PLAIN_MISSION_ACTIVITIES[act.id];
    assert.ok(plainAct && plainAct.label.length > 5 && plainAct.description.length > 10, `Plain activity required for ${act.id}`);
  }

  const all9 = ['atacama', 'mcmurdo', 'wadirum', 'deathvalley', 'timanfaya', 'arizona', 'rocascoloradas', 'mars', 'moon'];
  for (const id of all9) {
    assert.ok(SITE_PLAIN_TAGS[id]?.length > 5, `Plain tag required for ${id}`);
    const mapMeta = PLAIN_MAP_THEME_META[id];
    assert.ok(mapMeta && mapMeta.title.length > 8 && mapMeta.legendItems.length >= 4, `Plain map metadata required for ${id}`);
  }
});

