import {
  ACHIEVEMENTS_CATALOG,
  EASTER_EGGS_CATALOG,
  EXPLORER_LEVELS,
  FOOT_ACTIVITIES_BY_SITE,
  OPTIONAL_CHALLENGES,
  VISUAL_REWARDS_CATALOG,
  type ExplorerLevelDef,
} from '../data/progressionCatalog';
import { KNOWN_ANALOG_SITE_IDS } from '../data/siteIds';
import type { GameModeState, ProgressionState, UserProfile } from '../types/space';

export const PLAYABLE_3D_SITE_IDS = ['mars', 'moon', ...KNOWN_ANALOG_SITE_IDS] as const;

export const TERRESTRIAL_SITE_IDS = [...KNOWN_ANALOG_SITE_IDS];

/** Expected sector count per destination on a 45 m grid within ~185 m playable disc */
export const EXPECTED_TERRAIN_SECTORS_PER_SITE = 42;
export const SECTOR_GRID_SIZE_M = 45;

export const XP_VALUES = {
  POI_DISCOVER: 45,
  POI_INSPECT_FOOT: 25,
  SAMPLE_COLLECT: 65,
  MISSION_COMPLETE: 120,
  JOURNAL_NOTE: 20,
  SECTOR_EXPLORED: 12,
  PHOTO_CAPTURE: 25,
} as const;

export function computeTerrainSectorKey(x: number, z: number): string {
  const gx = Math.round(x / SECTOR_GRID_SIZE_M);
  const gz = Math.round(z / SECTOR_GRID_SIZE_M);
  return `${gx},${gz}`;
}

