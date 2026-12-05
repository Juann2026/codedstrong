import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  MoveHorizontal,
  Rocket,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { AnalogSite, InfoDensity, TargetBodyId } from '../types/space';
import {
  SITE_PLAIN_GUIDE,
  explainGravityPlain,
  explainTemperaturePlain,
  getSiteSimilaritiesForTarget,
  isScientificMode,
} from '../utils/plainLanguage';
import { buildScientificComparison } from '../utils/simulationEngine';
import { ResponsiveImage } from './ResponsiveImage';

const TARGET_BODIES_ORDER: TargetBodyId[] = ['mars', 'moon'];

const BODY_THERMAL_BOUNDS: Record<TargetBodyId, { minC: number; maxC: number }> = {
  mars: { minC: -143, maxC: 20 },
  moon: { minC: -173, maxC: 127 },
};

interface ScientificComparisonProps {
  sites: AnalogSite[];
  site: AnalogSite;
  targetBodyId: TargetBodyId;
  selectedFeatureId?: string;
  infoDensity?: InfoDensity;
  onSelectSite: (siteId: string) => void;
  onSelectTargetBody: (bodyId: TargetBodyId) => void;
  onGoToSimulator: () => void;
}

export function ScientificComparison({
  sites,
  site,
  targetBodyId,
  selectedFeatureId,
  infoDensity = 'compact',
  onSelectSite,
  onSelectTargetBody,
  onGoToSimulator,
}: ScientificComparisonProps) {
  const { language, t } = useI18n();
  const scientific = isScientificMode(infoDensity);
  const target = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;
  const targetFeature =
    target.features.find((f) => f.id === selectedFeatureId) || target.features[0];
  const rows = buildScientificComparison(site, target);
  const [activeAxisIdx, setActiveAxisIdx] = useState<number>(0);
  const [showMatrix, setShowMatrix] = useState<boolean>(scientific);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [draggingSplit, setDraggingSplit] = useState<boolean>(false);
  const splitBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowMatrix(scientific);
  }, [scientific]);

  const updateSplitFromClientX = (clientX: number) => {
    const el = splitBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(Math.max(5, Math.min(95, Math.round(pct))));
  };

  const plainSite = SITE_PLAIN_GUIDE[site.id];
  const en = language === 'en';

  const radarAxes: { label: string; value: number; explanation: string }[] = [
    {
      label: en ? 'Aridity' : 'Aridez',
      value: site.radarScores.aridity,
      explanation: en
        ? 'Heuristic index (0–100) reflecting extreme scarcity of rain and surface biology.'
        : 'Índice heurístico (0–100) según escasez de precipitación y baja actividad biológica superficial.',
    },
    {
      label: en ? 'Thermal Range' : 'Extremo térmico',
      value: site.radarScores.thermalExtreme,
      explanation: en
        ? 'Daily thermal amplitude and cold/harsh oscillation resemblance.'
        : 'Amplitud térmica y cercanía parcial a regímenes fríos o fluctuaciones bruscas.',
    },
    {
      label: en ? 'UV Radiation' : 'Radiación UV',
      value: site.radarScores.radiationExposure,
      explanation: en
        ? 'Solar UV exposure amplified by high altitude and bare rock.'
        : 'Exposición solar/UV por altitud y ausencia de dosel vegetal.',
    },
    {
      label: en ? 'Regolith' : 'Regolito',
      value: site.radarScores.regolithSimilarity,
      explanation: en
        ? 'Mechanical and mineralogical affinity with basaltic or evaporitic regolith.'
        : 'Afinidad mecánica y mineralógica del sustrato con regolito basáltico o evaporítico.',
    },
    {
      label: en ? 'Landforms' : 'Geomorfología',
      value: site.radarScores.geomorphologyMatch,
      explanation: en
        ? 'Morphological match across craters, dunes, alluvial fans or lava fields.'
        : 'Similitud morfológica de cráteres, dunas, abanicos aluviales o coladas.',
    },
    {
      label: en ? 'Rover Tests' : 'Ensayo rover',
      value: site.radarScores.roverTestability,
      explanation: en
        ? 'Field suitability for autonomous driving, sensors and core drilling.'
        : 'Idoneidad del terreno para validar navegación autónoma, sensores y muestreo.',
    },
  ];

  // Thermal scale covering Moon and Mars surface temperature extremes
  const tempMinBound = -190;
  const tempMaxBound = 140;
  const toTempPct = (c: number) =>
    Math.max(0, Math.min(100, ((c - tempMinBound) / (tempMaxBound - tempMinBound)) * 100));

  const earthMinPct = toTempPct(site.temperature.minC);
  const earthMaxPct = toTempPct(site.temperature.maxC);
  const bounds = BODY_THERMAL_BOUNDS[targetBodyId] || BODY_THERMAL_BOUNDS.mars;
  const targetMinC = bounds.minC;
  const targetMaxC = bounds.maxC;
  const targetMinPct = toTempPct(targetMinC);
  const targetMaxPct = toTempPct(targetMaxC);
  const lunarPsrPct = toTempPct(-248);

  const similarities = getSiteSimilaritiesForTarget(site, targetBodyId, language);

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
      {/* Header & Selectors */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs font-mono text-sky-400">
            {scientific ? t.comparison.tagScientific : t.comparison.tagSimple}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {site.name} {t.comparison.titleCompare} {translateBodyName(targetBodyId, language)}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {scientific ? t.comparison.subtitleScientific : t.comparison.subtitleSimple}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="comp-site-select" className="block text-[11px] font-mono text-slate-400 mb-1">
              {t.comparison.earthTerrain}
            </label>
            <select
              id="comp-site-select"
              value={site.id}
              onChange={(e) => onSelectSite(e.target.value)}
              className="rounded border border-slate-700 bg-[#0D121C] px-3 py-2 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[11px] font-mono text-slate-400 mb-1">
              {t.comparison.spaceTarget}
            </span>
            <div className="flex flex-wrap rounded border border-slate-700 bg-[#0D121C] p-0.5">
              {TARGET_BODIES_ORDER.map((bId) => (
                <button
                  key={bId}
                  type="button"
                  onClick={() => onSelectTargetBody(bId)}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    targetBodyId === bId
                      ? bId === 'mars'
                        ? 'bg-[#E11D2E]/25 text-rose-200'
                        : 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {translateBodyName(bId, language)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Split-Screen Visual Comparison Slider */}
      <div
        className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-3"
        data-testid="split-comparison-slider"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              {t.comparison.splitSliderTitle}
            </h2>
            <p className="text-xs text-slate-400">{t.comparison.splitSliderHint}</p>
          </div>
          <span className="font-mono text-xs text-sky-300 tabular-nums">
            {splitPct}% / {100 - splitPct}%
          </span>
        </div>

        <div
          ref={splitBoxRef}
          onPointerDown={(e) => {
            setDraggingSplit(true);
            updateSplitFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (draggingSplit) updateSplitFromClientX(e.clientX);
          }}
          onPointerUp={() => setDraggingSplit(false)}
          onPointerLeave={() => setDraggingSplit(false)}
          className="relative h-64 sm:h-[360px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#05070C] select-none cursor-ew-resize touch-none"
        >
          {/* Right / Space Target Layer */}
          <ResponsiveImage
            src={targetFeature.imageUrl}
            alt={targetFeature.name}
            priority
            draggable={false}
            className={`absolute inset-0 h-full w-full ${
              targetFeature.isWidePanorama ? 'object-contain bg-[#05070C]' : 'object-cover'
            }`}
          />

          {/* Left / Earth Analog Layer Clipped */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <ResponsiveImage
              src={site.images[0]?.url}
              alt={site.name}
              priority
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Vertical Divider Line + Handle */}
          <div
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.85)]"
            style={{ left: `${splitPct}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-sky-400 bg-[#06070B] text-sky-300 shadow-xl">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          <span className="pointer-events-none absolute top-3 left-3 rounded border border-sky-500/40 bg-[#06070B]/90 px-2.5 py-1 text-xs font-semibold text-sky-300">
            {t.common.earth} · {site.name}
          </span>
          <span className="pointer-events-none absolute top-3 right-3 rounded border border-rose-500/40 bg-[#06070B]/90 px-2.5 py-1 text-xs font-semibold text-rose-200">
            {translateBodyName(targetBodyId, language)} · {targetFeature.name}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-sky-300 shrink-0">{site.name}</span>
          <input
            type="range"
            min={5}
            max={95}
            value={splitPct}
            aria-label={t.comparison.splitSliderTitle}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            className="w-full accent-sky-400"
          />
          <span className="text-xs font-mono text-amber-300 shrink-0">
            {translateBodyName(targetBodyId, language)}
          </span>
        </div>
      </div>

      {/* Plain-Language Easy Summary */}
      <div className="rounded-lg border border-sky-500/35 bg-[#070B13] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-sky-400">
          <Info className="h-4 w-4 shrink-0" />
          <span>
            {t.comparison.easySummaryTitle} · {site.name.toUpperCase()} VS.{' '}
            {translateBodyName(targetBodyId, language).toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
            <p className="font-semibold text-emerald-300 mb-1">{t.comparison.similarCol}</p>
            <p className="text-slate-300 leading-relaxed">
              {(en ? plainSite?.plainPitchEn : plainSite?.plainPitch) || site.keySimilarity}
            </p>
          </div>
          <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
            <p className="font-semibold text-amber-300 mb-1">{t.comparison.diffCol}</p>
            <p className="text-slate-300 leading-relaxed">
              {explainGravityPlain(target.gravityMs2, language)}.{' '}
              {explainTemperaturePlain(target.meanTempC, language)}.
            </p>
          </div>
          <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
            <p className="font-semibold text-sky-300 mb-1">{t.comparison.whyCol}</p>
            <p className="text-slate-300 leading-relaxed">
              {en
                ? 'Validates wheels, drills, spectrometers and astronaut procedures safely on Earth before spending billions on flight hardware.'
                : 'Permite probar ruedas, taladros y trajes en un suelo parecido en la Tierra antes de gastar millones en enviarlos al espacio.'}
            </p>
          </div>
        </div>
      </div>

      {/* Charts & Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {scientific && (
          <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#0B101A] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-white">
                  {en ? `Analog Profile · ${site.name}` : `Perfil de Capacidad Análoga · ${site.name}`}
                </h2>
                <span className="font-mono text-[10px] text-amber-300/90">
                  {en ? 'Heuristic index' : 'Índice heurístico'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {en
                  ? 'Pedagogical score (0–100), distinct from raw measured telemetry'
                  : 'Puntuación pedagógica propia (0–100), distinta de las mediciones verificadas'}
              </p>
            </div>

            <div className="my-3 flex items-center justify-center">
              <svg
                viewBox="0 0 320 260"
                className="w-full max-w-[320px] h-56"
                role="img"
                aria-label={`${site.name} radar chart`}
              >
                {[0.25, 0.5, 0.75, 1].map((scale) => {
                  const pts = radarAxes
                    .map((_, i) => {
                      const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                      const r = 82 * scale;
                      return `${160 + r * Math.cos(angle)},${130 + r * Math.sin(angle)}`;
                    })
                    .join(' ');
                  return (
                    <polygon key={scale} points={pts} fill="none" stroke="#1E293B" strokeWidth="1" />
                  );
                })}
                {radarAxes.map((axis, i) => {
                  const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                  const x2 = 160 + 82 * Math.cos(angle);
                  const y2 = 130 + 82 * Math.sin(angle);
                  const lx = 160 + 106 * Math.cos(angle);
                  const ly = 130 + 106 * Math.sin(angle);
                  return (
                    <g key={axis.label}>
                      <line x1="160" y1="130" x2={x2} y2={y2} stroke="#1E293B" strokeWidth="1" />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={activeAxisIdx === i ? '#38BDF8' : '#94A3B8'}
                        fontSize="9.5"
                      >
                        {axis.label}
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const poly = radarAxes
                    .map((axis, i) => {
                      const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                      const r = (axis.value / 100) * 82;
                      return `${160 + r * Math.cos(angle)},${130 + r * Math.sin(angle)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      points={poly}
                      fill="rgba(56, 189, 248, 0.22)"
                      stroke="#38BDF8"
                      strokeWidth="2"
                    />
                  );
                })()}
              </svg>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                {radarAxes.map((a, idx) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => setActiveAxisIdx(idx)}
                    className={`rounded px-1.5 py-1 transition-colors ${
                      activeAxisIdx === idx ? 'bg-sky-500/15' : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <p className="text-[11px] text-slate-400 truncate">{a.label}</p>
                    <p className="font-mono text-xs font-semibold text-sky-300 tabular-nums">{a.value}/100</p>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                <strong className="text-slate-300">{radarAxes[activeAxisIdx].label}:</strong>{' '}
                {radarAxes[activeAxisIdx].explanation}
              </p>
            </div>
          </div>
        )}

        <div
          className={`${scientific ? 'lg:col-span-7' : 'lg:col-span-12'} rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-6`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-white">
                {t.comparison.thermalTitle}
              </h3>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {tempMinBound} °C ↔ +{tempMaxBound} °C
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-sky-300">{site.name}</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {site.temperature.minC} °C ↔ {site.temperature.maxC} °C
                  </span>
                </div>
                <div className="relative h-3 w-full rounded bg-slate-800">
                  <div
                    className="absolute inset-y-0 rounded bg-sky-500"
                    style={{
                      left: `${earthMinPct}%`,
                      width: `${Math.max(2, earthMaxPct - earthMinPct)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-amber-300">{translateBodyName(targetBodyId, language)}</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {targetMinC} °C ↔ {targetMaxC >= 0 ? `+${targetMaxC}` : targetMaxC} °C
                    {targetBodyId === 'moon' ? ' (−248 °C PSR)' : ''}
                  </span>
                </div>
                <div className="relative h-3 w-full rounded bg-slate-800">
                  {targetBodyId === 'moon' && (
                    <div
                      title="-248 °C polar permanently shadowed craters"
                      className="absolute inset-y-0 rounded-l bg-amber-500/35"
                      style={{
                        left: `${lunarPsrPct}%`,
                        width: `${Math.max(2, targetMinPct - lunarPsrPct)}%`,
                      }}
                    />
                  )}
                  <div
                    className="absolute inset-y-0 rounded bg-amber-500"
                    style={{
                      left: `${targetMinPct}%`,
                      width: `${Math.max(2, targetMaxPct - targetMinPct)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-semibold text-white">{t.comparison.gravityTitle}</span>
              <span className="font-mono text-slate-400 tabular-nums">
                {t.common.earth} 9.81 m/s² vs {translateBodyName(targetBodyId, language)} {target.gravityMs2} m/s²
              </span>
            </div>
            <div className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-4 sm:col-span-3 text-xs text-sky-300">
                {scientific ? `${t.common.earth} (100%)` : en ? 'Your Earth weight' : 'Tu peso en Tierra'}
              </div>
              <div className="col-span-8 sm:col-span-9 h-2.5 rounded bg-sky-500" />
              <div className="col-span-4 sm:col-span-3 text-xs text-amber-300 truncate">
                {translateBodyName(targetBodyId, language)}
              </div>
              <div className="col-span-8 sm:col-span-9 h-2.5 rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500"
                  style={{ width: `${Math.max(1.5, (target.gravityMs2 / 9.81) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 8-Variable Comparison Table */}
      <div className="rounded-lg border border-slate-800 bg-[#0B101A] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowMatrix((p) => !p)}
          className="w-full border-b border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-900/40 transition-colors"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-white">{t.comparison.tableTitle}</h2>
            <span className="text-xs text-slate-400">{t.comparison.tableSub}</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300">
            <span>{showMatrix ? t.comparison.hideTable : t.comparison.showTable}</span>
            {showMatrix ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {showMatrix && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#080C14] text-[11px] font-mono text-slate-400">
                  <th className="py-3 px-4">VARIABLE</th>
                  <th className="py-3 px-4">{site.name.toUpperCase()}</th>
                  <th className="py-3 px-4">{translateBodyName(targetBodyId, language).toUpperCase()}</th>
                  <th className="py-3 px-4">{en ? 'MATCH' : 'SIMILITUD'}</th>
                  <th className="py-3 px-4">{en ? 'SCIENTIFIC NOTE' : 'OBSERVACIÓN CIENTÍFICA'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {rows.map((row) => (
                  <tr key={row.variable} className="hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                      {row.variable}
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 max-w-xs">
                      <p>{row.earthValue}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        {row.earthConfidence}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 max-w-xs">
                      <p>{row.targetValue}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        {row.targetConfidence}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono">
                      <span
                        className={
                          row.similarityLevel === 'alta'
                            ? 'text-emerald-400'
                            : row.similarityLevel === 'media'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                        }
                      >
                        {row.similarityLevel === 'alta'
                          ? en
                            ? '● High'
                            : '● Alta'
                          : row.similarityLevel === 'media'
                            ? en
                              ? '▲ Medium'
                              : '▲ Media'
                            : en
                              ? '○ Low'
                              : '○ Baja'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-sm leading-relaxed">
                      {row.scientificNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Similarities & Limitations + CTA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-sky-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {en
                ? `Key Similarities (${site.name} ↔ ${translateBodyName(targetBodyId, 'en')})`
                : `Principales similitudes (${site.name} ↔ ${target.name})`}
            </span>
          </h3>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            {(scientific ? similarities : similarities.slice(0, 3)).map((s) => (
              <li key={s}>• {s}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-amber-300">
              {en ? 'Key Differences & Limitations' : 'Diferencias críticas y limitaciones'}
            </h3>
            <ul className="space-y-2 text-xs text-slate-400 leading-relaxed">
              {site.limitations.map((l) => (
                <li key={l}>• {l}</li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={onGoToSimulator}
              className="inline-flex items-center gap-2 rounded bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>{t.comparison.simulateCta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
