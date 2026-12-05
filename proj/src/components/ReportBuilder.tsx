import { CheckCircle2, Download, Lock, Share2 } from 'lucide-react';
import { useState } from 'react';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import { useI18n } from '../i18n/I18nContext';
import { translateBodyName } from '../i18n/translations';
import type { AnalogSite, InfoDensity, MissionActivityId, TargetBodyId } from '../types/space';
import { exportMissionReportPdf } from '../utils/pdfReport';
import {
  SITE_PLAIN_GUIDE,
  getSiteSimilaritiesForTarget,
  isScientificMode,
} from '../utils/plainLanguage';
import { buildScientificComparison, evaluateMission } from '../utils/simulationEngine';
import { CodedStrongLogo } from './CodedStrongLogo';
import { ResponsiveImage } from './ResponsiveImage';

const TARGET_BODY_OPTIONS: TargetBodyId[] = [
  'mars',
  'moon',
];

interface ReportBuilderProps {
  sites: AnalogSite[];
  site: AnalogSite;
  targetBodyId: TargetBodyId;
  selectedFeatureId?: string;
  selectedActivities: MissionActivityId[];
  explorerName?: string;
  infoDensity?: InfoDensity;
  onSelectSite: (siteId: string) => void;
  onSelectTargetBody: (bodyId: TargetBodyId) => void;
  onShareResults?: () => void;
}

