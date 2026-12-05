import { Eye } from 'lucide-react';
import { useState } from 'react';
import { PLANETARY_BODIES } from '../../data/planetaryBodies';
import { useI18n } from '../../i18n/I18nContext';
import { translateBodyName } from '../../i18n/translations';
import type { AnalogSite, SiteImageAsset, TargetBodyId } from '../../types/space';
import { getSiteSimilaritiesForTarget } from '../../utils/plainLanguage';
import { ResponsiveImage } from '../ResponsiveImage';

const TARGET_BODIES_ORDER: TargetBodyId[] = ['mars', 'moon'];

const SITE_DEFAULT_PLANETARY_MATCH: Record<string, Partial<Record<TargetBodyId, string>>> = {
  atacama: { mars: 'gale-sharp', moon: 'camelot-crater' },
  mcmurdo: { mars: 'gale-sharp', moon: 'taurus-orbit' },
  wadirum: { mars: 'valles-marineris', moon: 'taurus-littrow-pano' },
  deathvalley: { mars: 'jezero-delta', moon: 'burg-terraces' },
  timanfaya: { mars: 'tharsis-volcanoes', moon: 'camelot-crater' },
  arizona: { mars: 'tharsis-volcanoes', moon: 'tycho-floor' },
  rocascoloradas: { mars: 'jezero-front', moon: 'taurus-orbit' },
};

interface TerrainComparePanelProps {
  site: AnalogSite;
  activeImage: SiteImageAsset;
  targetBodyId: TargetBodyId;
  onSelectTargetBody: (body: TargetBodyId) => void;
  onGoToComparison: () => void;
}

