import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Eye,
  Flag,
  Map as MapIcon,
  Microscope,
  Monitor,
  NotebookPen,
  Play,
  RotateCcw,
  Save,
  Settings,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { CodedStrongLogo } from '../../components/CodedStrongLogo';
import { uiText } from '../../i18n/runtime';
import { ExperienceModeSwitch } from '../../components/ExperienceModeSwitch';
import type { GameControlSettings, GraphicsQualityMode, InfoDensity } from '../../types/space';
import { isScientificMode } from '../../utils/plainLanguage';

export interface PauseMissionObjectiveItem {
  label: string;
  done: boolean;
}

interface PauseMenuModalProps {
  prefix: 'earth' | 'mars' | 'moon';
  destinationId: string;
  destinationName: string;
  vehicleLabel: string;
  controlSettings: GameControlSettings;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onUpdateControlSettings: (next: GameControlSettings) => void;
  onResume: () => void;
  onResetVehicle: () => void;
  onOpenMap?: () => void;
  onOpenJournal?: () => void;
  onSaveProgress?: () => void;
  onExitToHub: () => void;
  onSwitchToInfoMode: () => void;
  missionTitle?: string;
  missionObjectives?: PauseMissionObjectiveItem[];
}

type PauseView = 'main' | 'options' | 'missions';
type OptionsTab = 'graphics' | 'sound' | 'controls' | 'accessibility';

