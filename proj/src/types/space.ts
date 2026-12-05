export type AppMode = 'selector' | 'information' | 'game';

export type NavSection =
  | 'inicio'
  | 'globo'
  | 'sitios'
  | 'explorar'
  | 'marte'
  | 'luna'
  | 'comparacion'
  | 'simulador'
  | 'docente'
  | 'informes';

export type TargetBodyId = 'mars' | 'moon';

export type DataConfidence = 'verificado' | 'estimado';

export interface VerifiedDatum {
  value: string;
  confidence: DataConfidence;
  source: string;
}

export interface SiteImageAsset {
  id: string;
  url: string;
  title: string;
  caption: string;
  credit: string;
  license: string;
  isWidePanorama: boolean;
  panoramaType: 'panoramic_wide' | 'standard' | 'orbital';
}

export interface PointOfInterest {
  id: string;
  name: string;
  category: string;
  xPercent: number;
  yPercent: number;
  shortDescription: string;
  scientificImportance: string;
  planetaryLink: string;
  targetBody: TargetBodyId;
}

export interface ElevationSample {
  distanceKm: number;
  elevationM: number;
  label: string;
}

export interface SoilComponent {
  mineral: string;
  percentage: number;
  confidence: DataConfidence;
  note: string;
}

export interface AnalogSite {
  id: string;
  name: string;
  location: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
    display: string;
  };
  altitudeM: number;
  terrainType: string;
  primaryAnalogTarget: TargetBodyId | 'both';
  summary: string;
  temperature: {
    meanC: number;
    minC: number;
    maxC: number;
    display: string;
    confidence: DataConfidence;
    source: string;
  };
  environmentalMetrics: {
    precipitationMmYear: VerifiedDatum;
    pressureHpa: VerifiedDatum;
    radiationIndex: VerifiedDatum;
    windRegime: VerifiedDatum;
    waterPresence: VerifiedDatum;
  };
  geologySummary: string;
  keyGeologicalFeature: string;
  keySimilarity: string;
  soilComposition: SoilComponent[];
  soilSummary: string;
  scientificApplications: string[];
  similaritiesMars: string[];
  similaritiesMoon: string[];
  limitations: string[];
  mediaNote?: string;
  images: SiteImageAsset[];
  pointsOfInterest: PointOfInterest[];
  elevationProfile: {
    totalSpanKm: number;
    dataConfidence: DataConfidence;
    sourceNote: string;
    samples: ElevationSample[];
  };
  radarScores: {
    aridity: number; // 0-100 (heuristic pedagogical index)
    thermalExtreme: number; // 0-100
    radiationExposure: number; // 0-100
    regolithSimilarity: number; // 0-100
    geomorphologyMatch: number; // 0-100
    roverTestability: number; // 0-100
  };
  missionSuitability: {
    rover_navigation: number; // 0-100
    rock_analysis: number;
    soil_study: number;
    water_search: number;
    geological_survey: number;
    sensor_testing: number;
    route_evaluation: number;
  };
}

export interface PlanetaryFeature {
  id: string;
  name: string;
  type: string;
  coordinates: string;
  lat: number;
  lng: number;
  elevationOrDepth: string;
  description: string;
  earthAnalogMatch: string;
  imageUrl: string;
  missionSource: string;
  credit: string;
  isWidePanorama?: boolean;
}

export interface PlanetaryBody {
  id: TargetBodyId;
  name: string;
  subtitle: string;
  textureUrl: string;
  atmosphereColor: string;
  proceduralTintHex?: string;
  meanRadiusKm: number;
  gravityMs2: number;
  gravityEarthRatio: string;
  atmosphereSummary: string;
  pressureDisplay: string;
  pressurePa: number;
  temperatureRangeDisplay: string;
  meanTempC: number;
  solarIrradianceWm2: number;
  radiationEnvironment: string;
  waterOrIceStatus: string;
  surfaceComposition: string;
  reliefSummary: string;
  missions: string[];
  features: PlanetaryFeature[];
}

export type MissionActivityId =
  | 'rover_navigation'
  | 'rock_analysis'
  | 'soil_study'
  | 'water_search'
  | 'geological_survey'
  | 'sensor_testing'
  | 'route_evaluation';

export interface MissionActivityOption {
  id: MissionActivityId;
  label: string;
  description: string;
  requiredTerrainTrait: string;
}

export interface ComparisonVariableRow {
  variable: string;
  earthValue: string;
  earthConfidence: DataConfidence;
  targetValue: string;
  targetConfidence: DataConfidence;
  similarityLevel: 'alta' | 'media' | 'baja';
  scientificNote: string;
}

export interface MissionEvaluationResult {
  siteId: string;
  siteName: string;
  targetBody: TargetBodyId;
  selectedActivities: MissionActivityId[];
  overallScore: number;
  verdictLabel: 'Altamente adecuado' | 'Adecuado con reservas' | 'Parcialmente adecuado';
  verdictSummary: string;
  recommendedTests: string[];
  siteAdvantages: string[];
  operationalDifficulties: string[];
  testableTechnologies: string[];
  missionPreparationValue: string[];
}

