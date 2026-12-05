import { DEFAULT_ANALOG_SITE_ID, KNOWN_ANALOG_SITE_IDS } from '../data/siteIds';
import { AVATAR_OPTIONS } from '../data/progressionCatalog';
import type {
  AppMode,
  AudioControlSettings,
  AvatarOptionId,
  CapturedFieldPhoto,
  CustomMapWaypoint,
  ExperienceStyle,
  GameModeState,
  GraphicsQualityMode,
  InformationModeState,
  MissionActivityId,
  NavSection,
  PersistedCodedStrongState,
  ProgressionState,
  RemoteSyncAdapter,
  TargetBodyId,
  UserPreferences,
  UserProfile,
} from '../types/space';

const STORAGE_KEY_V1 = 'codedstrong_app_state_v1';
const STORAGE_KEY_V2 = 'codedstrong_profiles_v2';

const VALID_SECTIONS: NavSection[] = [
  'inicio',
  'globo',
  'sitios',
  'explorar',
  'marte',
  'luna',
  'comparacion',
  'simulador',
  'docente',
  'informes',
];

const VALID_TARGETS: TargetBodyId[] = ['mars', 'moon'];

const VALID_ACTIVITIES: MissionActivityId[] = [
  'rover_navigation',
  'rock_analysis',
  'soil_study',
  'water_search',
  'geological_survey',
  'sensor_testing',
  'route_evaluation',
];

export const LOCAL_SYNC_ADAPTER: RemoteSyncAdapter = {
  isRemoteAvailable: false,
  providerLabel: 'Almacenamiento local del navegador (sin servidor externo configurado)',
  async pushProfileSnapshot() {
    return {
      ok: false,
      reason: 'Sincronización remota deshabilitada: no hay backend autenticado configurado.',
    };
  },
  async pullProfileSnapshot() {
    return {
      ok: false,
      reason: 'Sincronización remota deshabilitada: los perfiles viven localmente en este navegador.',
    };
  },
};

export function getDefaultInformationState(): InformationModeState {
  return {
    activeSection: 'inicio',
    selectedSiteId: DEFAULT_ANALOG_SITE_ID,
    targetBodyId: 'mars',
    selectedMarsFeatureId: 'jezero-delta',
    selectedMoonFeatureId: 'taurus-littrow-pano',
    selectedActivities: ['rover_navigation', 'rock_analysis', 'soil_study'],
  };
}

export function getDefaultGameState(): GameModeState {
  return {
    selectedDestinationId: 'atacama',
    scoutedDestinationIds: [],
    completedMissionIds: [],
    discoveredMarsPoiIds: [],
    collectedMarsSampleIds: [],
    discoveredPoiIdsBySite: {},
    collectedSampleIdsBySite: {},
    exploredSectorsBySite: {},
    completedFootActivitiesBySite: {},
    discoveredEasterEggsBySite: {},
    customWaypointsBySite: {},
    capturedPhotos: [],
    discoveries: [],
    controlSettings: {
      cameraSensitivity: 1.0,
      touchControlsEnabled: true,
      autoHideHudOnDrive: false,
      minimapRotated: true,
      graphicsQuality: 'auto',
      audio: {
        enabled: true,
        masterVolume: 0.65,
        ambientVolume: 0.55,
        sfxVolume: 0.75,
      },
    },
  };
}

