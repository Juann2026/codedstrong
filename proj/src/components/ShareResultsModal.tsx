import { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, MissionEvaluationResult, NavSection, PlanetaryBody } from '../types/space';
import { buildShareableMissionUrl, renderSharePreviewCardPng } from '../utils/shareResults';

interface ShareResultsModalProps {
  open: boolean;
  onClose: () => void;
  site: AnalogSite;
  targetBody: PlanetaryBody;
  evaluation?: MissionEvaluationResult;
  explorerName?: string;
  section?: NavSection;
}

export function ShareResultsModal({
  open,
  onClose,
  site,
  targetBody,
  evaluation,
  explorerName,
  section = 'simulador',
}: ShareResultsModalProps) {
  const { language, t } = useI18n();
  const [previewPng, setPreviewPng] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = buildShareableMissionUrl({
    mode: 'information',
    section,
    siteId: site.id,
    bodyId: targetBody.id,
  });

  useEffect(() => {
    if (!open) return;
    let active = true;
    renderSharePreviewCardPng({
      site,
      targetBody,
      evaluation,
      explorerName,
      lang: language,
    }).then((url) => {
      if (active) setPreviewPng(url);
    });
    return () => {
      active = false;
    };
  }, [open, site, targetBody, evaluation, explorerName, language]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted iframe: user can copy manually from input
    }
  };

  const handleDownload = () => {
    if (!previewPng) return;
    const a = document.createElement('a');
    a.href = previewPng;
    a.download = `CODEDSTRONG_Share_${site.id}_${targetBody.id}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.education.shareTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0D1119] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Share2 className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">{t.education.shareTitle}</h2>
              <p className="text-xs text-slate-400">{t.education.shareSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Preview card image */}
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#06070B]">
            {previewPng ? (
              <img
                src={previewPng}
                alt={`${site.name} - ${targetBody.name}`}
                className="aspect-[1200/630] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[1200/630] items-center justify-center text-xs text-slate-500">
                {t.common.loadingModule}
              </div>
            )}
          </div>

          {/* Share URL input & copy */}
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              aria-label={t.education.copyLink}
              className="min-w-[200px] flex-1 rounded-xl border border-slate-700 bg-[#070A11] px-3 py-2 font-mono text-xs text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t.education.linkCopied : t.education.copyLink}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!previewPng}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {t.education.downloadCard}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