export function getLevelForXp(xp: number): {
  current: ExplorerLevelDef;
  next: ExplorerLevelDef | null;
  progressPct: number;
  xpToNext: number;
} {
  let current = EXPLORER_LEVELS[0];
  let next: ExplorerLevelDef | null = EXPLORER_LEVELS[1] || null;

  for (let i = 0; i < EXPLORER_LEVELS.length; i++) {
    if (xp >= EXPLORER_LEVELS[i].minXp) {
      current = EXPLORER_LEVELS[i];
      next = EXPLORER_LEVELS[i + 1] || null;
    }
  }

  if (!next) {
    return { current, next: null, progressPct: 100, xpToNext: 0 };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const gained = Math.max(0, xp - current.minXp);
  const progressPct = Math.min(100, Math.round((gained / span) * 100));
  return {
    current,
    next,
    progressPct,
    xpToNext: Math.max(0, next.minXp - xp),
  };
}

export interface SiteProgressSummary {
  siteId: string;
  playable: boolean;
  discoveredPois: number;
  totalPois: number;
  collectedSamples: number;
  totalSamples: number;
  footActivitiesDone: number;
  totalFootActivities: number;
  exploredSectors: number;
  expectedSectors: number;
  easterEggsFound: number;
  totalEasterEggs: number;
  missionCompleted: boolean;
  terrainPct: number;
  poiPct: number;
  samplesPct: number;
  overallPct: number;
}

const SITE_POI_TOTALS: Record<string, number> = {
  mars: 4,
  atacama: 5,
  mcmurdo: 5,
  wadirum: 5,
  deathvalley: 5,
  timanfaya: 5,
  arizona: 5,
  rocascoloradas: 5,
  moon: 6,
};

const SITE_MISSION_IDS: Record<string, string> = {
  mars: 'mars_sample_investigation',
  moon: 'moon_taurus_littrow_expedition',
  atacama: 'atacama_geological_investigation',
  mcmurdo: 'mcmurdo_cryogenic_investigation',
  wadirum: 'wadirum_stratigraphy_investigation',
  deathvalley: 'deathvalley_evaporite_investigation',
  timanfaya: 'timanfaya_basalt_investigation',
  arizona: 'arizona_impact_investigation',
  rocascoloradas: 'rocascoloradas_sediment_investigation',
};

export function getSiteProgressSummary(
  game: GameModeState,
  siteId: string,
): SiteProgressSummary {

  const totalPois = SITE_POI_TOTALS[siteId] || 5;
  const totalSamples = totalPois;
  const discoveredPois =
    siteId === 'mars'
      ? game.discoveredMarsPoiIds.length
      : (game.discoveredPoiIdsBySite[siteId] || []).length;
  const collectedSamples =
    siteId === 'mars'
      ? game.collectedMarsSampleIds.length
      : (game.collectedSampleIdsBySite[siteId] || []).length;

  const totalFootActivities = (FOOT_ACTIVITIES_BY_SITE[siteId] || []).length;
  const footActivitiesDone = (game.completedFootActivitiesBySite?.[siteId] || []).length;
  const exploredSectors = (game.exploredSectorsBySite?.[siteId] || []).length;
  const totalEasterEggs = EASTER_EGGS_CATALOG.filter((e) => e.siteId === siteId).length;
  const easterEggsFound = (game.discoveredEasterEggsBySite?.[siteId] || []).length;
  const missionId = SITE_MISSION_IDS[siteId];
  const missionCompleted = Boolean(missionId && game.completedMissionIds.includes(missionId));

  const poiPct = totalPois > 0 ? Math.min(100, Math.round((discoveredPois / totalPois) * 100)) : 0;
  const samplesPct =
    totalSamples > 0 ? Math.min(100, Math.round((collectedSamples / totalSamples) * 100)) : 0;
  const terrainPct = Math.min(
    100,
    Math.round((exploredSectors / EXPECTED_TERRAIN_SECTORS_PER_SITE) * 100),
  );
  const footPct =
    totalFootActivities > 0
      ? Math.min(100, Math.round((footActivitiesDone / totalFootActivities) * 100))
      : 100;

  // Weighted genuine exploration progress:
  // POIs (35%) + Samples (30%) + Terrain sectors (20%) + On-foot activities (15%)
  const rawPct =
    poiPct * 0.35 + samplesPct * 0.3 + terrainPct * 0.2 + footPct * 0.15;
  const overallPct = Math.min(100, Math.round(rawPct));

  return {
    siteId,
    playable: true,
    discoveredPois,
    totalPois,
    collectedSamples,
    totalSamples,
    footActivitiesDone,
    totalFootActivities,
    exploredSectors,
    expectedSectors: EXPECTED_TERRAIN_SECTORS_PER_SITE,
    easterEggsFound,
    totalEasterEggs,
    missionCompleted,
    terrainPct,
    poiPct,
    samplesPct,
    overallPct,
  };
}

export interface GlobalProgressSummary {
  overallPct: number;
  playableDestinationsCount: number;
  visitedDestinationsCount: number;
  totalPoisDiscovered: number;
  totalPoisAvailable: number;
  totalSamplesCollected: number;
  totalSamplesAvailable: number;
  totalFootActivitiesDone: number;
  totalFootActivitiesAvailable: number;
  totalEasterEggsFound: number;
  totalEasterEggsAvailable: number;
  totalExploredSectors: number;
  totalJournalNotes: number;
  totalPhotos: number;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  bySite: Record<string, SiteProgressSummary>;
}

export function computeGlobalProgressSummary(
  game: GameModeState,
  progression: ProgressionState,
): GlobalProgressSummary {
  const bySite: Record<string, SiteProgressSummary> = {};
  let pctSum = 0;
  let visitedDestinationsCount = 0;
  let totalPoisDiscovered = 0;
  let totalPoisAvailable = 0;
  let totalSamplesCollected = 0;
  let totalSamplesAvailable = 0;
  let totalFootActivitiesDone = 0;
  let totalFootActivitiesAvailable = 0;
  let totalEasterEggsFound = 0;
  let totalEasterEggsAvailable = 0;
  let totalExploredSectors = 0;

  for (const siteId of PLAYABLE_3D_SITE_IDS) {
    const s = getSiteProgressSummary(game, siteId);
    bySite[siteId] = s;
    pctSum += s.overallPct;
    if (s.discoveredPois > 0 || s.collectedSamples > 0 || s.exploredSectors > 1) {
      visitedDestinationsCount++;
    }
    totalPoisDiscovered += s.discoveredPois;
    totalPoisAvailable += s.totalPois;
    totalSamplesCollected += s.collectedSamples;
    totalSamplesAvailable += s.totalSamples;
    totalFootActivitiesDone += s.footActivitiesDone;
    totalFootActivitiesAvailable += s.totalFootActivities;
    totalEasterEggsFound += s.easterEggsFound;
    totalEasterEggsAvailable += s.totalEasterEggs;
    totalExploredSectors += s.exploredSectors;
  }

  return {
    overallPct: Math.round(pctSum / PLAYABLE_3D_SITE_IDS.length),
    playableDestinationsCount: PLAYABLE_3D_SITE_IDS.length,
    visitedDestinationsCount,
    totalPoisDiscovered,
    totalPoisAvailable,
    totalSamplesCollected,
    totalSamplesAvailable,
    totalFootActivitiesDone,
    totalFootActivitiesAvailable,
    totalEasterEggsFound,
    totalEasterEggsAvailable,
    totalExploredSectors,
    totalJournalNotes: game.discoveries.length,
    totalPhotos: game.capturedPhotos?.length || 0,
    unlockedAchievementsCount: progression.unlockedAchievementIds.length,
    totalAchievementsCount: ACHIEVEMENTS_CATALOG.length,
    bySite,
  };
}

export function getChallengeMetricValue(
  game: GameModeState,
  metricKey: 'pois' | 'samples' | 'foot_activities' | 'photos' | 'easter_eggs' | 'sites_visited',
): number {
  const earthPois = Object.values(game.discoveredPoiIdsBySite).reduce((a, b) => a + b.length, 0);
  const earthSamples = Object.values(game.collectedSampleIdsBySite).reduce(
    (a, b) => a + b.length,
    0,
  );
  const footCount = Object.values(game.completedFootActivitiesBySite || {}).reduce(
    (a, b) => a + b.length,
    0,
  );
  const eeCount = Object.values(game.discoveredEasterEggsBySite || {}).reduce(
    (a, b) => a + b.length,
    0,
  );
  const visitedSites = PLAYABLE_3D_SITE_IDS.filter((id) => {
    if (id === 'mars') return game.discoveredMarsPoiIds.length > 0;
    return (game.discoveredPoiIdsBySite[id] || []).length > 0;
  }).length;

  switch (metricKey) {
    case 'pois':
      return game.discoveredMarsPoiIds.length + earthPois;
    case 'samples':
      return game.collectedMarsSampleIds.length + earthSamples;
    case 'foot_activities':
      return footCount;
    case 'photos':
      return game.capturedPhotos?.length || 0;
    case 'easter_eggs':
      return eeCount;
    case 'sites_visited':
      return visitedSites;
  }
}

export interface ProgressionSyncResult {
  progression: ProgressionState;
  newlyUnlockedAchievements: string[];
  newlyUnlockedRewards: string[];
  newlyCompletedChallenges: string[];
  leveledUpTo?: ExplorerLevelDef;
}

/**
 * Evaluates achievements, optional challenges, and visual rewards purely from real GameModeState + XP.
 * Awards bonus XP once per newly unlocked achievement/challenge cleanly without double counting.
 */
export function evaluateProfileProgression(
  game: GameModeState,
  currentProg: ProgressionState,
  extraAction?: { actionKey: string; xpAmount: number },
): ProgressionSyncResult {
  const prevLevel = getLevelForXp(currentProg.xp).current.level;
  let nextXp = currentProg.xp;
  const actionKeys = new Set(currentProg.xpActionKeys || []);

  if (extraAction && !actionKeys.has(extraAction.actionKey)) {
    actionKeys.add(extraAction.actionKey);
    nextXp += extraAction.xpAmount;
  }

  // Always reconcile core XP actions deterministically so state never gets out of sync
  for (const poiId of game.discoveredMarsPoiIds) {
    const key = `poi:mars:${poiId}`;
    if (!actionKeys.has(key)) {
      actionKeys.add(key);
      nextXp += XP_VALUES.POI_DISCOVER;
    }
  }
  for (const sampleId of game.collectedMarsSampleIds) {
    const key = `sample:mars:${sampleId}`;
    if (!actionKeys.has(key)) {
      actionKeys.add(key);
      nextXp += XP_VALUES.SAMPLE_COLLECT;
    }
  }
  for (const [siteId, poiList] of Object.entries(game.discoveredPoiIdsBySite || {})) {
    for (const poiId of poiList) {
      const key = `poi:${siteId}:${poiId}`;
      if (!actionKeys.has(key)) {
        actionKeys.add(key);
        nextXp += XP_VALUES.POI_DISCOVER;
      }
    }
  }
  for (const [siteId, sampleList] of Object.entries(game.collectedSampleIdsBySite || {})) {
    for (const sampleId of sampleList) {
      const key = `sample:${siteId}:${sampleId}`;
      if (!actionKeys.has(key)) {
        actionKeys.add(key);
        nextXp += XP_VALUES.SAMPLE_COLLECT;
      }
    }
  }
  for (const [siteId, sectorList] of Object.entries(game.exploredSectorsBySite || {})) {
    for (const sec of sectorList) {
      const key = `sector:${siteId}:${sec}`;
      if (!actionKeys.has(key)) {
        actionKeys.add(key);
        nextXp += XP_VALUES.SECTOR_EXPLORED;
      }
    }
  }
  for (const [siteId, footList] of Object.entries(game.completedFootActivitiesBySite || {})) {
    const defs = FOOT_ACTIVITIES_BY_SITE[siteId] || [];
    for (const fid of footList) {
      const key = `foot:${siteId}:${fid}`;
      if (!actionKeys.has(key)) {
        actionKeys.add(key);
        const def = defs.find((d) => d.id === fid);
        nextXp += def ? def.xpReward : 75;
      }
    }
  }
  for (const [siteId, eeList] of Object.entries(game.discoveredEasterEggsBySite || {})) {
    for (const eid of eeList) {
      const key = `ee:${siteId}:${eid}`;
      if (!actionKeys.has(key)) {
        actionKeys.add(key);
        const def = EASTER_EGGS_CATALOG.find((e) => e.id === eid);
        nextXp += def ? def.xpReward : 100;
      }
    }
  }
  for (const missionId of game.completedMissionIds) {
    const key = `mission:${missionId}`;
    if (!actionKeys.has(key)) {
      actionKeys.add(key);
      nextXp += XP_VALUES.MISSION_COMPLETE;
    }
  }
  for (const photo of game.capturedPhotos || []) {
    const key = `photo:${photo.id}`;
    if (!actionKeys.has(key)) {
      actionKeys.add(key);
      nextXp += XP_VALUES.PHOTO_CAPTURE;
    }
  }

  // Evaluate Challenges
  const completedChallengeIds = new Set(currentProg.completedChallengeIds || []);
  const newlyCompletedChallenges: string[] = [];
  for (const ch of OPTIONAL_CHALLENGES) {
    if (completedChallengeIds.has(ch.id)) continue;
    const val = getChallengeMetricValue(game, ch.metricKey);
    if (val >= ch.targetCount) {
      completedChallengeIds.add(ch.id);
      newlyCompletedChallenges.push(ch.id);
      nextXp += ch.xpReward;
    }
  }

  // Evaluate Achievements
  const unlockedAch = new Set(currentProg.unlockedAchievementIds || []);
  const achievementDates = { ...(currentProg.achievementDates || {}) };
  const newlyUnlockedAchievements: string[] = [];

  const totalPois = getChallengeMetricValue(game, 'pois');
  const totalSamples = getChallengeMetricValue(game, 'samples');
  const totalFoot = getChallengeMetricValue(game, 'foot_activities');
  const totalEe = getChallengeMetricValue(game, 'easter_eggs');
  const totalPhotos = getChallengeMetricValue(game, 'photos');
  const earthSitesVisited = TERRESTRIAL_SITE_IDS.filter(
    (id) => (game.discoveredPoiIdsBySite[id] || []).length > 0,
  ).length;
  const allPlayableVisited = PLAYABLE_3D_SITE_IDS.every((id) =>
    id === 'mars'
      ? game.discoveredMarsPoiIds.length > 0
      : (game.discoveredPoiIdsBySite[id] || []).length > 0,
  );
  const totalSectors = Object.values(game.exploredSectorsBySite || {}).reduce(
    (a, b) => a + b.length,
    0,
  );

  const moonPois = game.discoveredPoiIdsBySite.moon || [];
  const moonSamples = game.collectedSampleIdsBySite.moon || [];
  const moonSectors = game.exploredSectorsBySite?.moon || [];
  const moonFoot = game.completedFootActivitiesBySite?.moon || [];

  const checks: Record<string, boolean> = {
    ach_primer_contacto: totalPois >= 1,
    ach_explorador_terrestre: earthSitesVisited >= 3,
    ach_huellas_marcianas: game.collectedMarsSampleIds.length >= 1,
    ach_moon_primeros_pasos: moonPois.length >= 1,
    ach_moon_explorador_taurus: moonPois.length >= 3 && moonSectors.length >= 4,
    ach_moon_coleccionista: moonSamples.length >= 3,
    ach_moon_investigador_crateres: moonFoot.length >= 2,
    ach_moon_expedicion_completada:
      game.completedMissionIds.includes('moon_taurus_littrow_expedition') ||
      moonPois.length >= 6,
    ach_coleccionista_cientifico: totalSamples >= 8,
    ach_explorador_completo: allPlayableVisited,
    ach_sin_dejar_rastros: game.discoveries.length >= 5,
    ach_paso_firme: totalFoot >= 2,
    ach_cazador_secretos: totalEe >= 1,
    ach_archivo_secreto: totalEe >= 4,
    ach_cartografo: totalSectors >= 25,
    ach_fotografo_cientifico: totalPhotos >= 3,
    ach_maestro_geologia: game.completedMissionIds.length >= 4,
  };

  const nowIso = new Date().toISOString();
  for (const ach of ACHIEVEMENTS_CATALOG) {
    if (!unlockedAch.has(ach.id) && checks[ach.id]) {
      unlockedAch.add(ach.id);
      achievementDates[ach.id] = nowIso;
      newlyUnlockedAchievements.push(ach.id);
      nextXp += ach.xpBonus;
    }
  }

  // Evaluate Visual Rewards
  const unlockedRewards = new Set(currentProg.unlockedRewardIds || []);
  const newlyUnlockedRewards: string[] = [];
  for (const rew of VISUAL_REWARDS_CATALOG) {
    if (unlockedRewards.has(rew.id)) continue;
    const meetsXp = nextXp >= rew.requiredXp;
    const meetsAch = rew.requiredAchievementId ? unlockedAch.has(rew.requiredAchievementId) : false;
    if (rew.requiredXp === 0 || meetsXp || meetsAch) {
      unlockedRewards.add(rew.id);
      newlyUnlockedRewards.push(rew.id);
    }
  }

  const nextLevel = getLevelForXp(nextXp).current;

  return {
    progression: {
      ...currentProg,
      xp: nextXp,
      unlockedAchievementIds: [...unlockedAch],
      achievementDates,
      unlockedRewardIds: [...unlockedRewards],
      completedChallengeIds: [...completedChallengeIds],
      xpActionKeys: [...actionKeys],
    },
    newlyUnlockedAchievements,
    newlyUnlockedRewards,
    newlyCompletedChallenges,
    leveledUpTo: nextLevel.level > prevLevel ? nextLevel : undefined,
  };
}

export function getEquippedSkinColors(profile?: UserProfile): {
  vehicleAccentHex: number;
  vehicleBodyHex: number;
  explorerJacketHex: number;
  explorerVestHex: number;
} {
  const vehReward = VISUAL_REWARDS_CATALOG.find(
    (r) => r.id === profile?.progression.equippedVehicleRewardId,
  );
  const suitReward = VISUAL_REWARDS_CATALOG.find(
    (r) => r.id === profile?.progression.equippedSuitRewardId,
  );
  return {
    vehicleAccentHex: vehReward ? vehReward.primaryHex : 0xf59e0b,
    vehicleBodyHex: vehReward ? vehReward.secondaryHex : 0xebe8df,
    explorerJacketHex: suitReward ? suitReward.primaryHex : 0xc2a878,
    explorerVestHex: suitReward ? suitReward.secondaryHex : 0xd97706,
  };
}