export function getDefaultPreferences(style: ExperienceStyle = 'complete'): UserPreferences {
  if (style === 'relaxed') {
    return {
      experienceStyle: 'relaxed',
      infoDensity: 'compact',
      missionDifficulty: 'free',
      showTutorials: true,
      showMinimap: true,
      showCompass: true,
      showHudIndicators: true,
      uiTransitionSpeed: 'normal',
      textSize: 'large',
      visualAids: true,
      preferredStartMode: 'welcome',
      language: 'es',
      analyticsOptOut: false,
    };
  }
  if (style === 'scientific') {
    return {
      experienceStyle: 'scientific',
      infoDensity: 'detailed',
      missionDifficulty: 'guided',
      showTutorials: false,
      showMinimap: true,
      showCompass: true,
      showHudIndicators: true,
      uiTransitionSpeed: 'normal',
      textSize: 'normal',
      visualAids: false,
      preferredStartMode: 'welcome',
      language: 'es',
      analyticsOptOut: false,
    };
  }
  if (style === 'adventure') {
    return {
      experienceStyle: 'adventure',
      infoDensity: 'compact',
      missionDifficulty: 'challenger',
      showTutorials: true,
      showMinimap: true,
      showCompass: true,
      showHudIndicators: true,
      uiTransitionSpeed: 'fast',
      textSize: 'normal',
      visualAids: false,
      preferredStartMode: 'welcome',
      language: 'es',
      analyticsOptOut: false,
    };
  }
  return {
    experienceStyle: 'complete',
    infoDensity: 'compact',
    missionDifficulty: 'guided',
    showTutorials: true,
    showMinimap: true,
    showCompass: true,
    showHudIndicators: true,
    uiTransitionSpeed: 'normal',
    textSize: 'normal',
    visualAids: false,
    preferredStartMode: 'welcome',
    language: 'es',
    analyticsOptOut: false,
  };
}

export function getDefaultProgression(): ProgressionState {
  return {
    xp: 0,
    unlockedAchievementIds: [],
    achievementDates: {},
    unlockedRewardIds: ['suit_field_khaki', 'veh_expedition_amber', 'title_rookie'],
    equippedSuitRewardId: 'suit_field_khaki',
    equippedVehicleRewardId: 'veh_expedition_amber',
    equippedTitleRewardId: 'title_rookie',
    completedChallengeIds: [],
    xpActionKeys: [],
  };
}

