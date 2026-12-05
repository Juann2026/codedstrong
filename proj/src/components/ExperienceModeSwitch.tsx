import { Compass, Microscope } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { InfoDensity } from '../types/space';
import { isScientificMode } from '../utils/plainLanguage';

interface ExperienceModeSwitchProps {
  infoDensity?: InfoDensity;
  onChange: (density: InfoDensity) => void;
  size?: 'sm' | 'md';
  showHint?: boolean;
}

export function ExperienceModeSwitch({
  infoDensity,
  onChange,
  size = 'sm',
  showHint = false,
}: ExperienceModeSwitchProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);
  const padClass = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]';

  return (
    <div className="inline-flex flex-col gap-1">
      <div
        role="group"
        aria-label={en ? 'Reading & information mode' : 'Modo de lectura e información'}
        data-testid="experience-mode-switch"
        className="inline-flex items-center rounded-md border border-slate-700/90 bg-[#06070B] p-0.5"
      >
        <button
          type="button"
          data-testid="mode-switch-simple"
          aria-pressed={!scientific}
          onClick={() => onChange('compact')}
          className={`inline-flex items-center gap-1.5 rounded font-medium whitespace-nowrap transition-colors ${padClass} ${
            !scientific
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Compass className="h-3.5 w-3.5 shrink-0" />
          <span>{en ? 'Simple (General Public)' : 'Simple (Todo Público)'}</span>
        </button>

        <button
          type="button"
          data-testid="mode-switch-scientific"
          aria-pressed={scientific}
          onClick={() => onChange('detailed')}
          className={`inline-flex items-center gap-1.5 rounded font-medium whitespace-nowrap transition-colors ${padClass} ${
            scientific
              ? 'bg-[#38BDF8]/20 text-sky-200 border border-[#38BDF8]/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Microscope className="h-3.5 w-3.5 shrink-0" />
          <span>{en ? 'Scientific (NASA)' : 'Científico (NASA)'}</span>
        </button>
      </div>
      {showHint && (
        <span className="text-[11px] text-slate-400">
          {scientific ? t.common.scientificHint : t.common.simpleHint}
        </span>
      )}
    </div>
  );
}
