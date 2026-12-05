import test from 'node:test';
import assert from 'node:assert/strict';
import { TRANSLATIONS } from '../i18n/translations';
import { SITE_AND_BODY_TIMELINES } from '../data/timelines';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import {
  DEFAULT_ANALOG_SITE_ID,
  KNOWN_ANALOG_SITE_IDS,
  KNOWN_ANALOG_SITE_LABELS,
} from '../data/siteIds';
import { ANALOG_SITES } from '../data/analogSites';
import { buildScientificComparison, evaluateMission } from './simulationEngine';
import {
  createGuestProfile,
  createPersonalProfile,
  exportProfileAsJson,
  getDefaultGameState,
  getDefaultInformationState,
  getDefaultPersistedState,
  getDefaultProgression,
  loadPersistedState,
  parseImportedProfileJson,
} from './storage';
import {
  computeGlobalProgressSummary,
  computeTerrainSectorKey,
  evaluateProfileProgression,
  getLevelForXp,
  getSiteProgressSummary,
} from './progressionEngine';

test('siteIds catalog matches analogSites.ts 1:1 for deferred JSON split integrity', () => {
  assert.equal(DEFAULT_ANALOG_SITE_ID, ANALOG_SITES[0].id);
  assert.deepEqual([...KNOWN_ANALOG_SITE_IDS], ANALOG_SITES.map((s) => s.id));
  for (const id of KNOWN_ANALOG_SITE_IDS) {
    assert.ok(KNOWN_ANALOG_SITE_LABELS[id]?.nameEs);
    assert.ok(KNOWN_ANALOG_SITE_LABELS[id]?.nameEn);
    assert.ok((SITE_AND_BODY_TIMELINES[id] || []).length >= 2);
  }
});

test('Mars and Moon target bodies exist with calibrated metrics, analogs, and timelines', () => {
  const expectedBodies = ['mars', 'moon'] as const;
  for (const id of expectedBodies) {
    const body = PLANETARY_BODIES[id];
    assert.ok(body, `${id} body missing`);
    assert.ok(body.features.length >= 2, `${id} needs features`);
    assert.ok(body.gravityMs2 > 0);
    assert.ok((SITE_AND_BODY_TIMELINES[id] || []).length >= 2, `${id} needs timeline`);

    const comp = buildScientificComparison(ANALOG_SITES[0], body);
    assert.equal(comp.length, 8);
    const missionEval = evaluateMission(ANALOG_SITES[0], id, ['rover_navigation', 'water_search']);
    assert.ok(missionEval.overallScore >= 35 && missionEval.overallScore <= 98);
  }
});

test('i18n dictionary provides complete symmetric Spanish and English top-level sections', () => {
  const esKeys = Object.keys(TRANSLATIONS.es);
  const enKeys = Object.keys(TRANSLATIONS.en);
  assert.deepEqual(esKeys, enKeys);
  for (const section of esKeys) {
    const esSec = Object.keys((TRANSLATIONS.es as unknown as Record<string, Record<string, string>>)[section]);
    const enSec = Object.keys((TRANSLATIONS.en as unknown as Record<string, Record<string, string>>)[section]);
    assert.deepEqual(esSec, enSec, `Mismatch in i18n keys for section "${section}"`);
  }
});

test('storage helpers sanitize malformed imports, migrate safely, and keep profile preferences isolated', () => {
  assert.equal(parseImportedProfileJson('not-json'), null);
  assert.equal(parseImportedProfileJson('{"foo":"bar"}'), null);

  const personal = createPersonalProfile({
    name: 'Elena Mars',
    avatarId: 'polar_cyan',
    experienceStyle: 'scientific',
  });
  assert.equal(personal.isGuest, false);
  assert.equal(personal.preferences.language, 'es');
  assert.equal(personal.preferences.analyticsOptOut, false);

  const json = exportProfileAsJson({
    ...personal,
    preferences: { ...personal.preferences, language: 'en', analyticsOptOut: true },
  });
  const parsed = parseImportedProfileJson(json);
  assert.ok(parsed);
  assert.equal(parsed.preferences.language, 'en');
  assert.equal(parsed.preferences.analyticsOptOut, true);
  assert.equal(getDefaultInformationState().selectedSiteId, 'atacama');

  // SSR/Node fallback returns clean persisted state
  const nodeLoaded = loadPersistedState();
  assert.equal(nodeLoaded.version, 2);
  assert.equal(nodeLoaded.profiles.length, 1);
  assert.equal(createGuestProfile().id, getDefaultPersistedState().activeProfileId);
});

test('progressionEngine computes levels, tiered completion, and XP determinism accurately', () => {
  const lv1 = getLevelForXp(0);
  const lv2 = getLevelForXp(250);
  const lvMax = getLevelForXp(5000);
  assert.equal(lv1.current.level, 1);
  assert.equal(lv2.current.level, 2);
  assert.equal(lvMax.next, null);
  assert.equal(lvMax.progressPct, 100);

  const game = {
    ...getDefaultGameState(),
    discoveredPoiIdsBySite: {
      moon: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
    },
    collectedSampleIdsBySite: {
      moon: ['m1', 'm2', 'm3'],
    },
    exploredSectorsBySite: {
      moon: [
        computeTerrainSectorKey(0, 0),
        computeTerrainSectorKey(45, 0),
        computeTerrainSectorKey(-45, 0),
        computeTerrainSectorKey(0, 45),
      ],
    },
    completedMissionIds: ['moon_taurus_littrow_expedition'],
  };

  const first = evaluateProfileProgression(game, getDefaultProgression());
  const second = evaluateProfileProgression(game, first.progression);
  assert.equal(first.progression.xp, second.progression.xp);
  assert.ok(first.progression.unlockedAchievementIds.includes('ach_moon_expedicion_completada'));

  const moonSummary = getSiteProgressSummary(game, 'moon');
  assert.equal(moonSummary.missionCompleted, true);
  assert.equal(moonSummary.poiPct, 100);

  const globalSummary = computeGlobalProgressSummary(game, first.progression);
  assert.equal(globalSummary.visitedDestinationsCount, 1);
  assert.equal(globalSummary.totalPoisDiscovered, 6);
});
