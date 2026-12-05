import {
  AlertTriangle,
  CheckSquare,
  FileText,
  Rocket,
  Share2,
  ShieldCheck,
  Square,
  Wrench,
} from 'lucide-react';
import { MISSION_ACTIVITIES, PLANETARY_BODIES } from '../data/planetaryBodies';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { AnalogSite, InfoDensity, MissionActivityId, TargetBodyId } from '../types/space';
import { PLAIN_MISSION_ACTIVITIES, isScientificMode } from '../utils/plainLanguage';
import { evaluateMission } from '../utils/simulationEngine';
import { ResponsiveImage } from './ResponsiveImage';

const TARGET_BODIES_LIST: TargetBodyId[] = [
  'mars',
  'moon',
];

interface MissionSimulatorProps {
  sites: AnalogSite[];
  site: AnalogSite;
  targetBodyId: TargetBodyId;
  selectedActivities: MissionActivityId[];
  infoDensity?: InfoDensity;
  onSelectSite: (siteId: string) => void;
  onSelectTargetBody: (bodyId: TargetBodyId) => void;
  onToggleActivity: (activityId: MissionActivityId) => void;
  onGoToReport: () => void;
  onShareResults?: () => void;
}

export function MissionSimulator({
  sites,
  site,
  targetBodyId,
  selectedActivities,
  infoDensity = 'compact',
  onSelectSite,
  onSelectTargetBody,
  onToggleActivity,
  onGoToReport,
  onShareResults,
}: MissionSimulatorProps) {
  const { language } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);
  const evaluation = evaluateMission(site, targetBodyId, selectedActivities);
  const targetBody = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;
  const targetLabel = translateBodyName(targetBody.id, language);

  const verdictTone =
    evaluation.verdictLabel === 'Altamente adecuado'
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : evaluation.verdictLabel === 'Adecuado con reservas'
        ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
        : 'text-rose-300 border-rose-500/40 bg-rose-500/10';

  const simpleVerdictText =
    evaluation.verdictLabel === 'Altamente adecuado'
      ? en
        ? 'Outstanding training match!'
        : '¡Excelente lugar para entrenar!'
      : evaluation.verdictLabel === 'Adecuado con reservas'
        ? en
          ? 'Solid match with trade-offs'
          : 'Buen lugar con algunas diferencias'
        : en
          ? 'Try another terrain for this objective'
          : 'Prueba otro terreno para esta idea';

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs font-mono text-sky-400">
            {scientific
              ? en
                ? 'ANALOG CAMPAIGN PLANNER'
                : 'PLANIFICADOR DE CAMPAÑA ANÁLOGA'
              : en
                ? 'BUILD YOUR SPACE MISSION'
                : 'PREPARA TU PROPIA MISIÓN ESPACIAL'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {en ? 'Space Mission Simulator' : 'Simulador de Misiones Espaciales'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {scientific
              ? en
                ? `Configure research tasks, choose a terrestrial analog, and evaluate mission readiness before flying to ${targetLabel}.`
                : `Configura las actividades de investigación, selecciona un terreno terrestre y evalúa su idoneidad operativa antes de desplegar hacia ${targetLabel}.`
              : en
                ? `Pick an Earth terrain and choose what you want to test before heading to ${targetLabel}.`
                : `Elige un lugar de la Tierra y lo que quieres probar antes de viajar a ${targetLabel}. Te diremos fácilmente qué tan bien funciona.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {onShareResults && (
            <button
              type="button"
              onClick={onShareResults}
              className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-3.5 py-2.5 text-xs font-semibold text-sky-300 hover:border-sky-400 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{en ? 'Share' : 'Compartir'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToReport}
            className="inline-flex items-center gap-2 rounded bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
          >
            <FileText className="h-4 w-4" />
            <span>
              {scientific
                ? en
                  ? 'Generate mission dossier'
                  : 'Generar informe de misión'
                : en
                  ? 'Open downloadable summary'
                  : 'Ver resumen para descargar'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Mission Builder Controls */}
        <div className="lg:col-span-5 space-y-5 rounded-lg border border-slate-800 bg-[#0B101A] p-5">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white">
              1. {en ? 'Choose site & world' : 'Elige lugar y planeta'}
            </h2>

            <div>
              <label htmlFor="sim-site-select" className="block text-xs text-slate-400 mb-1">
                {scientific
                  ? en
                    ? 'Terrestrial test analog'
                    : 'Terreno análogo de pruebas'
                  : en
                    ? 'Earth training site'
                    : 'Lugar de entrenamiento en la Tierra'}
              </label>
              <select
                id="sim-site-select"
                value={site.id}
                onChange={(e) => onSelectSite(e.target.value)}
                className="w-full rounded border border-slate-700 bg-[#07090E] px-3 py-2 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.country})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs text-slate-400 mb-1.5">
                {scientific
                  ? en
                    ? 'Target destination world'
                    : 'Misión de destino objetivo'
                  : en
                    ? 'Destination world'
                    : '¿A dónde quieres viajar?'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TARGET_BODIES_LIST.map((bId) => {
                  const active = targetBodyId === bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      onClick={() => onSelectTargetBody(bId)}
                      className={`rounded border px-2.5 py-2 text-xs font-medium transition-colors truncate ${
                        active
                          ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800 bg-[#07090E] text-slate-400 hover:text-white'
                      }`}
                    >
                      {translateBodyName(bId, language)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                2. {scientific
                  ? en
                    ? 'Scientific operations'
                    : 'Actividades científicas'
                  : en
                    ? 'What will you test?'
                    : '¿Qué quieres probar?'}{' '}
                ({selectedActivities.length})
              </h2>
              <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                {en ? 'Multi-select' : 'Selección múltiple'}
              </span>
            </div>

            <div className="space-y-2">
              {MISSION_ACTIVITIES.map((act) => {
                const checked = selectedActivities.includes(act.id);
                const siteScore = site.missionSuitability[act.id];
                const plainAct = PLAIN_MISSION_ACTIVITIES[act.id];
                return (
                  <button
                    key={act.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => onToggleActivity(act.id)}
                    className={`w-full flex items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                      checked
                        ? 'border-sky-500/60 bg-sky-500/10'
                        : 'border-slate-800 bg-[#07090E] hover:border-slate-700'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <span className="text-xs font-semibold text-white">
                          {scientific ? act.label : en ? plainAct.labelEn : plainAct.label}
                        </span>
                        {scientific && (
                          <span className="font-mono text-[11px] text-sky-300 tabular-nums whitespace-nowrap shrink-0">
                            {en ? 'Match' : 'Afinidad'} {siteScore}%
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                        {scientific
                          ? act.description
                          : en
                            ? plainAct.descriptionEn
                            : plainAct.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Live Simulation Verdict & Operational Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          {/* Verdict Banner */}
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ResponsiveImage
                  src={site.images[0]?.url || '/assets/hero/earth_bluemarble.jpg'}
                  alt={site.name}
                  className="h-14 w-20 rounded object-cover border border-slate-800"
                />
                <div>
                  <p className="font-mono text-[11px] text-slate-400">
                    {en ? 'EVALUATION FOR' : 'EVALUACIÓN PARA'} {targetLabel.toUpperCase()}
                  </p>
                  <h2 className="font-display text-xl font-bold text-white">{site.name}</h2>
                </div>
              </div>

              <div className={`rounded-md border px-3.5 py-2 text-right ${verdictTone}`}>
                <p className="font-mono text-xs font-semibold">
                  {scientific ? evaluation.verdictLabel : simpleVerdictText}
                </p>
                {scientific && (
                  <p className="font-mono text-lg font-bold tabular-nums">
                    {evaluation.overallScore} / 100
                  </p>
                )}
              </div>
            </div>

            {scientific && (
              <p className="text-sm text-slate-300 leading-relaxed border-t border-slate-800 pt-3">
                {evaluation.verdictSummary}
              </p>
            )}
            <p className="rounded border border-slate-800 bg-[#070B13] px-3 py-2.5 text-xs text-sky-200 leading-relaxed">
              <strong className="text-sky-400">
                {en ? 'In plain words:' : 'En palabras simples:'}
              </strong>{' '}
              {evaluation.overallScore >= 75
                ? en
                  ? `This Earth analog closely reproduces the surface tasks required for ${targetLabel}: ideal training ground.`
                  : `Este lugar de la Tierra se parece muchísimo en terreno y pruebas a lo que necesita tu misión en ${targetLabel}: es ideal para entrenar.`
                : evaluation.overallScore >= 55
                  ? en
                    ? `Solid field match for parts of a ${targetLabel} campaign; combine with another site for full coverage.`
                    : `Sirve para ensayar varias pruebas antes de viajar a ${targetLabel}, aunque conviene combinarlo con otros lugares de entrenamiento.`
                  : en
                    ? 'Covers only part of these objectives; try selecting another Earth site or task mix.'
                    : 'Este lugar cubre solo parte de lo que buscas; prueba elegir otro terreno o cambiar las actividades de la izquierda para comparar.'}
            </p>
          </div>

          {/* Operational Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-sky-300 flex items-center gap-2">
                <Rocket className="h-4 w-4" />
                <span>
                  {scientific
                    ? en
                      ? 'Feasible field tests'
                      : 'Pruebas realizables en el terreno'
                    : en
                      ? 'What you can practice here'
                      : 'Qué puedes practicar aquí'}
                </span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {(scientific ? evaluation.recommendedTests : evaluation.recommendedTests.slice(0, 3)).map(
                  (item) => (
                    <li key={item}>• {item}</li>
                  ),
                )}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {scientific
                    ? en
                      ? 'Site advantages'
                      : 'Ventajas del sitio'
                    : en
                      ? 'Why this site helps'
                      : 'Puntos fuertes del lugar'}
                </span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {(scientific ? evaluation.siteAdvantages : evaluation.siteAdvantages.slice(0, 3)).map(
                  (a) => (
                    <li key={a}>• {a}</li>
                  ),
                )}
              </ul>
            </div>

            {scientific && (
              <>
                <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4 space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      {en ? 'Operational difficulties' : 'Dificultades y límites operativos'}
                    </span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-400 leading-relaxed">
                    {evaluation.operationalDifficulties.map((d) => (
                      <li key={d}>• {d}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4 space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-sky-400" />
                    <span>{en ? 'Technologies & readiness' : 'Tecnologías y preparación'}</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                    {evaluation.testableTechnologies.map((tech) => (
                      <li key={tech}>• {tech}</li>
                    ))}
                    {evaluation.missionPreparationValue.map((prep) => (
                      <li key={prep} className="text-slate-400">
                        • {prep}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
