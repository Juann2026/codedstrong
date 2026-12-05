import { AlertTriangle, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import { useI18n } from '../i18n/I18nContext';
import type {
  AnalogSite,
  InfoDensity,
  InformationModeState,
  MissionActivityId,
  NavSection,
  TargetBodyId,
  UserProfile,
} from '../types/space';
import { trackEvent } from '../utils/analytics';
import { isScientificMode } from '../utils/plainLanguage';
import { evaluateMission } from '../utils/simulationEngine';
import { AnalogSitesCatalog } from './AnalogSitesCatalog';
import { CreditsLicensesSection } from './CreditsLicensesSection';
import { ErrorBoundary } from './ErrorBoundary';
import { ExperienceModeSwitch } from './ExperienceModeSwitch';
import { GeminiSiteAssistant } from './GeminiSiteAssistant';
import type { GlobeMarker } from './globe/useGlobeScene';
import { HeroLanding } from './HeroLanding';
import { MissionSimulator } from './MissionSimulator';
import { NasaLiveTelemetryPanel } from './NasaLiveTelemetryPanel';
import { Navbar } from './Navbar';
import { PlanetaryMode } from './PlanetaryMode';
import { ResearchNotebook } from './ResearchNotebook';
import { ReportBuilder } from './ReportBuilder';
import { ScientificComparison } from './ScientificComparison';
import { ShareResultsModal } from './ShareResultsModal';
import { TeacherModePanel } from './TeacherModePanel';

const Globe3D = lazy(() => import('./Globe3D').then((m) => ({ default: m.Globe3D })));
const TerrainExplorer = lazy(() =>
  import('./TerrainExplorer').then((m) => ({ default: m.TerrainExplorer })),
);

interface InformationModeProps {
  sites: AnalogSite[];
  sitesLoading?: boolean;
  sitesError?: string | null;
  onReloadSites?: () => void;
  allProfiles?: UserProfile[];
  activeProfile: UserProfile;
  state: InformationModeState;
  explorerName?: string;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onOpenProfileHub?: () => void;
  onOpenGlossary?: () => void;
  onChangeState: (updater: (prev: InformationModeState) => InformationModeState) => void;
  onReturnToSelector: () => void;
  onSwitchToGameMode: () => void;
}

function LazySectionLoader({ label }: { label: string }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-3 py-16 text-slate-300">
      <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" />
      <p className="text-xs font-mono text-slate-400">{label}</p>
    </div>
  );
}

