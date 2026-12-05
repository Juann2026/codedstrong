import { uiText } from '../../i18n/runtime';
import {
  Camera,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FlaskConical,
  Footprints,
  Gauge,
  MapPin,
  Radar,
  RotateCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { EasterEggDefinition, FootActivityDefinition } from '../../data/progressionCatalog';
import type { CustomMapWaypoint } from '../../types/space';
import { SECTOR_GRID_SIZE_M } from '../../utils/progressionEngine';
import { buildDestinationBaseCanvas, getDestinationMapTheme } from './TacticalMapSystem';

export interface MinimapPoiItem {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface MinimapLandformItem {
  id: string;
  x: number;
  z: number;
  radius: number;
  label?: string;
}

export interface MinimapObstacleItem {
  x: number;
  z: number;
  radius: number;
}

interface CompassStripProps {
  headingDeg: number;
  playerX: number;
  playerZ: number;
  targetName: string;
  targetX: number;
  targetZ: number;
  isCustomWaypoint?: boolean;
}

function normalizeDeg(d: number): number {
  return ((d % 360) + 360) % 360;
}

export function CompassStrip({
  headingDeg,
  playerX,
  playerZ,
  targetName,
  targetX,
  targetZ,
  isCustomWaypoint = false,
}: CompassStripProps) {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const distM = Math.hypot(dx, dz);
  const targetBearingDeg = normalizeDeg((Math.atan2(dx, -dz) * 180) / Math.PI);
  const currentCardinalDeg = normalizeDeg(180 - headingDeg);

  let relAngle = targetBearingDeg - currentCardinalDeg;
  if (relAngle > 180) relAngle -= 360;
  if (relAngle < -180) relAngle += 360;

  const cardinals = [
    { deg: 0, label: 'N' },
    { deg: 45, label: 'NE' },
    { deg: 90, label: 'E' },
    { deg: 135, label: 'SE' },
    { deg: 180, label: 'S' },
    { deg: 225, label: 'SO' },
    { deg: 270, label: 'O' },
    { deg: 315, label: 'NO' },
  ];

  return (
    <div
      className="pointer-events-none fixed top-2.5 left-1/2 -translate-x-1/2 z-30 hidden md:flex flex-col items-center gap-1"
      data-testid="hud-compass-strip"
    >
      <div className="relative h-6 w-64 overflow-hidden rounded border border-slate-700/80 bg-[#06070B]/90 px-2">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-[#E11D2E]/85" />
        {cardinals.map((c) => {
          let diff = c.deg - currentCardinalDeg;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          if (Math.abs(diff) > 75) return null;
          const leftPct = 50 + (diff / 75) * 46;
          return (
            <span
              key={c.label}
              style={{ left: `${leftPct}%` }}
              className={`absolute top-1 -translate-x-1/2 font-mono text-[10px] font-bold ${
                c.label === 'N' ? 'text-[#E11D2E]' : 'text-slate-300'
              }`}
            >
              {c.label}
            </span>
          );
        })}
        {(() => {
          const clampedDiff = Math.max(-72, Math.min(72, relAngle));
          const leftPct = 50 + (clampedDiff / 75) * 46;
          return (
            <span
              style={{ left: `${leftPct}%` }}
              className={`absolute bottom-0.5 -translate-x-1/2 h-1.5 w-1.5 rotate-45 ${
                isCustomWaypoint ? 'bg-[#E11D2E]' : 'bg-[#38BDF8]'
              }`}
            />
          );
        })()}
      </div>
      <div className="flex items-center gap-2 rounded border border-slate-800/90 bg-[#06070B]/88 px-2.5 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
        <Compass className="h-3 w-3 text-[#E11D2E]" />
        <span>{Math.round(currentCardinalDeg)}°</span>
        <span className="text-slate-600">|</span>
        <span className={isCustomWaypoint ? 'text-rose-300' : 'text-[#38BDF8]'}>
          {targetName}: {distM.toFixed(0)} m
        </span>
      </div>
    </div>
  );
}

interface ScientificMinimapProps {
  destinationId?: string;
  playableRadiusM: number;
  playerX: number;
  playerZ: number;
  playerYawRad: number;
  vehicleX: number;
  vehicleZ: number;
  isOnFoot: boolean;
  pois: MinimapPoiItem[];
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  landforms: MinimapLandformItem[];
  obstacles?: MinimapObstacleItem[];
  exploredSectors: string[];
  footActivities: FootActivityDefinition[];
  completedFootIds: string[];
  customWaypoints: CustomMapWaypoint[];
  scannerPulseActive: boolean;
  hasNearbySecretSignal: boolean;
  accentHex?: string;
  minimapRotated?: boolean;
  onToggleRotate?: () => void;
  onOpenFullMap: () => void;
}

export function ScientificMinimap({
  destinationId = 'atacama',
  playableRadiusM,
  playerX,
  playerZ,
  playerYawRad,
  vehicleX,
  vehicleZ,
  isOnFoot,
  pois,
  discoveredPoiIds,
  collectedSampleIds,
  landforms,
  obstacles = [],
  exploredSectors,
  footActivities,
  completedFootIds,
  customWaypoints,
  scannerPulseActive,
  hasNearbySecretSignal,
  accentHex = '#38bdf8',
  minimapRotated = true,
  onToggleRotate,
  onOpenFullMap,
}: ScientificMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const theme = useMemo(() => getDestinationMapTheme(destinationId), [destinationId]);
  const terrainBase = useMemo(
    () => buildDestinationBaseCanvas(destinationId, playableRadiusM, 260),
    [destinationId, playableRadiusM],
  );

  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const rView = 88; // meters visible from center to edge
    const cx = size / 2;
    const cy = size / 2;
    const scale = (size * 0.48) / rView;
    const worldSpan = playableRadiusM * 2;
    const rotRad = minimapRotated ? playerYawRad - Math.PI : 0;

    // World (wx, wz) -> canvas pixel (px, py)
    const projectPoint = (wx: number, wz: number): [number, number] => {
      const dx = wx - playerX;
      const dz = wz - playerZ;
      if (!minimapRotated) {
        return [cx + dx * scale, cy + dz * scale];
      }
      // Forward = (sin(yaw), cos(yaw)), Right = (-cos(yaw), sin(yaw))
      const alongRight = -dx * Math.cos(playerYawRad) + dz * Math.sin(playerYawRad);
      const alongFwd = dx * Math.sin(playerYawRad) + dz * Math.cos(playerYawRad);
      return [cx + alongRight * scale, cy - alongFwd * scale];
    };

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#06070B';
    ctx.fillRect(0, 0, size, size);

    // Draw destination-specific relief & isolines transformed to player pose
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.485, 0, Math.PI * 2);
    ctx.clip();

    const fullScalePx = worldSpan * scale;
    const baseCenterOffsetX = (-playerX / worldSpan) * fullScalePx;
    const baseCenterOffsetY = (-playerZ / worldSpan) * fullScalePx;

    ctx.save();
    ctx.translate(cx, cy);
    if (minimapRotated) {
      ctx.rotate(rotRad);
    }
    ctx.globalAlpha = 0.85;
    ctx.drawImage(
      terrainBase,
      baseCenterOffsetX - fullScalePx / 2,
      baseCenterOffsetY - fullScalePx / 2,
      fullScalePx,
      fullScalePx,
    );
    ctx.restore();

    // Subtle dark vignette for crisp foreground markers
    const vignette = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 0.5);
    vignette.addColorStop(0, 'rgba(6, 7, 11, 0.12)');
    vignette.addColorStop(1, 'rgba(6, 7, 11, 0.48)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, size, size);

    // Explored sectors overlay
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    const cellPx = SECTOR_GRID_SIZE_M * scale;
    ctx.save();
    ctx.translate(cx, cy);
    if (minimapRotated) ctx.rotate(rotRad);
    for (const key of exploredSectors) {
      const [gxStr, gzStr] = key.split(',');
      const sx = Number(gxStr) * SECTOR_GRID_SIZE_M;
      const sz = Number(gzStr) * SECTOR_GRID_SIZE_M;
      const px = (sx - playerX) * scale;
      const py = (sz - playerZ) * scale;
      if (Math.abs(px) < size && Math.abs(py) < size) {
        ctx.fillRect(px - cellPx / 2, py - cellPx / 2, cellPx - 1, cellPx - 1);
      }
    }
    ctx.restore();

    // Nearby physical obstacles so rocks/seracs/pillars are legible on radar
    ctx.fillStyle = 'rgba(241, 245, 249, 0.34)';
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      const distSq = (ob.x - playerX) ** 2 + (ob.z - playerZ) ** 2;
      if (distSq > (rView + 4) ** 2) continue;
      const [ox, oy] = projectPoint(ob.x, ob.z);
      const rPx = Math.max(1.3, Math.min(3.4, ob.radius * scale));
      ctx.beginPath();
      ctx.arc(ox, oy, rPx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle polar distance rings
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.14)';
    ctx.lineWidth = 1;
    [0.42, 0.82].forEach((frac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.46 * frac, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Landform faint labels/markers when close
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
    ctx.lineWidth = 1;
    for (const lf of landforms) {
      const [lx, ly] = projectPoint(lf.x, lf.z);
      const lr = Math.max(5, lf.radius * scale * 0.48);
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Foot-only exclusive activity diamonds
    for (const act of footActivities) {
      const [ax, ay] = projectPoint(act.x, act.z);
      const done = completedFootIds.includes(act.id);
      ctx.fillStyle = done ? '#10b981' : '#34d399';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 3.5);
      ctx.lineTo(ax + 3.5, ay);
      ctx.lineTo(ax, ay + 3.5);
      ctx.lineTo(ax - 3.5, ay);
      ctx.closePath();
      ctx.fill();
    }

    // POIs
    for (const poi of pois) {
      const [px, py] = projectPoint(poi.x, poi.z);
      const sampled = collectedSampleIds.includes(poi.id);
      const discovered = discoveredPoiIds.includes(poi.id);
      ctx.fillStyle = sampled ? '#10b981' : discovered ? '#f59e0b' : accentHex;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#06070B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Custom Waypoints
    for (const wp of customWaypoints) {
      const [wx, wy] = projectPoint(wp.x, wp.z);
      ctx.fillStyle = '#E11D2E';
      ctx.fillRect(wx - 3.5, wy - 3.5, 7, 7);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx - 3.5, wy - 3.5, 7, 7);
    }

    // Parked vehicle square
    if (isOnFoot) {
      const [vx, vy] = projectPoint(vehicleX, vehicleZ);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(vx - 4, vy - 4, 8, 8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(vx - 4, vy - 4, 8, 8);
    }

    // Scanner pulse ring
    if (scannerPulseActive || hasNearbySecretSignal) {
      ctx.strokeStyle = hasNearbySecretSignal ? 'rgba(251, 191, 36, 0.9)' : 'rgba(52, 211, 153, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player heading chevron at center (always points UP when rotated; rotates when Fixed-North)
    const chevronAngle = minimapRotated ? 0 : Math.PI - playerYawRad;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(chevronAngle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(4.6, 5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end circular clip

    // Outer tactical ring + rotating North pip
    ctx.strokeStyle = theme.borderHex;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.485, 0, Math.PI * 2);
    ctx.stroke();

    const northAngle = minimapRotated ? rotRad : 0;
    const nx = cx + Math.sin(northAngle) * (size * 0.44);
    const ny = cy - Math.cos(northAngle) * (size * 0.44);
    ctx.fillStyle = '#E11D2E';
    ctx.beginPath();
    ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.5);
  }, [
    accentHex,
    collapsed,
    collectedSampleIds,
    completedFootIds,
    customWaypoints,
    discoveredPoiIds,
    exploredSectors,
    footActivities,
    hasNearbySecretSignal,
    isOnFoot,
    landforms,
    minimapRotated,
    obstacles,
    playableRadiusM,
    playerX,
    playerYawRad,
    playerZ,
    pois,
    scannerPulseActive,
    terrainBase,
    theme.borderHex,
    vehicleX,
    vehicleZ,
  ]);

  if (collapsed) {
    return (
      <div data-testid="hud-minimap" className="pointer-events-auto hidden sm:block">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          data-testid="minimap-show-toggle"
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#06070B]/92 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-[#38BDF8] hover:text-white shadow-lg"
          title="Mostrar minimapa"
        >
          <Eye className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>Mostrar Radar</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="hud-minimap"
      className="pointer-events-auto relative hidden sm:flex flex-col rounded-lg border border-slate-700/85 bg-[#06070B]/92 p-1.5 shadow-xl"
    >
      <button
        type="button"
        onClick={onOpenFullMap}
        title="Abrir mapa completo (M)"
        className="group relative block rounded-full overflow-hidden focus-visible:outline-none"
      >
        <canvas ref={canvasRef} width={148} height={148} className="block" />
      </button>

      <div className="mt-1 flex items-center justify-between gap-1 px-1 text-[9px] font-mono text-slate-400">
        <button
          type="button"
          onClick={onOpenFullMap}
          className="text-slate-300 hover:text-white transition-colors"
        >
          MAPA [M]
        </button>

        <div className="flex items-center gap-1.5">
          {onToggleRotate && (
            <button
              type="button"
              onClick={onToggleRotate}
              data-testid="minimap-rotate-toggle"
              title={minimapRotated ? 'Orientación: Girar con jugador' : 'Orientación: Norte fijo'}
              className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-[#0D1119] px-1 py-0.5 text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <RotateCw className="h-2.5 w-2.5 text-[#38BDF8]" />
              <span>{minimapRotated ? 'Rot' : 'N↑'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            data-testid="minimap-hide-toggle"
            title="Ocultar minimapa"
            className="rounded border border-slate-800 bg-[#0D1119] p-0.5 text-slate-400 hover:border-slate-600 hover:text-white"
          >
            <EyeOff className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      {hasNearbySecretSignal && (
        <span className="pointer-events-none absolute top-2 right-2 rounded bg-[#E11D2E] px-1 py-0.5 font-mono text-[8px] font-bold text-white">
          SEÑAL
        </span>
      )}
    </div>
  );
}

interface OnFootInstrumentsBarProps {
  isOnFoot: boolean;
  canInteractNow: boolean;
  onUseScanner: () => void;
  onTakePhoto: () => void;
  onUseMagnifier: () => void;
  onUseEnvMeter: () => void;
  onUseCollector: () => void;
  onDismountOrBoard: () => void;
}

export function OnFootInstrumentsBar({
  isOnFoot,
  canInteractNow,
  onUseScanner,
  onTakePhoto,
  onUseMagnifier,
  onUseEnvMeter,
  onUseCollector,
  onDismountOrBoard,
}: OnFootInstrumentsBarProps) {
  return (
    <div
      className="pointer-events-auto flex flex-col gap-1.5 rounded-lg border border-slate-700/85 bg-[#06070B]/95 p-2 shadow-xl"
      data-testid="onfoot-instruments-bar"
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-mono text-[10px] text-emerald-300 flex items-center gap-1">
          <Footprints className="h-3 w-3" />
          <span>{isOnFoot ? 'HERRAMIENTAS A PIE' : 'EQUIPO DE CAMPO'}</span>
        </span>
        {!isOnFoot && (
          <button
            type="button"
            onClick={onDismountOrBoard}
            className="font-mono text-[9px] text-amber-300 hover:underline"
          >
            Bajar [F]
          </button>
        )}
      </div>

      <div className="grid grid-cols-5 gap-1">
        <button
          type="button"
          onClick={onUseScanner}
          data-testid="tool-scanner-btn"
          title={uiText("Escáner de proximidad (detecta grietas a pie y señales ocultas)", "Proximity scanner (detects cracks on foot and hidden signals)") }
          className="flex flex-col items-center justify-center rounded border border-slate-800 bg-[#0D1119] px-1.5 py-1.5 text-[9px] text-slate-200 hover:border-[#38BDF8] hover:text-[#38BDF8]"
        >
          <Radar className="h-3.5 w-3.5 text-[#38BDF8] mb-0.5" />
          <span>{uiText('Escáner', 'Scanner')}</span>
        </button>

        <button
          type="button"
          onClick={onTakePhoto}
          data-testid="tool-camera-btn"
          title={uiText("Cámara científica portátil (guarda fotografía en tu Álbum)", "Portable science camera (saves photos to your Album)") }
          className="flex flex-col items-center justify-center rounded border border-slate-800 bg-[#0D1119] px-1.5 py-1.5 text-[9px] text-slate-200 hover:border-amber-400 hover:text-amber-300"
        >
          <Camera className="h-3.5 w-3.5 text-amber-400 mb-0.5" />
          <span>{uiText('Cámara', 'Camera')}</span>
        </button>

        <button
          type="button"
          onClick={onUseMagnifier}
          data-testid="tool-magnifier-btn"
          title={uiText("Lupa / Visor mineralógico (análisis de textura cercana)", "Mineralogy hand lens / viewer (close-up texture analysis)") }
          className="flex flex-col items-center justify-center rounded border border-slate-800 bg-[#0D1119] px-1.5 py-1.5 text-[9px] text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
        >
          <Search className="h-3.5 w-3.5 text-emerald-400 mb-0.5" />
          <span>Lupa</span>
        </button>

        <button
          type="button"
          onClick={onUseEnvMeter}
          data-testid="tool-env-btn"
          title={uiText("Medidor ambiental portátil (lectura local simulada)", "Portable environmental meter (simulated local readings)") }
          className="flex flex-col items-center justify-center rounded border border-slate-800 bg-[#0D1119] px-1.5 py-1.5 text-[9px] text-slate-200 hover:border-[#38BDF8] hover:text-[#38BDF8]"
        >
          <Gauge className="h-3.5 w-3.5 text-[#38BDF8] mb-0.5" />
          <span>Ambiente</span>
        </button>

        <button
          type="button"
          onClick={onUseCollector}
          data-testid="tool-collector-btn"
          title="Recolector manual [E]"
          className={`flex flex-col items-center justify-center rounded border px-1.5 py-1.5 text-[9px] transition-colors ${
            canInteractNow
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-slate-800 bg-[#0D1119] text-slate-300 hover:border-emerald-400'
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5 text-emerald-400 mb-0.5" />
          <span>{uiText('Recolectar', 'Collect')}</span>
        </button>
      </div>
    </div>
  );
}

interface FootActivityModalProps {
  siteName: string;
  activity: FootActivityDefinition;
  alreadyDone: boolean;
  isOnFoot: boolean;
  onComplete: () => void;
  onClose: () => void;
}

export function FootActivityModal({
  siteName,
  activity,
  alreadyDone,
  isOnFoot,
  onComplete,
  onClose,
}: FootActivityModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      data-testid="foot-activity-modal"
    >
      <div className="w-full max-w-lg rounded-lg border border-emerald-500/50 bg-[#0A0F1A] p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[11px] text-emerald-400">
              ACTIVIDAD EXCLUSIVA A PIE · {siteName.toUpperCase()}
            </p>
            <h2 className="font-display text-lg font-bold text-white">{activity.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar actividad"
            className="rounded border border-slate-700 p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded border border-slate-800 bg-[#070B13] p-3 space-y-1">
            <p className="font-mono text-[10px] text-sky-300">
              {activity.zoneLabel} · Instrumento: {activity.toolLabel}
            </p>
            <p className="text-slate-300 leading-relaxed">{activity.narrowCorridorNote}</p>
          </div>

          <div className="rounded border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-1">
            <p className="font-mono text-[10px] text-emerald-300">
              HALLAZGO DE CAMPO (LECTURA SIMULADA)
            </p>
            <p className="font-semibold text-white">{activity.findingTitle}</p>
            <p className="text-slate-300 leading-relaxed">{activity.findingDetail}</p>
          </div>

          {!isOnFoot && (
            <p className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-200">
              {uiText('Esta inspección requiere estar a pie fuera del vehículo (presiona [F] cuando estés detenido).', 'This inspection requires you to be on foot outside the vehicle (press [F] when stopped).')}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:text-white"
          >
            {uiText('Cerrar', 'Close')}
          </button>
          <button
            type="button"
            disabled={!isOnFoot}
            data-testid="complete-foot-activity-btn"
            onClick={onComplete}
            className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-semibold ${
              !isOnFoot
                ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                : alreadyDone
                  ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {alreadyDone
                ? 'Actividad ya completada'
                : `Completar inspección (+${activity.xpReward} XP)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface EasterEggModalProps {
  egg: EasterEggDefinition;
  alreadyFound: boolean;
  onClaim: () => void;
  onClose: () => void;
}

export function EasterEggModal({ egg, alreadyFound, onClaim, onClose }: EasterEggModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      data-testid="easter-egg-modal"
    >
      <div className="w-full max-w-md rounded-lg border border-amber-400/60 bg-[#0A0F1A] p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[10px] text-amber-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{egg.tributeTag.toUpperCase()}</span>
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-white">{egg.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar secreto"
            className="rounded border border-slate-700 p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{egg.description}</p>
        <p className="rounded border border-slate-800 bg-[#070B13] px-3 py-2 text-[11px] text-slate-400">
          {uiText('Aviso de rigor: este hallazgo es un secreto/homenaje lúdico del equipo CODEDSTRONG, separado de las mediciones científicas documentadas.', 'Note: this discovery is a playful CODEDSTRONG team easter egg, separate from documented scientific measurements.')}
        </p>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-3">
          <button
            type="button"
            data-testid="claim-easter-egg-btn"
            onClick={onClaim}
            className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{alreadyFound ? 'Cerrar' : `Registrar secreto (+${egg.xpReward} XP)`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
