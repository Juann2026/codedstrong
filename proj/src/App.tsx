import { Award, Loader2 } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlossaryModal } from './components/GlossaryModal';
import { ModeSelector } from './components/ModeSelector';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileHubModal } from './components/ProfileHubModal';
import { ACHIEVEMENTS_CATALOG } from './data/progressionCatalog';
import { KNOWN_ANALOG_SITE_IDS } from './data/siteIds';
import { I18nProvider } from './i18n/I18nContext';
import type { AppLanguage } from './i18n/translations';
import type {
  AppMode,
  AvatarOptionId,
  ExperienceStyle,
  GameModeState,
  InformationModeState,
  NavSection,
  PersistedCodedStrongState,
  TargetBodyId,
  UserProfile,
} from './types/space';
import { useAnalogSites } from './utils/analogSitesLoader';
import { initPlausibleAnalytics, setAnalyticsOptOut, trackEvent } from './utils/analytics';
import { evaluateProfileProgression } from './utils/progressionEngine';
import {
  createPersonalProfile,
  loadPersistedState,
  parseImportedProfileJson,
  savePersistedState,
} from './utils/storage';

const InformationMode = lazy(() =>
  import('./components/InformationMode').then((m) => ({ default: m.InformationMode })),
);
const GameMode = lazy(() =>
  import('./components/GameMode').then((m) => ({ default: m.GameMode })),
);

function resolveInitialMode(): AppMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'information';
    if (params.get('section')) return 'information';
    const modeParam = params.get('mode');
    if (modeParam === 'game' || modeParam === 'information' || modeParam === 'selector') {
      return modeParam;
    }
  }
  return 'selector';
}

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

const VALID_BODIES: TargetBodyId[] = ['mars', 'moon'];

function LazyModuleFallback({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#06070B] text-slate-300">
      <Loader2 className="h-7 w-7 animate-spin text-[#38BDF8]" />
      <p className="text-xs font-mono uppercase tracking-wider text-slate-400">{label}</p>
    </div>
  );
}

