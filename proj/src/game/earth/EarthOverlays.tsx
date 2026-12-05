import { uiText } from '../../i18n/runtime';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  NotebookPen,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { FOOT_ACTIVITIES_BY_SITE } from '../../data/progressionCatalog';
import type {
  AnalogSite,
  CustomMapWaypoint,
  GameControlSettings,
  GameDiscoveryNote,
  InfoDensity,
} from '../../types/space';
import {
  explainGravityPlain,
  explainPoiInPlainSpanish,
  explainTemperaturePlain,
  isScientificMode,
  SITE_PLAIN_GUIDE,
} from '../../utils/plainLanguage';
import type { EarthPoiDefinition, TerrestrialSiteConfig } from './earthConfig';
import type { EarthTelemetrySnapshot } from './earthPhysics';
import { PauseMenuModal, type PauseMissionObjectiveItem } from '../shared/PauseMenuModal';
import { TacticalMapModal } from '../shared/TacticalMapSystem';

interface EarthMapModalProps {
  siteConfig: TerrestrialSiteConfig;
  telemetry: EarthTelemetrySnapshot;
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  exploredSectors?: string[];
  completedFootIds?: string[];
  customWaypoints?: CustomMapWaypoint[];
  trackedPoiId: string | null;
  infoDensity?: InfoDensity;
  onTrackPoi: (poiId: string) => void;
  onSetCustomWaypoint?: (wp: CustomMapWaypoint | null) => void;
  onClose: () => void;
}

export function EarthMapModal({
  siteConfig,
  telemetry,
  discoveredPoiIds,
  collectedSampleIds,
  exploredSectors = [],
  completedFootIds = [],
  customWaypoints = [],
  trackedPoiId,
  infoDensity = 'compact',
  onTrackPoi,
  onSetCustomWaypoint,
  onClose,
}: EarthMapModalProps) {
  const footActivities = FOOT_ACTIVITIES_BY_SITE[siteConfig.id] || [];
  const isOnFoot = telemetry.actorMode === 'explorer';
  return (
    <TacticalMapModal
      testId="earth-map-modal"
      destinationId={siteConfig.id}
      destinationName={siteConfig.name}
      playableRadiusM={siteConfig.playableRadiusM}
      spawnX={siteConfig.spawn.x}
      spawnZ={siteConfig.spawn.z}
      playerX={isOnFoot ? telemetry.explorerX : telemetry.vehicleX}
      playerZ={isOnFoot ? telemetry.explorerZ : telemetry.vehicleZ}
      playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
      vehicleX={telemetry.vehicleX}
      vehicleZ={telemetry.vehicleZ}
      vehicleLabel={siteConfig.vehicle.shortLabel}
      isOnFoot={isOnFoot}
      pois={siteConfig.pois.map((p) => ({
        id: p.id,
        name: p.name,
        subtitle: p.poiCategory,
        x: p.x,
        z: p.z,
      }))}
      landforms={siteConfig.landforms}
      footActivities={footActivities}
      discoveredPoiIds={discoveredPoiIds}
      collectedSampleIds={collectedSampleIds}
      completedFootIds={completedFootIds}
      exploredSectors={exploredSectors}
      customWaypoints={customWaypoints}
      trackedPoiId={trackedPoiId}
      infoDensity={infoDensity}
      onTrackPoi={onTrackPoi}
      onSetCustomWaypoint={onSetCustomWaypoint}
      onClose={onClose}
    />
  );
}

interface EarthInstrumentsJournalModalProps {
  initialTab: 'instruments' | 'journal';
  siteConfig: TerrestrialSiteConfig;
  siteDoc?: AnalogSite;
  telemetry: EarthTelemetrySnapshot;
  nearbyPoi: EarthPoiDefinition | null;
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  completedMissionIds: string[];
  discoveries: GameDiscoveryNote[];
  infoDensity?: InfoDensity;
  onAddNote: (noteText: string) => void;
  onClose: () => void;
}