export function ReportBuilder({
  sites,
  site,
  targetBodyId,
  selectedFeatureId,
  selectedActivities,
  explorerName,
  infoDensity = 'compact',
  onSelectSite,
  onSelectTargetBody,
  onShareResults,
}: ReportBuilderProps) {
  const { language } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);
  const [exporting, setExporting] = useState(false);
  const [exportedMessage, setExportedMessage] = useState<string | null>(null);

  const targetBody = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;
  const targetLabel = translateBodyName(targetBody.id, language);
  const targetFeature =
    targetBody.features.find((f) => f.id === selectedFeatureId) || targetBody.features[0];
  const evaluation = evaluateMission(site, targetBody.id, selectedActivities);
  const comparisonRows = buildScientificComparison(site, targetBody);
  const similarities = getSiteSimilaritiesForTarget(site, targetBody.id, language);
  const plainGuide = SITE_PLAIN_GUIDE[site.id];

  const handleDownloadPdf = async () => {
    setExporting(true);
    setExportedMessage(null);
    try {
      await exportMissionReportPdf({
        site,
        targetBody,
        targetFeature,
        evaluation,
        explorerName,
      });
      setExportedMessage(
        en
          ? `Report saved locally: CODEDSTRONG_Informe_${site.id}_${targetBody.id}.pdf`
          : `Informe descargado localmente: CODEDSTRONG_Informe_${site.id}_${targetBody.id}.pdf`,
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-8 lg:px-8 space-y-8">
      {/* Header & Local Export Action */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs font-mono text-sky-400">
            {scientific
              ? en
                ? 'LOCAL SCIENTIFIC DOCUMENTATION'
                : 'DOCUMENTACIÓN CIENTÍFICA LOCAL'
              : en
                ? 'YOUR EXPLORATION SUMMARY'
                : 'TU RESUMEN DE EXPLORACIÓN'}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {scientific
              ? en
                ? 'Mission Report & Export Builder'
                : 'Generador de Informes y Resultados'
              : en
                ? 'Summary & Downloadable PDF Report'
                : 'Resumen e Informe para Descargar'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {scientific
              ? en
                ? 'Review the full terrestrial-analog dossier, planetary metrics and simulator score, and export directly to PDF in your browser.'
                : 'Revisa el dossier completo del terreno explorado, su comparación planetaria y el veredicto del simulador, y descárgalo en PDF procesado íntegramente en tu navegador.'
              : en
                ? 'Review the key findings for this site and save a clean PDF copy directly to your device.'
                : 'Mira lo más importante de este lugar y descárgalo como archivo PDF guardado directo en tu dispositivo.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={en ? 'Select terrain for report' : 'Seleccionar terreno para el informe'}
            value={site.id}
            onChange={(e) => onSelectSite(e.target.value)}
            className="rounded border border-slate-700 bg-[#0D121C] px-3 py-2 text-xs font-medium text-white"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label={
              en ? 'Select celestial target for report' : 'Seleccionar destino espacial para el informe'
            }
            value={targetBody.id}
            onChange={(e) => onSelectTargetBody(e.target.value as TargetBodyId)}
            className="rounded border border-slate-700 bg-[#0D121C] px-3 py-2 text-xs font-medium text-white"
          >
            {TARGET_BODY_OPTIONS.map((bId) => (
              <option key={bId} value={bId}>
                {en ? 'Target:' : 'Destino:'} {translateBodyName(bId, language)}
              </option>
            ))}
          </select>

          {onShareResults && (
            <button
              type="button"
              data-testid="open-share-results-btn"
              onClick={onShareResults}
              className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-3.5 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{en ? 'Share' : 'Compartir'}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="export-mission-pdf-btn"
            onClick={handleDownloadPdf}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>
              {exporting
                ? en
                  ? 'Generating PDF...'
                  : 'Generando PDF...'
                : en
                  ? 'Download PDF'
                  : 'Descargar PDF'}
            </span>
          </button>
        </div>
      </div>

      {/* Privacy & Local Processing Note */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B101A] px-4 py-3 text-xs text-slate-300">
        <span className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-sky-400" />
          {en
            ? 'Your dossier is generated privately on your device without sending personal data.'
            : 'Tu resumen se crea en tu propio dispositivo sin enviar datos personales a internet.'}
        </span>
        {exportedMessage && (
          <span
            data-testid="pdf-export-success"
            className="flex items-center gap-1.5 font-medium text-emerald-400"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {exportedMessage}
          </span>
        )}
      </div>

      {/* Dossier Preview Document */}
      <article className="rounded-lg border border-slate-800 bg-[#0B101A] p-6 sm:p-8 space-y-8">
        <header className="border-b border-slate-800 pb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CodedStrongLogo size={46} />
            <div>
              <p className="font-mono text-xs text-sky-400">
                {scientific
                  ? en
                    ? 'CODEDSTRONG TECHNICAL DOSSIER'
                    : 'DOSSIER TÉCNICO CODEDSTRONG'
                  : en
                    ? 'CODEDSTRONG FIELD SUMMARY'
                    : 'GUÍA RESUMIDA CODEDSTRONG'}
                {explorerName ? ` · ${explorerName.toUpperCase()}` : ''}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {site.name} — {en ? 'Compared with' : 'Comparado con'} {targetLabel}
              </h2>
              <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                {site.location}, {site.country}
                {scientific ? ` · ${site.coordinates.display} · Alt. ${site.altitudeM} m` : ''}
              </p>
            </div>
          </div>
          {scientific && (
            <div className="text-right font-mono text-xs text-slate-400">
              <p>{en ? 'Mission evaluation score' : 'Evaluación de misión (índice heurístico)'}</p>
              <p className="text-base font-bold text-sky-300 tabular-nums">
                {evaluation.overallScore}/100 ({evaluation.verdictLabel})
              </p>
            </div>
          )}
        </header>

        {/* Photographs included in the report */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <figure className="rounded border border-slate-800 overflow-hidden bg-[#07090E]">
            <ResponsiveImage
              src={site.images[0]?.url || '/assets/hero/earth_bluemarble.jpg'}
              alt={site.images[0]?.title || site.name}
              className="h-52 w-full object-cover"
            />
            <figcaption className="p-3 text-xs text-slate-400">
              <strong className="text-slate-200">{site.images[0]?.title}</strong>
              {scientific ? ` · ${site.images[0]?.credit}` : ''}
            </figcaption>
          </figure>
          <figure className="rounded border border-slate-800 overflow-hidden bg-[#07090E]">
            <ResponsiveImage
              src={targetFeature.imageUrl}
              alt={targetFeature.name}
              className={`h-52 w-full ${
                targetFeature.isWidePanorama ? 'object-contain bg-[#05070C] p-1' : 'object-cover'
              }`}
            />
            <figcaption className="p-3 text-xs text-slate-400">
              <strong className="text-slate-200">{targetFeature.name}</strong>
              {scientific ? ` · ${targetFeature.missionSource}` : ''}
            </figcaption>
          </figure>
        </div>

        {/* Simple Summary OR Full Geological Characteristics */}
        {scientific ? (
          <>
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-white">
                {en
                  ? 'Geological & environmental characteristics'
                  : 'Características geológicas y ambientales'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">{site.geologySummary}</p>
              <p className="text-xs text-slate-400">
                <strong className="text-slate-200">
                  {en ? 'Soil composition:' : 'Composición del suelo:'}
                </strong>{' '}
                {site.soilSummary}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-white">
                {en ? 'Variable comparison' : 'Comparación de variables'} ({site.name} vs.{' '}
                {targetLabel})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {comparisonRows.map((row) => (
                  <div
                    key={row.variable}
                    className="rounded border border-slate-800 bg-[#07090E] p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{row.variable}</span>
                      <span className="font-mono text-[11px] text-sky-300">
                        {en ? 'Match:' : 'Similitud'} {row.similarityLevel}
                      </span>
                    </div>
                    <p className="text-slate-300">
                      <strong className="text-slate-400">
                        {en ? 'Earth:' : 'Tierra:'}
                      </strong>{' '}
                      {row.earthValue}
                    </p>
                    <p className="text-slate-300">
                      <strong className="text-amber-300/90">{targetLabel}:</strong>{' '}
                      {row.targetValue}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          plainGuide && (
            <div className="rounded-lg border border-sky-500/30 bg-[#070B13] p-5 space-y-3 text-sm">
              <h3 className="font-display text-base font-semibold text-sky-300">
                {en ? `Key takeaways from ${site.name}` : `Lo que aprendimos de ${site.name}`}
              </h3>
              <p className="text-slate-200 leading-relaxed">
                {en ? plainGuide.plainPitchEn : plainGuide.plainPitch}
              </p>
              <p className="text-xs text-emerald-300 leading-relaxed">
                <strong>
                  {en ? 'Why agencies train here:' : '¿Por qué se estudia para viajar al espacio?'}
                </strong>{' '}
                {plainGuide.whySpaceStudiesIt}
              </p>
            </div>
          )
        )}

        {/* Similarities, Differences & Applications */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-slate-800 pt-5">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-sky-300">
              {en ? 'How they match' : 'En qué se parecen'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {(scientific ? similarities : similarities.slice(0, 3)).map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-amber-300">
              {en ? 'How they differ' : 'En qué se diferencian'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-400">
              {(scientific ? site.limitations : site.limitations.slice(0, 3)).map((l) => (
                <li key={l}>• {l}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-white">
              {en ? 'What can be tested' : 'Qué se puede probar'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {(scientific ? evaluation.recommendedTests : evaluation.recommendedTests.slice(0, 3)).map(
                (r) => (
                  <li key={r}>• {r}</li>
                ),
              )}
            </ul>
          </div>
        </div>
      </article>
    </section>
  );
}