export interface InformationModeState {
  activeSection: NavSection;
  selectedSiteId: string;
  targetBodyId: TargetBodyId;
  selectedMarsFeatureId: string;
  selectedMoonFeatureId: string;
  selectedActivities: MissionActivityId[];
}

export type GraphicsQualityMode = 'auto' | 'low' | 'medium' | 'high';

export interface AudioControlSettings {
  enabled: boolean;
  masterVolume: number; // 0..1
  ambientVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

export interface GameControlSettings {
  cameraSensitivity: number; // 0.5 - 2.0
  touchControlsEnabled: boolean;
  autoHideHudOnDrive: boolean;
  minimapRotated?: boolean;
  graphicsQuality?: GraphicsQualityMode;
  audio?: AudioControlSettings;
}

export interface GameDiscoveryNote {
  id: string;
  destinationId: string;
  title: string;
  instrument: string;
  timestampIso: string;
  category?: 'sample' | 'discovery' | 'note' | 'mission';
  poiId?: string;
  coordinates?: string;
  photoDataUrl?: string;
}

export interface CustomMapWaypoint {
  id: string;
  destinationId: string;
  label: string;
  x: number;
  z: number;
  color: 'amber' | 'sky' | 'emerald' | 'rose';
  createdAtIso: string;
}

export interface CapturedFieldPhoto {
  id: string;
  destinationId: string;
  title: string;
  dataUrl: string;
  actorMode: string;
  timestampIso: string;
  coordinates?: string;
}

export interface GameModeState {
  selectedDestinationId: string;
  scoutedDestinationIds: string[];
  completedMissionIds: string[];
  discoveredMarsPoiIds: string[];
  collectedMarsSampleIds: string[];
  discoveredPoiIdsBySite: Record<string, string[]>;
  collectedSampleIdsBySite: Record<string, string[]>;
  exploredSectorsBySite: Record<string, string[]>;
  completedFootActivitiesBySite: Record<string, string[]>;
  discoveredEasterEggsBySite: Record<string, string[]>;
  customWaypointsBySite: Record<string, CustomMapWaypoint[]>;
  capturedPhotos: CapturedFieldPhoto[];
  discoveries: GameDiscoveryNote[];
  controlSettings: GameControlSettings;
}

export type ExperienceStyle = 'relaxed' | 'scientific' | 'adventure' | 'complete';
export type InfoDensity = 'compact' | 'standard' | 'detailed';
export type MissionDifficulty = 'free' | 'guided' | 'challenger';
export type AvatarOptionId =
  | 'geologist_amber'
  | 'astro_crimson'
  | 'polar_cyan'
  | 'volcanologist_slate'
  | 'commander_gold';

export interface UserPreferences {
  experienceStyle: ExperienceStyle;
  infoDensity: InfoDensity;
  missionDifficulty: MissionDifficulty;
  showTutorials: boolean;
  showMinimap: boolean;
  showCompass: boolean;
  showHudIndicators: boolean;
  uiTransitionSpeed: 'normal' | 'fast';
  textSize: 'normal' | 'large';
  visualAids: boolean;
  preferredStartMode: 'welcome' | 'selector' | 'game' | 'information';
  language?: 'es' | 'en';
  analyticsOptOut?: boolean;
}

export interface ProgressionState {
  xp: number;
  unlockedAchievementIds: string[];
  achievementDates: Record<string, string>;
  unlockedRewardIds: string[];
  equippedSuitRewardId: string;
  equippedVehicleRewardId: string;
  equippedTitleRewardId: string;
  completedChallengeIds: string[];
  xpActionKeys: string[]; // Deduplicates one-time XP rewards cleanly
}

export interface UserProfile {
  id: string;
  isGuest: boolean;
  explorerName: string;
  avatarId: AvatarOptionId;
  accentColor: string;
  createdAtIso: string;
  lastActiveIso: string;
  lastDestinationId?: string;
  onboardingCompleted: boolean;
  preferences: UserPreferences;
  progression: ProgressionState;
  information: InformationModeState;
  game: GameModeState;
}

export interface PersistedCodedStrongState {
  version: 2;
  activeProfileId: string;
  lastMode: AppMode;
  profiles: UserProfile[];
  // Kept synchronized with active profile for backward-compatible callers/tests
  information: InformationModeState;
  game: GameModeState;
}

/**
 * Clean synchronization contract prepared for an eventual real authenticated backend.
 * Currently local-only: isRemoteAvailable() === false.
 */
export interface RemoteSyncAdapter {
  readonly isRemoteAvailable: boolean;
  readonly providerLabel: string;
  pushProfileSnapshot: (profile: UserProfile) => Promise<{ ok: boolean; reason: string }>;
  pullProfileSnapshot: (profileId: string) => Promise<{ ok: boolean; profile?: UserProfile; reason: string }>;
}

