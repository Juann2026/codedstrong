import { ArrowRight, ChevronDown, ChevronUp, Compass, GitCompare, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { AnalogSite, InfoDensity, TargetBodyId } from '../types/space';
import {
  SITE_PLAIN_GUIDE,
  explainTemperaturePlain,
  getSitePlainTag,
  isScientificMode,
} from '../utils/plainLanguage';
import { ResponsiveImage } from './ResponsiveImage';

const EXTRA_AFFINITY: Record<TargetBodyId, string[]> = {
  mars: ['atacama', 'mcmurdo', 'wadirum', 'deathvalley', 'rocascoloradas'],
  moon: ['timanfaya', 'arizona', 'deathvalley'],
};

interface AnalogSitesCatalogProps {
  sites: AnalogSite[];
  selectedSiteId: string;
  infoDensity?: InfoDensity;
  onSelectSite: (siteId: string) => void;
  onExploreSite: (siteId: string) => void;
  onCompareSite: (siteId: string, body: TargetBodyId) => void;
}

export function AnalogSitesCatalog({
  sites,
  selectedSiteId,
  infoDensity = 'compact',
  onSelectSite,
  onExploreSite,
  onCompareSite,
}: AnalogSitesCatalogProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);
  const [targetFilter, setTargetFilter] = useState<'all' | TargetBodyId>('all');
  const [hoveredSiteId, setHoveredSiteId] = useState<string | null>(null);
  const [showTech, setShowTech] = useState<boolean>(scientific);

  useEffect(() => {
    setShowTech(scientific);
  }, [scientific]);

  const filteredSites = sites.filter((site) => {
    if (targetFilter === 'all') return true;
    if (site.primaryAnalogTarget === targetFilter || site.primaryAnalogTarget === 'both') {
      return true;
    }
    return EXTRA_AFFINITY[targetFilter]?.includes(site.id);
  });

  const activeSite = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const plainGuide = SITE_PLAIN_GUIDE[activeSite.id];

  const filterButtons: ('all' | TargetBodyId)[] = [
    'all',
    'mars',
    'moon',
  ];

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
      {/* Header & multi-body filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs font-mono text-sky-400 tracking-wide">
            {en ? 'PLANETARY REFERENCE CATALOG' : 'CATÁLOGO DE REFERENCIA PLANETARIA'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {en
              ? '7 Real Places on Earth That Mirror Space Worlds'
              : '7 Lugares Reales de la Tierra Parecidos al Espacio'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            {en
              ? 'Explained clearly: what makes each Earth site special, what space missions rehearse there, and optional scientific field specs.'
              : 'Explicado en palabras simples: qué hace único a cada lugar, qué se entrena allí antes de viajar al espacio y ficha científica opcional.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0D121C] p-1 self-start lg:self-auto">
          {filterButtons.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setTargetFilter(f)}
              className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                targetFilter === f
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f === 'all'
                ? `${en ? 'All' : 'Todos'} (${sites.length})`
                : translateBodyName(f, language).split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main split: Compact interactive list on left + Detailed Dossier on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {filteredSites.map((site) => {
            const isSelected = site.id === activeSite.id;
            const isHovered = hoveredSiteId === site.id;
            return (
              <div
                key={site.id}
                onMouseEnter={() => setHoveredSiteId(site.id)}
                onMouseLeave={() => setHoveredSiteId(null)}
                className={`rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-sky-500/70 bg-[#101726]'
                    : 'border-slate-800 bg-[#0B101A] hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSite(site.id)}
                  className="w-full p-3.5 text-left flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
                >
                  <ResponsiveImage
                    src={site.images[0]?.url || '/assets/hero/earth_bluemarble.jpg'}
                    alt={site.name}
                    className={`h-16 w-24 shrink-0 rounded object-cover border border-slate-800 transition-transform duration-200 ${
                      isHovered ? 'scale-[1.03]' : ''
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-white truncate">
                        {site.name}
                      </h2>
                      {scientific && (
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                          {site.altitudeM} m
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
                      <span className="truncate">
                        {scientific
                          ? `${site.country} · ${site.terrainType}`
                          : getSitePlainTag(site.id, language)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300 line-clamp-1">
                      {scientific
                        ? site.keySimilarity
                        : (en
                            ? SITE_PLAIN_GUIDE[site.id]?.plainPitchEn
                            : SITE_PLAIN_GUIDE[site.id]?.plainPitch) || site.keySimilarity}
                    </p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Full Scientific Sheet for selected site */}
        <article className="lg:col-span-7 rounded-lg border border-slate-800 bg-[#0B101A] overflow-hidden">
          <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-slate-950">
            <ResponsiveImage
              src={activeSite.images[0]?.url || '/assets/hero/earth_bluemarble.jpg'}
              alt={activeSite.images[0]?.title || activeSite.name}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0B101A] via-[#0B101A]/35 to-transparent"
            />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                {scientific ? (
                  <p className="font-mono text-xs text-sky-300 tabular-nums">
                    {activeSite.coordinates.display} · {en ? 'Alt.' : 'Altitud'} {activeSite.altitudeM} m
                  </p>
                ) : (
                  <p className="text-xs font-medium text-sky-300">
                    {getSitePlainTag(activeSite.id, language)}
                  </p>
                )}
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {activeSite.name}
                </h2>
                <p className="text-xs text-slate-300">
                  {activeSite.location}, {activeSite.country}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onExploreSite(activeSite.id)}
                  className="inline-flex items-center gap-1.5 rounded bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>{en ? 'Explore terrain' : 'Explorar terreno'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCompareSite(
                      activeSite.id,
                      targetFilter !== 'all'
                        ? targetFilter
                        : activeSite.primaryAnalogTarget === 'moon'
                          ? 'moon'
                          : 'mars',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded border border-slate-600 bg-[#0D121C] px-3 py-2 text-xs font-medium text-slate-200 hover:border-amber-400 hover:text-amber-300 transition-colors"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  <span>{en ? 'Compare' : 'Comparar'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {plainGuide && (
              <div className="rounded-lg border border-sky-500/35 bg-[#070B13] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-mono text-sky-400 uppercase tracking-wide">
                    {en
                      ? 'In plain language · Why is this place special?'
                      : 'En palabras simples · ¿Por qué este lugar es especial?'}
                  </p>
                  <span className="text-xs text-amber-300 font-medium">
                    {explainTemperaturePlain(activeSite.temperature.meanC, language)}
                  </span>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">
                  {en ? plainGuide.plainPitchEn : plainGuide.plainPitch}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
                    <p className="font-semibold text-amber-300 mb-1">
                      {en ? 'Landmarks & field features' : 'Qué encontrarás en la vida real y en 3D'}
                    </p>
                    <p className="text-slate-300 leading-relaxed">
                      {en ? activeSite.keyGeologicalFeature : plainGuide.whatYouSee3D}
                    </p>
                  </div>
                  <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
                    <p className="font-semibold text-emerald-300 mb-1">
                      {en ? 'Why astronauts study it' : '¿Para qué le sirve a los astronautas?'}
                    </p>
                    <p className="text-slate-300 leading-relaxed">
                      {en ? activeSite.keySimilarity : plainGuide.whySpaceStudiesIt}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowTech((p) => !p)}
              className="flex w-full items-center justify-between rounded-md border border-slate-700 bg-[#080C15] px-4 py-2.5 text-xs font-medium text-sky-300 hover:border-sky-400 transition-colors"
            >
              <span>
                {showTech
                  ? en
                    ? 'Hide mineralogical & laboratory datasheet'
                    : 'Ocultar ficha técnica de laboratorio y minerales'
                  : en
                    ? 'Show mineralogical & laboratory datasheet'
                    : 'Ver ficha técnica de laboratorio, minerales y datos medidos'}
              </span>
              {showTech ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showTech && (
              <div className="space-y-6 pt-1">
                <p className="text-sm text-slate-300 leading-relaxed">{activeSite.summary}</p>

                {/* Key Environmental Telemetry Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-y border-slate-800/90 py-4">
                  <div>
                    <p className="text-xs text-slate-400">
                      {en ? 'Temperature' : 'Temperatura'} ({activeSite.temperature.confidence})
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium text-white tabular-nums">
                      {activeSite.temperature.display}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {en ? 'Source:' : 'Fuente:'} {activeSite.temperature.source}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      {en ? 'Precipitation' : 'Precipitación'} (
                      {activeSite.environmentalMetrics.precipitationMmYear.confidence})
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium text-white tabular-nums">
                      {activeSite.environmentalMetrics.precipitationMmYear.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {en ? 'Source:' : 'Fuente:'}{' '}
                      {activeSite.environmentalMetrics.precipitationMmYear.source}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      {en ? 'Atmospheric pressure' : 'Presión atmosférica'} (
                      {activeSite.environmentalMetrics.pressureHpa.confidence})
                    </p>
                    <p className="mt-1 font-mono text-sm font-medium text-white tabular-nums">
                      {activeSite.environmentalMetrics.pressureHpa.value}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      {en ? 'Radiation' : 'Radiación'} (
                      {activeSite.environmentalMetrics.radiationIndex.confidence})
                    </p>
                    <p className="mt-1 text-sm text-slate-200">
                      {activeSite.environmentalMetrics.radiationIndex.value}
                    </p>
                  </div>
                </div>

                {/* Geology & Soil Composition */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {en ? 'Geological characteristics' : 'Características geológicas principales'}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeSite.geologySummary}
                    </p>
                    <h4 className="pt-2 font-display text-xs font-semibold text-sky-300">
                      {en ? 'Space research applications' : 'Aplicaciones en investigación espacial'}
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {activeSite.scientificApplications.map((app) => (
                        <li key={app}>• {app}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {en ? 'Soil composition' : 'Composición estimada/verificada del suelo'}
                    </h3>
                    <p className="text-xs text-slate-400">{activeSite.soilSummary}</p>
                    <div className="space-y-2 pt-1">
                      {activeSite.soilComposition.map((comp) => (
                        <div key={comp.mineral} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-200">
                              {comp.mineral}{' '}
                              <span className="text-[11px] text-slate-500">({comp.confidence})</span>
                            </span>
                            <span className="font-mono text-sky-300 tabular-nums">
                              {comp.percentage}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${comp.percentage}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Similarities & Limitations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-800/90 pt-5">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-amber-300">
                      {en ? 'Mars & Moon parallels' : 'Similitudes con Marte / Luna'}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                      {activeSite.similaritiesMars.map((s) => (
                        <li key={s}>• [{t.common.mars}] {s}</li>
                      ))}
                      {activeSite.similaritiesMoon.map((s) => (
                        <li key={s}>• [{t.common.moon}] {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-200">
                      {en ? 'Differences & analog limits' : 'Diferencias y limitaciones de la comparación'}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-400">
                      {activeSite.limitations.map((l) => (
                        <li key={l}>• {l}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeSite.mediaNote && (
                  <p className="rounded border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-400">
                    {activeSite.mediaNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
