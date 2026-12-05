import {
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  GitCompare,
  Globe2,
  MapPin,
  Maximize2,
  Mountain,
  RotateCcw,
  Ruler,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { AnalogSite, InfoDensity, PointOfInterest, TargetBodyId } from '../types/space';
import {
  SITE_PLAIN_GUIDE,
  explainPoiInPlainSpanish,
  explainTemperaturePlain,
  isScientificMode,
} from '../utils/plainLanguage';
import { measureTerrainSpan } from '../utils/simulationEngine';
import { EvolutionTimeline } from './EvolutionTimeline';
import { ResponsiveImage } from './ResponsiveImage';
import { TerrainComparePanel } from './explorer/TerrainComparePanel';
import { TerrainElevationChart } from './explorer/TerrainElevationChart';
import { TerrainLightbox } from './explorer/TerrainLightbox';
import { useTerrainPanZoom } from './explorer/useTerrainPanZoom';

interface TerrainExplorerProps {
  sites: AnalogSite[];
  site: AnalogSite;
  targetBodyId: TargetBodyId;
  infoDensity?: InfoDensity;
  onSelectSite: (siteId: string) => void;
  onSelectTargetBody: (body: TargetBodyId) => void;
  onBackToGlobe: () => void;
  onGoToComparison: () => void;
  onOpenAiAssistant?: () => void;
}

type ExplorerToolMode = 'pois' | 'measure' | 'relief' | 'compare' | 'timeline';
type AccordionKey = 'geology' | 'soil' | 'environment' | 'applications' | 'differences';

export function TerrainExplorer({
  sites,
  site,
  targetBodyId,
  infoDensity = 'compact',
  onSelectSite,
  onSelectTargetBody,
  onBackToGlobe,
  onGoToComparison,
  onOpenAiAssistant,
}: TerrainExplorerProps) {
  const { language, t } = useI18n();
  const scientific = isScientificMode(infoDensity);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [toolMode, setToolMode] = useState<ExplorerToolMode>('pois');
  const [selectedPoi, setSelectedPoi] = useState<PointOfInterest | null>(
    site.pointsOfInterest[0] || null,
  );
  const [measurePoints, setMeasurePoints] = useState<{ xPercent: number; yPercent: number }[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<AccordionKey | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const activeImage = site.images[activeImageIdx] || site.images[0];
  const {
    zoom,
    pan,
    handleZoom,
    resetView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useTerrainPanZoom(activeImage?.isWidePanorama, toolMode === 'measure');

  useEffect(() => {
    if (!scientific && (toolMode === 'measure' || toolMode === 'relief')) {
      setToolMode('pois');
    }
  }, [scientific, toolMode]);

  useEffect(() => {
    setActiveImageIdx(0);
    resetView();
    setMeasurePoints([]);
    setSelectedPoi(site.pointsOfInterest[0] || null);
    setOpenAccordion(null);
  }, [site.id, site.pointsOfInterest, resetView]);

  const handleViewportClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'measure' || activeImageIdx !== 0 || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setMeasurePoints((prev) => {
      if (prev.length >= 2) return [{ xPercent, yPercent }];
      return [...prev, { xPercent, yPercent }];
    });
  };

  const measurement =
    activeImageIdx === 0 && measurePoints.length === 2
      ? measureTerrainSpan(site, measurePoints[0], measurePoints[1])
      : null;

  const toggleAccordion = (key: AccordionKey) => {
    setOpenAccordion((prev) => (prev === key ? null : key));
  };

  const plainEntry = SITE_PLAIN_GUIDE[site.id];

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8 space-y-6">
      {/* Top context & navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToGlobe}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0D121C] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-500/50 hover:text-white transition-colors"
          >
            <Globe2 className="h-3.5 w-3.5 text-sky-400" />
            <span>{t.explorer.backToGlobe}</span>
          </button>

          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">{site.name}</h1>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {site.location}, {site.country}
              {scientific ? ` · ${site.coordinates.display}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="explorer-site-select" className="text-xs text-slate-400">
            {t.explorer.changeTerrain}
          </label>
          <select
            id="explorer-site-select"
            value={site.id}
            onChange={(e) => onSelectSite(e.target.value)}
            className="rounded border border-slate-700 bg-[#0D121C] px-3 py-1.5 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.country})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Progressive Initial Summary Strip */}
      {scientific ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-3.5">
            <p className="text-[11px] font-mono text-slate-400">
              {language === 'en' ? 'TERRAIN TYPE' : 'TIPO DE TERRENO'}
            </p>
            <p className="mt-1 text-sm font-semibold text-white">{site.terrainType}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-3.5">
            <p className="text-[11px] font-mono text-slate-400">
              {language === 'en' ? 'TEMPERATURE' : 'TEMPERATURA'} ({site.temperature.confidence.toUpperCase()})
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-sky-300 tabular-nums">
              {site.temperature.display}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-3.5">
            <p className="text-[11px] font-mono text-slate-400">
              {language === 'en' ? 'KEY FEATURE' : 'RASGO GEOLÓGICO CLAVE'}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-100">{site.keyGeologicalFeature}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-3.5">
            <p className="text-[11px] font-mono text-slate-400">
              {language === 'en' ? 'PRIMARY ANALOGY' : 'SIMILITUD PRINCIPAL'}
            </p>
            <p className="mt-1 text-sm font-medium text-amber-300">{site.keySimilarity}</p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-sky-500/30 bg-[#070B13] px-4 py-3 text-xs text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="leading-relaxed">
            <strong className="text-sky-400">{t.explorer.whatYouSee}</strong>{' '}
            {(language === 'en' ? plainEntry?.plainPitchEn : plainEntry?.plainPitch) || site.summary}
          </p>
          <span className="text-amber-300 shrink-0 font-medium">
            {explainTemperaturePlain(site.temperature.meanC, language)}
          </span>
        </div>
      )}

      {/* Main Exploration Stage + Compact Tool Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-2 flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => setToolMode('pois')}
            className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              toolMode === 'pois'
                ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{t.explorer.poisTool}</span>
          </button>

          {scientific && (
            <>
              <button
                type="button"
                onClick={() => setToolMode('measure')}
                className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  toolMode === 'measure'
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Ruler className="h-4 w-4 shrink-0" />
                <span>{t.explorer.measureTool}</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('relief')}
                className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  toolMode === 'relief'
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Mountain className="h-4 w-4 shrink-0" />
                <span>{t.explorer.reliefTool}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setToolMode('compare')}
            className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              toolMode === 'compare'
                ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <GitCompare className="h-4 w-4 shrink-0" />
            <span>{t.explorer.compareTool}</span>
          </button>

          <button
            type="button"
            onClick={() => setToolMode('timeline')}
            className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              toolMode === 'timeline'
                ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" />
            <span>{t.explorer.timelineTool}</span>
          </button>

          {onOpenAiAssistant && (
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="flex items-center gap-2 rounded-md border border-[#E11D2E]/50 bg-[#180A0F] px-3 py-2.5 text-xs font-medium whitespace-nowrap text-rose-200 hover:border-[#E11D2E] hover:text-white transition-colors"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#E11D2E]" />
              <span>{t.explorer.aiAssistantTool}</span>
            </button>
          )}

          {toolMode !== 'relief' && toolMode !== 'compare' && toolMode !== 'timeline' && (
            <div className="flex lg:flex-col gap-1.5 lg:mt-2 lg:border-t lg:border-slate-800 lg:pt-3">
              <button
                type="button"
                onClick={() => handleZoom(0.35)}
                aria-label={language === 'en' ? 'Zoom in photo' : 'Ampliar fotografía'}
                className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-800 bg-[#0B101A] px-2.5 py-2 text-xs text-slate-300 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span className="hidden lg:inline font-mono tabular-nums">{zoom.toFixed(1)}x</span>
              </button>
              <button
                type="button"
                onClick={() => handleZoom(-0.35)}
                aria-label={language === 'en' ? 'Zoom out photo' : 'Alejar fotografía'}
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-[#0B101A] px-2.5 py-2 text-xs text-slate-300 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetView}
                aria-label={language === 'en' ? 'Reset frame' : 'Restablecer encuadre'}
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-[#0B101A] px-2.5 py-2 text-xs text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={language === 'en' ? 'Fullscreen image' : 'Ver fotografía a pantalla completa'}
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-[#0B101A] px-2.5 py-2 text-xs text-slate-300 hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </aside>

        {/* Center-Right Viewport */}
        <div className="lg:col-span-10 space-y-4">
          {toolMode === 'relief' ? (
            <TerrainElevationChart site={site} />
          ) : toolMode === 'timeline' ? (
            <EvolutionTimeline entityId={site.id} entityName={site.name} />
          ) : toolMode === 'compare' ? (
            <TerrainComparePanel
              site={site}
              activeImage={activeImage}
              targetBodyId={targetBodyId}
              onSelectTargetBody={onSelectTargetBody}
              onGoToComparison={onGoToComparison}
            />
          ) : (
            <div className="space-y-4">
              <div
                ref={viewportRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onClick={handleViewportClick}
                className={`relative h-[340px] sm:h-[460px] lg:h-[520px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#05070C] select-none ${
                  zoom > 1 ? 'touch-none' : ''
                } ${
                  toolMode === 'measure' && activeImageIdx === 0
                    ? 'cursor-crosshair'
                    : zoom > 1 || activeImage.isWidePanorama
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-default'
                }`}
              >
                <div
                  className="relative h-full w-full transition-transform duration-150 ease-out"
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  }}
                >
                  <ResponsiveImage
                    src={activeImage.url}
                    alt={activeImage.title}
                    priority
                    draggable={false}
                    className="h-full w-full object-cover"
                  />

                  {toolMode === 'pois' &&
                    activeImageIdx === 0 &&
                    site.pointsOfInterest.map((poi, idx) => {
                      const active = selectedPoi?.id === poi.id;
                      return (
                        <button
                          key={poi.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelectedPoi(poi);
                          }}
                          style={{ left: `${poi.xPercent}%`, top: `${poi.yPercent}%` }}
                          aria-label={`${language === 'en' ? 'Point of interest' : 'Punto de interés'} ${idx + 1}: ${poi.name}`}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold shadow-lg transition-transform ${
                            active
                              ? 'border-amber-300 bg-amber-500 text-slate-950 scale-110 z-20'
                              : 'border-sky-400/80 bg-[#07090E]/90 text-sky-200 hover:scale-105 z-10'
                          }`}
                        >
                          <span className="font-mono tabular-nums">{idx + 1}</span>
                          <span className="hidden sm:inline max-w-[140px] truncate">{poi.category}</span>
                        </button>
                      );
                    })}

                  {toolMode === 'measure' && activeImageIdx === 0 && measurePoints.length > 0 && (
                    <svg className="pointer-events-none absolute inset-0 h-full w-full">
                      {measurePoints.length === 2 && (
                        <line
                          x1={`${measurePoints[0].xPercent}%`}
                          y1={`${measurePoints[0].yPercent}%`}
                          x2={`${measurePoints[1].xPercent}%`}
                          y2={`${measurePoints[1].yPercent}%`}
                          stroke="#38BDF8"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                        />
                      )}
                      {measurePoints.map((pt, i) => (
                        <circle
                          key={i}
                          cx={`${pt.xPercent}%`}
                          cy={`${pt.yPercent}%`}
                          r="6"
                          fill="#F59E0B"
                          stroke="#07090E"
                          strokeWidth="2"
                        />
                      ))}
                    </svg>
                  )}
                </div>

                <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="rounded bg-[#07090E]/90 border border-slate-800 px-3 py-1.5 text-xs text-slate-200">
                    <span className="font-medium">{activeImage.title}</span>
                    {scientific && (
                      <>
                        <span className="mx-2 text-slate-600">·</span>
                        <span className="text-slate-400">
                          {activeImage.panoramaType === 'panoramic_wide'
                            ? language === 'en'
                              ? 'Real wide panorama (drag when zoomed)'
                              : 'Fotografía panorámica amplia real (arrastra si amplías)'
                            : activeImage.panoramaType === 'orbital'
                              ? language === 'en'
                                ? 'Real orbital satellite frame'
                                : 'Imagen satelital orbital real'
                              : language === 'en'
                                ? 'High-resolution field photography'
                                : 'Fotografía de campo de alta resolución'}
                        </span>
                      </>
                    )}
                  </div>
                  {scientific && (
                    <div className="rounded bg-[#07090E]/90 border border-slate-800 px-2.5 py-1 text-[11px] text-slate-400">
                      {activeImage.credit} · {activeImage.license}
                    </div>
                  )}
                </div>
              </div>

              {toolMode === 'measure' && scientific ? (
                <div className="rounded-lg border border-sky-500/40 bg-[#0B101A] p-4 flex flex-wrap items-center justify-between gap-4">
                  {activeImageIdx !== 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                      <p className="text-xs text-amber-300">
                        {language === 'en'
                          ? `Transect measurement is calibrated on the primary field photograph (${site.images[0]?.title}).`
                          : `La medición de transecto está calibrada únicamente sobre la fotografía panorámica principal de superficie (${site.images[0]?.title}).`}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveImageIdx(0);
                          resetView();
                        }}
                        className="rounded bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                      >
                        {language === 'en' ? 'Return to main view' : 'Volver a vista principal'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="text-xs font-mono text-sky-400">
                          {language === 'en'
                            ? `1D HORIZONTAL TRANSECT ESTIMATE (${site.elevationProfile.dataConfidence.toUpperCase()})`
                            : `ESTIMACIÓN 1D SOBRE TRANSECTO HORIZONTAL (${site.elevationProfile.dataConfidence.toUpperCase()})`}
                        </p>
                        {measurePoints.length < 2 ? (
                          <p className="mt-1 text-sm text-slate-200">
                            {language === 'en'
                              ? `Click two points along the horizon to estimate span in km and elevation gain (${site.elevationProfile.totalSpanKm} km total span).`
                              : `Haz clic en dos puntos horizontales de la panorámica principal para estimar tramo en km y desnivel aproximado (${site.elevationProfile.totalSpanKm} km totales).`}
                          </p>
                        ) : (
                          <div className="mt-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-6 font-mono text-sm tabular-nums">
                              <span className="text-white">
                                {language === 'en' ? 'Distance:' : 'Distancia:'}{' '}
                                <strong className="text-sky-300">{measurement?.horizontalDistanceKm} km</strong>
                              </span>
                              <span className="text-white">
                                {language === 'en' ? 'Elevation delta:' : 'Desnivel:'}{' '}
                                <strong className="text-amber-300">{measurement?.elevationDeltaM} m</strong>
                              </span>
                              <span className="text-white">
                                {language === 'en' ? 'Mean slope:' : 'Pendiente media:'}{' '}
                                <strong className="text-slate-200">{measurement?.estimatedSlopeDeg}°</strong>
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">{site.elevationProfile.sourceNote}</p>
                          </div>
                        )}
                      </div>
                      {measurePoints.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setMeasurePoints([])}
                          className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                        >
                          {language === 'en' ? 'Reset points' : 'Reiniciar puntos'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              ) : (
                selectedPoi &&
                (() => {
                  const plainPoi = explainPoiInPlainSpanish(
                    selectedPoi.id,
                    {
                      tempC: site.temperature.meanC,
                      fallbackDescription: selectedPoi.shortDescription,
                      fallbackContext: selectedPoi.planetaryLink,
                    },
                    language,
                  );
                  return (
                    <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-3 h-28 overflow-hidden rounded border border-slate-800 relative">
                        <ResponsiveImage
                          src={site.images[0].url}
                          alt={`${selectedPoi.name}`}
                          className="h-full w-full object-cover"
                          style={{
                            transform: 'scale(2.2)',
                            transformOrigin: `${selectedPoi.xPercent}% ${selectedPoi.yPercent}%`,
                          }}
                        />
                      </div>
                      <div className="md:col-span-9 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-white">
                            {selectedPoi.name}
                          </h3>
                          {scientific && (
                            <span className="font-mono text-xs text-sky-400">
                              {selectedPoi.category} · {translateBodyName(selectedPoi.targetBody, language)}
                            </span>
                          )}
                        </div>
                        {scientific ? (
                          <>
                            <p className="text-xs text-slate-300">{selectedPoi.shortDescription}</p>
                            <p className="text-xs text-slate-400">
                              <strong className="text-slate-200">
                                {language === 'en' ? 'Scientific significance:' : 'Importancia científica:'}
                              </strong>{' '}
                              {selectedPoi.scientificImportance}
                            </p>
                            <p className="text-xs text-amber-300">
                              <Compass className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                              {selectedPoi.planetaryLink}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-xs text-slate-200 leading-relaxed">{plainPoi.whatYouSee}</p>
                            <p className="text-xs text-emerald-300">
                              <Compass className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                              {plainPoi.whyItMatters}
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Additional authentic photo gallery */}
              <div className="flex flex-wrap items-center gap-3">
                {site.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      resetView();
                    }}
                    className={`flex items-center gap-2.5 rounded-md border p-2 text-left transition-colors ${
                      idx === activeImageIdx
                        ? 'border-sky-500 bg-[#101829]'
                        : 'border-slate-800 bg-[#0B101A] hover:border-slate-700'
                    }`}
                  >
                    <ResponsiveImage
                      src={img.url}
                      alt={img.title}
                      preferSmall
                      className="h-12 w-18 rounded object-cover border border-slate-800"
                    />
                    <div className="max-w-[190px]">
                      <p className="text-xs font-medium text-white truncate">{img.title}</p>
                      <p className="text-[11px] text-slate-400 truncate">{img.credit}</p>
                    </div>
                  </button>
                ))}
              </div>
              {scientific && site.mediaNote && (
                <p className="text-xs text-slate-400 border border-slate-800 bg-[#0B101A] rounded px-3 py-2">
                  {site.mediaNote}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Progressive Collapsible Accordion Panels */}
      {scientific && (
        <div className="border-t border-slate-800 pt-6 space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-slate-200">
            {t.explorer.techPanels}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                { key: 'geology', title: t.explorer.geology, body: site.geologySummary },
                {
                  key: 'soil',
                  title: t.explorer.soilComp,
                  body: `${site.soilSummary} (${site.soilComposition.map((c) => `${c.mineral}: ${c.percentage}%`).join(' · ')})`,
                },
                {
                  key: 'environment',
                  title: t.explorer.envCond,
                  body: `${site.environmentalMetrics.precipitationMmYear.value}. ${site.environmentalMetrics.windRegime.value}. ${site.environmentalMetrics.radiationIndex.value}.`,
                },
                {
                  key: 'applications',
                  title: t.explorer.applications,
                  body: site.scientificApplications.join(' '),
                },
                {
                  key: 'differences',
                  title: t.explorer.extraDiff,
                  body: site.limitations.join(' '),
                },
              ] as { key: AccordionKey; title: string; body: string }[]
            ).map((item) => {
              const expanded = openAccordion === item.key;
              return (
                <div
                  key={item.key}
                  className="rounded-lg border border-slate-800 bg-[#0B101A] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggleAccordion(item.key)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-white hover:bg-slate-900/60 transition-colors"
                  >
                    <span>{item.title}</span>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 text-sky-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                  {expanded && (
                    <div className="border-t border-slate-800/80 px-4 py-3 text-xs text-slate-300 leading-relaxed">
                      {item.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {lightboxOpen && activeImage && (
        <TerrainLightbox image={activeImage} onClose={() => setLightboxOpen(false)} />
      )}
    </section>
  );
}
