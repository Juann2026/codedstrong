import { Languages } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface LanguageSwitchProps {
  compact?: boolean;
}

export function LanguageSwitch({ compact = false }: LanguageSwitchProps) {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.common.languageLabel}
      data-testid="language-switch"
      className="inline-flex items-center rounded-md border border-slate-700/80 bg-[#0D1119] p-0.5 text-xs"
    >
      {!compact && <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-[#38BDF8] shrink-0" />}
      <button
        type="button"
        data-testid="lang-btn-es"
        aria-pressed={language === 'es'}
        onClick={() => setLanguage('es')}
        className={`rounded px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
          language === 'es'
            ? 'bg-[#38BDF8] text-slate-950'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        ES
      </button>
      <button
        type="button"
        data-testid="lang-btn-en"
        aria-pressed={language === 'en'}
        onClick={() => setLanguage('en')}
        className={`rounded px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
          language === 'en'
            ? 'bg-[#E11D2E] text-white'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        EN
      </button>
    </div>
  );
}
