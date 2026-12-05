import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  Microscope,
  Play,
  Scale,
  Sliders,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { AVATAR_OPTIONS } from '../data/progressionCatalog';
import { KNOWN_ANALOG_SITE_IDS, KNOWN_ANALOG_SITE_LABELS } from '../data/siteIds';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type {
  GameModeState,
  InfoDensity,
  InformationModeState,
  NavSection,
  UserProfile,
} from '../types/space';
import { formatInfoSectionLabel, isScientificMode } from '../utils/plainLanguage';
import { computeGlobalProgressSummary, getLevelForXp } from '../utils/progressionEngine';
import { CodedStrongLogo } from './CodedStrongLogo';
import { ExperienceModeSwitch } from './ExperienceModeSwitch';
import { LanguageSwitch } from './LanguageSwitch';
import { PWAInstallButton } from './PWAInstallButton';
import { ResponsiveImage } from './ResponsiveImage';

interface ModeSelectorProps {
  infoState: InformationModeState;
  gameState: GameModeState;
  profile: UserProfile;
  profilesCount: number;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onSelectGameMode: () => void;
  onContinueLastExpedition: () => void;
  onSelectInfoMode: () => void;
  onOpenInfoSection?: (section: NavSection) => void;
  onOpenGlossary?: () => void;
  onOpenProfileHub: (
    tab?: 'perfil' | 'preferencias' | 'logros' | 'recompensas' | 'album' | 'cuentas',
  ) => void;
}

