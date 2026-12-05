import { Clock, Layers, Rocket } from 'lucide-react';
import { useState } from 'react';
import { SITE_AND_BODY_TIMELINES, type TimelineEvent } from '../data/timelines';
import { useI18n } from '../i18n/I18nContext';

interface EvolutionTimelineProps {
  entityId: string;
  entityName: string;
}

export function EvolutionTimeline({ entityId, entityName }: EvolutionTimelineProps) {
  const { language } = useI18n();
  const [filter, setFilter] = useState<'all' | 'geology' | 'mission'>('all');
  const events: TimelineEvent[] = SITE_AND_BODY_TIMELINES[entityId] || [];

  const filtered = events.filter((ev) => (filter === 'all' ? true : ev.kind === filter));

  if (events.length === 0) return null;

  return (
    <div
      className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-4"
      data-testid="evolution-timeline"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-sky-400" />
            <span>
              {language === 'en'
                ? `Geological & Mission Timeline · ${entityName}`
                : `Línea de Tiempo Geológica y Espacial · ${entityName}`}
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {language === 'en'
              ? 'From ancient geological formation to real NASA / ESA field and orbital expeditions.'
              : 'Desde la formación geológica original hasta las misiones reales NASA / ESA.'}
          </p>
        </div>

        <div className="flex rounded border border-slate-700 bg-[#07090E] p-0.5 text-xs">
          {(
            [
              { id: 'all', labelEs: 'Todo', labelEn: 'All' },
              { id: 'geology', labelEs: 'Geología', labelEn: 'Geology' },
              { id: 'mission', labelEs: 'Misiones', labelEn: 'Missions' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                filter === tab.id ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'en' ? tab.labelEn : tab.labelEs}
            </button>
          ))}
        </div>
      </div>

      <ol className="relative border-l border-slate-700/80 ml-2.5 space-y-4 pl-5">
        {filtered.map((ev) => {
          const isMission = ev.kind === 'mission';
          return (
            <li key={ev.id} className="relative">
              <span
                className={`absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full border ${
                  isMission
                    ? 'border-[#E11D2E] bg-[#1D0B10] text-rose-300'
                    : 'border-sky-400 bg-[#081523] text-sky-300'
                }`}
              >
                {isMission ? <Rocket className="h-2.5 w-2.5" /> : <Layers className="h-2.5 w-2.5" />}
              </span>
              <div className="rounded-md border border-slate-800/80 bg-[#070A11] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-amber-300">
                    {language === 'en' ? ev.eraLabelEn : ev.eraLabel}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                      isMission
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                        : 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                    }`}
                  >
                    {isMission
                      ? language === 'en'
                        ? 'Mission'
                        : 'Misión'
                      : language === 'en'
                        ? 'Geology'
                        : 'Geología'}
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-semibold text-white">
                  {language === 'en' ? ev.titleEn : ev.titleEs}
                </h4>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {language === 'en' ? ev.descriptionEn : ev.descriptionEs}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