export function createUserProfile(params: {
  id?: string;
  isGuest?: boolean;
  explorerName: string;
  avatarId?: AvatarOptionId;
  experienceStyle?: ExperienceStyle;
  information?: InformationModeState;
  game?: GameModeState;
  onboardingCompleted?: boolean;
}): UserProfile {
  const avatarId = params.avatarId || 'geologist_amber';
  const avatarDef = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
  const nowIso = new Date().toISOString();
  const info = params.information || getDefaultInformationState();
  const game = params.game || getDefaultGameState();

  return {
    id: params.id || `profile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    isGuest: Boolean(params.isGuest),
    explorerName: params.explorerName.trim() || 'Invitado CODEDSTRONG',
    avatarId,
    accentColor: avatarDef.primaryHex,
    createdAtIso: nowIso,
    lastActiveIso: nowIso,
    lastDestinationId: game.selectedDestinationId,
    onboardingCompleted: params.onboardingCompleted ?? false,
    preferences: getDefaultPreferences(params.experienceStyle || 'complete'),
    progression: getDefaultProgression(),
    information: info,
    game,
  };
}

export function createPersonalProfile(payload: {
  name: string;
  avatarId: AvatarOptionId;
  experienceStyle: ExperienceStyle;
}): UserProfile {
  return createUserProfile({
    isGuest: false,
    explorerName: payload.name,
    avatarId: payload.avatarId,
    experienceStyle: payload.experienceStyle,
    onboardingCompleted: true,
  });
}

export function createGuestProfile(
  info?: InformationModeState,
  game?: GameModeState,
): UserProfile {
  return createUserProfile({
    id: 'profile-guest',
    isGuest: true,
    explorerName: 'Invitado',
    avatarId: 'geologist_amber',
    experienceStyle: 'complete',
    information: info,
    game,
    onboardingCompleted: false,
  });
}

export function getDefaultPersistedState(): PersistedCodedStrongState {
  const guest = createGuestProfile();
  return {
    version: 2,
    activeProfileId: guest.id,
    lastMode: 'selector',
    profiles: [guest],
    information: guest.information,
    game: guest.game,
  };
}

function sanitizeSiteIdRecord(
  raw: unknown,
  validSiteIds: Set<string>,
): Record<string, string[]> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, string[]> = {};
  for (const [siteId, list] of Object.entries(raw as Record<string, unknown>)) {
    if (validSiteIds.has(siteId) && Array.isArray(list)) {
      result[siteId] = list.filter((item): item is string => typeof item === 'string');
    }
  }
  return result;
}

function sanitizeWaypointsRecord(
  raw: unknown,
  validSiteIds: Set<string>,
): Record<string, CustomMapWaypoint[]> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, CustomMapWaypoint[]> = {};
  for (const [siteId, list] of Object.entries(raw as Record<string, unknown>)) {
    if (validSiteIds.has(siteId) && Array.isArray(list)) {
      result[siteId] = list.filter(
        (w): w is CustomMapWaypoint =>
          Boolean(w && typeof w === 'object' && typeof (w as CustomMapWaypoint).id === 'string'),
      );
    }
  }
  return result;
}

function sanitizeInformationState(
  infoRaw: Partial<InformationModeState> | undefined,
  validSiteIds: Set<string>,
): InformationModeState {
  const defaults = getDefaultInformationState();
  const information: InformationModeState = {
    activeSection:
      infoRaw?.activeSection && VALID_SECTIONS.includes(infoRaw.activeSection)
        ? infoRaw.activeSection
        : defaults.activeSection,
    selectedSiteId:
      infoRaw?.selectedSiteId && validSiteIds.has(infoRaw.selectedSiteId)
        ? infoRaw.selectedSiteId
        : defaults.selectedSiteId,
    targetBodyId:
      infoRaw?.targetBodyId && VALID_TARGETS.includes(infoRaw.targetBodyId)
        ? infoRaw.targetBodyId
        : defaults.targetBodyId,
    selectedMarsFeatureId:
      typeof infoRaw?.selectedMarsFeatureId === 'string' && infoRaw.selectedMarsFeatureId.trim()
        ? infoRaw.selectedMarsFeatureId
        : defaults.selectedMarsFeatureId,
    selectedMoonFeatureId:
      typeof infoRaw?.selectedMoonFeatureId === 'string' && infoRaw.selectedMoonFeatureId.trim()
        ? infoRaw.selectedMoonFeatureId
        : defaults.selectedMoonFeatureId,
    selectedActivities:
      infoRaw &&
      Array.isArray(infoRaw.selectedActivities) &&
      infoRaw.selectedActivities.length > 0
        ? infoRaw.selectedActivities.filter((a): a is MissionActivityId =>
            VALID_ACTIVITIES.includes(a),
          )
        : defaults.selectedActivities,
  };
  if (information.selectedActivities.length === 0) {
    information.selectedActivities = defaults.selectedActivities;
  }
  return information;
}

function sanitizeGameState(
  gameRaw: Partial<GameModeState> | undefined,
  validGameDestIds: Set<string>,
): GameModeState {
  const defaults = getDefaultGameState();
  return {
    selectedDestinationId:
      gameRaw?.selectedDestinationId && validGameDestIds.has(gameRaw.selectedDestinationId)
        ? gameRaw.selectedDestinationId
        : defaults.selectedDestinationId,
    scoutedDestinationIds:
      gameRaw && Array.isArray(gameRaw.scoutedDestinationIds)
        ? gameRaw.scoutedDestinationIds.filter((id) => validGameDestIds.has(id))
        : [],
    completedMissionIds:
      gameRaw && Array.isArray(gameRaw.completedMissionIds)
        ? gameRaw.completedMissionIds.filter((id): id is string => typeof id === 'string')
        : [],
    discoveredMarsPoiIds:
      gameRaw && Array.isArray(gameRaw.discoveredMarsPoiIds)
        ? gameRaw.discoveredMarsPoiIds.filter((id): id is string => typeof id === 'string')
        : [],
    collectedMarsSampleIds:
      gameRaw && Array.isArray(gameRaw.collectedMarsSampleIds)
        ? gameRaw.collectedMarsSampleIds.filter((id): id is string => typeof id === 'string')
        : [],
    discoveredPoiIdsBySite: sanitizeSiteIdRecord(
      gameRaw?.discoveredPoiIdsBySite,
      validGameDestIds,
    ),
    collectedSampleIdsBySite: sanitizeSiteIdRecord(
      gameRaw?.collectedSampleIdsBySite,
      validGameDestIds,
    ),
    exploredSectorsBySite: sanitizeSiteIdRecord(
      gameRaw?.exploredSectorsBySite,
      validGameDestIds,
    ),
    completedFootActivitiesBySite: sanitizeSiteIdRecord(
      gameRaw?.completedFootActivitiesBySite,
      validGameDestIds,
    ),
    discoveredEasterEggsBySite: sanitizeSiteIdRecord(
      gameRaw?.discoveredEasterEggsBySite,
      validGameDestIds,
    ),
    customWaypointsBySite: sanitizeWaypointsRecord(
      gameRaw?.customWaypointsBySite,
      validGameDestIds,
    ),
    capturedPhotos:
      gameRaw && Array.isArray(gameRaw.capturedPhotos)
        ? gameRaw.capturedPhotos.filter(
            (p): p is CapturedFieldPhoto =>
              Boolean(p && typeof p === 'object' && typeof p.dataUrl === 'string'),
          )
        : [],
    discoveries: gameRaw && Array.isArray(gameRaw.discoveries) ? gameRaw.discoveries : [],
    controlSettings: {
      cameraSensitivity:
        gameRaw?.controlSettings &&
        typeof gameRaw.controlSettings.cameraSensitivity === 'number'
          ? Math.max(0.5, Math.min(2.0, gameRaw.controlSettings.cameraSensitivity))
          : defaults.controlSettings.cameraSensitivity,
      touchControlsEnabled:
        typeof gameRaw?.controlSettings?.touchControlsEnabled === 'boolean'
          ? gameRaw.controlSettings.touchControlsEnabled
          : defaults.controlSettings.touchControlsEnabled,
      autoHideHudOnDrive:
        typeof gameRaw?.controlSettings?.autoHideHudOnDrive === 'boolean'
          ? gameRaw.controlSettings.autoHideHudOnDrive
          : defaults.controlSettings.autoHideHudOnDrive,
      minimapRotated:
        typeof gameRaw?.controlSettings?.minimapRotated === 'boolean'
          ? gameRaw.controlSettings.minimapRotated
          : defaults.controlSettings.minimapRotated,
      graphicsQuality: ((): GraphicsQualityMode => {
        const gq = gameRaw?.controlSettings?.graphicsQuality;
        return gq === 'low' || gq === 'medium' || gq === 'high' || gq === 'auto'
          ? gq
          : 'auto';
      })(),
      audio: ((): AudioControlSettings => {
        const rawAudio = gameRaw?.controlSettings?.audio;
        const clamp01 = (v: unknown, fb: number) =>
          typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fb;
        return {
          enabled: typeof rawAudio?.enabled === 'boolean' ? rawAudio.enabled : true,
          masterVolume: clamp01(rawAudio?.masterVolume, 0.65),
          ambientVolume: clamp01(rawAudio?.ambientVolume, 0.55),
          sfxVolume: clamp01(rawAudio?.sfxVolume, 0.75),
        };
      })(),
    },
  };
}

function sanitizeProfile(
  raw: Partial<UserProfile>,
  validSiteIds: Set<string>,
  validGameDestIds: Set<string>,
): UserProfile {
  const basePrefs = getDefaultPreferences(raw.preferences?.experienceStyle || 'complete');
  const baseProg = getDefaultProgression();
  const avatarId =
    raw.avatarId && AVATAR_OPTIONS.some((a) => a.id === raw.avatarId)
      ? raw.avatarId
      : 'geologist_amber';
  const avatarDef = AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];

  const info = sanitizeInformationState(raw.information, validSiteIds);
  const game = sanitizeGameState(raw.game, validGameDestIds);

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `profile-${Date.now()}`,
    isGuest: Boolean(raw.isGuest),
    explorerName:
      typeof raw.explorerName === 'string' && raw.explorerName.trim()
        ? raw.explorerName.trim()
        : 'Explorador',
    avatarId,
    accentColor: typeof raw.accentColor === 'string' ? raw.accentColor : avatarDef.primaryHex,
    createdAtIso: typeof raw.createdAtIso === 'string' ? raw.createdAtIso : new Date().toISOString(),
    lastActiveIso: typeof raw.lastActiveIso === 'string' ? raw.lastActiveIso : new Date().toISOString(),
    lastDestinationId:
      typeof raw.lastDestinationId === 'string' && validGameDestIds.has(raw.lastDestinationId)
        ? raw.lastDestinationId
        : game.selectedDestinationId,
    onboardingCompleted: Boolean(raw.onboardingCompleted),
    preferences: { ...basePrefs, ...(raw.preferences || {}) },
    progression: {
      ...baseProg,
      ...(raw.progression || {}),
      xp: typeof raw.progression?.xp === 'number' ? Math.max(0, raw.progression.xp) : 0,
      unlockedAchievementIds: Array.isArray(raw.progression?.unlockedAchievementIds)
        ? raw.progression!.unlockedAchievementIds
        : [],
      achievementDates: raw.progression?.achievementDates || {},
      unlockedRewardIds: Array.isArray(raw.progression?.unlockedRewardIds)
        ? Array.from(new Set([...baseProg.unlockedRewardIds, ...raw.progression!.unlockedRewardIds]))
        : baseProg.unlockedRewardIds,
      completedChallengeIds: Array.isArray(raw.progression?.completedChallengeIds)
        ? raw.progression!.completedChallengeIds
        : [],
      xpActionKeys: Array.isArray(raw.progression?.xpActionKeys)
        ? raw.progression!.xpActionKeys
        : [],
    },
    information: info,
    game,
  };
}

export function loadPersistedState(): PersistedCodedStrongState {
  const defaults = getDefaultPersistedState();
  if (typeof window === 'undefined') return defaults;

  const validSiteIds = new Set<string>(KNOWN_ANALOG_SITE_IDS);
  const validGameDestIds = new Set<string>([...validSiteIds, 'mars', 'moon']);

  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PersistedCodedStrongState>;
      const profiles = Array.isArray(parsed.profiles)
        ? parsed.profiles.map((p) => sanitizeProfile(p, validSiteIds, validGameDestIds))
        : [];

      const safeProfiles = profiles.length > 0 ? profiles : [createGuestProfile()];
      const activeProfile =
        safeProfiles.find((p) => p.id === parsed.activeProfileId) || safeProfiles[0];

      const lastMode: AppMode =
        parsed.lastMode === 'information' || parsed.lastMode === 'game' || parsed.lastMode === 'selector'
          ? parsed.lastMode
          : 'selector';

      return {
        version: 2,
        activeProfileId: activeProfile.id,
        lastMode,
        profiles: safeProfiles,
        information: activeProfile.information,
        game: activeProfile.game,
      };
    }

    // Seamless migration from v1 single-profile storage
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as {
        lastMode?: AppMode;
        information?: Partial<InformationModeState>;
        game?: Partial<GameModeState>;
      };
      const info = sanitizeInformationState(parsedV1.information, validSiteIds);
      const game = sanitizeGameState(parsedV1.game, validGameDestIds);
      const migratedGuest = createGuestProfile(info, game);
      const lastMode: AppMode =
        parsedV1.lastMode === 'information' || parsedV1.lastMode === 'game' || parsedV1.lastMode === 'selector'
          ? parsedV1.lastMode
          : 'selector';
      return {
        version: 2,
        activeProfileId: migratedGuest.id,
        lastMode,
        profiles: [migratedGuest],
        information: migratedGuest.information,
        game: migratedGuest.game,
      };
    }

    return defaults;
  } catch {
    return defaults;
  }
}

export function savePersistedState(state: PersistedCodedStrongState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

export function exportProfileAsJson(profile: UserProfile): string {
  return JSON.stringify(
    {
      schema: 'codedstrong_local_profile_v2',
      exportedAtIso: new Date().toISOString(),
      storageNotice: 'Exportación local de perfil CODEDSTRONG (sin backend externo).',
      profile,
    },
    null,
    2,
  );
}

export function parseImportedProfileJson(rawText: string): UserProfile | null {
  try {
    const parsed = JSON.parse(rawText) as { profile?: Partial<UserProfile> } & Partial<UserProfile>;
    const candidate = parsed.profile || parsed;
    if (!candidate || typeof candidate !== 'object' || !candidate.explorerName) return null;

    const validSiteIds = new Set<string>(KNOWN_ANALOG_SITE_IDS);
    const validGameDestIds = new Set<string>([...validSiteIds, 'mars', 'moon']);

    const sanitized = sanitizeProfile(candidate, validSiteIds, validGameDestIds);
    return {
      ...sanitized,
      id: `profile-imp-${Date.now()}`,
      isGuest: false,
      lastActiveIso: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
