import { Layers, MapPin, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, InfoDensity, PlanetaryFeature } from '../types/space';
import { isScientificMode } from '../utils/plainLanguage';
import { GlobeFallback2D } from './globe/GlobeFallback2D';
import { GlobeOverlayCards } from './globe/GlobeOverlayCards';
import { useGlobeScene, type GlobeMarker, type GlobeMode } from './globe/useGlobeScene';

export type { GlobeMarker, GlobeMode };

interface Globe3DProps {
  mode: GlobeMode;
  infoDensity?: InfoDensity;
  markers: GlobeMarker[];
  selectedMarkerId: string;
  onSelectMarker: (id: string) => void;
  onExploreMarker?: (id: string) => void;
  title?: string;
  subtitle?: string;
  heightClass?: string;
}

export function siteToGlobeMarker(site: AnalogSite): GlobeMarker {
  return {
    id: site.id,
    name: site.name,
    subtitle: `${site.location} · ${site.country}`,
    lat: site.coordinates.lat,
    lng: site.coordinates.lng,
    imageUrl: site.images[0]?.url ?? '/assets/hero/earth_bluemarble.jpg',
    description: site.summary,
    accentColor:
      site.primaryAnalogTarget === 'moon'
        ? '#e2e8f0'
        : site.primaryAnalogTarget === 'both'
          ? '#f59e0b'
          : '#38bdf8',
  };
}

export function featureToGlobeMarker(
  feature: PlanetaryFeature,
  lat: number,
  lng: number,
): GlobeMarker {
  return {
    id: feature.id,
    name: feature.name,
    subtitle: `${feature.type} · ${feature.coordinates}`,
    lat,
    lng,
    imageUrl: feature.imageUrl,
    description: feature.description,
    accentColor: '#f59e0b',
  };
}

export function Globe3D({
  mode,
  infoDensity = 'compact',
  markers,
  selectedMarkerId,
  onSelectMarker,
  onExploreMarker,
  title,
  subtitle,
  heightClass = 'h-[600px] lg:h-[680px]',
}: Globe3DProps) {
  const { t } = useI18n();
  const scientific = isScientificMode(infoDensity);
  const [showClouds, setShowClouds] = useState(mode === 'earth');
  const selectedMarker = markers.find((m) => m.id === selectedMarkerId) || markers[0];

  const { mountRef, webglError, textureReady, hoveredMarker, actionsRef } = useGlobeScene({
    mode,
    markers,
    selectedMarkerId,
    showClouds,
    onSelectMarker,
  });

  const handleToggleClouds = () => {
    const next = !showClouds;
    setShowClouds(next);
    actionsRef.current?.toggleClouds(next);
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#05070C]"
      data-testid={`globe-container-${mode}`}
      data-selected-marker={selectedMarkerId}
      data-texture-ready={textureReady ? 'true' : 'false'}
    >
      {/* Screen-reader text alternative summarizing all orbital markers cleanly */}
      <p className="sr-only">
        {title || mode} — {markers.length} puntos: {markers.map((m) => m.name).join(', ')}.
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#0B0F18] px-4 py-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold text-white">
            {title ||
              (mode === 'earth'
                ? t.globe.worldTitleScientific
                : `${t.globe.orbitalTitlePrefix} ${mode.toUpperCase()}`)}
          </h2>
          <p className="text-xs text-slate-400">{subtitle || t.globe.dragHint}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'earth' && (
            <button
              type="button"
              onClick={handleToggleClouds}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showClouds
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
              }`}
              title={t.globe.clouds}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t.globe.clouds}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => actionsRef.current?.zoomBy(0.84)}
            aria-label={t.globe.zoomIn}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => actionsRef.current?.zoomBy(1.18)}
            aria-label={t.globe.zoomOut}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => actionsRef.current?.resetView()}
            aria-label={t.globe.resetView}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className={`relative w-full ${heightClass}`}>
        {!webglError ? (
          <div
            ref={mountRef}
            data-testid={`globe-canvas-${mode}`}
            aria-label={`Globo 3D interactivo de ${mode}`}
            className="h-full w-full"
          />
        ) : (
          <GlobeFallback2D
            mode={mode}
            markers={markers}
            selectedMarkerId={selectedMarkerId}
            onSelectMarker={onSelectMarker}
          />
        )}

        {!textureReady && !webglError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#05070C]/80">
            <span className="font-mono text-xs text-sky-300">{t.globe.loadingTextures}</span>
          </div>
        )}

        <GlobeOverlayCards
          hoveredMarker={hoveredMarker}
          selectedMarker={selectedMarker}
          selectedMarkerId={selectedMarkerId}
          scientific={scientific}
          onExploreMarker={onExploreMarker}
        />
      </div>

      <div className="border-t border-slate-800 bg-[#090D16] px-4 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {markers.map((m) => {
            const active = m.id === selectedMarkerId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMarker(m.id)}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                    : 'border-slate-800 bg-[#0E1422] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <MapPin className="h-3 w-3" />
                <span>{m.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
