import { uiText } from '../../i18n/runtime';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Hammer,
  Microscope,
  NotebookPen,
  Ruler,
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
  isScientificMode,
  SITE_PLAIN_GUIDE,
} from '../../utils/plainLanguage';
import {
  MOON_GRAVITY_MS2,
  MOON_GRAVITY_RATIO_EARTH,
  type MoonTelemetrySnapshot,
} from './moonPhysics';
import {
  MOON_CRATERS,
  MOON_LRV_SPAWN,
  MOON_POIS,
  MOON_WORLD_PLAYABLE_RADIUS,
  type MoonPoiDefinition,
} from './moonTerrain';
import { PauseMenuModal, type PauseMissionObjectiveItem } from '../shared/PauseMenuModal';
import { TacticalMapModal } from '../shared/TacticalMapSystem';

interface MoonMapModalProps {
  telemetry: MoonTelemetrySnapshot;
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

export function MoonMapModal({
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
}: MoonMapModalProps) {
  const footActivities = FOOT_ACTIVITIES_BY_SITE.moon || [];
  const isOnFoot = telemetry.actorMode === 'astronaut';
  return (
    <TacticalMapModal
      testId="moon-map-modal"
      destinationId="moon"
      destinationName="La Luna · Taurus-Littrow"
      playableRadiusM={MOON_WORLD_PLAYABLE_RADIUS}
      spawnX={MOON_LRV_SPAWN.x}
      spawnZ={MOON_LRV_SPAWN.z}
      playerX={isOnFoot ? telemetry.astronautX : telemetry.lrvX}
      playerZ={isOnFoot ? telemetry.astronautZ : telemetry.lrvZ}
      playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
      vehicleX={telemetry.lrvX}
      vehicleZ={telemetry.lrvZ}
      vehicleLabel="LRV"
      isOnFoot={isOnFoot}
      pois={MOON_POIS.map((p) => ({
        id: p.id,
        name: p.name,
        subtitle: p.category,
        x: p.x,
        z: p.z,
      }))}
      landforms={[
        ...MOON_CRATERS.map((c) => ({
          id: c.id,
          label: c.label.replace('Cráter ', '').replace(' (Sim.)', '').toUpperCase(),
          x: c.x,
          z: c.z,
          radiusX: c.radius,
          radiusZ: c.radius,
        })),
        { id: 'moon-lee', label: 'Escarpe Lee-Lincoln', x: 64, z: 12, radiusX: 18, radiusZ: 60 },
        { id: 'moon-massif', label: 'Macizo Sur', x: -72, z: -76, radiusX: 30, radiusZ: 30 },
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

interface MoonInstrumentsJournalModalProps {
  initialTab: 'instruments' | 'journal';
  telemetry: MoonTelemetrySnapshot;
  nearbyPoi: MoonPoiDefinition | null;
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  completedMissionIds: string[];
  discoveries: GameDiscoveryNote[];
  infoDensity?: InfoDensity;
  onAddNote: (noteText: string) => void;
  onClose: () => void;
}

export function MoonInstrumentsJournalModal({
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
}: MoonInstrumentsJournalModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [tab, setTab] = useState<'instruments' | 'journal'>(initialTab);
  const [noteInput, setNoteInput] = useState('');
  const [toolFeedback, setToolFeedback] = useState<string | null>(null);
  const [showScienceDetails, setShowScienceDetails] = useState(scientific);
  useEffect(() => {
    setShowScienceDetails(scientific);
  }, [scientific]);
  const moonData = PLANETARY_BODIES.moon;
  const plainGuide = SITE_PLAIN_GUIDE.moon;
  const moonNotes = discoveries.filter((d) => d.destinationId === 'moon');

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
      data-testid="moon-instruments-journal-modal"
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
              <span>Instrumentos y Ciencia Lunar</span>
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
              <span>Diario Lunar ({moonNotes.length})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel lunar"
            className="rounded border border-slate-700 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'instruments' ? (
            <div className="space-y-4">
              {plainGuide && (
                <div className="rounded-lg border border-sky-500/35 bg-sky-500/5 p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10px] text-sky-300">
                      GUÍA RÁPIDA EN PALABRAS SIMPLES · LA LUNA (TAURUS-LITTROW)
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
                      <span className="font-mono text-[10px] text-emerald-300 block mb-0.5">
                        POR QUÉ FUE HISTÓRICO APOLLO 17
                      </span>
                      <p className="text-slate-300 leading-relaxed">{plainGuide.whySpaceStudiesIt}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('¿Cómo se siente caminar en La Luna?', 'What Does It Feel Like to Walk on the Moon?')}
                  </h3>
                  <ul className="space-y-2 text-slate-300">
                    <li>
                      <strong className="text-white">{uiText('Gravedad:', 'Gravity:')}</strong>{' '}
                      {explainGravityPlain(MOON_GRAVITY_MS2)}
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Sin aire ni sonido:', 'No Air or Sound:')}</strong> {uiText('Hay vacío casi total; el cielo siempre se ve negro incluso de día y el polvo no vuela en nubes.', 'There is an almost complete vacuum; the sky always looks black, even during the day, and dust does not form airborne clouds.')}
                    </li>
                    <li>
                      <strong className="text-white">{uiText('Temperatura extrema:', 'Extreme temperature:')}</strong>{' '}
                      {uiText('Calor abrasador bajo el sol (hasta +127 °C) y frío extremo en sombra o de noche (', 'Scorching heat in sunlight (up to +127 °C) and extreme cold in shade or at night (')}{moonData.temperatureRangeDisplay}).
                    </li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-white">
                    {uiText('Estado del Vehículo LRV y Salto', 'LRV and Jump Status')}
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">{uiText('BATERÍA', 'BATTERY')}</span>
                      <p className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                        {telemetry.batteryPct.toFixed(0)}%
                      </p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">SALTOS</span>
                      <p className="font-mono text-sm font-bold text-sky-300 tabular-nums">
                        {telemetry.jumpCount}
                      </p>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2">
                      <span className="font-mono text-[10px] text-slate-400">DIST. LRV</span>
                      <p className="font-mono text-sm font-bold text-white tabular-nums">
                        {telemetry.distanceToLrvM.toFixed(0)} m
                      </p>
                    </div>
                  </div>
                  {nearbyPoi ? (
                    <div className="rounded border border-slate-800 bg-[#0B111E] p-2.5 space-y-1">
                      <p className="font-mono text-[10px] text-sky-400">
                        ZONA CERCANA ({telemetry.nearestPoiDistM.toFixed(1)} m)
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
                      Acércate a un cráter o bloque brillante para analizarlo con [E].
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
                    ? 'Ocultar ficha científica Apollo 17'
                    : 'Ver ficha científica y telemetría detallada'}
                </span>
              </button>

              {showScienceDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-4 space-y-2 text-xs">
                    <h4 className="font-display font-bold text-white">Parámetros Documentados (Apollo 17 / LROC)</h4>
                    <p className="text-slate-300">{moonData.surfaceComposition}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      g = {MOON_GRAVITY_MS2} m/s² ({MOON_GRAVITY_RATIO_EARTH} g) · Exosfera {moonData.pressureDisplay}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-[#070B13] p-4 space-y-2 text-xs">
                    <h4 className="font-display font-bold text-white">Sensores Locales 3D</h4>
                    <p className="font-mono text-amber-300 tabular-nums">
                      X {telemetry.x.toFixed(1)} m · Z {telemetry.z.toFixed(1)} m · Cota {telemetry.elevationM.toFixed(2)} m · +{telemetry.heightAboveGroundM.toFixed(2)} m suelo
                    </p>
                    {nearbyPoi && (
                      <p className="text-slate-300">
                        {nearbyPoi.rockType} · {nearbyPoi.simulatedReadings.surfaceTempC} °C ·{' '}
                        {nearbyPoi.simulatedReadings.regolithDensityGcm3} g/cm³ ·{' '}
                        {nearbyPoi.simulatedReadings.mineralSignature}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Lunar Geological Field Instruments (Simulated — expanded in Scientific mode or on click) */}
              {showScienceDetails && (
                <div className="rounded-lg border border-slate-800 bg-[#070B13] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      Equipo Geológico Lunar EVA (Simulación interactiva)
                    </h3>
                    <span className="font-mono text-[10px] text-amber-300">
                      Módulos de campo · Lecturas simuladas
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    <button
                      type="button"
                      data-testid="moon-inst-hammer"
                      onClick={() =>
                        setToolFeedback(
                          nearbyPoi && telemetry.nearestPoiDistM <= 15
                            ? `Martillo geológico (Sim.): fractura fresca en ${nearbyPoi.rockTitle} — textura compatible con ${nearbyPoi.rockType.toLowerCase()}.`
                            : 'Martillo geológico (Sim.): acércate a menos de 15 m de un afloramiento para ensayar fractura superficial.',
                        )
                      }
                      className="rounded border border-slate-700 bg-[#0B111E] p-3 text-left hover:border-amber-400 transition-colors space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                        <Hammer className="h-3.5 w-3.5" />
                        <span>Martillo Geológico</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Expone caras frescas en basaltos y brechas sin meteorización hídrica.
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid="moon-inst-tongs"
                      onClick={() =>
                        setToolFeedback(
                          nearbyPoi && telemetry.nearestPoiDistM <= nearbyPoi.interactRadiusM
                            ? `Pinzas Apollo (Sim.): fragmento listo para embolsado estéril en "${nearbyPoi.sampleName}". Usa [E] para recolectar.`
                            : 'Pinzas de recolección (Sim.): diseñadas para recoger clastos sin arrodillarse con el traje presurizado.',
                        )
                      }
                      className="rounded border border-slate-700 bg-[#0B111E] p-3 text-left hover:border-emerald-400 transition-colors space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                        <FlaskConical className="h-3.5 w-3.5" />
                        <span>Pinzas de Recolección</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Muestreo limpio en regolito abrasivo durante caminatas EVA.
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid="moon-inst-analyzer"
                      onClick={() =>
                        setToolFeedback(
                          nearbyPoi
                            ? `Analizador espectral (Sim.): ${nearbyPoi.simulatedReadings.mineralSignature} · Radiación ${nearbyPoi.simulatedReadings.radiationMsvDay} mSv/día.`
                            : 'Analizador de composición (Sim.): regolito basalto-anortosítico lunar estándar (SiO₂, FeO, TiO₂, Al₂O₃).',
                        )
                      }
                      className="rounded border border-slate-700 bg-[#0B111E] p-3 text-left hover:border-sky-400 transition-colors space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                        <Microscope className="h-3.5 w-3.5" />
                        <span>Analizador Mineral</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Firma elemental simulada en mares ricos en titanio y tierras altas.
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid="moon-inst-distance"
                      onClick={() =>
                        setToolFeedback(
                          `Telémetro láser (Sim.): distancia al LRV = ${telemetry.distanceToLrvM.toFixed(1)} m · objetivo más cercano (${nearbyPoi?.name || 'Valle'}) = ${telemetry.nearestPoiDistM.toFixed(1)} m.`,
                        )
                      }
                      className="rounded border border-slate-700 bg-[#0B111E] p-3 text-left hover:border-cyan-400 transition-colors space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                        <Ruler className="h-3.5 w-3.5" />
                        <span>Medidor de Distancia</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Telemetría de retorno seguro al Rover Lunar LRV y radio a objetivos.
                      </p>
                    </button>
                  </div>

                  {toolFeedback && (
                    <div
                      className="rounded border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-200"
                      data-testid="moon-instrument-feedback"
                    >
                      {toolFeedback}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">{uiText('PUNTOS DESCUBIERTOS', 'POINTS DISCOVERED')}</span>
                  <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                    {discoveredPoiIds.length} / {MOON_POIS.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">MUESTRAS LUNARES</span>
                  <p className="mt-1 font-display text-lg font-bold text-emerald-400 tabular-nums">
                    {collectedSampleIds.length} / {MOON_POIS.length}
                  </p>
                </div>
                <div className="rounded border border-slate-800 bg-[#070B13] p-3">
                  <span className="font-mono text-[10px] text-slate-400">{uiText('MISIONES COMPLETADAS', 'MISSIONS COMPLETED')}</span>
                  <p className="mt-1 font-display text-lg font-bold text-sky-400 tabular-nums">
                    {completedMissionIds.length}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Agregar nota geológica sobre Taurus-Littrow..."
                  className="flex-1 rounded border border-slate-700 bg-[#07090E] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                />
                <button
                  type="submit"
                  className="rounded bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Guardar nota
                </button>
              </form>

              {moonNotes.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Aún no hay muestras ni registros en La Luna. Conduce el LRV o desciende en EVA cerca de un afloramiento y presiona [E].
                </p>
              ) : (
                <div className="space-y-2.5">
                  {moonNotes.map((entry) => (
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

interface MoonPauseModalProps {
  controlSettings: GameControlSettings;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onUpdateControlSettings: (next: GameControlSettings) => void;
  onResetLrv: () => void;
  onResume: () => void;
  onExitToHub: () => void;
  onSwitchToInfoMode: () => void;
  onOpenMap?: () => void;
  onOpenJournal?: () => void;
  onSaveProgress?: () => void;
  missionTitle?: string;
  missionObjectives?: PauseMissionObjectiveItem[];
}

export function MoonPauseModal({
  controlSettings,
  infoDensity = 'compact',
  onChangeInfoDensity,
  onUpdateControlSettings,
  onResetLrv,
  onResume,
  onExitToHub,
  onSwitchToInfoMode,
  onOpenMap,
  onOpenJournal,
  onSaveProgress,
  missionTitle,
  missionObjectives,
}: MoonPauseModalProps) {
  return (
    <PauseMenuModal
      prefix="moon"
      destinationId="moon"
      destinationName="La Luna · Taurus-Littrow"
      vehicleLabel="Rover Lunar LRV"
      controlSettings={controlSettings}
      infoDensity={infoDensity}
      onChangeInfoDensity={onChangeInfoDensity}
      onUpdateControlSettings={onUpdateControlSettings}
      onResetVehicle={onResetLrv}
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

interface MoonSampleModalProps {
  poi: MoonPoiDefinition;
  alreadyCollected: boolean;
  isAstronautEva: boolean;
  infoDensity?: InfoDensity;
  onCollectSample: () => void;
  onClose: () => void;
}

export function MoonSampleInspectionModal({
  poi,
  alreadyCollected,
  isAstronautEva,
  infoDensity = 'compact',
  onCollectSample,
  onClose,
}: MoonSampleModalProps) {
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
      data-testid="moon-sample-modal"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-lg border border-sky-500/50 bg-[#0A0F1A] p-5 space-y-4 shadow-2xl overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[11px] text-sky-400">
              DESCUBRIMIENTO EN LA LUNA · {isAstronautEva ? 'A PIE CON PINZAS' : 'DESDE ROVER LRV'}
            </p>
            <h2 className="font-display text-lg font-bold text-white">{poi.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspección lunar"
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
              ¿POR QUÉ ES IMPORTANTE ESTE HALLAZGO?
            </span>
            <p className="text-slate-200 leading-relaxed">{plain.whyItMatters}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">TEMPERATURA SOLAR</span>
              <p className="mt-0.5 text-slate-200">{plain.easyTempLabel}</p>
            </div>
            <div className="rounded border border-slate-800 bg-[#070B13] p-2.5">
              <span className="font-mono text-[10px] text-slate-400">SUELO LUNAR</span>
              <p className="mt-0.5 text-slate-200">{plain.easySoilHint}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="toggle-moon-tech-detail"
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
                Lectura sim.: {poi.simulatedReadings.surfaceTempC} °C · Densidad{' '}
                {poi.simulatedReadings.regolithDensityGcm3} g/cm³ · {poi.simulatedReadings.mineralSignature}
              </p>
              <p className="text-slate-400 border-t border-slate-800 pt-2 leading-relaxed">
                Contexto Apollo 17 / LROC: {poi.verifiedContext}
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
            data-testid="collect-moon-sample-btn"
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
                ? 'Registrar nueva observación lunar'
                : 'Recolectar muestra lunar y guardar en Diario'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
