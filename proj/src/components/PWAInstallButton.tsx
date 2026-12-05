import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n/I18nContext';

export function PWAInstallButton({ className = '' }: { className?: string }) {
  const { canInstall, triggerInstall } = usePWAInstall();
  const { t } = useI18n();

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void triggerInstall()}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 ${className}`}
    >
      <Download className="h-3.5 w-3.5" />
      {t.common.installApp}
    </button>
  );
}
