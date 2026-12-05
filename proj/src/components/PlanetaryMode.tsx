import { ArrowRight, ChevronDown, ChevronUp, GitCompare, Orbit } from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { InfoDensity, PlanetaryBody, TargetBodyId } from '../types/space';
import {
  SITE_PLAIN_GUIDE,
  explainGravityPlain,
  explainTemperaturePlain,
  isScientificMode,
} from '../utils/plainLanguage';
import { EvolutionTimeline } from './EvolutionTimeline';
import type { GlobeMarker } from './globe/useGlobeScene';
import { ResponsiveImage } from './ResponsiveImage';

const Globe3D = lazy(() => import('./Globe3D').then((m) => ({ default: m.Globe3D })));

const TARGET_BODY_TABS: TargetBodyId[] = ['mars', 'moon'];

interface PlanetaryModeProps {
  body: PlanetaryBody;
  selectedFeatureId: string;
  infoDensity?: InfoDensity;
  onSelectFeature: (featureId: string) => void;
  onSwitchBody: (bodyId: TargetBodyId) => void;
  onGoToComparison: (bodyId: TargetBodyId) => void;
}

export function PlanetaryMode({
  body,
  selectedFeatureId,
  infoDensity = 'compact',
  onSelectFeature,
  onSwitchBody,
  onGoToComparison,
}: PlanetaryModeProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);
  const [showNasaDetails, setShowNasaDetails] = useState(scientific);

  useEffect(() => {
    setShowNasaDetails(scientific);
  }, [scientific]);

  const activeFeature =
    body.features.find((f) => f.id === selectedFeatureId) || body.features[0];
  const plainGuide = SITE_PLAIN_GUIDE[body.id];

  const isMars = body.id === 'mars';
  const markers = useMemo<GlobeMarker[]>(
    () =>
      body.features.map((feat) => ({
        id: feat.id,
        name: feat.name,
        subtitle: `${feat.type} · ${feat.coordinates}`,
        lat: feat.lat,
        lng: feat.lng,
        imageUrl: feat.imageUrl,
        description: feat.description,
        accentColor: body.atmosphereColor || '#f59e0b',
      })),
    [body],
  );

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
      {/* Header & Mars / Moon Target Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className={`text-xs font-mono ${isMars ? 'text-amber-400' : 'text-sky-400'}`}>
            {scientific
              ? en
                ? 'PLANETARY EXPLORATION · NASA & ESA MISSIONS'
                : 'EXPLORACIÓN PLANETARIA CON MISIONES REALES NASA / ESA'
              : en
                ? 'SPACE JOURNEY WITH REAL IMAGERY'
                : 'VIAJE POR EL ESPACIO CON FOTOS REALES'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {translateBodyName(body.id, language)}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
            {scientific
              ? body.subtitle
              : (en ? plainGuide?.plainPitchEn : plainGuide?.plainPitch) || body.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label={en ? 'Target planetary world' : 'Mundo planetario'}
            className="flex flex-wrap rounded-md border border-slate-800 bg-[#0D121C] p-1 gap-1"
          >
            {TARGET_BODY_TABS.map((bId) => (
              <button
                key={bId}
                type="button"
                role="tab"
                aria-selected={body.id === bId}
                onClick={() => onSwitchBody(bId)}
                className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  body.id === bId
                    ? bId === 'mars'
                      ? 'bg-[#E11D2E] text-white'
                      : 'bg-[#38BDF8]/25 text-sky-200 ring-1 ring-[#38BDF8]/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {translateBodyName(bId, language)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onGoToComparison(body.id)}
            className="inline-flex items-center gap-1.5 rounded bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
          >
            <GitCompare className="h-3.5 w-3.5" />
            <span>{en ? 'Compare with Earth' : 'Comparar con la Tierra'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Plain-language everyday summary card */}
      <div className="rounded-lg border border-sky-500/35 bg-[#070B13] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
          <p className="font-mono text-[10px] text-sky-400">
            {en ? 'HOW GRAVITY FEELS THERE' : '¿CÓMO SE SIENTE CAMINAR ALLÍ?'}
          </p>
          <p className="mt-1 text-slate-200 font-medium">
            {explainGravityPlain(body.gravityMs2, language)}
          </p>
        </div>
        <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
          <p className="font-mono text-[10px] text-amber-300">
            {en ? 'CLIMATE & ATMOSPHERE' : 'CLIMA Y ATMÓSFERA'}
          </p>
          <p className="mt-1 text-slate-200">
            {body.pressureDisplay} · {explainTemperaturePlain(body.meanTempC, language)}
          </p>
        </div>
        <div className="rounded border border-slate-800 bg-[#0B101A] p-3">
          <p className="font-mono text-[10px] text-emerald-300">
            {en ? 'WHY AGENCIES STUDY IT' : '¿POR QUÉ VAMOS ALLÍ?'}
          </p>
          <p className="mt-1 text-slate-300">
            {plainGuide?.whySpaceStudiesIt || body.subtitle}
          </p>
        </div>
      </div>

      {/* Physical Telemetry Strip (Scientific Mode) */}
      {scientific && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4">
            <p className="text-[11px] font-mono text-slate-400">
              {en ? 'SURFACE GRAVITY' : 'GRAVEDAD SUPERFICIAL'}
            </p>
            <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              {body.gravityMs2} m/s²
            </p>
            <p className="text-xs text-slate-400">{body.gravityEarthRatio}</p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4">
            <p className="text-[11px] font-mono text-slate-400">
              {en ? 'TEMPERATURES' : 'TEMPERATURAS'}
            </p>
            <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              {en ? 'Mean' : 'Media'} {body.meanTempC} °C
            </p>
            <p className="text-xs text-slate-400 line-clamp-2">{body.temperatureRangeDisplay}</p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4">
            <p className="text-[11px] font-mono text-slate-400">
              {en ? 'ATMOSPHERE & PRESSURE' : 'ATMÓSFERA Y PRESIÓN'}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-200">{body.pressureDisplay}</p>
            <p className="mt-1 text-xs text-slate-400 line-clamp-2">{body.atmosphereSummary}</p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-4">
            <p className="text-[11px] font-mono text-slate-400">
              {en ? 'SURFACE COMPOSITION' : 'COMPOSICIÓN SUPERFICIAL'}
            </p>
            <p className="mt-1 text-xs text-slate-200 leading-relaxed line-clamp-3">
              {body.surfaceComposition}
            </p>
          </div>
        </div>
      )}

      {/* Interactive 3D Planetary Globe + High-Res Mission Photography */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <Suspense
            fallback={
              <div className="flex h-[440px] items-center justify-center rounded-lg border border-slate-800 bg-[#06070B] text-xs font-mono text-slate-400">
                {t.common.loadingModule}
              </div>
            }
          >
            <Globe3D
              key={body.id}
              mode={body.id}
              infoDensity={infoDensity}
              markers={markers}
              selectedMarkerId={activeFeature.id}
              onSelectMarker={onSelectFeature}
              title={
                scientific
                  ? `${t.globe.orbitalTitlePrefix} ${translateBodyName(body.id, language)}`
                  : `${translateBodyName(body.id, language)} 3D`
              }
              subtitle={t.globe.dragHint}
              heightClass="h-[440px] lg:h-[510px]"
            />
          </Suspense>
        </div>

        {/* High-res authentic mission photography viewer */}
        <div className="lg:col-span-6 rounded-lg border border-slate-800 bg-[#0B101A] overflow-hidden">
          <div className="relative h-64 sm:h-80 w-full bg-[#05070C]">
            <ResponsiveImage
              src={activeFeature.imageUrl}
              alt={activeFeature.name}
              className={`h-full w-full ${
                activeFeature.isWidePanorama ? 'object-contain p-2' : 'object-cover'
              }`}
            />
            {!activeFeature.isWidePanorama && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B101A] via-transparent to-transparent"
              />
            )}
            <span className="absolute top-3 left-3 rounded bg-[#07090E]/90 border border-slate-700 px-2.5 py-1 font-mono text-[11px] text-slate-200">
              {activeFeature.missionSource}
            </span>
            {activeFeature.isWidePanorama && (
              <span className="absolute bottom-2.5 right-3 rounded bg-[#07090E]/90 border border-slate-700 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                {en ? 'Full uncropped panorama' : 'Panorámica completa sin recorte'}
              </span>
            )}
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">{activeFeature.name}</h2>
              {scientific && (
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {activeFeature.coordinates} · {activeFeature.elevationOrDepth}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{activeFeature.description}</p>

            <div className="rounded border border-slate-800 bg-[#07090E] p-3 text-xs space-y-1">
              <p className="text-sky-300 font-medium">
                <Orbit className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                {scientific
                  ? en
                    ? 'Matching Earth analog: '
                    : 'Análogo terrestre relacionado: '
                  : en
                    ? 'Similar place on Earth: '
                    : 'Lugar parecido en la Tierra: '}
                {activeFeature.earthAnalogMatch}
              </p>
              {scientific && (
                <p className="text-slate-400">
                  {en ? 'Official archive credit:' : 'Fuente y crédito oficial:'}{' '}
                  {activeFeature.credit}
                </p>
              )}
            </div>

            {/* Region gallery selector */}
            <div className="pt-2 border-t border-slate-800">
              <p className="text-xs font-mono text-slate-400 mb-2">
                {scientific
                  ? `${en ? 'REGIONS & GEOLOGICAL FEATURES' : 'REGIONES Y RASGOS GEOLÓGICOS'} (${body.features.length})`
                  : `${en ? 'OTHER MISSION LANDMARKS' : 'FOTOS DE OTROS LUGARES'} (${body.features.length})`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {body.features.map((feat) => {
                  const active = feat.id === activeFeature.id;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => onSelectFeature(feat.id)}
                      className={`flex items-center gap-2.5 rounded border p-2 text-left transition-colors ${
                        active
                          ? 'border-amber-500/60 bg-amber-500/10 text-white'
                          : 'border-slate-800 bg-[#080C14] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <ResponsiveImage
                        src={feat.imageUrl}
                        alt={feat.name}
                        className="h-10 w-14 shrink-0 rounded object-cover border border-slate-800"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{feat.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{feat.type}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Geological & Space Mission Timeline */}
      <EvolutionTimeline entityId={body.id} entityName={translateBodyName(body.id, language)} />

      {/* Mission Provenance & Environmental Context */}
      {!scientific && (
        <button
          type="button"
          onClick={() => setShowNasaDetails((p) => !p)}
          className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-[#0B101A] px-4 py-3 text-xs font-medium text-sky-300 hover:border-sky-400 transition-colors"
        >
          <span>
            {showNasaDetails
              ? en
                ? 'Hide water, radiation & NASA mission technical details'
                : 'Ocultar datos técnicos de agua, radiación y misiones NASA'
              : en
                ? 'Show water, radiation & space mission specs (NASA Mode)'
                : 'Ver más datos de agua, radiación y misiones espaciales (Modo NASA)'}
          </span>
          {showNasaDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      )}

      {showNasaDetails && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-slate-800 bg-[#0B101A] p-5">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {en ? 'Water, ice & volatiles' : 'Agua, hielo y volátiles'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{body.waterOrIceStatus}</p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {en ? 'Radiation environment' : 'Entorno de radiación'}
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              {body.radiationEnvironment}
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {en ? 'Reference missions' : 'Misiones de referencia'}
            </h3>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
              {body.missions.map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
