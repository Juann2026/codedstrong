import { CloudRain, Orbit, RefreshCw, Satellite } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { ResponsiveImage } from './ResponsiveImage';

interface ApiFeedWrapper<T> {
  source: 'live' | 'fallback';
  fetchedAt: string;
  data: T;
}

interface IssData {
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmh: number;
  visibility: string;
}

interface MarsWeatherData {
  station: string;
  sol: number;
  minTempC: number;
  maxTempC: number;
  avgTempC: number;
  pressurePa: number;
  windSpeedMs: number;
  season: string;
}

interface MarsPhotoItem {
  id: string;
  rover: string;
  camera: string;
  sol: number;
  earthDate: string;
  title: string;
  imgSrc: string;
  credit: string;
}

export function NasaLiveTelemetryPanel() {
  const { t } = useI18n();
  const [iss, setIss] = useState<ApiFeedWrapper<IssData> | null>(null);
  const [weather, setWeather] = useState<ApiFeedWrapper<MarsWeatherData> | null>(null);
  const [photos, setPhotos] = useState<ApiFeedWrapper<MarsPhotoItem[]> | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [issRes, weatherRes, photosRes] = await Promise.allSettled([
        fetch('/api/nasa/iss').then((r) => r.json() as Promise<ApiFeedWrapper<IssData>>),
        fetch('/api/nasa/mars-weather').then(
          (r) => r.json() as Promise<ApiFeedWrapper<MarsWeatherData>>,
        ),
        fetch('/api/nasa/mars-photos').then(
          (r) => r.json() as Promise<ApiFeedWrapper<MarsPhotoItem[]>>,
        ),
      ]);
      if (issRes.status === 'fulfilled' && issRes.value?.data) setIss(issRes.value);
      if (weatherRes.status === 'fulfilled' && weatherRes.value?.data) setWeather(weatherRes.value);
      if (photosRes.status === 'fulfilled' && photosRes.value?.data) setPhotos(photosRes.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const renderBadge = (src?: 'live' | 'fallback') => {
    const isLive = src === 'live';
    return (
      <span
        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
          isLive
            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
            : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
        }`}
      >
        {isLive ? t.common.liveBadge : t.common.fallbackBadge}
      </span>
    );
  };

  return (
    <div
      className="rounded-lg border border-slate-800 bg-[#0D1119] p-5 space-y-5"
      data-testid="nasa-live-telemetry"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <Satellite className="h-4 w-4 text-sky-400" />
            <span>{t.nasa.panelTitle}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{t.nasa.panelSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void fetchAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-[#06070B] px-3 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-500/60 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.nasa.refreshBtn}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ISS Telemetry */}
        <div className="rounded-lg border border-slate-800 bg-[#06070B] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
              <Orbit className="h-4 w-4" />
              {t.nasa.issTitle}
            </span>
            {renderBadge(iss?.source)}
          </div>
          {iss && (
            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
              <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                <p className="text-[10px] text-slate-400">{t.nasa.latitude}</p>
                <p className="text-white font-semibold mt-0.5">{iss.data.latitude}°</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                <p className="text-[10px] text-slate-400">{t.nasa.longitude}</p>
                <p className="text-white font-semibold mt-0.5">{iss.data.longitude}°</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                <p className="text-[10px] text-slate-400">{t.nasa.altitude}</p>
                <p className="text-sky-300 font-semibold mt-0.5">{iss.data.altitudeKm} km</p>
              </div>
              <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                <p className="text-[10px] text-slate-400">{t.nasa.velocity}</p>
                <p className="text-amber-300 font-semibold mt-0.5">{iss.data.velocityKmh} km/h</p>
              </div>
            </div>
          )}
        </div>

        {/* Mars Weather Telemetry */}
        <div className="rounded-lg border border-slate-800 bg-[#06070B] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <CloudRain className="h-4 w-4" />
              {t.nasa.marsWeatherTitle}
            </span>
            {renderBadge(weather?.source)}
          </div>
          {weather && (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400">
                {weather.data.station} · {t.nasa.solLabel} {weather.data.sol}
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                  <p className="text-[10px] text-slate-400">Min / Max</p>
                  <p className="text-white font-semibold mt-0.5">
                    {weather.data.minTempC} / {weather.data.maxTempC} °C
                  </p>
                </div>
                <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                  <p className="text-[10px] text-slate-400">Presión</p>
                  <p className="text-sky-300 font-semibold mt-0.5">{weather.data.pressurePa} Pa</p>
                </div>
                <div className="rounded border border-slate-800/80 bg-[#0D1119] p-2.5">
                  <p className="text-[10px] text-slate-400">Viento</p>
                  <p className="text-amber-300 font-semibold mt-0.5">{weather.data.windSpeedMs} m/s</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mars Rover Photo Strip */}
      {photos && photos.data.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-white">{t.nasa.marsPhotosTitle}</h4>
            {renderBadge(photos.source)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {photos.data.slice(0, 6).map((photo) => (
              <div
                key={photo.id}
                className="rounded-lg border border-slate-800 bg-[#06070B] overflow-hidden"
              >
                <ResponsiveImage
                  src={photo.imgSrc}
                  alt={photo.title}
                  preferSmall
                  className="h-32 w-full object-cover"
                />
                <div className="p-2.5 space-y-0.5">
                  <p className="text-xs font-medium text-white truncate">{photo.title}</p>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {photo.rover} · {photo.camera} · {photo.earthDate}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
