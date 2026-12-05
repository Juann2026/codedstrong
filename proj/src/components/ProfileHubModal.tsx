import {
  Award,
  Camera,
  Check,
  Download,
  Palette,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  AVATAR_OPTIONS,
  OPTIONAL_CHALLENGES,
  VISUAL_REWARDS_CATALOG,
} from '../data/progressionCatalog';
import { KNOWN_ANALOG_SITE_LABELS } from '../data/siteIds';
import { useI18n } from '../i18n/I18nContext';
import type {
  AnalogSite,
  AvatarOptionId,
  ExperienceStyle,
  GraphicsQualityMode,
  InfoDensity,
  MissionDifficulty,
  UserPreferences,
  UserProfile,
} from '../types/space';
import { formatExperienceStyleLabel } from '../utils/plainLanguage';
import {
  computeGlobalProgressSummary,
  getChallengeMetricValue,
  getLevelForXp,
} from '../utils/progressionEngine';
import { LOCAL_SYNC_ADAPTER } from '../utils/storage';
import { CodedStrongLogo } from './CodedStrongLogo';
import { LanguageSwitch } from './LanguageSwitch';

type HubTab =
  | 'perfil'
  | 'preferencias'
  | 'logros'
  | 'recompensas'
  | 'album'
  | 'cuentas';

