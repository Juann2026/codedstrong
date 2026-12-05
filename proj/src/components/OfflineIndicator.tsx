import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export function OfflineIndicator() {
  const { t } = useI18n();
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/45 bg-[#0D1119]/95 px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur"
    >
      <WifiOff className="h-4 w-4 text-amber-400" />
      <span>{t.common.offlineBadge}</span>
    </div>
  );
}
