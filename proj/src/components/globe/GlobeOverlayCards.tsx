import { ArrowRight, Compass } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { SITE_PLAIN_GUIDE } from '../../utils/plainLanguage';
import { ResponsiveImage } from '../ResponsiveImage';
import type { GlobeMarker } from './useGlobeScene';

interface GlobeOverlayCardsProps {
  hoveredMarker: GlobeMarker | null;
  selectedMarker: GlobeMarker | undefined;
  selectedMarkerId: string;
  scientific: boolean;
  onExploreMarker?: (id: string) => void;
}

export function GlobeOverlayCards({
  hoveredMarker,
  selectedMarker,
  selectedMarkerId,
  scientific,
  onExploreMarker,
}: GlobeOverlayCardsProps) {
  const { t } = useI18n();

  return (
    <>
      {hoveredMarker && hoveredMarker.id !== selectedMarkerId && (
        <div className="pointer-events-none absolute top-4 left-4 z-20 max-w-xs rounded-md border border-slate-700 bg-[#0B101A]/95 p-2.5 shadow-lg">
          <div className="flex items-center gap-2.5">
            <ResponsiveImage
              src={hoveredMarker.imageUrl}
              alt={hoveredMarker.name}
              className="h-11 w-14 shrink-0 rounded object-cover border border-slate-800"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{hoveredMarker.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{hoveredMarker.subtitle}</p>
            </div>
          </div>
        </div>
      )}

      {selectedMarker && (
        <div
          className={`absolute bottom-3 left-3 right-3 sm:right-auto z-20 rounded-lg border border-slate-700/90 bg-[#0A0F1A]/95 shadow-xl ${
            onExploreMarker ? 'sm:w-[350px] p-3.5' : 'sm:w-[310px] p-2.5'
          }`}
        >
          <div className="flex items-start gap-3">
            <ResponsiveImage
              src={selectedMarker.imageUrl}
              alt={selectedMarker.name}
              className={`${onExploreMarker ? 'h-20 w-24' : 'h-14 w-16'} shrink-0 rounded object-cover border border-slate-800`}
            />
            <div className="min-w-0 flex-1">
              {scientific && (
                <p className="font-mono text-[11px] text-sky-400 tabular-nums">
                  {selectedMarker.lat.toFixed(2)}°, {selectedMarker.lng.toFixed(2)}°
                </p>
              )}
              <h3 className="font-display text-sm font-semibold text-white truncate">
                {selectedMarker.name}
              </h3>
              <p className="text-xs text-slate-400 truncate">{selectedMarker.subtitle}</p>
              <p className="mt-1 text-xs text-slate-300 line-clamp-2 leading-relaxed">
                {scientific
                  ? selectedMarker.description
                  : SITE_PLAIN_GUIDE[selectedMarker.id]?.plainPitch || selectedMarker.description}
              </p>
            </div>
          </div>

          {onExploreMarker && (
            <div className="mt-3 flex items-center justify-end border-t border-slate-800/80 pt-2.5">
              <button
                type="button"
                onClick={() => onExploreMarker(selectedMarker.id)}
                className="inline-flex items-center gap-1.5 rounded bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>{t.globe.exploreTerrain}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