interface ProfileHubModalProps {
  initialTab?: HubTab;
  sites?: AnalogSite[];
  profiles: UserProfile[];
  activeProfile: UserProfile;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (payload: {
    name: string;
    avatarId: AvatarOptionId;
    experienceStyle: ExperienceStyle;
  }) => void;
  onUpdateActiveProfile: (updater: (cur: UserProfile) => UserProfile) => void;
  onDeleteProfile: (profileId: string) => void;
  onImportProfileJson: (jsonText: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export function ProfileHubModal({
  initialTab = 'perfil',
  sites = [],
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateActiveProfile,
  onDeleteProfile,
  onImportProfileJson,
  onClose,
}: ProfileHubModalProps) {
  const { language } = useI18n();
  const en = language === 'en';
  const [tab, setTab] = useState<HubTab>(initialTab);

  const destinationLabels = useMemo<Record<string, string>>(() => {
    const base: Record<string, string> = {
      mars: en ? 'Mars · Jezero Crater' : 'Marte · Cráter Jezero',
      moon: en ? 'The Moon · Taurus-Littrow' : 'La Luna · Taurus-Littrow',
    };
    for (const [id, entry] of Object.entries(KNOWN_ANALOG_SITE_LABELS)) {
      base[id] = en ? entry.nameEn : entry.nameEs;
    }
    for (const s of sites) {
      base[s.id] = s.name;
    }
    return base;
  }, [en, sites]);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AvatarOptionId>('geologist_amber');
  const [newStyle, setNewStyle] = useState<ExperienceStyle>('complete');
  const [editName, setEditName] = useState(activeProfile.explorerName);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const levelInfo = getLevelForXp(activeProfile.progression.xp);
  const globalStats = computeGlobalProgressSummary(activeProfile.game, activeProfile.progression);
  const activeAvatar =
    AVATAR_OPTIONS.find((a) => a.id === activeProfile.avatarId) || AVATAR_OPTIONS[0];
  const equippedTitle =
    VISUAL_REWARDS_CATALOG.find(
      (r) => r.id === activeProfile.progression.equippedTitleRewardId,
    )?.name || levelInfo.current.title;

  const updatePref = <K extends keyof UserPreferences>(key: K, val: UserPreferences[K]) => {
    onUpdateActiveProfile((cur) => ({
      ...cur,
      preferences: {
        ...cur.preferences,
        [key]: val,
      },
    }));
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) return;
    onUpdateActiveProfile((cur) => ({ ...cur, explorerName: trimmed }));
    setStatusNotice('Nombre de explorador actualizado.');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateProfile({
      name: trimmed,
      avatarId: newAvatar,
      experienceStyle: newStyle,
    });
    setNewName('');
    setTab('perfil');
    setStatusNotice(`Perfil "${trimmed}" creado y activado localmente.`);
  };

  const handleExportJson = () => {
    const json = JSON.stringify(activeProfile, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codedstrong-perfil-${activeProfile.explorerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusNotice('Archivo JSON de perfil exportado correctamente.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportProfileJson(text);
      setStatusNotice(
        res.ok
          ? 'Perfil importado correctamente en este navegador.'
          : res.error || 'No se pudo importar el perfil.',
      );
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
      data-testid="profile-hub-modal"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-lg border border-slate-700 bg-[#0D1119] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5 bg-[#06070B]">
          <div className="flex items-center gap-3">
            <CodedStrongLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  {activeProfile.explorerName}
                </h2>
                <span
                  className="rounded px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-950"
                  style={{ backgroundColor: levelInfo.current.badgeColor }}
                >
                  Nivel {levelInfo.current.level} · {equippedTitle}
                </span>
                {activeProfile.isGuest && (
                  <span className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    Invitado local
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                {activeProfile.progression.xp} XP · Progreso global 3D: {globalStats.overallPct}% ·{' '}
                {globalStats.unlockedAchievementsCount}/{globalStats.totalAchievementsCount} logros
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar centro de perfil"
            data-testid="close-profile-hub"
            className="rounded border border-slate-700 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Navigation Tabs */}
        <nav
          aria-label="Secciones del perfil"
          className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 px-5 py-2.5 bg-[#06070B]"
        >
          {[
            { id: 'perfil' as const, label: 'Progreso y Estadísticas', icon: User },
            { id: 'preferencias' as const, label: 'Personalización y Público', icon: Sliders },
            { id: 'logros' as const, label: 'Logros y Desafíos', icon: Trophy },
            { id: 'recompensas' as const, label: 'Trajes y Vehículos', icon: Palette },
            { id: 'album' as const, label: `Álbum (${globalStats.totalPhotos})`, icon: Camera },
            { id: 'cuentas' as const, label: `Perfiles (${profiles.length})`, icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`profile-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#E11D2E] text-white font-semibold'
                    : 'border border-slate-800 bg-[#0D1119] text-slate-300 hover:border-[#38BDF8]/60 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {statusNotice && (
          <div className="border-b border-emerald-500/30 bg-emerald-500/10 px-5 py-2 text-xs text-emerald-300 flex items-center justify-between">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-[11px] underline"
            >
              Ocultar
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {tab === 'perfil' && (
            <div className="space-y-6">
              {/* Level XP & Global Completion Banner */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 rounded-lg border border-slate-800 bg-[#070B13] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 font-display text-lg font-bold text-slate-950"
                        style={{ backgroundColor: activeAvatar.primaryHex }}
                      >
                        {activeProfile.explorerName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{activeProfile.explorerName}</p>
                        <p className="text-xs text-slate-400">
                          {activeAvatar.label} · Enfoque {formatExperienceStyleLabel(activeProfile.preferences.experienceStyle)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-sm font-bold text-amber-400 tabular-nums">
                        {activeProfile.progression.xp} XP
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {levelInfo.next
                          ? `Faltan ${levelInfo.xpToNext} XP para Nivel ${levelInfo.next.level}`
                          : 'Rango máximo alcanzado'}
                      </p>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-800">
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${levelInfo.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#070B13] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-sky-400">EXPLORACIÓN GLOBAL REAL</span>
                    <span className="font-display text-2xl font-bold text-white tabular-nums">
                      {globalStats.overallPct}%
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-3 text-center text-xs">
                    <div className="rounded bg-[#0B101A] p-2">
                      <p className="font-mono text-sm font-bold text-white tabular-nums">
                        {globalStats.totalPoisDiscovered}/{globalStats.totalPoisAvailable}
                      </p>
                      <p className="text-[10px] text-slate-400">POIs reales</p>
                    </div>
                    <div className="rounded bg-[#0B101A] p-2">
                      <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                        {globalStats.totalSamplesCollected}/{globalStats.totalSamplesAvailable}
                      </p>
                      <p className="text-[10px] text-slate-400">Muestras</p>
                    </div>
                    <div className="rounded bg-[#0B101A] p-2">
                      <p className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                        {globalStats.totalFootActivitiesDone}/{globalStats.totalFootActivitiesAvailable}
                      </p>
                      <p className="text-[10px] text-slate-400">A pie</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Per-Destination Genuine Completion Table */}
              <div className="space-y-3">
                <h3 className="font-mono text-xs text-slate-400">
                  PROGRESO REAL POR DESTINO (9 ESCENARIOS 3D ACTIVOS)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.keys(destinationLabels).map((siteId) => {
                    const summary = globalStats.bySite[siteId];
                    if (!summary) return null;
                    return (
                      <div
                        key={siteId}
                        className={`rounded-lg border p-3 space-y-2 ${
                          summary.playable
                            ? 'border-slate-800 bg-[#070B13]'
                            : 'border-slate-800/60 bg-[#070B13]/50 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white truncate">
                            {destinationLabels[siteId]}
                          </span>
                          {summary.playable ? (
                            <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                              {summary.overallPct}%
                            </span>
                          ) : (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                              PENDIENTE
                            </span>
                          )}
                        </div>
                        {summary.playable && (
                          <>
                            <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                              <div
                                className="h-full bg-sky-400"
                                style={{ width: `${summary.overallPct}%` }}
                              />
                            </div>
                            <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                              POI {summary.discoveredPois}/{summary.totalPois} · Muestras{' '}
                              {summary.collectedSamples}/{summary.totalSamples} · Sectores{' '}
                              {summary.exploredSectors}/{summary.expectedSectors} · A pie{' '}
                              {summary.footActivitiesDone}/{summary.totalFootActivities}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'preferencias' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="rounded-lg border border-slate-800 bg-[#070B13] p-4 space-y-4">
                <h3 className="font-display text-sm font-bold text-white">
                  Identidad y Público / Experiencia
                </h3>
                <form onSubmit={handleSaveName} className="flex gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nombre de explorador"
                    maxLength={28}
                    className="flex-1 rounded border border-slate-700 bg-[#0B101A] px-3 py-1.5 text-white"
                  />
                  <button
                    type="submit"
                    className="rounded bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    Renombrar
                  </button>
                </form>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-slate-400">ENFOQUE DE EXPERIENCIA</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'complete', label: 'Completa / Equilibrada' },
                        { id: 'relaxed', label: 'Relajada / Familiar' },
                        { id: 'scientific', label: 'Científica / Rigurosa' },
                        { id: 'adventure', label: 'Aventura / Desafío' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePref('experienceStyle', opt.id)}
                        className={`rounded border px-2.5 py-2 text-left transition-colors ${
                          activeProfile.preferences.experienceStyle === opt.id
                            ? 'border-amber-400 bg-amber-500/15 text-amber-200 font-semibold'
                            : 'border-slate-800 bg-[#0B101A] text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-slate-400">
                    MODO DE LECTURA E INFORMACIÓN
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'compact',
                          label: 'Simple (Todo Público)',
                          desc: 'Lenguaje claro y pantalla limpia',
                        },
                        {
                          id: 'detailed',
                          label: 'Científico (NASA)',
                          desc: 'Métricas, radar y geología completa',
                        },
                      ] as { id: InfoDensity; label: string; desc: string }[]
                    ).map((opt) => {
                      const active =
                        opt.id === 'detailed'
                          ? activeProfile.preferences.infoDensity === 'detailed'
                          : activeProfile.preferences.infoDensity !== 'detailed';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePref('infoDensity', opt.id)}
                          className={`rounded border px-3 py-2 text-left transition-colors ${
                            active
                              ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                              : 'border-slate-800 bg-[#0B101A] text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="block font-semibold text-xs">{opt.label}</span>
                          <span className="block text-[10px] text-slate-400 mt-0.5">{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-slate-400">
                    DIFICULTAD DE OBJETIVOS OPCIONALES
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'free', label: 'Libre' },
                        { id: 'guided', label: 'Guiada' },
                        { id: 'challenger', label: 'Desafío' },
                      ] as { id: MissionDifficulty; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePref('missionDifficulty', opt.id)}
                        className={`rounded border px-2.5 py-1.5 text-center ${
                          activeProfile.preferences.missionDifficulty === opt.id
                            ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200 font-semibold'
                            : 'border-slate-800 bg-[#0B101A] text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#070B13] p-4 space-y-3.5">
                <h3 className="font-display text-sm font-bold text-white">
                  Accesibilidad, HUD y Orientación
                </h3>

                <div className="flex items-center justify-between gap-3 rounded border border-slate-800 bg-[#0B101A] px-3 py-2">
                  <span className="text-slate-200">
                    {en ? 'Interface language (ES / EN)' : 'Idioma de la plataforma (ES / EN)'}
                  </span>
                  <LanguageSwitch compact />
                </div>

                {[
                  { key: 'showMinimap' as const, label: en ? 'Show 3D tactical minimap' : 'Mostrar minimapa táctico en 3D' },
                  { key: 'showCompass' as const, label: en ? 'Show top distance compass' : 'Mostrar brújula superior con distancia' },
                  { key: 'showTutorials' as const, label: en ? 'Show contextual hints & shortcuts' : 'Mostrar ayudas contextuales y atajos' },
                  { key: 'visualAids' as const, label: en ? 'Enhanced visual aids' : 'Ayudas visuales reforzadas' },
                  { key: 'analyticsOptOut' as const, label: en ? 'Disable anonymous Plausible analytics' : 'Desactivar analítica anónima (Plausible)' },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center justify-between gap-3 rounded border border-slate-800 bg-[#0B101A] px-3 py-2 cursor-pointer"
                  >
                    <span className="text-slate-200">{toggle.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(activeProfile.preferences[toggle.key])}
                      onChange={(e) => updatePref(toggle.key, e.target.checked)}
                      className="accent-amber-400"
                    />
                  </label>
                ))}

                <div className="space-y-1.5 pt-1">
                  <p className="font-mono text-[10px] text-slate-400">TAMAÑO DE TEXTO</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updatePref('textSize', 'normal')}
                      className={`rounded border py-1.5 ${
                        activeProfile.preferences.textSize === 'normal'
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      Texto Estándar
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePref('textSize', 'large')}
                      className={`rounded border py-1.5 ${
                        activeProfile.preferences.textSize === 'large'
                          ? 'border-sky-400 bg-sky-500/15 text-white font-semibold'
                          : 'border-slate-800 text-slate-400'
                      }`}
                    >
                      Texto Grande (Accesible)
                    </button>
                  </div>
                </div>

                {/* Default 3D Graphics Quality */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <p className="font-mono text-[10px] text-slate-400">CALIDAD GRÁFICA 3D POR DEFECTO</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'auto', label: 'Automático' },
                        { id: 'low', label: 'Bajo' },
                        { id: 'medium', label: 'Medio' },
                        { id: 'high', label: 'Alto' },
                      ] as { id: GraphicsQualityMode; label: string }[]
                    ).map((q) => {
                      const activeQ = activeProfile.game.controlSettings.graphicsQuality || 'auto';
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() =>
                            onUpdateActiveProfile((cur) => ({
                              ...cur,
                              game: {
                                ...cur.game,
                                controlSettings: {
                                  ...cur.game.controlSettings,
                                  graphicsQuality: q.id,
                                },
                              },
                            }))
                          }
                          className={`rounded border py-1.5 font-mono text-[11px] ${
                            activeQ === q.id
                              ? 'border-sky-400 bg-sky-500/20 text-sky-200 font-bold'
                              : 'border-slate-800 bg-[#0B101A] text-slate-300'
                          }`}
                        >
                          {q.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Audio & Volume Defaults */}
                {(() => {
                  const audio = activeProfile.game.controlSettings.audio || {
                    enabled: true,
                    masterVolume: 0.65,
                    ambientVolume: 0.55,
                    sfxVolume: 0.75,
                  };
                  const setAudio = (patch: Partial<typeof audio>) =>
                    onUpdateActiveProfile((cur) => ({
                      ...cur,
                      game: {
                        ...cur.game,
                        controlSettings: {
                          ...cur.game.controlSettings,
                          audio: { ...audio, ...patch },
                        },
                      },
                    }));

                  return (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center justify-between">
                        <p className="font-mono text-[10px] text-slate-400">
                          AUDIO PROCEDURAL EN ESCENARIOS 3D
                        </p>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300">
                          <span className="text-[11px]">
                            {audio.enabled ? 'Activado' : 'Silenciado'}
                          </span>
                          <input
                            type="checkbox"
                            checked={audio.enabled}
                            onChange={(e) => setAudio({ enabled: e.target.checked })}
                            className="accent-emerald-400"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Maestro</span>
                            <span className="font-mono tabular-nums">{Math.round(audio.masterVolume * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={audio.masterVolume}
                            onChange={(e) => setAudio({ masterVolume: Number(e.target.value) })}
                            className="w-full accent-emerald-400"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Ambiente</span>
                            <span className="font-mono tabular-nums">{Math.round(audio.ambientVolume * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={audio.ambientVolume}
                            onChange={(e) => setAudio({ ambientVolume: Number(e.target.value) })}
                            className="w-full accent-sky-400"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Efectos</span>
                            <span className="font-mono tabular-nums">{Math.round(audio.sfxVolume * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={audio.sfxVolume}
                            onChange={(e) => setAudio({ sfxVolume: Number(e.target.value) })}
                            className="w-full accent-amber-400"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {tab === 'logros' && (
            <div className="space-y-6">
              {/* Optional Local Challenges */}
              <div className="space-y-3">
                <h3 className="font-mono text-xs text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>DESAFÍOS OPCIONALES (LOCALES)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {OPTIONAL_CHALLENGES.map((ch) => {
                    const current = getChallengeMetricValue(activeProfile.game, ch.metricKey);
                    const done =
                      activeProfile.progression.completedChallengeIds.includes(ch.id) ||
                      current >= ch.targetCount;
                    const pct = Math.min(100, Math.round((current / ch.targetCount) * 100));
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-lg border p-3.5 space-y-2 ${
                          done
                            ? 'border-emerald-500/50 bg-emerald-500/5'
                            : 'border-slate-800 bg-[#070B13]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[10px] text-sky-400">
                              {ch.category.toUpperCase()}
                            </span>
                            <h4 className="text-xs font-bold text-white">{ch.title}</h4>
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-amber-300">
                            +{ch.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{ch.description}</p>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-slate-800">
                            <div
                              className={`h-full ${done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                            {Math.min(current, ch.targetCount)}/{ch.targetCount}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Achievements Catalog */}
              <div className="space-y-3">
                <h3 className="font-mono text-xs text-slate-400 flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    LOGROS DEL EXPLORADOR ({globalStats.unlockedAchievementsCount}/
                    {globalStats.totalAchievementsCount})
                  </span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ACHIEVEMENTS_CATALOG.map((ach) => {
                    const unlocked = activeProfile.progression.unlockedAchievementIds.includes(
                      ach.id,
                    );
                    const dateIso = activeProfile.progression.achievementDates[ach.id];
                    return (
                      <div
                        key={ach.id}
                        className={`rounded-lg border p-3.5 space-y-1.5 ${
                          unlocked
                            ? 'border-amber-500/60 bg-amber-500/10'
                            : 'border-slate-800 bg-[#070B13] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{ach.title}</span>
                          {unlocked ? (
                            <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <span className="font-mono text-[10px] text-slate-500">
                              +{ach.xpBonus} XP
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300">{ach.description}</p>
                        <p className="font-mono text-[10px] text-sky-300">
                          {unlocked && dateIso
                            ? `Desbloqueado ${new Date(dateIso).toLocaleDateString('es-ES')}`
                            : ach.conditionLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'recompensas' && (
            <div className="space-y-6">
              {(['suit', 'vehicle', 'title'] as const).map((kind) => {
                const group = VISUAL_REWARDS_CATALOG.filter((r) => r.kind === kind);
                const heading =
                  kind === 'suit'
                    ? 'TRAJES E INDUMENTARIA DE EXPLORADOR'
                    : kind === 'vehicle'
                      ? 'PINTURAS DE VEHÍCULO 4X4 / ROVER'
                      : 'TÍTULOS DE PERFIL';
                const equippedId =
                  kind === 'suit'
                    ? activeProfile.progression.equippedSuitRewardId
                    : kind === 'vehicle'
                      ? activeProfile.progression.equippedVehicleRewardId
                      : activeProfile.progression.equippedTitleRewardId;

                return (
                  <div key={kind} className="space-y-2.5">
                    <h3 className="font-mono text-xs text-slate-400">{heading}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {group.map((rew) => {
                        const unlocked = activeProfile.progression.unlockedRewardIds.includes(
                          rew.id,
                        );
                        const equipped = equippedId === rew.id;
                        return (
                          <div
                            key={rew.id}
                            className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                              equipped
                                ? 'border-emerald-400 bg-emerald-500/10'
                                : unlocked
                                  ? 'border-slate-700 bg-[#070B13]'
                                  : 'border-slate-800 bg-[#070B13]/60 opacity-65'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-4 w-4 rounded-sm border border-white/40 shrink-0"
                                  style={{ backgroundColor: `#${rew.primaryHex.toString(16).padStart(6, '0')}` }}
                                />
                                <p className="text-xs font-bold text-white">{rew.name}</p>
                              </div>
                              <p className="text-[11px] text-slate-300">{rew.description}</p>
                            </div>
                            <button
                              type="button"
                              disabled={!unlocked || equipped}
                              onClick={() =>
                                onUpdateActiveProfile((cur) => ({
                                  ...cur,
                                  progression: {
                                    ...cur.progression,
                                    equippedSuitRewardId:
                                      kind === 'suit'
                                        ? rew.id
                                        : cur.progression.equippedSuitRewardId,
                                    equippedVehicleRewardId:
                                      kind === 'vehicle'
                                        ? rew.id
                                        : cur.progression.equippedVehicleRewardId,
                                    equippedTitleRewardId:
                                      kind === 'title'
                                        ? rew.id
                                        : cur.progression.equippedTitleRewardId,
                                  },
                                }))
                              }
                              className={`rounded px-2.5 py-1.5 text-[11px] font-semibold ${
                                equipped
                                  ? 'bg-emerald-500 text-slate-950'
                                  : unlocked
                                    ? 'border border-amber-400 text-amber-300 hover:bg-amber-500/20'
                                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {equipped ? 'Equipado' : unlocked ? 'Equipar' : rew.unlockHint}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'album' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xs text-slate-400">
                  ÁLBUM FOTOGRÁFICO DE CAMPO ({activeProfile.game.capturedPhotos?.length || 0} FOTOS)
                </h3>
                <span className="text-[11px] text-slate-400">
                  Usa la cámara portátil dentro de cualquier escenario 3D
                </span>
              </div>

              {!activeProfile.game.capturedPhotos?.length ? (
                <div className="rounded-lg border border-slate-800 bg-[#070B13] p-8 text-center text-xs text-slate-400">
                  Aún no capturaste fotografías científicas en tu álbum. Presiona «Cámara» en la barra de exploración 3D para archivar panorámicas y afloramientos.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeProfile.game.capturedPhotos.map((ph) => (
                    <div
                      key={ph.id}
                      className="overflow-hidden rounded-lg border border-slate-800 bg-[#070B13]"
                    >
                      <img
                        src={ph.dataUrl}
                        alt={ph.title}
                        className="h-36 w-full object-cover bg-black"
                      />
                      <div className="p-2.5 space-y-0.5 text-xs">
                        <p className="font-semibold text-white truncate">{ph.title}</p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {destinationLabels[ph.destinationId] || ph.destinationId} ·{' '}
                          {new Date(ph.timestampIso).toLocaleDateString(en ? 'en-US' : 'es-ES')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'cuentas' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Saved Local Profiles */}
              <div className="lg:col-span-7 space-y-3">
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-xs text-slate-300 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-white">
                      {en
                        ? 'Independent Local Storage & Cloud Sync Status'
                        : 'Almacenamiento Local Independiente y Sincronización en la Nube'}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {en
                        ? 'Each profile isolates its destinations, samples, XP, achievements and settings in your browser. Export/import JSON anytime.'
                        : 'Cada perfil conserva por separado sus destinos, muestras, XP, logros, diario y preferencias en este navegador. Puedes exportar e importar en JSON en cualquier momento.'}
                    </p>
                    <p className="text-[10px] font-mono text-sky-300">
                      {LOCAL_SYNC_ADAPTER.providerLabel}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {profiles.map((prof) => {
                    const isCurrent = prof.id === activeProfile.id;
                    const lvl = getLevelForXp(prof.progression.xp);
                    const sum = computeGlobalProgressSummary(prof.game, prof.progression);
                    return (
                      <div
                        key={prof.id}
                        className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-slate-800 bg-[#070B13]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white truncate">
                              {prof.explorerName}
                            </span>
                            {prof.isGuest && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                                INVITADO
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                                ACTIVO
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                            Nivel {lvl.current.level} · {prof.progression.xp} XP · {sum.overallPct}% global · {sum.totalSamplesCollected} muestras
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isCurrent && (
                            <button
                              type="button"
                              data-testid={`switch-profile-${prof.id}`}
                              onClick={() => onSelectProfile(prof.id)}
                              className="rounded border border-sky-500/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25"
                            >
                              Activar
                            </button>
                          )}
                          {!prof.isGuest && profiles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteProfile(prof.id)}
                              title="Eliminar perfil local"
                              className="rounded border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/60 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Export / Import */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0B101A] px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-400" />
                    <span>Exportar perfil actual (.json)</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0B101A] px-3 py-1.5 text-xs text-slate-200 hover:border-amber-400 cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-amber-400" />
                    <span>Importar perfil (.json)</span>
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Create New Profile Form */}
              <form
                onSubmit={handleCreateSubmit}
                data-testid="create-profile-form"
                className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#070B13] p-4 space-y-3.5 h-fit"
              >
                <div className="flex items-center gap-2 text-amber-400">
                  <Plus className="h-4 w-4" />
                  <h3 className="font-display text-sm font-bold text-white">
                    Crear Nuevo Perfil Personal
                  </h3>
                </div>

                <div className="space-y-1 text-xs">
                  <label htmlFor="new-profile-name" className="text-slate-300">
                    Nombre de explorador / apodo
                  </label>
                  <input
                    id="new-profile-name"
                    type="text"
                    required
                    maxLength={28}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej. Valentina Patagonia"
                    className="w-full rounded border border-slate-700 bg-[#0B101A] px-3 py-2 text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  <span className="text-slate-300">Apariencia inicial</span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {AVATAR_OPTIONS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setNewAvatar(av.id)}
                        className={`flex items-center gap-2.5 rounded border px-2.5 py-1.5 text-left ${
                          newAvatar === av.id
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-slate-800 bg-[#0B101A] text-slate-300'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: av.primaryHex }}
                        />
                        <span className="font-medium">{av.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <span className="text-slate-300">Estilo de experiencia preferido</span>
                  <select
                    value={newStyle}
                    onChange={(e) => setNewStyle(e.target.value as ExperienceStyle)}
                    className="w-full rounded border border-slate-700 bg-[#0B101A] px-3 py-2 text-white"
                  >
                    <option value="complete">Equilibrada / Todo público</option>
                    <option value="relaxed">Relajada / Familiar</option>
                    <option value="scientific">Científica / Análisis riguroso</option>
                    <option value="adventure">Aventura / Desafío</option>
                  </select>
                </div>

                <button
                  type="submit"
                  data-testid="submit-create-profile"
                  className="w-full rounded-md bg-[#E11D2E] py-2.5 text-xs font-bold text-white hover:bg-[#be123c] transition-colors"
                >
                  Crear Perfil y Comenzar
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
