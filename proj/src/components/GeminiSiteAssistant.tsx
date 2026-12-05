import { AlertTriangle, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, TargetBodyId } from '../types/space';

export type ExplanationLevel = 'basic' | 'intermediate' | 'expert';

interface GeminiSiteAssistantProps {
  site: AnalogSite;
  targetBodyId: TargetBodyId;
}

export function GeminiSiteAssistant({ site, targetBodyId }: GeminiSiteAssistantProps) {
  const { language, t } = useI18n();
  const [level, setLevel] = useState<ExplanationLevel>('basic');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const submitQuestion = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setLoading(true);
    setErrorMsg('');

    const contextSummary = `${site.terrainType}. ${site.keyGeologicalFeature}. Temp: ${site.temperature.display}. Soil: ${site.soilSummary}`;
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          siteId: site.id,
          siteName: site.name,
          bodyId: targetBodyId,
          level,
          language,
          contextSummary,
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        error?: string;
        code?: string;
        remainingRequests?: number;
      };

      if (!res.ok) {
        if (data.code === 'RATE_LIMITED') {
          setErrorMsg(t.ai.rateLimitMsg);
        } else if (data.code === 'MISSING_API_KEY') {
          setErrorMsg(
            language === 'en'
              ? 'Gemini AI assistant is waiting for a server-side GEMINI_API_KEY in Settings > Secrets.'
              : 'El asistente Gemini requiere GEMINI_API_KEY configurada en el servidor (Settings > Secrets).',
          );
        } else {
          setErrorMsg(data.error || t.ai.errorBannerTitle);
        }
        return;
      }

      setAnswer(data.answer || '');
      if (typeof data.remainingRequests === 'number') {
        setRemaining(data.remainingRequests);
      }
    } catch {
      setErrorMsg(t.ai.errorBannerTitle);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="rounded-lg border border-[#E11D2E]/35 bg-[#0D1119] p-5 space-y-4"
      data-testid="gemini-assistant-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E11D2E]" />
            <span>
              {t.ai.title} · {site.name}
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{t.ai.subtitle}</p>
        </div>

        <div className="flex rounded border border-slate-700 bg-[#06070B] p-0.5 text-xs">
          {(
            [
              { id: 'basic', label: t.ai.levelBasic },
              { id: 'intermediate', label: t.ai.levelIntermediate },
              { id: 'expert', label: t.ai.levelExpert },
            ] as const
          ).map((lv) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => setLevel(lv.id)}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                level === lv.id
                  ? 'bg-[#E11D2E]/25 text-rose-200 border border-[#E11D2E]/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            submitQuestion(
              language === 'en'
                ? `Explain ${site.name} as a planetary analog for ${targetBodyId}.`
                : `Explica ${site.name} como análogo planetario para ${targetBodyId}.`,
            )
          }
          className="rounded border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20 transition-colors"
        >
          {t.ai.explainSiteBtn}
        </button>
        {[t.ai.presetQ1, t.ai.presetQ2, t.ai.presetQ3].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              setQuestion(preset);
              void submitQuestion(preset);
            }}
            className="rounded border border-slate-700 bg-[#06070B] px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
          >
            {preset}
          </button>
        ))}
      </div>

      {/* Custom Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t.ai.placeholder}
          aria-label={t.ai.placeholder}
          className="flex-1 rounded border border-slate-700 bg-[#06070B] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50 transition-colors"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{loading ? t.ai.thinking : t.ai.askBtn}</span>
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded border border-amber-500/40 bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-100">{t.ai.errorBannerTitle}</p>
            <p className="mt-0.5 text-amber-200/90">{errorMsg}</p>
          </div>
        </div>
      )}

      {answer && (
        <div className="rounded border border-slate-800 bg-[#06070B] p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>
              {site.name} · {level.toUpperCase()}
            </span>
            {remaining !== null && (
              <span>
                {language === 'en' ? `Quota left: ${remaining}` : `Consultas restantes: ${remaining}`}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}
