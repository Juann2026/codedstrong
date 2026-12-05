import {
  ArrowLeftRight,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Loader2,
  Microscope,
  NotebookPen,
  Play,
  SlidersHorizontal,
  Trophy,
  Truck,
  User,
} from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import { KNOWN_ANALOG_SITE_IDS, KNOWN_ANALOG_SITE_LABELS } from '../data/siteIds';
import { getTerrestrial3DConfig, isTerrestrial3DPlayable } from '../game/earth/earthConfig';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, GameModeState, InfoDensity, UserProfile } from '../types/space';
import {
  SITE_PLAIN_GUIDE,
  getSitePlainTag,
  isScientificMode,
} from '../utils/plainLanguage';
import { getSiteProgressSummary } from '../utils/progressionEngine';
import { CodedStrongLogo } from './CodedStrongLogo';
import { ErrorBoundary } from './ErrorBoundary';
import { ExperienceModeSwitch } from './ExperienceModeSwitch';
import { LanguageSwitch } from './LanguageSwitch';
import { RankingBoard } from './RankingBoard';
import { ResponsiveImage } from './ResponsiveImage';

const EarthGameScreen = lazy(() =>
  import('../game/earth/EarthGameScreen').then((m) => ({ default: m.EarthGameScreen })),
);
const MarsGameScreen = lazy(() =>
  import('../game/mars/MarsGameScreen').then((m) => ({ default: m.MarsGameScreen })),
);
const MoonGameScreen = lazy(() =>
  import('../game/moon/MoonGameScreen').then((m) => ({ default: m.MoonGameScreen })),
);

const DEFAULT_IMAGE_BY_SITE: Record<string, string> = {
  atacama: '/assets/sites/atacama_main.jpg',
  mcmurdo: '/assets/sites/mcmurdo_main.jpg',
  wadirum: '/assets/sites/wadirum_main.jpg',
  deathvalley: '/assets/sites/deathvalley_main.jpg',
  timanfaya: '/assets/sites/timanfaya_main.jpg',
  arizona: '/assets/sites/arizona_main.jpg',
  rocascoloradas: '/assets/sites/rocascoloradas_main.jpg',
};

interface GameModeProps {
  sites?: AnalogSite[];
  allProfiles?: UserProfile[];
  state: GameModeState;
  profile?: UserProfile;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  autoLaunchDestId?: string | null;
  onClearAutoLaunch?: () => void;
  onOpenProfileHub?: () => void;
  onChangeState: (updater: (prev: GameModeState) => GameModeState) => void;
  onReturnToSelector: () => void;
  onSwitchToInfoMode: () => void;
}

interface GameDestinationCard {
  id: string;
  name: string;
  regionLabel: string;
  category: string;
  gravityDisplay: string;
  gravityPlain: string;
  vehicleName: string;
  vehiclePlain: string;
  imageUrl: string;
  description: string;
  optionalObjectives: string[];
}

const PLANNED_INSTRUMENTS_ES = [
  'Escáner de proximidad',
  'Cámara científica portátil',
  'Visor / Lupa mineralógica',
  'Medidor ambiental portátil',
  'Recolector manual de muestras',
  'Mapa táctico y brújula',
];

const PLANNED_INSTRUMENTS_EN = [
  'Proximity scanner',
  'Portable field camera',
  'Mineralogy hand lens',
  'Environmental gauge',
  'Manual sample collector',
  'Tactical minimap & compass',
];

function WorldLoaderOverlay({ label }: { label: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06070B] p-6 text-center space-y-4">
      <CodedStrongLogo size={76} />
      <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" />
      <p className="text-xs font-mono text-slate-300">{label}</p>
    </div>
  );
}

