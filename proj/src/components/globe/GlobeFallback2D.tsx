import { MapPin } from 'lucide-react';
import { ResponsiveImage } from '../ResponsiveImage';
import type { GlobeMarker, GlobeMode } from './useGlobeScene';

interface GlobeFallback2DProps {
  mode: GlobeMode;
  markers: GlobeMarker[];
  selectedMarkerId: string;
  onSelectMarker: (id: string) => void;
}

export function GlobeFallback2D({
  mode,
  markers,
  selectedMarkerId,
  onSelectMarker,
}: GlobeFallback2DProps) {
  const mapUrl =
    mode === 'earth'
      ? '/assets/textures/earth_day.jpg'
      : mode === 'mars'
        ? '/assets/textures/mars_surface.jpg'
        : '/assets/textures/moon_surface.jpg';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#05070C]">
      <ResponsiveImage
        src={mapUrl}
        alt={`Mapa equirectangular de ${mode}`}
        className="h-full w-full object-cover opacity-85"
      />
      {markers.map((m, idx) => {
        const left = ((m.lng + 180) / 360) * 100;
        const rawTop = ((90 - m.lat) / 180) * 100;
        const overlapOffsetY =
          m.id === 'arizona' ? 2.8 : m.id === 'deathvalley' ? -2.8 : idx % 2 === 0 ? 0 : 0.6;
        const isSelected = m.id === selectedMarkerId;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectMarker(m.id)}
            style={{
              left: `${left}%`,
              top: `${Math.max(8, Math.min(88, rawTop + overlapOffsetY))}%`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-transform ${
              isSelected
                ? 'z-20 border-amber-400 bg-amber-500 text-slate-950 scale-110'
                : 'z-10 border-sky-400 bg-slate-950/90 text-sky-200 hover:scale-105'
            }`}
          >
            <MapPin className="h-3 w-3" />
            <span>{m.name}</span>
          </button>
        );
      })}
    </div>
  );
}