export function TerrainComparePanel({
  site,
  activeImage,
  targetBodyId,
  onSelectTargetBody,
  onGoToComparison,
}: TerrainComparePanelProps) {
  const { language, t } = useI18n();
  const [customCompareFeatureId, setCustomCompareFeatureId] = useState<string>('');
  const [compareSlider, setCompareSlider] = useState(50);
  const [compareViewType, setCompareViewType] = useState<'slider' | 'toggle'>('slider');
  const [toggleShowTarget, setToggleShowTarget] = useState(false);

  const targetBody = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;
  const defaultFeatureId = SITE_DEFAULT_PLANETARY_MATCH[site.id]?.[targetBodyId];
  const matchedTargetFeature =
    targetBody.features.find((f) => f.id === customCompareFeatureId) ||
    targetBody.features.find((f) => f.id === defaultFeatureId) ||
    targetBody.features[0];

  const similarities = getSiteSimilaritiesForTarget(site, targetBodyId, language);

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            {language === 'en'
              ? `Direct Visual Comparison: ${site.name} vs. ${translateBodyName(targetBodyId, 'en')}`
              : `Comparación Visual Directa: ${site.name} vs. ${targetBody.name}`}
          </h2>
          <p className="text-xs text-slate-400">
            {language === 'en'
              ? `Slide or toggle between the real Earth field photograph and mission imagery of ${translateBodyName(targetBodyId, 'en')}.`
              : `Alterna o desliza entre la fotografía terrestre real y la superficie de ${targetBody.name} capturada por misiones espaciales.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={language === 'en' ? 'Select extraterrestrial feature' : 'Seleccionar rasgo extraterrestre'}
            value={matchedTargetFeature.id}
            onChange={(e) => setCustomCompareFeatureId(e.target.value)}
            className="rounded border border-slate-700 bg-[#07090E] px-2.5 py-1 text-xs text-slate-200 max-w-[210px]"
          >
            {targetBody.features.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap rounded border border-slate-700 bg-[#07090E] p-0.5">
            {TARGET_BODIES_ORDER.map((bId) => (
              <button
                key={bId}
                type="button"
                onClick={() => {
                  onSelectTargetBody(bId);
                  setCustomCompareFeatureId('');
                }}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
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

          <div className="flex rounded border border-slate-700 bg-[#07090E] p-0.5">
            <button
              type="button"
              onClick={() => setCompareViewType('slider')}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                compareViewType === 'slider' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'
              }`}
            >
              {t.explorer.sliderLabel}
            </button>
            <button
              type="button"
              onClick={() => setCompareViewType('toggle')}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                compareViewType === 'toggle' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'
              }`}
            >
              {t.explorer.toggleLabel}
            </button>
          </div>
        </div>
      </div>

      {compareViewType === 'slider' ? (
        <div className="space-y-3">
          <div className="relative h-72 sm:h-[400px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#05070C] select-none">
            <ResponsiveImage
              src={matchedTargetFeature.imageUrl}
              alt={matchedTargetFeature.name}
              className={`absolute inset-0 h-full w-full ${
                matchedTargetFeature.isWidePanorama ? 'object-contain bg-[#05070C]' : 'object-cover'
              }`}
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - compareSlider}% 0 0)` }}
            >
              <ResponsiveImage
                src={activeImage.url}
                alt={activeImage.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div
              className="absolute inset-y-0 w-0.5 bg-sky-400 shadow"
              style={{ left: `${compareSlider}%` }}
            />
            <span className="absolute top-3 left-3 rounded bg-[#07090E]/90 px-2.5 py-1 text-xs font-medium text-sky-300 border border-slate-700">
              {t.common.earth} · {site.name}
            </span>
            <span className="absolute top-3 right-3 rounded bg-[#07090E]/90 px-2.5 py-1 text-xs font-medium text-amber-300 border border-slate-700">
              {translateBodyName(targetBodyId, language)} · {matchedTargetFeature.name}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="compare-range" className="text-xs text-slate-400 whitespace-nowrap">
              {t.explorer.splitControl}
            </label>
            <input
              id="compare-range"
              type="range"
              min={5}
              max={95}
              value={compareSlider}
              onChange={(e) => setCompareSlider(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative h-72 sm:h-[400px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#05070C]">
            <ResponsiveImage
              src={toggleShowTarget ? matchedTargetFeature.imageUrl : activeImage.url}
              alt={toggleShowTarget ? matchedTargetFeature.name : activeImage.title}
              className={`h-full w-full ${
                toggleShowTarget && matchedTargetFeature.isWidePanorama
                  ? 'object-contain p-2'
                  : 'object-cover'
              }`}
            />
            <span className="absolute bottom-3 left-3 rounded bg-[#07090E]/90 px-3 py-1.5 text-xs text-slate-200 border border-slate-700">
              {toggleShowTarget
                ? `${translateBodyName(targetBodyId, language)}: ${matchedTargetFeature.name} (${matchedTargetFeature.missionSource})`
                : `${t.common.earth}: ${site.name} (${activeImage.credit})`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToggleShowTarget((p) => !p)}
            className="inline-flex items-center gap-2 rounded bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>
              {language === 'en'
                ? `Switch to ${toggleShowTarget ? site.name : translateBodyName(targetBodyId, 'en')}`
                : `Alternar a vista de ${toggleShowTarget ? site.name : targetBody.name}`}
            </span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-800 pt-4">
        <div>
          <h3 className="text-xs font-mono text-sky-400">{t.explorer.similarities}</h3>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
            {similarities.slice(0, 3).map((sim) => (
              <li key={sim}>• {sim}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-mono text-amber-400">{t.explorer.differences}</h3>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-400">
            {site.limitations.slice(0, 3).map((diff) => (
              <li key={diff}>• {diff}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-mono text-slate-300">{t.explorer.research}</h3>
          <p className="mt-2 text-xs text-slate-300 leading-relaxed">
            {site.scientificApplications[0]}
          </p>
          <button
            type="button"
            onClick={onGoToComparison}
            className="mt-3 text-xs font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4"
          >
            {t.explorer.fullComparison}
          </button>
        </div>
      </div>
    </div>
  );
}