export function EarthInstrumentsJournalModal({
  initialTab,
  siteConfig,
  siteDoc,
  telemetry,
  nearbyPoi,
  discoveredPoiIds,
  collectedSampleIds,
  completedMissionIds,
  discoveries,
  infoDensity = 'compact',
  onAddNote,
  onClose,
}: EarthInstrumentsJournalModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [tab, setTab] = useState<'instruments' | 'journal'>(initialTab);
  const [noteInput, setNoteInput] = useState('');
  const [showScienceDetails, setShowScienceDetails] = useState(scientific);
  useEffect(() => {
    setShowScienceDetails(scientific);
  }, [scientific]);
  const fallbackTempC = nearbyPoi?.simulatedReadings.surfaceTempC ?? 18;
  const siteData = {
    name: siteDoc?.name ?? siteConfig.name,
    temperature: {
      display: siteDoc?.temperature.display ?? `${fallbackTempC} °C`,
      meanC: siteDoc?.temperature.meanC ?? fallbackTempC,
    },
    environmentalMetrics: {
      precipitationMmYear: {
        value: siteDoc?.environmentalMetrics.precipitationMmYear.value ?? 'N/D',
      },
      pressureHpa: {
        value: siteDoc?.environmentalMetrics.pressureHpa.value ?? 'N/D',
      },
      waterPresence: {
        value: siteDoc?.environmentalMetrics.waterPresence.value ?? 'Suelo / evaporitas',
      },
    },
    coordinates: {
      display: siteDoc?.coordinates.display ?? siteConfig.locationLabel,
    },
    soilSummary: siteDoc?.soilSummary ?? siteConfig.mission.subtitle,
    altitudeM: siteDoc?.altitudeM ?? Math.round(telemetry.elevationM),
  };
  const plainGuide = SITE_PLAIN_GUIDE[siteConfig.id];
  const siteEntries = discoveries.filter((d) => d.destinationId === siteConfig.id);
  const marsSampleCount = discoveries.filter(
    (d) => d.destinationId === 'mars' && d.category === 'sample',
  ).length;

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    onAddNote(trimmed);
    setNoteInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      data-testid="earth-instruments-journal-modal"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-lg border border-slate-700 bg-[#0A0F1A] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('instruments')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                tab === 'instruments'
                  ? 'bg-sky-500 text-slate-950'
                  : 'border border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Instrumentos Científicos</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('journal')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold ${
                tab === 'journal'
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span>Diario Terrestre · {siteConfig.shortName} ({siteEntries.length})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="rounded border border-slate-700 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'instruments' ? (
            <div className="space-y-4">
              {plainGuide && (
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/5 p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10px] text-emerald-300">
                      {uiText('GUÍA RÁPIDA EN PALABRAS SIMPLES', 'QUICK PLAIN-LANGUAGE GUIDE')} · {siteData.name.toUpperCase()}
                    </p>
                    <span className="font-mono text-[10px] text-slate-400">
                      {plainGuide.landmarksSummary}
                    </span>
                  </div>
                  <p className="text-slate-100 leading-relaxed">{plainGuide.plainPitch}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
                      <span className="font-mono text-[10px] text-amber-300 block mb-0.5">
                        {uiText('QUÉ ESTÁS VIENDO AQUÍ', 'WHAT YOU ARE SEEING')}
                      </span>
                      <p className="text-slate-300 leading-relaxed">{plainGuide.whatYouSee3D}</p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
                      <span className="font-mono text-[10px] text-sky-300 block mb-0.5">
                        {uiText('POR QUÉ LO ESTUDIA LA CIENCIA ESPACIAL', 'WHY SPACE SCIENCE STUDIES IT')}
                      </span>
                      <p className="text-slate-300 leading-relaxed">{plainGuide.whySpaceStudiesIt}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('Condiciones del Lugar (Fácil de entender)', 'Site Conditions (Easy to Understand)')}
                  </h3>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <strong className="text-white">{uiText('Gravedad:', 'Gravity:')}</strong>{' '}
                      {explainGravityPlain(siteConfig.gravityMs2)}
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Temperatura típica:', 'Typical temperature:')}</strong>{' '}
                      {siteData.temperature.display} (
                      {explainTemperaturePlain(siteData.temperature.meanC).toLowerCase()})
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Agua y lluvia:', 'Water and rainfall:')}</strong>{' '}
                      {scientific
                        ? `${uiText('Lluvia:', 'Rainfall:')} ${siteData.environmentalMetrics.precipitationMmYear.value} · ${uiText('Presión:', 'Pressure:')} ${siteData.environmentalMetrics.pressureHpa.value}`
                        : `${uiText('Agua:', 'Water:')} ${siteData.environmentalMetrics.waterPresence.value} · ${uiText('lluvia anual:', 'annual rainfall:')} ${siteData.environmentalMetrics.precipitationMmYear.value}`}
                    </li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('Tu Vehículo y Zona Actual', 'Your Vehicle and Current Area')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">{uiText('ENERGÍA 4x4', '4x4 POWER')}</span>
                      <p className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                        {telemetry.energyPct.toFixed(0)}%
                      </p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        {scientific ? uiText('INCLINACIÓN', 'SLOPE') : uiText('VELOCIDAD', 'SPEED')}
                      </span>
                      <p className="font-mono text-sm font-bold text-white tabular-nums">
                        {scientific
                          ? `${telemetry.slopeDeg.toFixed(0)}°`
                          : `${telemetry.speedKmh.toFixed(0)} km/h`}
                      </p>
                    </div>
                  </div>
                  {nearbyPoi ? (
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2.5 space-y-1">
                      <p className="font-mono text-[10px] text-sky-400">
                        {uiText('CERCA DE TI (', 'NEAR YOU (')}{telemetry.nearestPoiDistM.toFixed(1)} m)
                      </p>
                      <p className="font-semibold text-white">{nearbyPoi.name}</p>
                      <p className="text-slate-300">
                        {
                          explainPoiInPlainSpanish(nearbyPoi.id, {
                            tempC: nearbyPoi.simulatedReadings.surfaceTempC,
                            moisturePct: nearbyPoi.simulatedReadings.soilMoisturePct,
                            salinityPpt: nearbyPoi.simulatedReadings.salinityPpt,
                            fallbackDescription: nearbyPoi.description,
                          }).whatYouSee
                        }
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-400">
                      {uiText('Acércate a cualquier punto brillante del mapa para inspeccionar su suelo con [E].', 'Move closer to any highlighted point on the map to inspect its ground with [E].')}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowScienceDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#070B13] px-3 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-500/60"
              >
                {showScienceDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                <span>
                  {showScienceDetails
                    ? uiText('Ocultar ficha científica y datos de laboratorio', 'Hide scientific and laboratory data')
                    : uiText('Ver ficha científica y datos de laboratorio', 'View scientific and laboratory data')}
                </span>
              </button>

              {showScienceDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display font-bold text-white">{uiText('Referencia Real Documentada', 'Documented Real-World Reference')}</h4>
                      <span className="font-mono text-[10px] text-sky-300">
                        {siteData.coordinates.display}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{siteData.soilSummary}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {uiText('Altitud ref.:', 'Reference altitude:')} {siteData.altitudeM} m s.n.m. · g = {siteConfig.gravityMs2} m/s²
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                    <h4 className="font-display font-bold text-white">{uiText('Lectura Técnica Simulada', 'Simulated Technical Reading')}</h4>
                    <p className="font-mono text-amber-300 tabular-nums">
                      {uiText('Posición:', 'Position:')} X {telemetry.x.toFixed(1)} m · Z {telemetry.z.toFixed(1)} m · Cota {telemetry.elevationM.toFixed(2)} m
                    </p>
                    {nearbyPoi && (
                      <p className="text-slate-300">
                        {nearbyPoi.rockType} · {nearbyPoi.simulatedReadings.surfaceTempC} °C ·{' '}
                        {nearbyPoi.simulatedReadings.salinityPpt} ppt ·{' '}
                        {nearbyPoi.simulatedReadings.mineralSignature}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">
                    SECTORES VISITADOS ({siteConfig.shortName.toUpperCase()})
                  </span>
                  <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                    {discoveredPoiIds.length} / {siteConfig.pois.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">
                    MUESTRAS TERRESTRES ({siteConfig.shortName.toUpperCase()})
                  </span>
                  <p className="mt-1 font-display text-lg font-bold text-emerald-400 tabular-nums">
                    {collectedSampleIds.length} / {siteConfig.pois.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">
                    SEPARACIÓN DE REGISTROS
                  </span>
                  <p className="mt-1 text-xs text-slate-300">
                    Terrestre ({siteConfig.shortName}): {siteEntries.length} · Marte aparte: {marsSampleCount} muestras · Misiones: {completedMissionIds.length}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={`Registrar descubrimiento o nota de campo en ${siteConfig.name}...`}
                  className="flex-1 rounded border border-slate-700 bg-[#07090E] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                />
                <button
                  type="submit"
                  className="rounded bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Guardar nota
                </button>
              </form>

              {siteEntries.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Aún no hay muestras ni notas en {siteConfig.name}. Acércate a una formación o depósito salino e investiga con [E].
                </p>
              ) : (
                <div className="space-y-2.5">
                  {siteEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-start gap-3 rounded border border-slate-800 bg-[#070B13] p-3"
                    >
                      {entry.photoDataUrl && (
                        <img
                          src={entry.photoDataUrl}
                          alt={entry.title}
                          className="h-14 w-20 shrink-0 rounded object-cover border border-slate-700"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{entry.title}</span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {new Date(entry.timestampIso).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-sky-400">
                          [{siteConfig.shortName} · Terrestre] {entry.instrument}
                          {entry.coordinates ? ` · ${entry.coordinates}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface EarthPauseModalProps {
  siteId?: string;
  siteName: string;
  vehicleLabel?: string;
  controlSettings: GameControlSettings;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onUpdateControlSettings: (next: GameControlSettings) => void;
  onResetVehicle: () => void;
  onResume: () => void;
  onExitToHub: () => void;
  onSwitchToInfoMode: () => void;
  onOpenMap?: () => void;
  onOpenJournal?: () => void;
  onSaveProgress?: () => void;
  missionTitle?: string;
  missionObjectives?: PauseMissionObjectiveItem[];
}

export function EarthPauseModal({
  siteId = 'atacama',
  siteName,
  vehicleLabel = 'Vehículo 4x4',
  controlSettings,
  infoDensity = 'compact',
  onChangeInfoDensity,
  onUpdateControlSettings,
  onResetVehicle,
  onResume,
  onExitToHub,
  onSwitchToInfoMode,
  onOpenMap,
  onOpenJournal,
  onSaveProgress,
  missionTitle,
  missionObjectives,
}: EarthPauseModalProps) {
  return (
    <PauseMenuModal
      prefix="earth"
      destinationId={siteId}
      destinationName={siteName}
      vehicleLabel={vehicleLabel}
      controlSettings={controlSettings}
      infoDensity={infoDensity}
      onChangeInfoDensity={onChangeInfoDensity}
      onUpdateControlSettings={onUpdateControlSettings}
      onResetVehicle={onResetVehicle}
      onResume={onResume}
      onExitToHub={onExitToHub}
      onSwitchToInfoMode={onSwitchToInfoMode}
      onOpenMap={onOpenMap}
      onOpenJournal={onOpenJournal}
      onSaveProgress={onSaveProgress}
      missionTitle={missionTitle}
      missionObjectives={missionObjectives}
    />
  );
}

interface EarthSampleModalProps {
  siteName: string;
  poi: EarthPoiDefinition;
  alreadyCollected: boolean;
  isExplorerOnFoot: boolean;
  infoDensity?: InfoDensity;
  onCollectSample: () => void;
  onClose: () => void;
}

export function EarthSampleInspectionModal({
  siteName,
  poi,
  alreadyCollected,
  isExplorerOnFoot,
  infoDensity = 'compact',
  onCollectSample,
  onClose,
}: EarthSampleModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [showTech, setShowTech] = useState(scientific);
  useEffect(() => {
    setShowTech(scientific);
  }, [scientific]);
  const plain = explainPoiInPlainSpanish(poi.id, {
    tempC: poi.simulatedReadings.surfaceTempC,
    moisturePct: poi.simulatedReadings.soilMoisturePct,
    salinityPpt: poi.simulatedReadings.salinityPpt,
    fallbackDescription: poi.description,
    fallbackContext: poi.verifiedContext,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      data-testid="earth-sample-modal"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-lg border border-amber-500/50 bg-[#0A0F1A] p-5 space-y-4 shadow-2xl overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[11px] text-amber-400">
              DESCUBRIMIENTO EN {siteName.toUpperCase()} ·{' '}
              {isExplorerOnFoot ? 'EXPLORADOR A PIE' : 'DESDE 4x4'}
            </p>
            <h2 className="font-display text-lg font-bold text-white">{poi.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspección"
            className="rounded border border-slate-700 p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded border border-emerald-500/35 bg-emerald-500/5 p-3 space-y-1.5">
            <span className="font-mono text-[10px] text-emerald-300 block">
              ¿QUÉ ESTÁS VIENDO?
            </span>
            <p className="font-semibold text-white">{poi.rockTitle}</p>
            <p className="text-slate-200 leading-relaxed">{plain.whatYouSee}</p>
          </div>

          <div className="rounded border border-sky-500/30 bg-sky-500/5 p-3 space-y-1">
            <span className="font-mono text-[10px] text-sky-400 block">
              ¿PARA QUÉ SIRVE EXPLORAR ESTO?
            </span>
            <p className="text-slate-200 leading-relaxed">{plain.whyItMatters}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">CLIMA DEL SUELO</span>
              <p className="mt-0.5 text-slate-200">{plain.easyTempLabel}</p>
            </div>
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">TIPO DE TERRENO</span>
              <p className="mt-0.5 text-slate-200">{plain.easySoilHint}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="toggle-earth-tech-detail"
            onClick={() => setShowTech((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-300 hover:text-sky-200"
          >
            {showTech ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>
              {showTech ? 'Ocultar ficha científica' : 'Ver ficha científica / datos de laboratorio'}
            </span>
          </button>

          {showTech && (
            <div className="rounded border border-slate-800 bg-[#070B13] p-3 space-y-2 text-[11px]">
              <p className="text-amber-300 font-medium">
                {poi.poiCategory} · {poi.rockType}
              </p>
              <p className="text-slate-300 leading-relaxed">{poi.description}</p>
              <p className="font-mono text-slate-400 tabular-nums">
                Lectura sim.: {poi.simulatedReadings.surfaceTempC} °C · Humedad {poi.simulatedReadings.soilMoisturePct}% · Salinidad {poi.simulatedReadings.salinityPpt} ppt · {poi.simulatedReadings.mineralSignature}
              </p>
              <p className="text-slate-400 border-t border-slate-800 pt-2 leading-relaxed">
                Contexto científico: {poi.verifiedContext}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:text-white"
          >
            {uiText('Cerrar', 'Close')}
          </button>
          <button
            type="button"
            data-testid="collect-earth-sample-btn"
            onClick={onCollectSample}
            className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-semibold ${
              alreadyCollected
                ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {alreadyCollected
                ? 'Registrar nueva observación en Diario'
                : 'Recolectar muestra y registrar en Diario'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
