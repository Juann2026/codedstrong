import { ArrowRight, Compass, Globe2, Orbit, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { InfoDensity, NavSection } from '../types/space';
import { isScientificMode } from '../utils/plainLanguage';
import { CodedStrongLogo } from './CodedStrongLogo';
import { ResponsiveImage } from './ResponsiveImage';

interface HeroLandingProps {
  infoDensity?: InfoDensity;
  onNavigate: (section: NavSection) => void;
  onSelectSiteAndExplore: (siteId: string) => void;
}

const SHOWREEL_SLIDES = [
  {
    id: 'earth',
    src: '/assets/hero/earth_bluemarble.jpg',
    titleEs: 'Planeta Tierra · Laboratorio Azul',
    titleEn: 'Planet Earth · Blue Marble Lab',
    credit: 'NASA Goddard Space Flight Center · Suomi NPP VIIRS (Blue Marble 2012)',
    subEs: '7 terrenos extremos georeferenciados',
    subEn: '7 georeferenced extreme Earth analogs',
  },
  {
    id: 'horizon',
    src: '/assets/hero/earth_horizon_iss.jpg',
    titleEs: 'Horizonte ISS · Órbita Terrestre',
    titleEn: 'ISS Horizon · Low Earth Orbit',
    credit: 'NASA Johnson Space Center · ISS Expedition 71 (iss071e581260)',
    subEs: 'Referencia de radiación y atmósfera protectora',
    subEn: 'Atmospheric & radiation protection baseline',
  },
  {
    id: 'mars',
    src: '/assets/mars/jezero_pano.jpg',
    titleEs: 'Marte · Cráter Jezero (0.38 g)',
    titleEn: 'Mars · Jezero Crater (0.38 g)',
    credit: 'NASA/JPL-Caltech/ASU · Perseverance Mastcam-Z PIA24264',
    subEs: 'Delta de río antiguo comparado con Atacama y Patagonia',
    subEn: 'Ancient lakebed compared with Atacama & Patagonia',
  },
  {
    id: 'moon',
    src: '/assets/moon/apollo17_pano.jpg',
    titleEs: 'La Luna · Valle Taurus-Littrow (0.165 g)',
    titleEn: 'The Moon · Taurus-Littrow Valley (0.165 g)',
    credit: 'NASA Johnson Space Center · Apollo 17 (AS17-134-20384)',
    subEs: 'Regolito basáltico análogo a Arizona y Timanfaya',
    subEn: 'Basaltic regolith matched with Arizona & Timanfaya',
  },
];

export function HeroLanding({
  infoDensity = 'compact',
  onNavigate,
  onSelectSiteAndExplore,
}: HeroLandingProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const [slideIdx, setSlideIdx] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(true);
  const scientific = isScientificMode(infoDensity);

  useEffect(() => {
    if (!reelPlaying) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SHOWREEL_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [reelPlaying]);

  const activePhoto = SHOWREEL_SLIDES[slideIdx];

  return (
    <section className="relative min-h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#06070B] flex flex-col justify-between">
      {/* Authentic Earth / Mars / Moon photography backdrop */}
      <div className="absolute inset-0">
        <ResponsiveImage
          src={activePhoto.src}
          alt={en ? activePhoto.titleEn : activePhoto.titleEs}
          priority
          className="h-full w-full object-cover object-center transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#06070B] via-[#06070B]/84 to-[#06070B]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#06070B]/95 via-transparent to-[#06070B]/55"
        />
      </div>

      {/* Main editorial and mission-control composition */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14 flex-1 flex flex-col justify-between gap-8">
        {/* Top bar + interactive showreel switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4 text-xs text-slate-400">
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span>{scientific ? t.hero.badgeScientific : t.hero.badgeSimple}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-slate-800 bg-[#0D1119]/92 p-1">
            <button
              type="button"
              onClick={() => setReelPlaying((p) => !p)}
              aria-label={reelPlaying ? 'Pause showreel' : 'Play showreel'}
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {reelPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            {SHOWREEL_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSlideIdx(idx);
                  setReelPlaying(false);
                }}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  slideIdx === idx
                    ? 'bg-sky-500/25 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {idx === 0
                  ? t.hero.planetEarth
                  : idx === 1
                    ? t.hero.horizonIss
                    : idx === 2
                      ? t.common.mars
                      : t.common.moon}
              </button>
            ))}
          </div>
        </div>

        {/* Center hero focal block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end my-auto">
          <div className="lg:col-span-7 space-y-5">
            {/* CODEDSTRONG logo strictly to the left of main title */}
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="shrink-0 pt-0.5">
                <CodedStrongLogo size={68} />
              </div>
              <div>
                <h1 className="font-display text-3xl sm:text-5xl lg:text-[50px] font-bold tracking-tight text-white leading-[1.08] text-balance">
                  CODEDSTRONG — EARTH TO MARS &amp; MOON SIMULATOR
                </h1>
              </div>
            </div>

            <p className="max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
              {scientific ? t.hero.descScientific : t.hero.descSimple}
            </p>

            {/* Clear Problem-Statement Callout */}
            <div className="max-w-2xl rounded-lg border border-slate-800/90 bg-[#0D1119]/85 px-4 py-3 text-xs text-slate-300">
              <p className="font-semibold text-[#38BDF8]">{t.hero.problemBannerTitle}</p>
              <p className="mt-1 leading-relaxed text-slate-300">{t.hero.problemBannerDesc}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('globo')}
                className="inline-flex items-center gap-2.5 rounded-md bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
              >
                <Globe2 className="h-4 w-4" />
                <span>{t.hero.startExploring}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onSelectSiteAndExplore('atacama')}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0D121C]/90 px-4 py-3 text-sm font-medium text-slate-200 hover:border-sky-500/60 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
              >
                <Compass className="h-4 w-4 text-sky-400" />
                <span>{t.hero.exploreAtacama}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('comparacion')}
                className="inline-flex items-center gap-2 rounded-md border border-[#E11D2E]/50 bg-[#E11D2E]/10 px-4 py-3 text-sm font-medium text-rose-200 hover:bg-[#E11D2E]/20 transition-colors whitespace-nowrap"
              >
                <span>{t.nav.comparacion}</span>
              </button>
            </div>
          </div>

          {/* Visual portals to Earth, Mars, and Moon */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('globo')}
              className="group flex items-center gap-4 rounded-lg border border-slate-800 bg-[#0D1119]/92 p-3 text-left hover:border-[#38BDF8]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <ResponsiveImage
                src="/assets/sites/atacama_orbit.jpg"
                alt="Analog sites on Earth"
                className="h-16 w-24 shrink-0 rounded object-cover border border-slate-800"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                    {t.hero.earthGlobeTitle}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-[#38BDF8] transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {scientific
                    ? en
                      ? '7 analog terrains on NASA Blue Marble orbital textures.'
                      : '7 sitios análogos con texturas satelitales NASA Blue Marble.'
                    : en
                      ? '7 extreme Earth terrains to orbit and explore in 3D.'
                      : '7 lugares extremos de nuestro planeta para girar y explorar en 3D.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('marte')}
              className="group flex items-center gap-4 rounded-lg border border-slate-800 bg-[#0D1119]/92 p-3 text-left hover:border-[#E11D2E]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
            >
              <ResponsiveImage
                src="/assets/mars/jezero_delta.jpg"
                alt="Mars surface captured by Perseverance"
                className="h-16 w-24 shrink-0 rounded object-cover border border-slate-800"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white group-hover:text-rose-300 transition-colors">
                    {t.hero.marsTitle}
                  </span>
                  <Orbit className="h-3.5 w-3.5 text-[#E11D2E]" />
                </div>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {scientific
                    ? en
                      ? 'Mars and the Moon with rover data, mission images & timelines.'
                      : 'Marte y la Luna con datos de rovers, imágenes de misiones y líneas de tiempo.'
                    : en
                      ? 'Dry river deltas, volcanic plains and lunar regolith.'
                      : 'Deltas de ríos secos, volcanes y regolito lunar reales.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('luna')}
              className="group flex items-center gap-4 rounded-lg border border-slate-800 bg-[#0D1119]/92 p-3 text-left hover:border-slate-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <ResponsiveImage
                src="/assets/moon/lro_tycho.jpg"
                alt="Tycho crater on the Moon imaged by LRO"
                className="h-16 w-24 shrink-0 rounded object-cover border border-slate-800"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white group-hover:text-slate-200 transition-colors">
                    {t.hero.moonTitle}
                  </span>
                  <Orbit className="h-3.5 w-3.5 text-slate-300" />
                </div>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {scientific
                    ? en
                      ? 'Taurus-Littrow, Tycho Crater and regolith mapped by LRO & Apollo 17.'
                      : 'Taurus-Littrow, Cráter Tycho y regolito lunar documentados por LRO.'
                    : en
                      ? 'Gray highlands, craters and historic Apollo 17 sites.'
                      : 'Valles grises, cráteres gigantes y recuerdos reales del Apollo 17.'}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Photographic provenance bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-3 text-xs text-slate-400">
          <span>
            {t.hero.realPhotoCredit} {activePhoto.credit} ·{' '}
            <strong className="text-slate-200">
              {en ? activePhoto.subEn : activePhoto.subEs}
            </strong>
          </span>
          {scientific && (
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span>0.38 g {t.common.mars.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span>0.165 g {t.common.moon.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span>1.00 g {t.common.earth.toUpperCase()}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