export default function App() {
  const [persisted, setPersisted] = useState<PersistedCodedStrongState>(() => loadPersistedState());
  const [appMode, setAppMode] = useState<AppMode>(() => resolveInitialMode());
  const [profileHubTab, setProfileHubTab] = useState<
    null | 'perfil' | 'preferencias' | 'logros' | 'recompensas' | 'album' | 'cuentas'
  >(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [autoLaunchDestId, setAutoLaunchDestId] = useState<string | null>(null);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const unlockTimerRef = useRef<number>(0);

  const { sites, loading: sitesLoading, error: sitesError, reload: reloadSites } = useAnalogSites();

  const activeProfile = useMemo(
    () =>
      persisted.profiles.find((p) => p.id === persisted.activeProfileId) ||
      persisted.profiles[0],
    [persisted.profiles, persisted.activeProfileId],
  );

  const activeLanguage: AppLanguage = activeProfile.preferences.language === 'en' ? 'en' : 'es';

  const showUnlockNotice = useCallback((text: string) => {
    setUnlockToast(text);
    clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = window.setTimeout(() => setUnlockToast(null), 4200);
  }, []);

  // Apply deep link query parameters (?autostart=1, ?section=, ?site=, ?body=) on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const sectionParam = params.get('section') as NavSection | null;
    const siteParam = params.get('site');
    const bodyParam = params.get('body') as TargetBodyId | null;

    if (autostart || sectionParam || siteParam || bodyParam) {
      setPersisted((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => {
          if (p.id !== prev.activeProfileId) return p;
          const nextSection =
            sectionParam && VALID_SECTIONS.includes(sectionParam)
              ? sectionParam
              : autostart
                ? 'globo'
                : p.information.activeSection;
          const nextSite =
            siteParam && (KNOWN_ANALOG_SITE_IDS as readonly string[]).includes(siteParam)
              ? siteParam
              : p.information.selectedSiteId;
          const nextBody =
            bodyParam && VALID_BODIES.includes(bodyParam)
              ? bodyParam
              : p.information.targetBodyId;
          return {
            ...p,
            information: {
              ...p.information,
              activeSection: nextSection,
              selectedSiteId: nextSite,
              targetBodyId: nextBody,
            },
          };
        }),
      }));
    }
    return () => clearTimeout(unlockTimerRef.current);
  }, []);

  // Keep Plausible analytics opt-out & script synced
  useEffect(() => {
    setAnalyticsOptOut(Boolean(activeProfile.preferences.analyticsOptOut));
    initPlausibleAnalytics();
  }, [activeProfile.preferences.analyticsOptOut]);

  // Persist v2 multi-profile store whenever anything changes
  useEffect(() => {
    savePersistedState({
      ...persisted,
      lastMode: appMode,
    });
  }, [persisted, appMode]);

  // Expose active mode & info diagnostics cleanly on body
  useEffect(() => {
    document.body.dataset.mode = appMode;
    document.body.dataset.section =
      appMode === 'information' ? activeProfile.information.activeSection : appMode;
    document.body.dataset.site =
      appMode === 'information'
        ? activeProfile.information.selectedSiteId
        : activeProfile.game.selectedDestinationId;
    document.body.dataset.profile = activeProfile.explorerName;
    document.body.dataset.lang = activeLanguage;
  }, [
    appMode,
    activeLanguage,
    activeProfile.information.activeSection,
    activeProfile.information.selectedSiteId,
    activeProfile.game.selectedDestinationId,
    activeProfile.explorerName,
  ]);

  const handleUpdateInfoState = useCallback(
    (updater: (prev: InformationModeState) => InformationModeState) => {
      setPersisted((cur) => ({
        ...cur,
        profiles: cur.profiles.map((p) =>
          p.id === cur.activeProfileId
            ? {
                ...p,
                lastActiveIso: new Date().toISOString(),
                information: updater(p.information),
              }
            : p,
        ),
      }));
    },
    [],
  );

  const handleUpdateGameState = useCallback(
    (updater: (prev: GameModeState) => GameModeState) => {
      setPersisted((cur) => {
        let toastToDisplay: string | null = null;
        const nextProfiles = cur.profiles.map((p) => {
          if (p.id !== cur.activeProfileId) return p;
          const nextGame = updater(p.game);
          const evalRes = evaluateProfileProgression(nextGame, p.progression);
          const isEn = p.preferences.language === 'en';
          if (evalRes.leveledUpTo) {
            toastToDisplay = isEn
              ? `Level Up! Level ${evalRes.leveledUpTo.level}: ${evalRes.leveledUpTo.title}`
              : `¡Subiste al Nivel ${evalRes.leveledUpTo.level}: ${evalRes.leveledUpTo.title}!`;
          } else if (evalRes.newlyUnlockedAchievements.length > 0) {
            const ach = ACHIEVEMENTS_CATALOG.find(
              (a) => a.id === evalRes.newlyUnlockedAchievements[0],
            );
            if (ach) {
              toastToDisplay = isEn
                ? `Achievement unlocked: ${ach.title} (+${ach.xpBonus} XP)`
                : `Logro desbloqueado: ${ach.title} (+${ach.xpBonus} XP)`;
            }
          } else if (evalRes.newlyUnlockedRewards.length > 0) {
            toastToDisplay = isEn
              ? 'New visual reward unlocked in your Profile!'
              : '¡Nueva recompensa visual desbloqueada en tu Perfil!';
          }
          return {
            ...p,
            lastActiveIso: new Date().toISOString(),
            game: nextGame,
            progression: evalRes.progression,
          };
        });
        if (toastToDisplay) {
          queueMicrotask(() => showUnlockNotice(toastToDisplay!));
        }
        return { ...cur, profiles: nextProfiles };
      });
    },
    [showUnlockNotice],
  );

  const handleUpdateActiveProfile = useCallback(
    (updater: (cur: UserProfile) => UserProfile) => {
      setPersisted((cur) => ({
        ...cur,
        profiles: cur.profiles.map((p) =>
          p.id === cur.activeProfileId
            ? { ...updater(p), lastActiveIso: new Date().toISOString() }
            : p,
        ),
      }));
    },
    [],
  );

  const handleChangeLanguage = useCallback(
    (nextLang: AppLanguage) => {
      handleUpdateActiveProfile((cur) => ({
        ...cur,
        preferences: { ...cur.preferences, language: nextLang },
      }));
      trackEvent('language_changed', { language: nextLang });
    },
    [handleUpdateActiveProfile],
  );

  const handleCreateProfile = useCallback(
    (payload: { name: string; avatarId: AvatarOptionId; experienceStyle: ExperienceStyle }) => {
      const created = createPersonalProfile(payload);
      setPersisted((cur) => ({
        ...cur,
        activeProfileId: created.id,
        profiles: [...cur.profiles, created],
      }));
      showUnlockNotice(
        activeLanguage === 'en'
          ? `Profile created: ${created.explorerName}`
          : `Perfil creado: ${created.explorerName}`,
      );
    },
    [activeLanguage, showUnlockNotice],
  );

  const handleSelectProfile = useCallback((profileId: string) => {
    setPersisted((cur) => ({
      ...cur,
      activeProfileId: profileId,
    }));
  }, []);

  const handleDeleteProfile = useCallback((profileId: string) => {
    setPersisted((cur) => {
      const filtered = cur.profiles.filter((p) => p.id !== profileId);
      if (filtered.length === 0) return cur;
      const nextActive =
        cur.activeProfileId === profileId ? filtered[0].id : cur.activeProfileId;
      return {
        ...cur,
        activeProfileId: nextActive,
        profiles: filtered,
      };
    });
  }, []);

  const handleImportProfileJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      const parsed = parseImportedProfileJson(jsonText);
      if (!parsed) {
        return {
          ok: false,
          error:
            activeLanguage === 'en'
              ? 'The selected JSON file is not a valid CODEDSTRONG profile.'
              : 'El archivo JSON no corresponde a un perfil válido de CODEDSTRONG.',
        };
      }
      setPersisted((cur) => ({
        ...cur,
        activeProfileId: parsed.id,
        profiles: [...cur.profiles, parsed],
      }));
      return { ok: true };
    },
    [activeLanguage],
  );

  const handleEnterMode = (nextMode: AppMode) => {
    setAppMode(nextMode);
    trackEvent('mode_enter', { mode: nextMode });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenInfoSection = (section: NavSection) => {
    handleUpdateInfoState((prev) => ({
      ...prev,
      activeSection: section,
      targetBodyId:
        section === 'marte' ? 'mars' : section === 'luna' ? 'moon' : prev.targetBodyId,
    }));
    handleEnterMode('information');
  };

  const handleContinueLastExpedition = () => {
    setAutoLaunchDestId(activeProfile.game.selectedDestinationId);
    handleEnterMode('game');
  };

  const handleUpdateInfoDensity = useCallback(
    (density: UserProfile['preferences']['infoDensity']) => {
      handleUpdateActiveProfile((cur) => ({
        ...cur,
        preferences: { ...cur.preferences, infoDensity: density },
      }));
    },
    [handleUpdateActiveProfile],
  );

  const textSizeClass = activeProfile.preferences.textSize === 'large' ? 'text-[17px]' : '';

  return (
    <I18nProvider language={activeLanguage} onChangeLanguage={handleChangeLanguage}>
      <div className={textSizeClass}>
        {appMode === 'information' && (
          <ErrorBoundary
            fallbackTitle={
              activeLanguage === 'en'
                ? 'Could not load Information Mode'
                : 'No se pudo cargar el Modo Información'
            }
            onReset={() => handleEnterMode('selector')}
          >
            <Suspense
              fallback={
                <LazyModuleFallback
                  label={
                    activeLanguage === 'en'
                      ? 'Loading Science Center...'
                      : 'Cargando Centro Científico...'
                  }
                />
              }
            >
              <InformationMode
                sites={sites}
                sitesLoading={sitesLoading}
                sitesError={sitesError}
                onReloadSites={reloadSites}
                allProfiles={persisted.profiles}
                activeProfile={activeProfile}
                state={activeProfile.information}
                explorerName={activeProfile.explorerName}
                infoDensity={activeProfile.preferences.infoDensity}
                onChangeInfoDensity={handleUpdateInfoDensity}
                onOpenProfileHub={() => setProfileHubTab('perfil')}
                onOpenGlossary={() => setGlossaryOpen(true)}
                onChangeState={handleUpdateInfoState}
                onReturnToSelector={() => handleEnterMode('selector')}
                onSwitchToGameMode={() => handleEnterMode('game')}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {appMode === 'game' && (
          <ErrorBoundary
            fallbackTitle={
              activeLanguage === 'en'
                ? 'Could not load 3D Game Mode'
                : 'No se pudo cargar el Modo Juego 3D'
            }
            onReset={() => handleEnterMode('selector')}
          >
            <Suspense
              fallback={
                <LazyModuleFallback
                  label={
                    activeLanguage === 'en'
                      ? 'Initializing 3D Simulator...'
                      : 'Inicializando Simulador 3D...'
                  }
                />
              }
            >
              <GameMode
                sites={sites}
                allProfiles={persisted.profiles}
                state={activeProfile.game}
                profile={activeProfile}
                infoDensity={activeProfile.preferences.infoDensity}
                onChangeInfoDensity={handleUpdateInfoDensity}
                autoLaunchDestId={autoLaunchDestId}
                onClearAutoLaunch={() => setAutoLaunchDestId(null)}
                onOpenProfileHub={() => setProfileHubTab('perfil')}
                onChangeState={handleUpdateGameState}
                onReturnToSelector={() => handleEnterMode('selector')}
                onSwitchToInfoMode={() => handleEnterMode('information')}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {appMode === 'selector' && (
          <ModeSelector
            infoState={activeProfile.information}
            gameState={activeProfile.game}
            profile={activeProfile}
            profilesCount={persisted.profiles.length}
            onChangeInfoDensity={handleUpdateInfoDensity}
            onSelectGameMode={() => handleEnterMode('game')}
            onContinueLastExpedition={handleContinueLastExpedition}
            onSelectInfoMode={() => handleEnterMode('information')}
            onOpenInfoSection={handleOpenInfoSection}
            onOpenGlossary={() => setGlossaryOpen(true)}
            onOpenProfileHub={(tab = 'perfil') => setProfileHubTab(tab)}
          />
        )}

        {/* Personal Profile, Preferences & Progression Hub Modal */}
        {profileHubTab && (
          <ProfileHubModal
            initialTab={profileHubTab}
            sites={sites}
            profiles={persisted.profiles}
            activeProfile={activeProfile}
            onSelectProfile={handleSelectProfile}
            onCreateProfile={handleCreateProfile}
            onUpdateActiveProfile={handleUpdateActiveProfile}
            onDeleteProfile={handleDeleteProfile}
            onImportProfileJson={handleImportProfileJson}
            onClose={() => setProfileHubTab(null)}
          />
        )}

        {/* Interactive Scientific & Plain-Language Glossary */}
        <GlossaryModal
          open={glossaryOpen}
          onClose={() => setGlossaryOpen(false)}
          infoDensity={activeProfile.preferences.infoDensity}
        />

        {/* Offline PWA Status */}
        <OfflineIndicator />

        {/* Subtle Progression / Achievement Unlock Toast */}
        {unlockToast && (
          <div
            className="pointer-events-none fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-lg border border-amber-400/70 bg-[#080C15]/95 px-4 py-2.5 text-xs font-semibold text-amber-200 shadow-2xl"
            data-testid="progression-unlock-toast"
          >
            <Award className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{unlockToast}</span>
          </div>
        )}
      </div>
    </I18nProvider>
  );
}
