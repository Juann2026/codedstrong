import { Database, ExternalLink, Image as ImageIcon, Scale } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite } from '../types/space';

interface CreditsLicensesSectionProps {
  sites: AnalogSite[];
}

export function CreditsLicensesSection({ sites }: CreditsLicensesSectionProps) {
  const { language, t } = useI18n();
  const en = language === 'en';

  const coreSources = [
    {
      title: 'NASA Mars Reconnaissance Orbiter / Perseverance / Curiosity',
      license: 'Public Domain (NASA Media Usage Guidelines)',
      scope: en
        ? 'Jezero Crater panorama (PIA24264), Jezero delta (PIA24923), Gale Mount Sharp (PIA16099), HiRISE dunes (PIA24036), Viking Mosaics.'
        : 'Panorámica Cráter Jezero (PIA24264), Delta Jezero (PIA24923), Monte Sharp (PIA16099), dunas HiRISE (PIA24036), mosaicos Viking.',
      url: 'https://images.nasa.gov/',
    },
    {
      title: 'NASA Johnson Space Center / GSFC / ASU LROC',
      license: 'Public Domain (NASA / ASU LROC Open Data)',
      scope: en
        ? 'Apollo 17 Taurus-Littrow panorama & EVAs, LROC Tycho Crater (PIA12941), Crater Bürg terraces (PIA12892), Lunar texture tiles.'
        : 'Panorámica Apollo 17 Taurus-Littrow, LROC Cráter Tycho (PIA12941), terrazas de Bürg (PIA12892) y mapas lunares.',
      url: 'https://www.lroc.asu.edu/',
    },
    {
      title: 'WhereTheISS.at & NASA InSight / Mars Open APIs',
      license: 'Open Telemetry APIs (with verified local offline fallback)',
      scope: en
        ? 'Real-time ISS orbital telemetry, Sol atmospheric reference & curated Mars rover camera manifests.'
        : 'Telemetría orbital de la ISS en tiempo real, referencia atmosférica marciana y fotografías de rovers.',
      url: 'https://api.nasa.gov/',
    },
    {
      title: 'NASA Earth Observatory, USGS, NSF & Wikimedia Commons',
      license: 'CC BY / CC BY-SA / Public Domain',
      scope: en
        ? 'Terrestrial analog photography and elevation profiles for Atacama, McMurdo, Wadi Rum, Death Valley, Timanfaya, Arizona and Rocas Coloradas.'
        : 'Fotografía de campo y perfiles topográficos de Atacama, McMurdo, Wadi Rum, Valle de la Muerte, Timanfaya, Arizona y Rocas Coloradas.',
      url: 'https://earthobservatory.nasa.gov/',
    },
  ];

  return (
    <section
      id="credits-licenses-section"
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/95 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-400">
              <Scale className="h-3.5 w-3.5" />
              OPEN SCIENCE ATTRIBUTION
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-white">{t.education.creditsTitle}</h2>
            <p className="mt-1 max-w-3xl text-xs text-slate-300">{t.education.creditsSubtitle}</p>
          </div>
        </div>

        {/* Core dataset / agency credits */}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {coreSources.map((src) => (
            <div
              key={src.title}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#070A11] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{src.title}</h3>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-sky-400 hover:text-sky-300"
                    aria-label={src.title}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-emerald-300">{src.license}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{src.scope}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Per-site photograph & dataset provenance */}
        <div className="mt-6">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <Database className="h-4 w-4 text-sky-400" />
            {en
              ? 'Site-by-Site Imagery & Environmental Data Credits'
              : 'Atribución por Terreno Análogo y Conjunto de Datos'}
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <div
                key={site.id}
                className="rounded-xl border border-slate-800 bg-[#070A11] p-3.5 text-xs"
              >
                <p className="font-bold text-white">{site.name}</p>
                <p className="text-[11px] text-slate-400">
                  {site.location}, {site.country}
                </p>
                <div className="mt-2 space-y-1 text-[11px] text-slate-300">
                  {site.images.slice(0, 2).map((img) => (
                    <p key={img.url} className="flex items-start gap-1.5">
                      <ImageIcon className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                      <span>
                        <strong className="text-slate-100">{img.title}:</strong> {img.credit}
                      </span>
                    </p>
                  ))}
                  <p className="text-[10px] text-slate-500">
                    {en ? 'Elevation:' : 'Relieve:'} {site.elevationProfile.sourceNote}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
