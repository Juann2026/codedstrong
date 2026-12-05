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
import { PLANETARY_BODIES } from '../../data/planetaryBodies';
import { FOOT_ACTIVITIES_BY_SITE } from '../../data/progressionCatalog';
import type {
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
import { MARS_GRAVITY_MS2, type MarsTelemetrySnapshot } from './marsPhysics';
import {
  MARS_CRATERS,
  MARS_POIS,
  MARS_ROVER_SPAWN,
  MARS_WORLD_PLAYABLE_RADIUS,
  type MarsPoiDefinition,
} from './marsTerrain';
import { PauseMenuModal, type PauseMissionObjectiveItem } from '../shared/PauseMenuModal';
import { TacticalMapModal } from '../shared/TacticalMapSystem';

interface MarsMapModalProps {
  telemetry: MarsTelemetrySnapshot;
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

export function MarsMapModal({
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
}: MarsMapModalProps) {
  const footActivities = FOOT_ACTIVITIES_BY_SITE.mars || [];
  const isOnFoot = telemetry.actorMode === 'astronaut';
  return (
    <TacticalMapModal
      testId="mars-map-modal"
      destinationId="mars"
      destinationName="Marte · Cráter Jezero"
      playableRadiusM={MARS_WORLD_PLAYABLE_RADIUS}
      spawnX={MARS_ROVER_SPAWN.x}
      spawnZ={MARS_ROVER_SPAWN.z}
      playerX={isOnFoot ? telemetry.astronautX : telemetry.roverX}
      playerZ={isOnFoot ? telemetry.astronautZ : telemetry.roverZ}
      playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
      vehicleX={telemetry.roverX}
      vehicleZ={telemetry.roverZ}
      vehicleLabel="Rover"
      isOnFoot={isOnFoot}
      pois={MARS_POIS.map((p) => ({
        id: p.id,
        name: p.name,
        subtitle: p.rockType,
        x: p.x,
        z: p.z,
      }))}
      landforms={[
        ...MARS_CRATERS.map((c) => ({
          id: c.id,
          label: c.id.replace('-sim', '').toUpperCase(),
          x: c.x,
          z: c.z,
          radiusX: c.radius,
          radiusZ: c.radius,
        })),
        { id: 'mars-delta', label: 'Paleodelta Norte', x: 0, z: -56, radiusX: 40, radiusZ: 20 },
      ]}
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

interface MarsInstrumentsJournalModalProps {
  initialTab: 'instruments' | 'journal';
  telemetry: MarsTelemetrySnapshot;
  nearbyPoi: MarsPoiDefinition | null;
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  completedMissionIds: string[];
  discoveries: GameDiscoveryNote[];
  infoDensity?: InfoDensity;
  onAddNote: (noteText: string) => void;
  onClose: () => void;
}

export function MarsInstrumentsJournalModal({
  initialTab,
  telemetry,
  nearbyPoi,
  discoveredPoiIds,
  collectedSampleIds,
  completedMissionIds,
  discoveries,
  infoDensity = 'compact',
  onAddNote,
  onClose,
}: MarsInstrumentsJournalModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [tab, setTab] = useState<'instruments' | 'journal'>(initialTab);
  const [noteInput, setNoteInput] = useState('');
  const [showScienceDetails, setShowScienceDetails] = useState(scientific);
  useEffect(() => {
    setShowScienceDetails(scientific);
  }, [scientific]);
  const marsData = PLANETARY_BODIES.mars;
  const plainGuide = SITE_PLAIN_GUIDE.mars;
  const marsNotes = discoveries.filter((d) => d.destinationId === 'mars');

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
      data-testid="mars-instruments-journal-modal"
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
              <span>Diario de Expedición ({marsNotes.length})</span>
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
                      GUÍA RÁPIDA EN PALABRAS SIMPLES · MARTE (CRÁTER JEZERO)
                    </p>
                    <span className="font-mono text-[10px] text-slate-400">
                      {plainGuide.landmarksSummary}
                    </span>
                  </div>
                  <p className="text-slate-100 leading-relaxed">{plainGuide.plainPitch}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
                      <span className="font-mono text-[10px] text-amber-300 block mb-0.5">
                        QUÉ ESTÁS VIENDO AQUÍ
                      </span>
                      <p className="text-slate-300 leading-relaxed">{plainGuide.whatYouSee3D}</p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
                      <span className="font-mono text-[10px] text-sky-300 block mb-0.5">
                        POR QUÉ LO EXPLORA LA NASA
                      </span>
                      <p className="text-slate-300 leading-relaxed">{plainGuide.whySpaceStudiesIt}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('¿Cómo se siente estar en Marte?', 'What Does It Feel Like on Mars?')}
                  </h3>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <strong className="text-white">{uiText('Gravedad:', 'Gravity:')}</strong>{' '}
                      {explainGravityPlain(MARS_GRAVITY_MS2)}
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Aire y presión:', 'Air and pressure:')}</strong> {uiText('El aire es 100 veces más fino que en la Tierra y no tiene oxígeno respirable; hace falta traje espacial siempre.', 'The air is 100 times thinner than on Earth and contains no breathable oxygen; a spacesuit is always required.')}
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Frío constante:', 'Constant cold:')}</strong>{' '}
                      {explainTemperaturePlain(-62)} ({marsData.temperatureRangeDisplay})
                    </li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('Estado del Rover y Zona Cercana', 'Rover Status and Nearby Area')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">{uiText('ENERGÍA ROVER', 'ROVER POWER')}</span>
                      <p className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                        {telemetry.batteryPct.toFixed(0)}%
                      </p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        {scientific ? uiText('PENDIENTE', 'SLOPE') : uiText('VELOCIDAD', 'SPEED')}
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
                        {uiText('ZONA CERCANA (', 'NEARBY AREA (')}{telemetry.nearestPoiDistM.toFixed(1)} m)
                      </p>
                      <p className="font-semibold text-white">{nearbyPoi.name}</p>
                      <p className="text-slate-300">
                        {
                          explainPoiInPlainSpanish(nearbyPoi.id, {
                            tempC: nearbyPoi.simulatedReadings.surfaceTempC,
                            fallbackDescription: nearbyPoi.description,
                          }).whatYouSee
                        }
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-400">
                      {uiText('Conduce hasta un punto marcado en el mapa para investigar su roca con [E].', 'Drive to a marked point on the map to investigate its rock with [E].')}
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
                    ? uiText('Ocultar ficha científica NASA', 'Hide NASA science sheet')
                    : uiText('Ver ficha científica y telemetría detallada', 'View scientific data and detailed telemetry')}
                </span>
              </button>

              {showScienceDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2 text-xs">
                    <h4 className="font-display font-bold text-white">{uiText('Parámetros Documentados (NASA)', 'Documented Parameters (NASA)')}</h4>
                    <p className="text-slate-300">{marsData.surfaceComposition}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      g = {marsData.gravityMs2} m/s² ({marsData.gravityEarthRatio}) · Presión {marsData.pressureDisplay}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2 text-xs">
                    <h4 className="font-display font-bold text-white">{uiText('Sensores Locales 3D', 'Local 3D Sensors')}</h4>
                    <p className="font-mono text-amber-300 tabular-nums">
                      X {telemetry.x.toFixed(1)} m · Z {telemetry.z.toFixed(1)} m · Cota {telemetry.elevationM.toFixed(2)} m
                    </p>
                    {nearbyPoi && (
                      <p className="text-slate-300">
                        {nearbyPoi.rockType} · {nearbyPoi.simulatedReadings.surfaceTempC} °C · τ{' '}
                        {nearbyPoi.simulatedReadings.dustOpacityTau} ·{' '}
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
                  <span className="font-mono text-[10px] text-slate-400">{uiText('PUNTOS DESCUBIERTOS', 'POINTS DISCOVERED')}</span>
                  <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                    {discoveredPoiIds.length} / {MARS_POIS.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">{uiText('MUESTRAS RECOLECTADAS', 'SAMPLES COLLECTED')}</span>
                  <p className="mt-1 font-display text-lg font-bold text-emerald-400 tabular-nums">
                    {collectedSampleIds.length} / {MARS_POIS.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">{uiText('MISIONES COMPLETADAS', 'MISSIONS COMPLETED')}</span>
                  <p className="mt-1 font-display text-lg font-bold text-amber-400 tabular-nums">
                    {completedMissionIds.length}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Agregar nota de campo marciana..."
                  className="flex-1 rounded border border-slate-700 bg-[#07090E] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                />
                <button
                  type="submit"
                  className="rounded bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Guardar nota
                </button>
              </form>

              {marsNotes.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Aún no hay muestras ni registros en Marte. Explora un afloramiento rocoso e investiga con [E].
                </p>
              ) : (
                <div className="space-y-2.5">
                  {marsNotes.map((entry) => (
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
                          {entry.instrument}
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

interface MarsPauseModalProps {
  controlSettings: GameControlSettings;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onUpdateControlSettings: (next: GameControlSettings) => void;
  onResetRover: () => void;
  onResume: () => void;
  onExitToHub: () => void;
  onSwitchToInfoMode: () => void;
  onOpenMap?: () => void;
  onOpenJournal?: () => void;
  onSaveProgress?: () => void;
  missionTitle?: string;
  missionObjectives?: PauseMissionObjectiveItem[];
}

export function MarsPauseModal({
  controlSettings,
  infoDensity = 'compact',
  onChangeInfoDensity,
  onUpdateControlSettings,
  onResetRover,
  onResume,
  onExitToHub,
  onSwitchToInfoMode,
  onOpenMap,
  onOpenJournal,
  onSaveProgress,
  missionTitle,
  missionObjectives,
}: MarsPauseModalProps) {
  return (
    <PauseMenuModal
      prefix="mars"
      destinationId="mars"
      destinationName="Marte · Cráter Jezero"
      vehicleLabel="Rover"
      controlSettings={controlSettings}
      infoDensity={infoDensity}
      onChangeInfoDensity={onChangeInfoDensity}
      onUpdateControlSettings={onUpdateControlSettings}
      onResetVehicle={onResetRover}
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

interface MarsSampleModalProps {
  poi: MarsPoiDefinition;
  alreadyCollected: boolean;
  isAstronautEva: boolean;
  infoDensity?: InfoDensity;
  onCollectSample: () => void;
  onClose: () => void;
}

export function MarsSampleInspectionModal({
  poi,
  alreadyCollected,
  isAstronautEva,
  infoDensity = 'compact',
  onCollectSample,
  onClose,
}: MarsSampleModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [showTech, setShowTech] = useState(scientific);
  useEffect(() => {
    setShowTech(scientific);
  }, [scientific]);
  const plain = explainPoiInPlainSpanish(poi.id, {
    tempC: poi.simulatedReadings.surfaceTempC,
    fallbackDescription: poi.description,
    fallbackContext: poi.verifiedContext,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      data-testid="mars-sample-modal"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-lg border border-amber-500/50 bg-[#0A0F1A] p-5 space-y-4 shadow-2xl overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[11px] text-amber-400">
              DESCUBRIMIENTO EN MARTE · {isAstronautEva ? 'EXPLORADOR A PIE' : 'DESDE ROVER'}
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
              ¿POR QUÉ ES TAN IMPORTANTE PARA LA NASA?
            </span>
            <p className="text-slate-200 leading-relaxed">{plain.whyItMatters}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">CLIMA MARCIANO</span>
              <p className="mt-0.5 text-slate-200">{plain.easyTempLabel}</p>
            </div>
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">SUPERFICIE</span>
              <p className="mt-0.5 text-slate-200">{plain.easySoilHint}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="toggle-mars-tech-detail"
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
              <p className="text-amber-300 font-medium">{poi.rockType}</p>
              <p className="text-slate-300 leading-relaxed">{poi.description}</p>
              <p className="font-mono text-slate-400 tabular-nums">
                Lectura sim.: {poi.simulatedReadings.surfaceTempC} °C · Opacidad polvo τ{' '}
                {poi.simulatedReadings.dustOpacityTau} · {poi.simulatedReadings.mineralSignature}
              </p>
              <p className="text-slate-400 border-t border-slate-800 pt-2 leading-relaxed">
                Contexto NASA: {poi.verifiedContext}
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
            data-testid="collect-mars-sample-btn"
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
                : 'Recolectar muestra y guardar en Diario'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