export function ModeSelector({
  infoState,
  gameState,
  profile,
  profilesCount,
  onChangeInfoDensity,
  onSelectGameMode,
  onContinueLastExpedition,
  onSelectInfoMode,
  onOpenInfoSection,
  onOpenGlossary,
  onOpenProfileHub,
}: ModeSelectorProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(profile.preferences.infoDensity);

  const getSiteLabel = (siteId: string) => {
    const entry = KNOWN_ANALOG_SITE_LABELS[siteId];
    if (!entry) return siteId;
    return en ? entry.nameEn : entry.nameEs;
  };

  const activeSiteName = getSiteLabel(infoState.selectedSiteId);
  const activeGameDestName =
    gameState.selectedDestinationId === 'mars'
      ? en
        ? 'Mars · Jezero Crater'
        : 'Marte · Cráter Jezero'
      : gameState.selectedDestinationId === 'moon'
        ? en
          ? 'The Moon · Taurus-Littrow'
          : 'La Luna · Taurus-Littrow'
        : getSiteLabel(gameState.selectedDestinationId);

  const levelInfo = getLevelForXp(profile.progression.xp);
  const globalStats = computeGlobalProgressSummary(gameState, profile.progression);
  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) || AVATAR_OPTIONS[0];

  const isPlayableSelected =
    gameState.selectedDestinationId === 'mars' ||
    gameState.selectedDestinationId === 'moon' ||
    (KNOWN_ANALOG_SITE_IDS as readonly string[]).includes(gameState.selectedDestinationId);

  const previewShots = [
    {
      src: '/assets/sites/atacama_main.jpg',
      labelEs: 'Atacama · Salar y Cielo Estéril',
      labelEn: 'Atacama · Hyperarid Salt Pan',
    },
    {
      src: '/assets/sites/timanfaya_main.jpg',
      labelEs: 'Lanzarote · Lavas de Timanfaya',
      labelEn: 'Lanzarote · Timanfaya Basalt',
    },
    {
      src: '/assets/mars/jezero_pano.jpg',
      labelEs: 'Marte · Jezero Perseverance',
      labelEn: 'Mars · Jezero Perseverance',
    },
    {
      src: '/assets/moon/apollo17_pano.jpg',
      labelEs: 'La Luna · Apollo 17 Taurus-Littrow',
      labelEn: 'The Moon · Apollo 17 Valley',
    },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#06070B] text-[#F1F5F9] flex flex-col justify-between">
      {/* Real Earth from space photography backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <ResponsiveImage
          src="/assets/hero/earth_bluemarble.jpg"
          alt="NASA Blue Marble Earth satellite view"
          priority
          className="h-full w-full object-cover object-center opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#06070B]/92 via-[#06070B]/80 to-[#06070B]"
        />
      </div>

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 flex flex-col justify-between px-6 py-7 lg:px-12 lg:py-10 gap-6">
        {/* Welcome Header & Account Personal Strip */}
        <header className="space-y-5 border-b border-slate-800/80 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="shrink-0 pt-0.5">
                <CodedStrongLogo size={68} />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-white leading-[1.1] text-balance">
                  CODEDSTRONG — EARTH TO MARS &amp; MOON SIMULATOR
                </h1>
                <p className="max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
                  {scientific ? t.selector.subtitleScientific : t.selector.subtitleSimple}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <LanguageSwitch />
                <PWAInstallButton />
              </div>
              {onChangeInfoDensity && (
                <ExperienceModeSwitch
                  infoDensity={profile.preferences.infoDensity}
                  onChange={onChangeInfoDensity}
                  size="md"
                  showHint
                />
              )}
            </div>
          </div>

          {/* Personal Welcome & Quick Account/Progress Strip */}
          <div
            className="rounded-lg border border-slate-800 bg-[#0D1119]/95 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
            data-testid="welcome-profile-bar"
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/20 font-display text-sm font-bold text-slate-950"
                style={{ backgroundColor: avatar.primaryHex }}
              >
                {profile.explorerName.slice(0, 2).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    {t.selector.hello} {profile.explorerName}!
                  </span>
                  {scientific ? (
                    <>
                      <span
                        className="rounded px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                        style={{ backgroundColor: levelInfo.current.badgeColor }}
                      >
                        {t.selector.levelPrefix} {levelInfo.current.level} · {levelInfo.current.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {profile.progression.xp} XP
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-emerald-300 font-medium">
                      {levelInfo.current.title}
                    </span>
                  )}
                </div>
                {scientific ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
                    <span>
                      {t.selector.globalProgress}: {globalStats.overallPct}%
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.selector.achievements}: {globalStats.unlockedAchievementsCount}/
                      {globalStats.totalAchievementsCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {profile.isGuest ? t.selector.localGuest : t.selector.personalProfile}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {globalStats.overallPct > 0
                      ? `${globalStats.overallPct}% ${t.selector.progressCompleted}`
                      : t.selector.readyToExplore}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPlayableSelected && (
                <button
                  type="button"
                  data-testid="continue-last-expedition-btn"
                  onClick={onContinueLastExpedition}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {t.selector.continueBtn} {activeGameDestName}
                  </span>
                </button>
              )}

              <button
                type="button"
                data-testid="open-profile-accounts-btn"
                onClick={() =>
                  onOpenProfileHub(profile.isGuest && profilesCount === 1 ? 'cuentas' : 'perfil')
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E11D2E]/50 bg-[#E11D2E]/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-[#E11D2E]/20 transition-colors"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#E11D2E]" />
                <span>
                  {profile.isGuest
                    ? t.selector.createProfile
                    : `${t.selector.myProfile} (${profilesCount})`}
                </span>
              </button>

              <button
                type="button"
                data-testid="open-profile-prefs-btn"
                onClick={() => onOpenProfileHub('preferencias')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#06070B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8] transition-colors"
              >
                <Sliders className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>{t.selector.customize}</span>
              </button>

              <button
                type="button"
                data-testid="open-profile-achievements-btn"
                onClick={() => onOpenProfileHub('logros')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#06070B] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8] transition-colors"
              >
                <Award className="h-3.5 w-3.5 text-amber-400" />
                <span>{t.selector.achievements}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Two Equal-Prominence Mode Panels */}
        <section
          aria-label={en ? 'Primary mode selection' : 'Selección de modo principal'}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
        >
          {/* Option 1: Game Mode */}
          <article className="group flex flex-col justify-between rounded-lg border border-slate-800 bg-[#0D1119]/95 overflow-hidden transition-colors duration-200 hover:border-[#E11D2E]/70">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-[#06070B]">
              <ResponsiveImage
                src="/assets/mars/jezero_delta.jpg"
                alt="Jezero Crater delta photographed by NASA Perseverance"
                priority
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/35 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs font-mono text-rose-300">
                <span>
                  {scientific ? t.selector.gameCardTagScientific : t.selector.gameCardTagSimple}
                </span>
                <span className="text-slate-400">
                  7 {t.common.earth} · {t.common.mars} · {t.common.moon}
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-between p-6 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-[#E11D2E]">
                  <Compass className="h-5 w-5 shrink-0" />
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {t.selector.gameCardTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {scientific ? t.selector.gameCardDescScientific : t.selector.gameCardDescSimple}
                </p>
              </div>

              <div className="space-y-4 border-t border-slate-800/80 pt-4">
                {scientific ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400 tabular-nums">
                    <span>
                      {en ? 'Active destination:' : 'Destino activo:'} {activeGameDestName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {globalStats.totalSamplesCollected}/{globalStats.totalSamplesAvailable}{' '}
                      {en ? 'samples' : 'muestras'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {gameState.discoveries.length} {en ? 'field log entries' : 'registros en diario'}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {en ? 'Next destination:' : 'Próximo destino:'}{' '}
                    <strong className="text-slate-200">{activeGameDestName}</strong>
                  </p>
                )}

                <button
                  type="button"
                  data-testid="enter-game-mode"
                  onClick={onSelectGameMode}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-md bg-[#E11D2E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#be123c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 whitespace-nowrap"
                >
                  <Compass className="h-4 w-4" />
                  <span>{t.selector.enterGameBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>

          {/* Option 2: Information Mode */}
          <article className="group flex flex-col justify-between rounded-lg border border-slate-800 bg-[#0D1119]/95 overflow-hidden transition-colors duration-200 hover:border-[#38BDF8]/70">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-[#06070B]">
              <ResponsiveImage
                src="/assets/hero/earth_horizon_iss.jpg"
                alt="Earth horizon seen from the International Space Station (NASA)"
                priority
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/35 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs font-mono text-[#38BDF8]">
                <span>
                  {scientific ? t.selector.infoCardTagScientific : t.selector.infoCardTagSimple}
                </span>
                <span className="text-slate-400">
                  {en ? '7 Sites · Compare · AI · PDF' : '7 Sitios · Comparar · IA · PDF'}
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-between p-6 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-[#38BDF8]">
                  <Microscope className="h-5 w-5 shrink-0" />
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {t.selector.infoCardTitle}
                  </h2>
                </div>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {scientific ? t.selector.infoCardDescScientific : t.selector.infoCardDescSimple}
                </p>
              </div>

              <div className="space-y-4 border-t border-slate-800/80 pt-4">
                {scientific ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-400 tabular-nums">
                    <span>
                      {en ? 'Active analog:' : 'Terreno activo:'} {activeSiteName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {en ? 'Target:' : 'Destino:'}{' '}
                      {translateBodyName(infoState.targetBodyId, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {en ? 'Section:' : 'Sección:'}{' '}
                      {formatInfoSectionLabel(infoState.activeSection, language)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {en ? 'Featured analog:' : 'Lugar destacado:'}{' '}
                    <strong className="text-slate-200">{activeSiteName}</strong>
                  </p>
                )}

                <button
                  type="button"
                  data-testid="enter-info-mode"
                  onClick={onSelectInfoMode}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-md bg-[#38BDF8] px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
                >
                  <Microscope className="h-4 w-4" />
                  <span>{t.selector.enterInfoBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        </section>

        {/* Presentation: Problem, Solution & Preview Strip */}
        <section className="space-y-4 rounded-xl border border-slate-800/90 bg-[#0D1119]/92 p-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-800 bg-[#06070B]/90 p-4 space-y-1.5">
              <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#E11D2E]">
                <Compass className="h-3.5 w-3.5" />
                {t.selector.problemTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {t.selector.problemDesc}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#06070B]/90 p-4 space-y-1.5">
              <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#38BDF8]">
                <Sparkles className="h-3.5 w-3.5" />
                {t.selector.solutionTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {t.selector.solutionDesc}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                {t.selector.previewGalleryTitle}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenInfoSection && (
                  <button
                    type="button"
                    onClick={() => onOpenInfoSection('docente')}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#06070B] px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:border-[#38BDF8]"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>{t.selector.teacherShortcut}</span>
                  </button>
                )}
                {onOpenGlossary && (
                  <button
                    type="button"
                    onClick={onOpenGlossary}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#06070B] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#38BDF8]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>{t.selector.glossaryShortcut}</span>
                  </button>
                )}
                {onOpenInfoSection && (
                  <button
                    type="button"
                    onClick={() => onOpenInfoSection('informes')}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#06070B] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-500"
                  >
                    <Scale className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{t.selector.creditsShortcut}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {previewShots.map((shot) => (
                <button
                  key={shot.src}
                  type="button"
                  onClick={onSelectInfoMode}
                  className="group relative h-24 sm:h-28 overflow-hidden rounded-lg border border-slate-800 bg-[#06070B] text-left"
                >
                  <ResponsiveImage
                    src={shot.src}
                    alt={en ? shot.labelEn : shot.labelEs}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <span className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-slate-100 line-clamp-1">
                    {en ? shot.labelEn : shot.labelEs}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet Provenance Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/70 pt-4 text-xs text-slate-500">
          <span>
            {en
              ? 'CODEDSTRONG — Progress saves automatically in your browser'
              : 'CODEDSTRONG — Tu progreso se guarda automáticamente en este navegador'}
          </span>
          {scientific && (
            <span className="font-mono tabular-nums">
              1.00 g {t.common.earth} · 0.38 g {t.common.mars} · 0.165 g {t.common.moon}
            </span>
          )}
        </footer>
      </main>
    </div>
  );
}
