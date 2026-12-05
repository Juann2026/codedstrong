import { ArrowDown, ArrowUp, Camera, Hand, Octagon, UserCheck, Zap } from 'lucide-react';
import { useRef, useState } from 'react';

interface EarthTouchControlsProps {
  actorMode: 'vehicle' | 'explorer';
  canDismount: boolean;
  canBoardVehicle: boolean;
  canInteractPoi: boolean;
  isSprinting?: boolean;
  isCrouching?: boolean;
  onJoystickChange: (joyX: number, joyY: number) => void;
  onBrakeChange: (pressed: boolean) => void;
  onSprintChange?: (pressed: boolean) => void;
  onJumpChange?: (pressed: boolean) => void;
  onCrouchChange?: (pressed: boolean) => void;
  onCameraDrag: (dx: number, dy: number) => void;
  onToggleVehicle: () => void;
  onInteract: () => void;
  onCycleCamera: () => void;
}

export function EarthTouchControls({
  actorMode,
  canDismount,
  canBoardVehicle,
  canInteractPoi,
  isSprinting = false,
  isCrouching = false,
  onJoystickChange,
  onBrakeChange,
  onSprintChange,
  onJumpChange,
  onCrouchChange,
  onCameraDrag,
  onToggleVehicle,
  onInteract,
  onCycleCamera,
}: EarthTouchControlsProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const camDragRef = useRef<{ id: number | null; x: number; y: number }>({
    id: null,
    x: 0,
    y: 0,
  });

  const maxRadius = 38;

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickChange(dx / maxRadius, -dy / maxRadius);
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex items-end justify-between px-3 sm:px-6"
      data-testid="earth-touch-controls"
    >
      {/* Left Virtual Analog Joystick + Brake (4x4) or Jump/Sprint/Crouch (Explorer) */}
      <div className="pointer-events-auto flex items-end gap-2">
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            joyPointerIdRef.current = e.pointerId;
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current === e.pointerId) resetJoystick();
          }}
          onPointerCancel={resetJoystick}
          aria-label="Joystick de movimiento"
          className="relative h-24 w-24 rounded-full border border-slate-600/80 bg-[#0A0F1A]/85 touch-none select-none flex items-center justify-center"
        >
          <div
            style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
            className="h-10 w-10 rounded-full border border-amber-400/80 bg-amber-500/85 shadow"
          />
        </div>

        {actorMode === 'vehicle' ? (
          <button
            type="button"
            onPointerDown={() => onBrakeChange(true)}
            onPointerUp={() => onBrakeChange(false)}
            onPointerLeave={() => onBrakeChange(false)}
            onPointerCancel={() => onBrakeChange(false)}
            className="h-12 w-12 rounded-full border border-rose-500/60 bg-[#0A0F1A]/90 text-rose-300 flex flex-col items-center justify-center text-[10px] font-mono active:bg-rose-500/30 touch-none"
          >
            <Octagon className="h-4 w-4" />
            <span>FRENO</span>
          </button>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="earth-touch-jump-btn"
                onPointerDown={() => onJumpChange?.(true)}
                onPointerUp={() => onJumpChange?.(false)}
                onPointerLeave={() => onJumpChange?.(false)}
                onPointerCancel={() => onJumpChange?.(false)}
                className="h-11 w-12 rounded-lg border border-sky-400/70 bg-[#0A0F1A]/90 text-sky-300 flex flex-col items-center justify-center text-[9px] font-mono active:bg-sky-500/30 touch-none"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>SALTO</span>
              </button>
              <button
                type="button"
                data-testid="earth-touch-sprint-btn"
                onClick={() => onSprintChange?.(!isSprinting)}
                aria-pressed={isSprinting}
                className={`h-11 w-12 rounded-lg border flex flex-col items-center justify-center text-[9px] font-mono touch-none ${
                  isSprinting
                    ? 'border-amber-400 bg-amber-500/30 text-amber-200'
                    : 'border-slate-600/80 bg-[#0A0F1A]/90 text-slate-300'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>CORRER</span>
              </button>
              <button
                type="button"
                data-testid="earth-touch-crouch-btn"
                onClick={() => onCrouchChange?.(!isCrouching)}
                aria-pressed={isCrouching}
                className={`h-11 w-12 rounded-lg border flex flex-col items-center justify-center text-[9px] font-mono touch-none ${
                  isCrouching
                    ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200'
                    : 'border-slate-600/80 bg-[#0A0F1A]/90 text-slate-300'
                }`}
              >
                <ArrowDown className="h-3.5 w-3.5" />
                <span>AGACHAR</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Camera Drag Pad + Action Buttons */}
      <div className="pointer-events-auto flex items-end gap-2">
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            camDragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (camDragRef.current.id !== e.pointerId) return;
            const dx = e.clientX - camDragRef.current.x;
            const dy = e.clientY - camDragRef.current.y;
            camDragRef.current.x = e.clientX;
            camDragRef.current.y = e.clientY;
            onCameraDrag(dx, dy);
          }}
          onPointerUp={(e) => {
            if (camDragRef.current.id === e.pointerId) camDragRef.current.id = null;
          }}
          onPointerCancel={() => {
            camDragRef.current.id = null;
          }}
          className="h-16 w-20 rounded-lg border border-slate-700/80 bg-[#0A0F1A]/80 flex flex-col items-center justify-center text-[10px] font-mono text-slate-400 touch-none select-none"
        >
          <Camera className="h-3.5 w-3.5 text-sky-400 mb-0.5" />
          <span>Cámara</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {canInteractPoi && (
            <button
              type="button"
              onClick={onInteract}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 shadow"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Investigar (E)</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 justify-end">
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label="Cambiar cámara"
              className="rounded-md border border-slate-700 bg-[#0A0F1A]/90 px-2.5 py-2 text-xs font-mono text-slate-200"
            >
              C
            </button>
            <button
              type="button"
              onClick={onToggleVehicle}
              disabled={actorMode === 'vehicle' ? !canDismount : !canBoardVehicle}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-2 text-xs font-semibold ${
                (actorMode === 'vehicle' ? canDismount : canBoardVehicle)
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-[#0A0F1A]/85 text-slate-500'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>{actorMode === 'vehicle' ? 'Bajar' : 'Subir'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