export function GameMode({
  sites = [],
  allProfiles,
  state,
  profile,
  infoDensity,
  onChangeInfoDensity,
  autoLaunchDestId,
  onClearAutoLaunch,
  onOpenProfileHub,
  onChangeState,
  onReturnToSelector,
  onSwitchToInfoMode,
}: GameModeProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const effectiveDensity: InfoDensity =
    infoDensity ?? profile?.preferences.infoDensity ?? 'compact';
  const scientific = isScientificMode(effectiveDensity);

  const [noteInput, setNoteInput] = useState('');
  const [active3dDestId, setActive3dDestId] = useState<string | null>(null);
  const [launching3dName, setLaunching3dName] = useState<string | null>(null);
  const [showJournalBox, setShowJournalBox] = useState(scientific);
  const [showControlsBox, setShowControlsBox] = useState(scientific);
  const [showRankingBox, setShowRankingBox] = useState(false);

  useEffect(() => {
    setShowJournalBox(scientific);
    setShowControlsBox(scientific);
  }, [scientific]);

  useEffect(() => {
    if (!autoLaunchDestId) return;
    if (
      autoLaunchDestId === 'mars' ||
      autoLaunchDestId === 'moon' ||
      isTerrestrial3DPlayable(autoLaunchDestId)
    ) {
      setActive3dDestId(autoLaunchDestId);
    }
    onClearAutoLaunch?.();
  }, [autoLaunchDestId, onClearAutoLaunch]);

  const gameDestinations = useMemo<GameDestinationCard[]>(() => {
    const earthCards: GameDestinationCard[] = KNOWN_ANALOG_SITE_IDS.map((siteId) => {
      const s = sites.find((item) => item.id === siteId);
      const labelEntry = KNOWN_ANALOG_SITE_LABELS[siteId];
      const name = (en ? labelEntry?.nameEn : labelEntry?.nameEs) || s?.name || siteId;
      return {
        id: siteId,
        name,
        regionLabel: s ? `${s.location}, ${s.country}` : getSitePlainTag(siteId, language),
        category: en ? 'Earth (Analog)' : 'Tierra (Análogo)',
        gravityDisplay: '9.81 m/s² (1.00 g)',
        gravityPlain: en ? 'Normal gravity (Earth)' : 'Gravedad normal (Tierra)',
        vehicleName: en
          ? '4x4 Field Research Off-Road Truck'
          : 'Vehículo Todoterreno 4x4 de Investigación',
        vehiclePlain: en ? '4x4 Research Truck' : 'Camioneta 4x4 de exploración',
        imageUrl:
          s?.images[0]?.url || DEFAULT_IMAGE_BY_SITE[siteId] || '/assets/hero/earth_bluemarble.jpg',
        description:
          (en ? SITE_PLAIN_GUIDE[siteId]?.plainPitchEn : s?.summary || SITE_PLAIN_GUIDE[siteId]?.plainPitch) ||
          name,
        optionalObjectives: s
          ? [
              en
                ? `Inspect ${s.pointsOfInterest[0]?.name || 'main geological outcrop'}`
                : `Inspeccionar ${s.pointsOfInterest[0]?.name || 'afloramiento principal'}`,
              en
                ? `Sample ${s.soilComposition[0]?.mineral.toLowerCase() || 'surface soil'}`
                : `Tomar muestra de ${s.soilComposition[0]?.mineral.toLowerCase() || 'suelo superficial'}`,
              en
                ? 'Perform precision on-foot traverse through narrow outcrops'
                : 'Realizar caminata de precisión en pasos estrechos a pie',
            ]
          : en
            ? [
                'Reach primary geological marker',
                'Collect surface rock/soil sample on foot [F] + [E]',
                'Log field observations and capture panoramic photo',
              ]
            : [
                'Localizar afloramiento geológico principal',
                'Recolectar muestra superficial a pie [F] + [E]',
                'Registrar hallazgo y capturar fotografía de campo',
              ],
      };
    });

    const marsCard: GameDestinationCard = {
      id: 'mars',
      name: en ? 'Mars · Jezero Crater & Orbital' : 'Marte · Cráter Jezero y Entorno Orbital',
      regionLabel: 'Syrtis Major Quad · 18.38° N, 77.58° E',
      category: en ? 'Planet Mars' : 'Planeta Marte',
      gravityDisplay: `${PLANETARY_BODIES.mars.gravityMs2} m/s² (${PLANETARY_BODIES.mars.gravityEarthRatio})`,
      gravityPlain: en ? '1/3 Earth gravity' : '3 veces menos gravedad',
      vehicleName: en ? 'Mars 6x6 Heavy Science Rover' : 'Rover Marciano (estilo Perseverance)',
      vehiclePlain: en ? '6-wheel Mars Rover' : 'Robot rover de 6 ruedas',
      imageUrl: '/assets/mars/jezero_delta.jpg',
      description: en
        ? 'Explore the preserved ancient river delta in Jezero Crater, where Perseverance investigates clay-rich sediments and searches for signs of past microbial life.'
        : PLANETARY_BODIES.mars.features[0].description,
      optionalObjectives: en
        ? [
            'Drive Mars Rover along Jezero river delta layers',
            'Analyze sulfates and basalts with handheld spectrometer',
            'Explore narrow rocky passages on EVA foot mode',
          ]
        : [
            'Recorrer frente del delta de Jezero en rover marciano',
            'Analizar sulfatos y basaltos con espectrómetro de mano',
            'Investigar grietas estrechas en modo EVA a pie',
          ],
    };

    const moonCard: GameDestinationCard = {
      id: 'moon',
      name: en ? 'The Moon · Taurus-Littrow Highlands' : 'La Luna · Taurus-Littrow y Tierras Altas',
      regionLabel: 'SE Rim Mare Serenitatis · 20.19° N, 30.77° E',
      category: en ? 'Lunar Surface' : 'Satélite Lunar',
      gravityDisplay: `${PLANETARY_BODIES.moon.gravityMs2} m/s² (${PLANETARY_BODIES.moon.gravityEarthRatio})`,
      gravityPlain: en ? '1/6 Earth gravity' : '6 veces menos gravedad',
      vehicleName: en ? 'Apollo Lunar Roving Vehicle (LRV)' : 'Rover Lunar (LRV de tracción ligera)',
      vehiclePlain: en ? 'Apollo Moon Buggy (LRV)' : 'Auto lunar Apollo (LRV)',
      imageUrl: '/assets/moon/apollo17_camelot.jpg',
      description: en
        ? 'Explore the Taurus–Littrow valley, the Apollo 17 landing site, and investigate lunar geology in a low-gravity environment.'
        : PLANETARY_BODIES.moon.features[0].description,
      optionalObjectives: en
        ? [
            'Drive the LRV across Taurus-Littrow craters & massifs',
            'Step into 0.165 g EVA, test low-gravity leaps and gather basalt samples',
            'Discover hidden lunar mission heritage stations',
          ]
        : [
            'Conducir el Rover Lunar LRV por cráteres y macizos de Taurus-Littrow',
            'Descender en EVA (0.165 g), probar saltos controlados y recolectar muestras',
            'Explorar pasos estrechos entre bloques y descubrir homenajes lunares',
          ],
    };

    return [...earthCards, marsCard, moonCard];
  }, [en, language, sites]);

  const launchDestination3D = (destId: string, destName: string) => {
    setLaunching3dName(destName);
    window.setTimeout(() => {
      setLaunching3dName(null);
      setActive3dDestId(destId);
    }, 280);
  };

  const activeDest =
    gameDestinations.find((d) => d.id === state.selectedDestinationId) || gameDestinations[0];
  const activePlain = SITE_PLAIN_GUIDE[activeDest.id];
  const isScouted = state.scoutedDestinationIds.includes(activeDest.id);
  const activeSummary = getSiteProgressSummary(state, activeDest.id);
  const activeSiteDoc = sites.find((s) => s.id === activeDest.id);

  if (active3dDestId === 'mars') {
    return (
      <ErrorBoundary fallbackTitle="Mars 3D error" onReset={() => setActive3dDestId(null)}>
        <Suspense fallback={<WorldLoaderOverlay label={t.game.loading3d} />}>
          <MarsGameScreen
            state={state}
            profile={profile}
            infoDensity={effectiveDensity}
            onChangeInfoDensity={onChangeInfoDensity}
            onChangeState={onChangeState}
            onExitMars={() => setActive3dDestId(null)}
            onSwitchToInfoMode={() => {
              setActive3dDestId(null);
              onSwitchToInfoMode();
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (active3dDestId === 'moon') {
    return (
      <ErrorBoundary fallbackTitle="Moon 3D error" onReset={() => setActive3dDestId(null)}>
        <Suspense fallback={<WorldLoaderOverlay label={t.game.loading3d} />}>
          <MoonGameScreen
            state={state}
            profile={profile}
            infoDensity={effectiveDensity}
            onChangeInfoDensity={onChangeInfoDensity}
            onChangeState={onChangeState}
            onExitMoon={() => setActive3dDestId(null)}
            onSwitchToInfoMode={() => {
              setActive3dDestId(null);
              onSwitchToInfoMode();
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const activeEarthConfig = active3dDestId ? getTerrestrial3DConfig(active3dDestId) : null;
  if (activeEarthConfig) {
    return (
      <ErrorBoundary fallbackTitle="Earth 3D error" onReset={() => setActive3dDestId(null)}>
        <Suspense fallback={<WorldLoaderOverlay label={t.game.loading3d} />}>
          <EarthGameScreen
            siteConfig={activeEarthConfig}
            siteDoc={activeSiteDoc}
            state={state}
            profile={profile}
            infoDensity={effectiveDensity}
            onChangeInfoDensity={onChangeInfoDensity}
            onChangeState={onChangeState}
            onExitSite={() => setActive3dDestId(null)}
            onSwitchToInfoMode={() => {
              setActive3dDestId(null);
              onSwitchToInfoMode();
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const handleSelectDestination = (destId: string) => {
    onChangeState((prev) => ({
      ...prev,
      selectedDestinationId: destId,
    }));
  };

  const handleToggleScouted = () => {
    onChangeState((prev) => {
      const exists = prev.scoutedDestinationIds.includes(activeDest.id);
      const nextScouted = exists
        ? prev.scoutedDestinationIds.filter((id) => id !== activeDest.id)
        : [...prev.scoutedDestinationIds, activeDest.id];
      return {
        ...prev,
        scoutedDestinationIds: nextScouted,
      };
    });
  };

  const handleAddJournalEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    onChangeState((prev) => ({
      ...prev,
      discoveries: [
        {
          id: `${activeDest.id}-${Date.now()}`,
          destinationId: activeDest.id,
          title: trimmed,
          instrument: en ? 'Expedition Journal' : 'Diario de Expedición',
          timestampIso: new Date().toISOString(),
        },
        ...prev.discoveries,
      ],
    }));
    setNoteInput('');
  };

  const destNotes = state.discoveries.filter((d) => d.destinationId === activeDest.id);
  const instrumentsList = en ? PLANNED_INSTRUMENTS_EN : PLANNED_INSTRUMENTS_ES;
  const profilesForRanking = allProfiles && allProfiles.length > 0 ? allProfiles : profile ? [profile] : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#06070B] text-[#F1F5F9]">
      {/* Branded 3D Loading Overlay */}
      {launching3dName && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06070B]/96 p-6 text-center space-y-4">
          <CodedStrongLogo size={84} />
          <div className="space-y-1">
            <p className="font-mono text-xs text-[#38BDF8]">
              {en ? 'PREPARING 3D ENVIRONMENT' : 'PREPARANDO ESCENARIO 3D'}
            </p>
            <h2 className="font-display text-xl font-bold text-white">{launching3dName}</h2>
            <p className="text-xs text-slate-400">{t.game.loading3d}</p>
          </div>
        </div>
      )}

      {/* Dedicated Game Mode Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-[#06070B]/95">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <CodedStrongLogo size={34} />
            <span className="font-display text-sm font-bold tracking-wider text-white">
              CODEDSTRONG
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline font-mono text-xs text-[#E11D2E]">
              {en ? 'EXPLORATION · GAME MODE' : 'EXPLORACIÓN · MODO JUEGO'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitch compact />

            {onOpenProfileHub && profile && (
              <button
                type="button"
                onClick={onOpenProfileHub}
                className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#38BDF8] whitespace-nowrap"
              >
                <User className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="max-w-[120px] truncate">{profile.explorerName}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSwitchToInfoMode}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-[#38BDF8]/20 transition-colors whitespace-nowrap"
            >
              <Microscope className="h-3.5 w-3.5" />
              <span>{scientific ? (en ? 'Science Center' : 'Centro Científico') : en ? 'Learn' : 'Aprender'}</span>
            </button>

            <button
              type="button"
              data-testid="game-return-selector"
              onClick={onReturnToSelector}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0D1119] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#E11D2E]/70 hover:text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#E11D2E]" />
              <span>{t.common.modesBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 lg:px-8 space-y-8">
        {/* Expedition Briefing Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-amber-400">
              {scientific
                ? en
                  ? 'EXPEDITION DECK · 9 FULL 3D PLAYABLE SCENARIOS'
                  : 'BASE DE EXPEDICIONES · 9 ESCENARIOS 3D JUGABLES COMPLETOS'
                : en
                  ? 'PICK A WORLD TO DRIVE & EXPLORE IN 3D'
                  : 'ELIGE UN LUGAR PARA CONDUCIR Y EXPLORAR EN 3D'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              {scientific
                ? en
                  ? '3D Expedition Configurator & Targets'
                  : 'Configuración de Expedición y Destinos 3D'
                : en
                  ? 'Choose Your 3D Exploration Destination'
                  : 'Elige tu Destino de Exploración 3D'}
            </h1>
            <p className="max-w-2xl text-sm text-slate-400">
              {scientific ? t.game.hubSubtitleScientific : t.game.hubSubtitleSimple}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2">
            {onChangeInfoDensity && (
              <ExperienceModeSwitch
                infoDensity={effectiveDensity}
                onChange={onChangeInfoDensity}
                size="sm"
              />
            )}
            {scientific && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-slate-300 tabular-nums">
                <span>{en ? 'Active 3D worlds: 9/9' : 'Destinos 3D activos: 9/9'}</span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>
                  {en ? 'Journal notes:' : 'Notas en diario:'} {state.discoveries.length}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 9 Destinations Split Layout: Selector Grid + Active Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 9 Destinations Selector */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {gameDestinations.map((dest) => {
              const selected = dest.id === activeDest.id;
              const scouted = state.scoutedDestinationIds.includes(dest.id);
              const playable3d =
                dest.id === 'mars' || dest.id === 'moon' || isTerrestrial3DPlayable(dest.id);
              const siteSummary = getSiteProgressSummary(state, dest.id);

              return (
                <button
                  key={dest.id}
                  type="button"
                  data-testid={`dest-card-${dest.id}`}
                  onClick={() => handleSelectDestination(dest.id)}
                  className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                    selected
                      ? 'border-[#E11D2E] bg-[#0D1119]'
                      : 'border-slate-800 bg-[#0D1119]/80 hover:border-slate-700'
                  }`}
                >
                  <div className="relative h-28 w-full overflow-hidden bg-[#06070B]">
                    <ResponsiveImage
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-transparent to-transparent"
                    />
                    {scientific && (
                      <>
                        <span className="absolute bottom-2 left-2.5 font-mono text-[10px] text-[#38BDF8]">
                          {dest.category}
                        </span>
                        <span className="absolute top-2 left-2.5 rounded bg-[#06070B]/90 border border-[#38BDF8]/50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#38BDF8]">
                          3D {en ? 'READY' : 'ACTIVO'}
                        </span>
                      </>
                    )}
                    {scouted && (
                      <CheckCircle2
                        aria-label={en ? 'Prepared destination' : 'Destino preparado'}
                        className="absolute top-2 right-2 h-4 w-4 text-emerald-400"
                      />
                    )}
                  </div>

                  <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h2 className="font-display text-sm font-semibold text-white line-clamp-1">
                        {dest.name}
                      </h2>
                      <p className="text-[11px] text-slate-400 truncate">
                        {scientific ? dest.regionLabel : getSitePlainTag(dest.id, language)}
                      </p>
                      {SITE_PLAIN_GUIDE[dest.id] && (
                        <p className="mt-1 text-[11px] text-slate-300 line-clamp-2 leading-snug">
                          {en
                            ? SITE_PLAIN_GUIDE[dest.id].plainPitchEn
                            : SITE_PLAIN_GUIDE[dest.id].plainPitch}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1 pt-1">
                      {scientific && SITE_PLAIN_GUIDE[dest.id] && (
                        <p className="font-mono text-[10px] text-amber-300/90 truncate">
                          {SITE_PLAIN_GUIDE[dest.id].landmarksSummary}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                        <span className="text-[#38BDF8]">{dest.gravityPlain}</span>
                        {scientific && playable3d && (
                          <span className="text-[#F1F5F9]">{siteSummary.overallPct}%</span>
                        )}
                      </div>
                      {scientific && playable3d && (
                        <div className="h-1 w-full overflow-hidden rounded bg-slate-800">
                          <div
                            className="h-full bg-[#38BDF8]"
                            style={{ width: `${siteSummary.overallPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Destination Preview + Persistent Journal & Controls */}
          <div className="lg:col-span-5 space-y-5">
            <article className="rounded-lg border border-slate-800 bg-[#0D1119] overflow-hidden">
              <div className="relative h-48 w-full bg-[#06070B]">
                <ResponsiveImage
                  src={activeDest.imageUrl}
                  alt={activeDest.name}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/30 to-transparent"
                />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#38BDF8]">
                      {scientific ? activeDest.category : getSitePlainTag(activeDest.id, language)}
                    </p>
                    <h2 className="font-display text-lg font-bold text-white">{activeDest.name}</h2>
                  </div>
                  {scientific && activeSummary.playable && (
                    <span className="rounded bg-[#06070B]/92 border border-[#38BDF8]/40 px-2 py-0.5 font-mono text-xs font-bold text-[#38BDF8] tabular-nums">
                      {activeSummary.overallPct}% {t.selector.progressCompleted}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-4">
                {activePlain ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {en ? activePlain.plainPitchEn : activePlain.plainPitch}
                    </p>
                    <div className="rounded border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-1 text-xs">
                      <span className="font-mono text-[10px] text-emerald-300 block">
                        {en ? 'WHAT YOU WILL SEE INSIDE' : 'QUÉ VERÁS AL ENTRAR'}
                      </span>
                      <p className="text-slate-200 leading-relaxed">{activePlain.whatYouSee3D}</p>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      <strong className="text-sky-300">
                        {en ? 'Why agencies study it:' : '¿Por qué se estudia?'}
                      </strong>{' '}
                      {activePlain.whySpaceStudiesIt}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-300 leading-relaxed">{activeDest.description}</p>
                )}

                <div className="grid grid-cols-1 gap-2 border-y border-slate-800 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-amber-400" />
                      {en ? 'Vehicle' : 'Vehículo'}
                    </span>
                    <span className="font-medium text-white text-right">
                      {scientific ? activeDest.vehicleName : activeDest.vehiclePlain}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5 text-sky-400" />
                      {en ? 'Gravity' : 'Gravedad'}
                    </span>
                    <span className="font-mono text-sky-300 tabular-nums text-right">
                      {scientific
                        ? `${activeDest.gravityPlain} · ${activeDest.gravityDisplay}`
                        : activeDest.gravityPlain}
                    </span>
                  </div>
                  {scientific && activeSummary.playable && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">
                        {en ? 'Site completion' : 'Avance en escenario'}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                        {activeSummary.discoveredPois}/{activeSummary.totalPois} POI ·{' '}
                        {activeSummary.collectedSamples}/{activeSummary.totalSamples}{' '}
                        {en ? 'samples' : 'muestras'} · {activeSummary.footActivitiesDone}/
                        {activeSummary.totalFootActivities} {en ? 'on foot' : 'a pie'}
                      </span>
                    </div>
                  )}
                </div>

                {scientific && (
                  <>
                    <div className="space-y-1.5">
                      <h3 className="font-mono text-[11px] text-slate-400">
                        {en ? 'OPTIONAL MISSIONS & TASKS' : 'MISIONES OPCIONALES Y ACTIVIDADES'}
                      </h3>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {activeDest.optionalObjectives.map((obj) => (
                          <li key={obj}>• {obj}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-mono text-[11px] text-slate-400">
                        {en ? 'FIELD INSTRUMENTS' : 'INSTRUMENTOS PORTÁTILES'} (
                        {instrumentsList.length})
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {instrumentsList.join(' · ')}
                      </p>
                    </div>
                  </>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                  {activeDest.id === 'mars' && (
                    <button
                      type="button"
                      data-testid="launch-mars-3d"
                      onClick={() => launchDestination3D('mars', activeDest.name)}
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#E11D2E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#be123c] transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{t.game.enterTerrain3d} · {t.common.mars.toUpperCase()}</span>
                    </button>
                  )}

                  {activeDest.id === 'moon' && (
                    <button
                      type="button"
                      data-testid="launch-moon-3d"
                      onClick={() => launchDestination3D('moon', activeDest.name)}
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#E11D2E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#be123c] transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{t.game.enterTerrain3d} · {t.common.moon.toUpperCase()}</span>
                    </button>
                  )}

                  {isTerrestrial3DPlayable(activeDest.id) && (
                    <button
                      type="button"
                      data-testid="launch-earth-3d"
                      onClick={() => launchDestination3D(activeDest.id, activeDest.name)}
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#E11D2E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#be123c] transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{t.game.enterTerrain3d} · {activeDest.name.toUpperCase()}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="toggle-scouted-dest"
                    onClick={handleToggleScouted}
                    className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isScouted
                        ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'border border-slate-700 bg-[#06070B] text-slate-200 hover:border-[#38BDF8]'
                    }`}
                  >
                    <BookmarkCheck className="h-4 w-4" />
                    <span>
                      {isScouted
                        ? en
                          ? 'Prepared'
                          : 'Destino preparado'
                        : en
                          ? 'Mark prepared'
                          : 'Marcar como preparado'}
                    </span>
                  </button>
                </div>
              </div>
            </article>

            {/* Persistent Expedition Log Note Box */}
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] p-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowJournalBox((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <NotebookPen className="h-4 w-4 text-[#38BDF8]" />
                  <span>
                    {en ? 'Expedition Log' : 'Diario de Expedición'} ({destNotes.length})
                  </span>
                </span>
                {showJournalBox ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showJournalBox && (
                <div className="space-y-3 pt-1">
                  <form onSubmit={handleAddJournalEntry} className="flex gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder={
                        en
                          ? `Record note on ${activeDest.name}...`
                          : `Registrar nota sobre ${activeDest.name}...`
                      }
                      className="flex-1 rounded border border-slate-700 bg-[#06070B] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                    />
                    <button
                      type="submit"
                      className="rounded border border-slate-700 bg-[#06070B] px-3 py-1.5 text-xs font-medium text-white hover:border-[#38BDF8]"
                    >
                      {en ? 'Save' : 'Guardar'}
                    </button>
                  </form>
                  {destNotes.length > 0 && (
                    <ul className="space-y-1.5 max-h-32 overflow-y-auto text-xs text-slate-300">
                      {destNotes.map((n) => (
                        <li
                          key={n.id}
                          className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-1"
                        >
                          <span className="truncate">{n.title}</span>
                          <span className="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                            {new Date(n.timestampIso).toLocaleTimeString(en ? 'en-US' : 'es-ES', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Persistent Controls & Sensitivity Configuration */}
            <div className="rounded-lg border border-slate-800 bg-[#0D1119] p-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowControlsBox((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#38BDF8]" />
                  <span>{en ? 'Control Preferences' : 'Preferencias de Control'}</span>
                </span>
                {showControlsBox ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showControlsBox && (
                <div className="space-y-2.5 text-xs pt-1">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <label htmlFor="game-cam-sens">
                        {en ? 'Camera sensitivity' : 'Sensibilidad de cámara'}
                      </label>
                      <span className="font-mono text-amber-300 tabular-nums">
                        {state.controlSettings.cameraSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      id="game-cam-sens"
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      value={state.controlSettings.cameraSensitivity}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onChangeState((prev) => ({
                          ...prev,
                          controlSettings: {
                            ...prev.controlSettings,
                            cameraSensitivity: val,
                          },
                        }));
                      }}
                      className="w-full accent-amber-400"
                    />
                  </div>

                  <label className="flex items-center justify-between gap-2 text-slate-300 cursor-pointer">
                    <span>
                      {en
                        ? 'On-screen touch controls (mobile/tablet)'
                        : 'Controles táctiles en pantalla (móvil/tablet)'}
                    </span>
                    <input
                      type="checkbox"
                      checked={state.controlSettings.touchControlsEnabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeState((prev) => ({
                          ...prev,
                          controlSettings: {
                            ...prev.controlSettings,
                            touchControlsEnabled: checked,
                          },
                        }));
                      }}
                      className="accent-amber-400"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 text-slate-300 cursor-pointer">
                    <span>
                      {en ? 'Auto-fade HUD while driving' : 'Ocultar HUD automáticamente al conducir'}
                    </span>
                    <input
                      type="checkbox"
                      checked={state.controlSettings.autoHideHudOnDrive}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeState((prev) => ({
                          ...prev,
                          controlSettings: {
                            ...prev.controlSettings,
                            autoHideHudOnDrive: checked,
                          },
                        }));
                      }}
                      className="accent-amber-400"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tiered Campaign Missions & Leaderboard */}
        {profile && profilesForRanking.length > 0 && (
          <div className="rounded-lg border border-slate-800 bg-[#0D1119] p-4 space-y-4">
            <button
              type="button"
              onClick={() => setShowRankingBox((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <span className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                <span>{t.game.tierMissionsTitle}</span>
              </span>
              {showRankingBox ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {showRankingBox && (
              <RankingBoard profiles={profilesForRanking} activeProfile={profile} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