export function InformationMode({
  sites,
  sitesLoading = false,
  sitesError = null,
  onReloadSites,
  allProfiles,
  activeProfile,
  state,
  explorerName,
  infoDensity = 'compact',
  onChangeInfoDensity,
  onOpenProfileHub,
  onOpenGlossary,
  onChangeState,
  onReturnToSelector,
  onSwitchToGameMode,
}: InformationModeProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const [shareOpen, setShareOpen] = useState(false);
  const aiPanelRef = useRef<HTMLDivElement | null>(null);

  const {
    activeSection,
    selectedSiteId,
    targetBodyId,
    selectedMarsFeatureId,
    selectedMoonFeatureId,
    selectedActivities,
  } = state;
  const scientific = isScientificMode(infoDensity);

  const activeSite = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const currentBody = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;
  const activeFeatureId =
    targetBodyId === 'mars'
      ? selectedMarsFeatureId
      : targetBodyId === 'moon'
        ? selectedMoonFeatureId
        : currentBody.features[0]?.id || '';

  const handleNavigate = (section: NavSection) => {
    onChangeState((prev) => ({
      ...prev,
      activeSection: section,
      targetBodyId:
        section === 'marte'
          ? prev.targetBodyId === 'moon'
            ? 'mars'
            : prev.targetBodyId
          : section === 'luna'
            ? 'moon'
            : prev.targetBodyId,
    }));
    trackEvent('section_view', { section });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSite = (siteId: string) => {
    onChangeState((prev) => ({ ...prev, selectedSiteId: siteId }));
  };

  const handleSelectTargetBody = (bodyId: TargetBodyId) => {
    onChangeState((prev) => ({ ...prev, targetBodyId: bodyId }));
  };

  const handleSelectFeature = (body: TargetBodyId, featureId: string) => {
    onChangeState((prev) => ({
      ...prev,
      selectedMarsFeatureId: body === 'mars' ? featureId : prev.selectedMarsFeatureId,
      selectedMoonFeatureId: body === 'moon' ? featureId : prev.selectedMoonFeatureId,
    }));
  };

  const handleSelectSiteAndExplore = (siteId: string) => {
    const site = sites.find((s) => s.id === siteId);
    onChangeState((prev) => ({
      ...prev,
      selectedSiteId: siteId,
      targetBodyId:
        site && site.primaryAnalogTarget !== 'both' ? site.primaryAnalogTarget : prev.targetBodyId,
      activeSection: 'explorar',
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompareSite = (siteId: string, bodyId: TargetBodyId) => {
    onChangeState((prev) => ({
      ...prev,
      selectedSiteId: siteId,
      targetBodyId: bodyId,
      activeSection: 'comparacion',
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActivity = (activityId: MissionActivityId) => {
    onChangeState((prev) => {
      const exists = prev.selectedActivities.includes(activityId);
      const nextActivities = exists
        ? prev.selectedActivities.length > 1
          ? prev.selectedActivities.filter((id) => id !== activityId)
          : prev.selectedActivities
        : [...prev.selectedActivities, activityId];
      return { ...prev, selectedActivities: nextActivities };
    });
  };

  const earthMarkers = useMemo<GlobeMarker[]>(
    () =>
      sites.map((site) => ({
        id: site.id,
        name: site.name,
        subtitle: `${site.location} · ${site.country}`,
        lat: site.coordinates.lat,
        lng: site.coordinates.lng,
        imageUrl: site.images[0]?.url ?? '/assets/hero/earth_bluemarble.jpg',
        description: site.summary,
        accentColor:
          site.primaryAnalogTarget === 'moon'
            ? '#e2e8f0'
            : site.primaryAnalogTarget === 'both'
              ? '#f59e0b'
              : '#38bdf8',
      })),
    [sites],
  );

  const missionEval = useMemo(() => {
    if (!activeSite) return undefined;
    return evaluateMission(activeSite, targetBodyId, selectedActivities);
  }, [activeSite, targetBodyId, selectedActivities]);

  const scrollToAiAssistant = () => {
    aiPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const renderDatasetGuard = () => {
    if (sitesLoading && sites.length === 0) {
      return <LazySectionLoader label={t.common.loadingSites} />;
    }
    if (sitesError && sites.length === 0) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-xl border border-[#E11D2E]/50 bg-[#0D1119] p-6 text-center space-y-3"
        >
          <AlertTriangle className="mx-auto h-7 w-7 text-[#E11D2E]" />
          <p className="text-sm font-semibold text-white">{sitesError}</p>
          {onReloadSites && (
            <button
              type="button"
              onClick={onReloadSites}
              className="inline-flex items-center gap-2 rounded bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.common.retry}
            </button>
          )}
        </div>
      );
    }
    return null;
  };

  const profilesList = allProfiles && allProfiles.length > 0 ? allProfiles : [activeProfile];

  return (
    <div className="min-h-screen flex flex-col bg-[#06070B] text-[#F1F5F9]">
      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        selectedSiteName={activeSite?.name || 'Atacama'}
        explorerName={explorerName}
        onOpenProfileHub={onOpenProfileHub}
        onOpenGlossary={onOpenGlossary}
        onReturnToSelector={onReturnToSelector}
        onSwitchToGameMode={onSwitchToGameMode}
      />

      {onChangeInfoDensity && (
        <div
          className="border-b border-slate-800/70 bg-[#090D16] px-4 py-1.5 lg:px-8"
          data-testid="info-density-strip"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              {scientific ? t.common.scientificHint : t.common.simpleHint}
            </span>
            <ExperienceModeSwitch infoDensity={infoDensity} onChange={onChangeInfoDensity} />
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'inicio' && (
          <>
            <HeroLanding
              infoDensity={infoDensity}
              onNavigate={handleNavigate}
              onSelectSiteAndExplore={handleSelectSiteAndExplore}
            />
            <div className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
              <NasaLiveTelemetryPanel />
            </div>
          </>
        )}

        {activeSection === 'globo' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <section className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8 space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#38BDF8]">
                      {scientific
                        ? en
                          ? 'INTERACTIVE PLANETARY CARTOGRAPHY'
                          : 'CARTOGRAFÍA PLANETARIA INTERACTIVA'
                        : en
                          ? 'WORLD 3D EXPLORER'
                          : 'EXPLORADOR MUNDIAL EN 3D'}
                    </p>
                    <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
                      {scientific ? t.globe.worldTitleScientific : t.globe.worldTitleSimple}
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('sitios')}
                    className="rounded border border-slate-700 bg-[#0D1119] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#38BDF8]/70 hover:text-white transition-colors"
                  >
                    {t.globe.viewAllSites}
                  </button>
                </div>

                <ErrorBoundary fallbackTitle="3D Globe failed to render">
                  <Suspense fallback={<LazySectionLoader label={t.common.loadingModule} />}>
                    <Globe3D
                      mode="earth"
                      infoDensity={infoDensity}
                      markers={earthMarkers}
                      selectedMarkerId={activeSite.id}
                      onSelectMarker={handleSelectSite}
                      onExploreMarker={handleSelectSiteAndExplore}
                    />
                  </Suspense>
                </ErrorBoundary>
              </section>
            )))}

        {activeSection === 'sitios' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <AnalogSitesCatalog
                sites={sites}
                selectedSiteId={activeSite.id}
                infoDensity={infoDensity}
                onSelectSite={handleSelectSite}
                onExploreSite={handleSelectSiteAndExplore}
                onCompareSite={handleCompareSite}
              />
            )))}

        {activeSection === 'explorar' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <div className="space-y-6 pb-8">
                <ErrorBoundary fallbackTitle="Terrain Explorer error">
                  <Suspense fallback={<LazySectionLoader label={t.common.loadingModule} />}>
                    <TerrainExplorer
                      sites={sites}
                      site={activeSite}
                      targetBodyId={targetBodyId}
                      infoDensity={infoDensity}
                      onSelectSite={handleSelectSite}
                      onSelectTargetBody={handleSelectTargetBody}
                      onBackToGlobe={() => handleNavigate('globo')}
                      onGoToComparison={() => handleNavigate('comparacion')}
                      onOpenAiAssistant={scrollToAiAssistant}
                    />
                  </Suspense>
                </ErrorBoundary>

                <div
                  ref={aiPanelRef}
                  className="mx-auto w-full max-w-[1440px] px-4 lg:px-8 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-[#38BDF8]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{t.ai.title.toUpperCase()}</span>
                  </div>
                  <GeminiSiteAssistant site={activeSite} targetBodyId={targetBodyId} />
                </div>

                <ResearchNotebook sites={sites} site={activeSite} targetBodyId={targetBodyId} />
              </div>
            )))}

        {activeSection === 'marte' && (
          <div className="space-y-8 pb-8">
            <PlanetaryMode
              body={currentBody}
              selectedFeatureId={
                currentBody.features.find((f) => f.id === activeFeatureId)?.id ||
                currentBody.features[0]?.id ||
                ''
              }
              infoDensity={infoDensity}
              onSelectFeature={(fid) => handleSelectFeature(currentBody.id, fid)}
              onSwitchBody={(b) => {
                handleSelectTargetBody(b);
                if (b === 'moon') {
                  onChangeState((p) => ({ ...p, activeSection: 'luna', targetBodyId: 'moon' }));
                }
              }}
              onGoToComparison={(b) => {
                handleSelectTargetBody(b);
                handleNavigate('comparacion');
              }}
            />
            <div className="mx-auto w-full max-w-[1440px] px-4 lg:px-8">
              <NasaLiveTelemetryPanel />
            </div>
          </div>
        )}

        {activeSection === 'luna' && (
          <PlanetaryMode
            body={
              targetBodyId === 'moon' || targetBodyId === 'mars'
                ? PLANETARY_BODIES.moon
                : currentBody
            }
            selectedFeatureId={selectedMoonFeatureId}
            infoDensity={infoDensity}
            onSelectFeature={(fid) => handleSelectFeature('moon', fid)}
            onSwitchBody={(b) => {
              handleSelectTargetBody(b);
              onChangeState((p) => ({
                ...p,
                activeSection: b === 'moon' ? 'luna' : 'marte',
                targetBodyId: b,
              }));
            }}
            onGoToComparison={(b) => {
              handleSelectTargetBody(b);
              handleNavigate('comparacion');
            }}
          />
        )}

        {activeSection === 'comparacion' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <div className="space-y-8 pb-8">
                <ScientificComparison
                  sites={sites}
                  site={activeSite}
                  targetBodyId={targetBodyId}
                  selectedFeatureId={activeFeatureId}
                  infoDensity={infoDensity}
                  onSelectSite={handleSelectSite}
                  onSelectTargetBody={handleSelectTargetBody}
                  onGoToSimulator={() => handleNavigate('simulador')}
                />
                <div className="mx-auto w-full max-w-[1440px] px-4 lg:px-8">
                  <GeminiSiteAssistant site={activeSite} targetBodyId={targetBodyId} />
                </div>
              </div>
            )))}

        {activeSection === 'simulador' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <MissionSimulator
                sites={sites}
                site={activeSite}
                targetBodyId={targetBodyId}
                selectedActivities={selectedActivities}
                infoDensity={infoDensity}
                onSelectSite={handleSelectSite}
                onSelectTargetBody={handleSelectTargetBody}
                onToggleActivity={handleToggleActivity}
                onGoToReport={() => handleNavigate('informes')}
                onShareResults={() => setShareOpen(true)}
              />
            )))}

        {activeSection === 'docente' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8">
                <TeacherModePanel
                  sites={sites}
                  selectedSiteId={activeSite.id}
                  targetBodyId={targetBodyId}
                  onSelectSite={handleSelectSite}
                  onSelectTargetBody={handleSelectTargetBody}
                  infoDensity={infoDensity}
                  profiles={profilesList}
                  activeProfile={activeProfile}
                />
              </section>
            )))}

        {activeSection === 'informes' &&
          (renderDatasetGuard() ||
            (activeSite && (
              <div className="space-y-6">
                <ReportBuilder
                  sites={sites}
                  site={activeSite}
                  targetBodyId={targetBodyId}
                  selectedFeatureId={activeFeatureId}
                  selectedActivities={selectedActivities}
                  explorerName={explorerName}
                  infoDensity={infoDensity}
                  onSelectSite={handleSelectSite}
                  onSelectTargetBody={handleSelectTargetBody}
                  onShareResults={() => setShareOpen(true)}
                />
                <CreditsLicensesSection sites={sites} />
              </div>
            )))}
      </main>

      {activeSite && (
        <ShareResultsModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          site={activeSite}
          targetBody={currentBody}
          evaluation={missionEval}
          explorerName={explorerName}
          section={activeSection}
        />
      )}

      <footer className="border-t border-slate-800/80 bg-[#06070B] py-5 px-4 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            CODEDSTRONG — Earth to Mars &amp; Moon Simulator ·{' '}
            {en ? 'Science Center' : 'Centro Científico'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('informes')}
              className="text-sky-400 hover:text-sky-300 underline"
            >
              {t.nav.credits}
            </button>
            <span aria-hidden="true">·</span>
            <span>
              NASA Images, Earth Observatory, MRO, Perseverance, LRO, USGS, Wikimedia Commons
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
