import { useState } from 'react';
import { Glasses, Radio, Users } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface CoopOverlayProps {
  roomId: string;
  onChangeRoomId: (room: string) => void;
  connected: boolean;
  peersCount: number;
  onJoin: () => void;
  onLeave: () => void;
  supportsWebXR: boolean;
  onToggleVr: () => Promise<boolean>;
}

export function CoopOverlay({
  roomId,
  onChangeRoomId,
  connected,
  peersCount,
  onJoin,
  onLeave,
  supportsWebXR,
  onToggleVr,
}: CoopOverlayProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [vrActive, setVrActive] = useState(false);
  const [vrHint, setVrHint] = useState<string | null>(null);

  const handleVrClick = async () => {
    setVrHint(null);
    if (!supportsWebXR) {
      setVrHint(t.coop.vrUnsupported);
      return;
    }
    const ok = await onToggleVr();
    if (ok) {
      setVrActive((v) => !v);
    } else {
      setVrHint(t.coop.vrUnsupported);
    }
  };

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => void handleVrClick()}
          title={vrActive ? t.coop.vrExit : t.coop.vrEnter}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur transition-colors ${
            vrActive
              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-700/80 bg-[#0D1119]/90 text-slate-200 hover:border-sky-400/50'
          }`}
        >
          <Glasses className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden sm:inline">{vrActive ? t.coop.vrExit : 'VR / WebXR'}</span>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur transition-colors ${
            connected
              ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
              : 'border-slate-700/80 bg-[#0D1119]/90 text-slate-200 hover:border-slate-500'
          }`}
        >
          <Users className="h-3.5 w-3.5 text-sky-400" />
          <span>{connected ? `${peersCount + 1}` : t.coop.title}</span>
        </button>
      </div>

      {vrHint && (
        <div className="max-w-xs rounded-lg border border-amber-500/40 bg-[#0D1119]/95 px-3 py-1.5 text-[11px] text-amber-200 shadow-lg">
          {vrHint}
        </div>
      )}

      {expanded && (
        <div className="w-64 rounded-xl border border-slate-700 bg-[#0D1119]/95 p-3 shadow-2xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <Radio className="h-3.5 w-3.5 text-sky-400" />
              {t.coop.title}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                connected
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {connected ? t.coop.connected : t.coop.disconnected}
            </span>
          </div>

          <label className="block text-[11px] text-slate-400">
            {t.coop.roomCode}
            <input
              type="text"
              value={roomId}
              onChange={(e) => onChangeRoomId(e.target.value)}
              disabled={connected}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070A11] px-2.5 py-1.5 font-mono text-xs text-white disabled:opacity-60"
            />
          </label>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            {!connected ? (
              <button
                type="button"
                onClick={onJoin}
                className="flex-1 rounded-lg bg-[#38BDF8] px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                {t.coop.joinBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={onLeave}
                className="flex-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
              >
                {t.coop.leaveBtn}
              </button>
            )}
          </div>

          {connected && (
            <p className="mt-2 text-[11px] text-slate-400">
              {peersCount} {t.coop.peersOnline}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