export function PauseMenuModal({
  prefix,
  destinationId,
  destinationName,
  vehicleLabel,
  controlSettings,
  infoDensity = 'compact',
  onChangeInfoDensity,
  onUpdateControlSettings,
  onResume,
  onResetVehicle,
  onOpenMap,
  onOpenJournal,
  onSaveProgress,
  onExitToHub,
  onSwitchToInfoMode,
  missionTitle,
  missionObjectives = [],
}: PauseMenuModalProps) {
  const scientific = isScientificMode(infoDensity);
  const [view, setView] = useState<PauseView>('main');
  const [optionsTab, setOptionsTab] = useState<OptionsTab>('graphics');
  const [savedNotice, setSavedNotice] = useState(false);

  const isMoon = destinationId === 'moon';
  const qualityMode: GraphicsQualityMode = controlSettings.graphicsQuality || 'auto';
  const audio = controlSettings.audio || {
    enabled: true,
    masterVolume: 0.65,
    ambientVolume: 0.55,
    sfxVolume: 0.75,
  };
  const minimapRotated = controlSettings.minimapRotated ?? true;

  const updateAudio = (patch: Partial<typeof audio>) => {
    onUpdateControlSettings({
      ...controlSettings,
      audio: { ...audio, ...patch },
    });
  };

  const handleSave = () => {
    onSaveProgress?.();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070B]/82 p-4"
      data-testid={`${prefix}-pause-modal`}
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg border border-slate-700/90 bg-[#0D1119] p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <CodedStrongLogo size={30} />
            <div>
              <p className="font-mono text-[10px] tracking-wider text-slate-400">
                {uiText('EXPEDICIÓN EN PAUSA', 'EXPEDITION PAUSED')}
              </p>
              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                {destinationName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="rounded border border-slate-700 bg-[#06070B] px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-slate-500 hover:text-white"
          >
            [ESC]
          </button>
        </div>

        {view === 'main' && (
          <div className="space-y-2.5">
            {onChangeInfoDensity && (
              <div className="rounded-md border border-slate-800 bg-[#06070B] p-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-300">{uiText('Nivel de detalle', 'Information density')}</span>
                <ExperienceModeSwitch
                  infoDensity={infoDensity}
                  onChange={onChangeInfoDensity}
                  size="sm"
                />
              </div>
            )}

            <button
              type="button"
              data-testid={`${prefix}-pause-resume-btn`}
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#E11D2E] py-3 text-sm font-semibold text-white hover:bg-[#be123c] transition-colors shadow"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{uiText('Reanudar exploración', 'Resume exploration')}</span>
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                data-testid={`${prefix}-pause-options-btn`}
                onClick={() => setView('options')}
                className="flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 transition-colors"
              >
                <Settings className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>{uiText('Opciones', 'Options')}</span>
              </button>

              {onOpenMap ? (
                <button
                  type="button"
                  data-testid={`${prefix}-pause-map-btn`}
                  onClick={onOpenMap}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 transition-colors"
                >
                  <MapIcon className="h-3.5 w-3.5 text-amber-400" />
                  <span>{uiText('Mapa [M]', 'Map [M]')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setView('missions')}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 transition-colors"
                >
                  <Flag className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{uiText('Misiones', 'Missions')}</span>
                </button>
              )}

              {onOpenMap && (
                <button
                  type="button"
                  data-testid={`${prefix}-pause-missions-btn`}
                  onClick={() => setView('missions')}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 transition-colors"
                >
                  <Flag className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{uiText('Misiones', 'Missions')}</span>
                </button>
              )}

              {onOpenJournal && (
                <button
                  type="button"
                  data-testid={`${prefix}-pause-journal-btn`}
                  onClick={onOpenJournal}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 transition-colors"
                >
                  <NotebookPen className="h-3.5 w-3.5 text-amber-300" />
                  <span>{uiText('Diario de expedición', 'Expedition log')}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid={`${prefix}-pause-save-btn`}
              onClick={handleSave}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60 hover:text-white transition-colors"
            >
              <Save className="h-3.5 w-3.5 text-emerald-400" />
              <span>{uiText('Guardar progreso', 'Save progress')}</span>
            </button>

            {savedNotice && (
              <div
                data-testid={`${prefix}-pause-saved-toast`}
                className="flex items-center justify-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 py-1.5 text-[11px] font-mono text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{uiText('Progreso guardado en este dispositivo', 'Progress saved on this device')}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onResetVehicle();
                onResume();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-800 bg-[#080B12] py-2 text-xs text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Recuperar {vehicleLabel} [R]</span>
            </button>

            <div className="border-t border-slate-800 pt-3 mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid={`${prefix}-pause-main-menu-btn`}
                onClick={onExitToHub}
                className="rounded-md border border-slate-700 bg-[#06070B] py-2.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
              >
                {uiText('Volver al menú principal', 'Return to main menu')}
              </button>
              <button
                type="button"
                onClick={onSwitchToInfoMode}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 py-2.5 text-xs font-medium text-[#38BDF8] hover:bg-[#38BDF8]/20 transition-colors"
              >
                <Microscope className="h-3.5 w-3.5" />
                <span>{uiText('Modo Información', 'Information Mode')}</span>
              </button>
            </div>
          </div>
        )}

        {view === 'missions' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setView('main')}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{uiText('Volver al menú de pausa', 'Back to pause menu')}</span>
            </button>

            <div className="rounded-md border border-slate-800 bg-[#06070B] p-4 space-y-3">
              <div>
                <p className="font-mono text-[10px] text-emerald-400">{uiText('OBJETIVOS DE EXPEDICIÓN', 'EXPEDITION OBJECTIVES')}</p>
                <h3 className="font-display text-sm font-bold text-[#F1F5F9] mt-0.5">
                  {missionTitle || `Exploración en ${destinationName}`}
                </h3>
              </div>

              {missionObjectives.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Explora libremente el terreno, descubre afloramientos con [E] y completa rutas a pie con [F].
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {missionObjectives.map((obj) => (
                    <li
                      key={obj.label}
                      className={`flex items-center justify-between gap-2 rounded border px-3 py-2 ${
                        obj.done
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-slate-800 bg-[#0D1119] text-slate-300'
                      }`}
                    >
                      <span>{obj.label}</span>
                      <span className="font-mono text-[10px]">
                        {obj.done ? 'COMPLETADO' : 'PENDIENTE'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {view === 'options' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setView('main')}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{uiText('Volver al menú de pausa', 'Back to pause menu')}</span>
            </button>

            {/* 4 Options Tabs */}
            <div className="grid grid-cols-4 gap-1 rounded-md border border-slate-800 bg-[#06070B] p-1">
              {(
                [
                  { id: 'graphics', label: uiText('Gráficos', 'Graphics'), icon: Monitor },
                  { id: 'sound', label: uiText('Sonido', 'Sound'), icon: Volume2 },
                  { id: 'controls', label: uiText('Controles', 'Controls'), icon: SlidersHorizontal },
                  { id: 'accessibility', label: 'Acceso', icon: Eye },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = optionsTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`${prefix}-options-tab-${t.id}`}
                    onClick={() => setOptionsTab(t.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded py-1.5 text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-[#E11D2E] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {optionsTab === 'graphics' && (
              <div className="space-y-3 rounded-md border border-slate-800 bg-[#06070B] p-4 text-xs">
                <p className="font-mono text-[11px] text-slate-300">{uiText('CALIDAD GRÁFICA 3D', '3D GRAPHICS QUALITY')}</p>
                <div className="grid grid-cols-4 gap-1.5" data-testid={`${prefix}-quality-selector`}>
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'low', label: 'Bajo' },
                      { id: 'medium', label: 'Medio' },
                      { id: 'high', label: 'Alto' },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      data-testid={`${prefix}-quality-${q.id}`}
                      onClick={() =>
                        onUpdateControlSettings({
                          ...controlSettings,
                          graphicsQuality: q.id,
                        })
                      }
                      className={`rounded border py-2 font-mono text-[11px] transition-colors ${
                        qualityMode === q.id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8] font-bold'
                          : 'border-slate-700 bg-[#0D1119] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {uiText('Ajusta resolución DPR, sombras dinámicas y densidad atmosférica para equilibrar nitidez y fluidez.', 'Adjusts DPR resolution, dynamic shadows and atmospheric density to balance image sharpness and performance.')}
                </p>
              </div>
            )}

            {optionsTab === 'sound' && (
              <div className="space-y-3 rounded-md border border-slate-800 bg-[#06070B] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{uiText('Audio de simulación', 'Simulation audio')}</span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <span className="text-[11px] text-slate-400">
                      {audio.enabled ? uiText('Activado', 'Enabled') : uiText('Silenciado', 'Muted')}
                    </span>
                    <input
                      type="checkbox"
                      data-testid={`${prefix}-audio-enabled`}
                      checked={audio.enabled}
                      onChange={(e) => updateAudio({ enabled: e.target.checked })}
                      className="accent-[#38BDF8]"
                    />
                  </label>
                </div>

                {isMoon && (
                  <p className="rounded border border-slate-800 bg-[#0D1119] p-2 text-[10px] text-slate-400 leading-relaxed">
                    {scientific
                      ? uiText('Vacío lunar (~3×10⁻¹⁵ atm): no existe propagación sonora exterior ni viento; solo vibración interna de traje y LRV.', 'Lunar vacuum (~3×10⁻¹⁵ atm): sound cannot travel outside and there is no wind; only internal suit and LRV vibrations are heard.')
                      : uiText('En La Luna no hay aire ni viento exterior: solo se escuchan las vibraciones del traje y del vehículo.', 'On the Moon there is no air or external wind: only suit and vehicle vibrations can be heard.')}
                  </p>
                )}

                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-0.5">
                      <label htmlFor={`${prefix}-vol-master`}>{uiText('Volumen maestro', 'Master volume')}</label>
                      <span className="font-mono tabular-nums text-slate-200">
                        {Math.round(audio.masterVolume * 100)}%
                      </span>
                    </div>
                    <input
                      id={`${prefix}-vol-master`}
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={audio.masterVolume}
                      onChange={(e) => updateAudio({ masterVolume: Number(e.target.value) })}
                      className="w-full accent-[#E11D2E]"
                    />
                  </div>
                  {!isMoon && (
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-0.5">
                        <label htmlFor={`${prefix}-vol-ambient`}>{uiText('Viento y ambiente', 'Wind and ambience')}</label>
                        <span className="font-mono tabular-nums text-slate-200">
                          {Math.round(audio.ambientVolume * 100)}%
                        </span>
                      </div>
                      <input
                        id={`${prefix}-vol-ambient`}
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={audio.ambientVolume}
                        onChange={(e) => updateAudio({ ambientVolume: Number(e.target.value) })}
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>
                  )}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-0.5">
                      <label htmlFor={`${prefix}-vol-sfx`}>{uiText('Vehículo e instrumentos', 'Vehicle and instruments')}</label>
                      <span className="font-mono tabular-nums text-slate-200">
                        {Math.round(audio.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      id={`${prefix}-vol-sfx`}
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={audio.sfxVolume}
                      onChange={(e) => updateAudio({ sfxVolume: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {optionsTab === 'controls' && (
              <div className="space-y-3 rounded-md border border-slate-800 bg-[#06070B] p-4 text-xs">
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <label htmlFor={`${prefix}-pause-cam-sens`}>{uiText('Sensibilidad de cámara', 'Camera sensitivity')}</label>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      {controlSettings.cameraSensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    id={`${prefix}-pause-cam-sens`}
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={controlSettings.cameraSensitivity}
                    onChange={(e) =>
                      onUpdateControlSettings({
                        ...controlSettings,
                        cameraSensitivity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#38BDF8]"
                  />
                </div>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>{uiText('Controles táctiles en pantalla', 'On-screen touch controls')}</span>
                  <input
                    type="checkbox"
                    checked={controlSettings.touchControlsEnabled}
                    onChange={(e) =>
                      onUpdateControlSettings({
                        ...controlSettings,
                        touchControlsEnabled: e.target.checked,
                      })
                    }
                    className="accent-[#38BDF8]"
                  />
                </label>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="h-3.5 w-3.5 text-amber-400" />
                    <span>{uiText('Minimapa orientado al jugador', 'Player-oriented minimap')}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={minimapRotated}
                    onChange={(e) =>
                      onUpdateControlSettings({
                        ...controlSettings,
                        minimapRotated: e.target.checked,
                      })
                    }
                    className="accent-[#38BDF8]"
                  />
                </label>

                <div className="rounded border border-slate-800 bg-[#0D1119] p-2.5 text-[11px] text-slate-400 space-y-1">
                  <p className="font-mono text-slate-300">{uiText('ATAJOS DE TECLADO', 'KEYBOARD SHORTCUTS')}</p>
                  <p>{uiText('W/A/S/D: Mover · Shift: Correr · Q/Ctrl: Agacharse · Espacio: Freno / Saltar', 'W/A/S/D: Move · Shift: Run · Q/Ctrl: Crouch · Space: Brake / Jump')}</p>
                  <p>{uiText('Mouse: Cámara · C: Vista · F: Subir/Bajar · E: Investigar · M: Mapa · TAB: Equipo', 'Mouse: Camera · C: View · F: Enter/exit vehicle · E: Investigate · M: Map · TAB: Equipment')}</p>
                </div>
              </div>
            )}

            {optionsTab === 'accessibility' && (
              <div className="space-y-3 rounded-md border border-slate-800 bg-[#06070B] p-4 text-xs">
                {onChangeInfoDensity && (
                  <div className="space-y-1.5 border-b border-slate-800 pb-3">
                    <span className="font-semibold text-slate-200 block">
                      Modo de lectura de textos y datos
                    </span>
                    <ExperienceModeSwitch
                      infoDensity={infoDensity}
                      onChange={onChangeInfoDensity}
                      size="sm"
                      showHint
                    />
                  </div>
                )}
                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>{uiText('Ocultar paneles secundarios al conducir', 'Hide secondary panels while driving')}</span>
                  <input
                    type="checkbox"
                    checked={controlSettings.autoHideHudOnDrive}
                    onChange={(e) =>
                      onUpdateControlSettings({
                        ...controlSettings,
                        autoHideHudOnDrive: e.target.checked,
                      })
                    }
                    className="accent-[#38BDF8]"
                  />
                </label>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Mantiene la pantalla despejada durante los trayectos y concentra herramientas y misiones bajo el botón [Herramientas TAB].
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
