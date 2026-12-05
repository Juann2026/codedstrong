import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FlaskConical,
  Footprints,
  Hand,
  Map as MapIcon,
  NotebookPen,
  Pause,
  RotateCcw,
  Sparkles,
  Target,
  UserCheck,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CodedStrongLogo } from '../../components/CodedStrongLogo';
import { localizeGameText, uiText } from '../../i18n/runtime';
import { CoopOverlay } from '../../components/CoopOverlay';
import { PLANETARY_BODIES } from '../../data/planetaryBodies';
import { useCoopMultiplayer } from '../../hooks/useCoopMultiplayer';
import { useAutoPauseOnHidden } from '../../hooks/useAutoPauseOnHidden';
import { soundEngine } from '../shared/soundEngine';
import {
  EASTER_EGGS_CATALOG,
  FOOT_ACTIVITIES_BY_SITE,
  type EasterEggDefinition,
  type FootActivityDefinition,
} from '../../data/progressionCatalog';
import type {
  CustomMapWaypoint,
  GameModeState,
  InfoDensity,
  UserProfile,
} from '../../types/space';
import {
  explainGravityPlain,
  explainPoiInPlainSpanish,
  explainTemperaturePlain,
  isScientificMode,
} from '../../utils/plainLanguage';
import { computeTerrainSectorKey, getEquippedSkinColors } from '../../utils/progressionEngine';
import {
  CompassStrip,
  EasterEggModal,
  FootActivityModal,
  OnFootInstrumentsBar,
  ScientificMinimap,
} from '../shared/ExplorationHudExtras';
import {
  MarsInstrumentsJournalModal,
  MarsMapModal,
  MarsPauseModal,
  MarsSampleInspectionModal,
} from './MarsOverlays';
import { MARS_GRAVITY_MS2, type MarsTelemetrySnapshot } from './marsPhysics';
import {
  MARS_CRATERS,
  MARS_OBSTACLES,
  MARS_POIS,
  MARS_WORLD_PLAYABLE_RADIUS,
  type MarsPoiDefinition,
} from './marsTerrain';
import { MarsTouchControls } from './MarsTouchControls';
import {
  MarsWorldCanvas,
  type MarsCameraMode,
  type MarsWorldHandle,
} from './MarsWorldCanvas';

interface MarsGameScreenProps {
  state: GameModeState;
  profile?: UserProfile;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onChangeState: (updater: (prev: GameModeState) => GameModeState) => void;
  onExitMars: () => void;
  onSwitchToInfoMode: () => void;
}

const OPTIONAL_MISSION_ID = 'mars_sample_investigation';

export function MarsGameScreen({
  state,
  profile,
  infoDensity,
  onChangeInfoDensity,
  onChangeState,
  onExitMars,
  onSwitchToInfoMode,
}: MarsGameScreenProps) {
  const effectiveDensity: InfoDensity =
    infoDensity ?? profile?.preferences.infoDensity ?? 'compact';
  const scientific = isScientificMode(effectiveDensity);
  const worldRef = useRef<MarsWorldHandle | null>(null);
  const coop = useCoopMultiplayer({
    siteId: 'mars',
    explorerName: profile?.explorerName || 'Explorador',
    accentColor: profile?.accentColor || '#E11D2E',
  });
  const [telemetry, setTelemetry] = useState<MarsTelemetrySnapshot | null>(null);
  const [cameraMode, setCameraMode] = useState<MarsCameraMode>('rover_third');

  const [activeOverlay, setActiveOverlay] = useState<
    null | 'map' | 'instruments' | 'journal' | 'pause'
  >(null);
  const [inspectingPoi, setInspectingPoi] = useState<MarsPoiDefinition | null>(null);
  const [activeFootModal, setActiveFootModal] = useState<FootActivityDefinition | null>(null);
  const [activeEggModal, setActiveEggModal] = useState<EasterEggDefinition | null>(null);
  const [trackedPoiId, setTrackedPoiId] = useState<string | null>(MARS_POIS[0].id);

  const [missionOpen, setMissionOpen] = useState(false);
  const [hasReachedPoiZone, setHasReachedPoiZone] = useState(false);
  const [hasDismountedNearPoi, setHasDismountedNearPoi] = useState(false);
  const [hasInspectedRock, setHasInspectedRock] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [scannerPulse, setScannerPulse] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  const toastTimerRef = useRef<number>(0);
  const scannerTimerRef = useRef<number>(0);

  const exploredSectors = state.exploredSectorsBySite?.mars || [];
  const completedFootIds = state.completedFootActivitiesBySite?.mars || [];
  const discoveredEggIds = state.discoveredEasterEggsBySite?.mars || [];
  const customWaypoints = state.customWaypointsBySite?.mars || [];

  const footActivities = useMemo(() => FOOT_ACTIVITIES_BY_SITE.mars || [], []);
  const siteEggs = useMemo(
    () => EASTER_EGGS_CATALOG.filter((e) => e.siteId === 'mars'),
    [],
  );
  const skinColors = useMemo(() => getEquippedSkinColors(profile), [profile]);

  const exploredSetRef = useRef<Set<string>>(new Set(exploredSectors));
  useEffect(() => {
    exploredSetRef.current = new Set(exploredSectors);
  }, [exploredSectors]);

  useEffect(() => {
    const checkViewport = () => {
      const coarse =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900);
      setIsTouchViewport(coarse);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      clearTimeout(toastTimerRef.current);
      clearTimeout(scannerTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const isPaused =
    activeOverlay !== null ||
    inspectingPoi !== null ||
    activeFootModal !== null ||
    activeEggModal !== null;

  // Auto-pause when the player switches tab or minimizes the window.
  useAutoPauseOnHidden(() => {
    if (!isPaused) setActiveOverlay('pause');
  });

  const handleTelemetry = useCallback(
    (snap: MarsTelemetrySnapshot) => {
      setTelemetry(snap);
      if (coop.connected) {
        coop.sendState({
          x: snap.x,
          y: snap.elevationM,
          z: snap.z,
          yaw: (snap.headingDeg * Math.PI) / 180,
          controlMode: snap.actorMode === 'astronaut' ? 'foot' : 'vehicle',
        });
      }
      const secKey = computeTerrainSectorKey(snap.x, snap.z);
      if (!exploredSetRef.current.has(secKey)) {
        exploredSetRef.current.add(secKey);
        onChangeState((prev) => {
          const cur = prev.exploredSectorsBySite?.mars || [];
          if (cur.includes(secKey)) return prev;
          return {
            ...prev,
            exploredSectorsBySite: {
              ...(prev.exploredSectorsBySite || {}),
              mars: [...cur, secKey],
            },
          };
        });
      }

      if (snap.nearestPoi && snap.nearestPoiDistM <= snap.nearestPoi.discoverRadiusM) {
        setHasReachedPoiZone(true);
        if (snap.actorMode === 'astronaut') {
          setHasDismountedNearPoi(true);
        }
      }
    },
    [coop, onChangeState],
  );

  const handlePoiDiscovered = useCallback(
    (poiId: string) => {
      const poi = MARS_POIS.find((p) => p.id === poiId);
      onChangeState((prev) => {
        if (prev.discoveredMarsPoiIds.includes(poiId)) return prev;
        return {
          ...prev,
          discoveredMarsPoiIds: [...prev.discoveredMarsPoiIds, poiId],
        };
      });
      if (poi) {
        showToast(`Zona científica localizada: ${poi.name}`);
      }
    },
    [onChangeState, showToast],
  );

  const nearestFootActivity = useMemo(() => {
    if (!telemetry) return null;
    let best: { item: FootActivityDefinition; dist: number } | null = null;
    for (const act of footActivities) {
      const d = Math.hypot(act.x - telemetry.x, act.z - telemetry.z);
      if (!best || d < best.dist) best = { item: act, dist: d };
    }
    return best;
  }, [footActivities, telemetry]);

  const nearestEgg = useMemo(() => {
    if (!telemetry) return null;
    let best: { item: EasterEggDefinition; dist: number } | null = null;
    for (const egg of siteEggs) {
      const d = Math.hypot(egg.x - telemetry.x, egg.z - telemetry.z);
      if (!best || d < best.dist) best = { item: egg, dist: d };
    }
    return best;
  }, [siteEggs, telemetry]);

  const handleInteractRequest = useCallback(
    (snap: MarsTelemetrySnapshot) => {
      for (const egg of siteEggs) {
        const dist = Math.hypot(egg.x - snap.x, egg.z - snap.z);
        if (dist <= egg.discoverRadiusM) {
          setActiveEggModal(egg);
          return;
        }
      }
      for (const act of footActivities) {
        const dist = Math.hypot(act.x - snap.x, act.z - snap.z);
        if (dist <= act.interactRadiusM) {
          setActiveFootModal(act);
          return;
        }
      }
      if (!snap.nearestPoi || snap.nearestPoiDistM > snap.nearestPoi.interactRadiusM) {
        showToast('Acércate a un afloramiento rocoso o zona EVA para investigar [E]');
        return;
      }
      setHasInspectedRock(true);
      if (!state.discoveredMarsPoiIds.includes(snap.nearestPoi.id)) {
        handlePoiDiscovered(snap.nearestPoi.id);
      }
      setInspectingPoi(snap.nearestPoi);
    },
    [footActivities, handlePoiDiscovered, showToast, siteEggs, state.discoveredMarsPoiIds],
  );

  const handleCollectSample = () => {
    if (!inspectingPoi) return;
    const snap = worldRef.current?.getCurrentTelemetry();
    const photoUrl = worldRef.current?.captureSnapshotDataUrl() || undefined;
    const coords = snap
      ? `X ${snap.x.toFixed(1)} m · Z ${snap.z.toFixed(1)} m (Sim.)`
      : `X ${inspectingPoi.x} m · Z ${inspectingPoi.z} m`;

    const isMissionComplete =
      telemetry?.actorMode === 'astronaut' || hasDismountedNearPoi || state.collectedMarsSampleIds.length >= 0;

    onChangeState((prev) => {
      const nextDiscovered = prev.discoveredMarsPoiIds.includes(inspectingPoi.id)
        ? prev.discoveredMarsPoiIds
        : [...prev.discoveredMarsPoiIds, inspectingPoi.id];
      const nextSamples = prev.collectedMarsSampleIds.includes(inspectingPoi.id)
        ? prev.collectedMarsSampleIds
        : [...prev.collectedMarsSampleIds, inspectingPoi.id];
      const nextMissions =
        isMissionComplete && !prev.completedMissionIds.includes(OPTIONAL_MISSION_ID)
          ? [...prev.completedMissionIds, OPTIONAL_MISSION_ID]
          : prev.completedMissionIds;

      const newEntry = {
        id: `mars-${inspectingPoi.id}-${Date.now()}`,
        destinationId: 'mars',
        title: `Muestra: ${inspectingPoi.sampleName}`,
        instrument:
          snap?.actorMode === 'astronaut'
            ? 'Espectrómetro EVA + Recolector'
            : 'Mastcam / Brazo robótico Rover',
        timestampIso: new Date().toISOString(),
        category: 'sample' as const,
        poiId: inspectingPoi.id,
        coordinates: coords,
        photoDataUrl: photoUrl,
      };

      const nextPhotos = photoUrl
        ? [
            {
              id: `photo-mars-${Date.now()}`,
              destinationId: 'mars',
              title: `Muestra: ${inspectingPoi.sampleName}`,
              dataUrl: photoUrl,
              actorMode: snap?.actorMode === 'astronaut' ? 'astronaut' : 'rover',
              timestampIso: new Date().toISOString(),
              coordinates: coords,
            },
            ...(prev.capturedPhotos || []),
          ].slice(0, 24)
        : prev.capturedPhotos || [];

      return {
        ...prev,
        discoveredMarsPoiIds: nextDiscovered,
        collectedMarsSampleIds: nextSamples,
        completedMissionIds: nextMissions,
        discoveries: [newEntry, ...prev.discoveries],
        capturedPhotos: nextPhotos,
      };
    });

    soundEngine.playSampleCollect();
    showToast(`${uiText('Muestra guardada en el Diario', 'Sample saved to Journal')}: ${inspectingPoi.sampleName}`);
    setInspectingPoi(null);
  };

  const handleCompleteFootActivity = () => {
    if (!activeFootModal) return;
    const act = activeFootModal;
    onChangeState((prev) => {
      const cur = prev.completedFootActivitiesBySite?.mars || [];
      if (cur.includes(act.id)) return prev;
      return {
        ...prev,
        completedFootActivitiesBySite: {
          ...(prev.completedFootActivitiesBySite || {}),
          mars: [...cur, act.id],
        },
        discoveries: [
          {
            id: `${act.id}-${Date.now()}`,
            destinationId: 'mars',
            title: `Inspección EVA a pie: ${act.findingTitle}`,
            instrument: act.toolLabel,
            timestampIso: new Date().toISOString(),
            category: 'note',
            coordinates: `X ${act.x} m · Z ${act.z} m (Sim.)`,
          },
          ...prev.discoveries,
        ],
      };
    });
    soundEngine.playSampleCollect();
    showToast(`Inspección EVA completada (+${act.xpReward} XP)`);
    setActiveFootModal(null);
  };

  const handleClaimEasterEgg = () => {
    if (!activeEggModal) return;
    const egg = activeEggModal;
    const already = discoveredEggIds.includes(egg.id);
    if (!already) {
      onChangeState((prev) => {
        const cur = prev.discoveredEasterEggsBySite?.mars || [];
        if (cur.includes(egg.id)) return prev;
        return {
          ...prev,
          discoveredEasterEggsBySite: {
            ...(prev.discoveredEasterEggsBySite || {}),
            mars: [...cur, egg.id],
          },
        };
      });
      soundEngine.playDiscoveryChime();
      showToast(`${uiText('Secreto descubierto', 'Secret discovered')}: ${egg.title} (+${egg.xpReward} XP)`);
    }
    setActiveEggModal(null);
  };

  const handleAddJournalNote = (noteText: string) => {
    const snap = worldRef.current?.getCurrentTelemetry();
    onChangeState((prev) => ({
      ...prev,
      discoveries: [
        {
          id: `mars-note-${Date.now()}`,
          destinationId: 'mars',
          title: noteText,
          instrument: 'Nota de Explorador',
          timestampIso: new Date().toISOString(),
          category: 'note',
          coordinates: snap ? `X ${snap.x.toFixed(1)} m · Z ${snap.z.toFixed(1)} m (Sim.)` : undefined,
        },
        ...prev.discoveries,
      ],
    }));
    showToast('Nota registrada en el diario de Marte');
  };

  const handleSetCustomWaypoint = (wp: CustomMapWaypoint | null) => {
    onChangeState((prev) => ({
      ...prev,
      customWaypointsBySite: {
        ...(prev.customWaypointsBySite || {}),
        mars: wp ? [wp] : [],
      },
    }));
    showToast(wp ? `Marcador fijado en brújula (X ${wp.x} · Z ${wp.z})` : 'Marcador personalizado eliminado');
  };

  // Handheld tools
  const handleUseScanner = () => {
    soundEngine.playScannerPing();
    setScannerPulse(true);
    clearTimeout(scannerTimerRef.current);
    scannerTimerRef.current = window.setTimeout(() => setScannerPulse(false), 3800);

    if (nearestEgg && nearestEgg.dist < 50 && !discoveredEggIds.includes(nearestEgg.item.id)) {
      showToast(`Escáner EVA: señal curiosa detectada a ${nearestEgg.dist.toFixed(1)} m`);
      return;
    }
    if (nearestFootActivity && !completedFootIds.includes(nearestFootActivity.item.id)) {
      showToast(
        `Escáner EVA: punto a pie "${nearestFootActivity.item.zoneLabel}" a ${nearestFootActivity.dist.toFixed(1)} m`,
      );
      return;
    }
    if (telemetry?.nearestPoi) {
      showToast(
        `Escáner EVA: formación "${telemetry.nearestPoi.name}" a ${telemetry.nearestPoiDistM.toFixed(1)} m`,
      );
    }
  };

  const handleTakePhoto = () => {
    soundEngine.playCameraShutter();
    const dataUrl = worldRef.current?.captureSnapshotDataUrl();
    if (!dataUrl) {
      showToast('No se pudo capturar la imagen del lienzo 3D en este dispositivo');
      return;
    }
    const label = telemetry?.nearestPoi && telemetry.nearestPoiDistM < 25
      ? telemetry.nearestPoi.name
      : 'Marte · Cráter Jezero';
    onChangeState((prev) => ({
      ...prev,
      capturedPhotos: [
        {
          id: `cam-mars-${Date.now()}`,
          destinationId: 'mars',
          title: label,
          dataUrl,
          actorMode: telemetry?.actorMode === 'astronaut' ? 'astronaut' : 'rover',
          timestampIso: new Date().toISOString(),
          coordinates: telemetry
            ? `X ${telemetry.x.toFixed(1)} m · Z ${telemetry.z.toFixed(1)} m`
            : undefined,
        },
        ...(prev.capturedPhotos || []),
      ].slice(0, 24),
    }));
    showToast(`Fotografía marciana guardada en tu Álbum (${label})`);
  };

  const handleUseMagnifier = () => {
    soundEngine.playInstrumentRead();
    if (!scientific) {
      if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
        const plain = explainPoiInPlainSpanish(telemetry.nearestPoi.id, {
          tempC: telemetry.nearestPoi.simulatedReadings.surfaceTempC,
          fallbackDescription: telemetry.nearestPoi.description,
        });
        showToast(`Lupa: ${plain.whatYouSee}`);
      } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
        showToast(`Lupa: ${nearestFootActivity.item.findingTitle}`);
      } else {
        showToast('Lupa: arena fina rojiza oxidada por hierro, como el polvo de Marte');
      }
      return;
    }

    const prefix = telemetry?.isCrouching ? 'Micro-inspección EVA (Sim.): ' : 'Lupa EVA (Sim.): ';
    if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
      showToast(
        `${prefix}${telemetry.nearestPoi.rockType} · ${telemetry.nearestPoi.simulatedReadings.mineralSignature}`,
      );
    } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
      showToast(`${prefix}${nearestFootActivity.item.findingTitle}`);
    } else {
      showToast(`${prefix}granos basálticos oxidados y polvo fino rico en hierro`);
    }
  };

  const handleUseEnvMeter = () => {
    soundEngine.playInstrumentRead();
    if (!scientific) {
      showToast(
        `Clima marciano: -62 °C (${explainTemperaturePlain(-62).toLowerCase()}) · Aire muy fino · ${explainGravityPlain(MARS_GRAVITY_MS2)}`,
      );
      return;
    }
    showToast(
      `Ambiente Marciano (Sim.): -62 °C · ${PLANETARY_BODIES.mars.pressureDisplay} · g=${MARS_GRAVITY_MS2} m/s²`,
    );
  };

  const audioEnabled = state.controlSettings.audio?.enabled !== false;
  const toggleMuteAudio = () => {
    const nextEnabled = !audioEnabled;
    if (nextEnabled) soundEngine.unlock();
    onChangeState((prev) => ({
      ...prev,
      controlSettings: {
        ...prev.controlSettings,
        audio: {
          enabled: nextEnabled,
          masterVolume: prev.controlSettings.audio?.masterVolume ?? 0.65,
          ambientVolume: prev.controlSettings.audio?.ambientVolume ?? 0.55,
          sfxVolume: prev.controlSettings.audio?.sfxVolume ?? 0.75,
        },
      },
    }));
  };

  const activeWaypoint = customWaypoints[0] || null;
  const trackedPoi =
    MARS_POIS.find((p) => p.id === trackedPoiId) || telemetry?.nearestPoi || MARS_POIS[0];

  const compassTarget = activeWaypoint
    ? { name: activeWaypoint.label, x: activeWaypoint.x, z: activeWaypoint.z, isCustom: true }
    : { name: trackedPoi.name, x: trackedPoi.x, z: trackedPoi.z, isCustom: false };

  const trackedDist = telemetry
    ? Math.hypot(compassTarget.x - telemetry.x, compassTarget.z - telemetry.z)
    : 0;

  const isDrivingFast =
    state.controlSettings.autoHideHudOnDrive &&
    telemetry?.actorMode === 'rover' &&
    Math.abs(telemetry.speedMs) > 2.2;

  const missionDone = state.completedMissionIds.includes(OPTIONAL_MISSION_ID);
  const showCompass = profile?.preferences.showCompass !== false;
  const showMinimap = profile?.preferences.showMinimap !== false;

  const canInteractFoot = Boolean(
    nearestFootActivity && nearestFootActivity.dist <= nearestFootActivity.item.interactRadiusM,
  );
  const canInteractEgg = Boolean(
    nearestEgg && nearestEgg.dist <= nearestEgg.item.discoverRadiusM,
  );
  const hasNearbySecretSignal = Boolean(
    nearestEgg && nearestEgg.dist < 28 && !discoveredEggIds.includes(nearestEgg.item.id),
  );

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#1b0f0c] text-slate-100 select-none overflow-hidden"
      data-testid="mars-game-screen"
    >
      {/* 100% Full-Viewport Interactive 3D Mars World */}
      <MarsWorldCanvas
        ref={worldRef}
        paused={isPaused}
        cameraSensitivity={state.controlSettings.cameraSensitivity}
        graphicsQuality={state.controlSettings.graphicsQuality}
        audioSettings={state.controlSettings.audio}
        collectedSampleIds={state.collectedMarsSampleIds}
        discoveredPoiIds={state.discoveredMarsPoiIds}
        coopPeers={coop.peers}
        roverAccentHex={skinColors.vehicleAccentHex}
        astronautTrimHex={skinColors.explorerVestHex}
        onTelemetry={handleTelemetry}
        onCameraModeChange={setCameraMode}
        onPoiDiscovered={handlePoiDiscovered}
        onInteractRequest={handleInteractRequest}
        onToggleMap={() => setActiveOverlay((cur) => (cur === 'map' ? null : 'map'))}
        onToggleJournal={() => {
          if (activeOverlay === 'journal' || activeOverlay === 'instruments') {
            setActiveOverlay(null);
          } else {
            setToolsDrawerOpen((open) => !open);
          }
        }}
        onTogglePause={() => {
          if (inspectingPoi) {
            setInspectingPoi(null);
            return;
          }
          if (activeFootModal) {
            setActiveFootModal(null);
            return;
          }
          if (activeEggModal) {
            setActiveEggModal(null);
            return;
          }
          setActiveOverlay((cur) => (cur === 'pause' ? null : cur ? null : 'pause'));
        }}
        onNotify={showToast}
      />

      {/* Top Compass Strip */}
      {showCompass && telemetry && !isPaused && (
        <CompassStrip
          headingDeg={telemetry.headingDeg}
          playerX={telemetry.x}
          playerZ={telemetry.z}
          targetName={compassTarget.name}
          targetX={compassTarget.x}
          targetZ={compassTarget.z}
          isCustomWaypoint={compassTarget.isCustom}
        />
      )}

      {/* Minimalist Top Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-3.5">
        <div
          className={`pointer-events-auto rounded-md border border-slate-700/80 bg-[#06070B]/88 px-3 py-2 transition-opacity duration-200 ${
            isDrivingFast ? 'opacity-65 hover:opacity-100' : 'opacity-100'
          }`}
          data-testid="mars-hud-telemetry"
        >
          <div className="flex items-center gap-2 text-xs">
            <CodedStrongLogo size={18} />
            <span className="font-display font-bold tracking-wider text-[#F1F5F9]">MARTE</span>
            <span className="rounded bg-[#0D1119] border border-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8]">
              {telemetry?.actorMode === 'astronaut'
                ? telemetry.isCrouching
                  ? 'EVA · AGACHADO'
                  : telemetry.isSprinting
                    ? 'EVA · SPRINT'
                    : telemetry.isAirborne
                      ? 'EVA · SALTO'
                      : 'EVA'
                : 'ROVER 6x6'}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-200">
            <span>
              <strong className="text-white">
                {telemetry ? telemetry.speedKmh.toFixed(0) : '0'}
              </strong>{' '}
              <span className="text-slate-400">km/h</span>
            </span>
            <span className="text-emerald-300">
              {telemetry ? telemetry.batteryPct.toFixed(0) : '96'}%
            </span>
            {scientific && (
              <span className="text-amber-300">
                {telemetry ? telemetry.slopeDeg.toFixed(0) : '0'}°
              </span>
            )}
            <span className="hidden sm:inline text-[#38BDF8] truncate max-w-[140px]">
              {compassTarget.name} · {trackedDist.toFixed(0)} m
            </span>
          </div>
        </div>

        {/* Top-Right Compact Action Cluster */}
        <div className="pointer-events-auto relative flex items-center gap-1.5">
          <CoopOverlay
            roomId={coop.roomId}
            onChangeRoomId={coop.setRoomId}
            connected={coop.connected}
            peersCount={coop.peers.length}
            onJoin={() => coop.connect()}
            onLeave={() => coop.disconnect()}
            supportsWebXR={Boolean(
              worldRef.current?.supportsWebXR() ??
                (typeof navigator !== 'undefined' && 'xr' in navigator),
            )}
            onToggleVr={() => worldRef.current?.toggleVrSession() ?? Promise.resolve(false)}
          />

          <button
            type="button"
            onClick={() => setToolsDrawerOpen((v) => !v)}
            data-testid="toggle-tools-drawer"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              toolsDrawerOpen
                ? 'border-[#38BDF8] bg-[#0D1119] text-white'
                : 'border-slate-700/90 bg-[#06070B]/88 text-slate-200 hover:border-slate-500'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">{uiText('Herramientas [TAB]', 'Tools [TAB]')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveOverlay('map')}
            data-testid="open-mars-map"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">{uiText('Mapa [M]', 'Map [M]')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveOverlay('pause')}
            data-testid="open-mars-pause"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Pause className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span className="hidden md:inline">{uiText('Pausa', 'Pause')}</span>
          </button>

          <button
            type="button"
            data-testid="exit-mars-game"
            onClick={onExitMars}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Destinos</span>
          </button>

          {/* Collapsible Secondary Tools Drawer */}
          {toolsDrawerOpen && telemetry && !isPaused && (
            <div
              className="absolute right-0 top-11 z-40 w-[300px] rounded-lg border border-slate-700 bg-[#06070B]/96 p-3 space-y-2.5 shadow-2xl"
              data-testid="tools-drawer-panel"
            >
              <OnFootInstrumentsBar
                isOnFoot={telemetry.actorMode === 'astronaut'}
                canInteractNow={telemetry.canInteractPoi || canInteractFoot || canInteractEgg}
                onUseScanner={handleUseScanner}
                onTakePhoto={handleTakePhoto}
                onUseMagnifier={handleUseMagnifier}
                onUseEnvMeter={handleUseEnvMeter}
                onUseCollector={() => handleInteractRequest(telemetry)}
                onDismountOrBoard={() => worldRef.current?.toggleEnterExitRover()}
              />

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  data-testid="mars-dismount-btn"
                  onClick={() => worldRef.current?.toggleEnterExitRover()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-amber-500/45 bg-amber-500/12 px-2 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/22"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{telemetry.actorMode === 'astronaut' ? '[F] Subir' : '[F] EVA'}</span>
                </button>
                <button
                  type="button"
                  data-testid="mars-camera-btn"
                  onClick={() => worldRef.current?.cycleCameraMode()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-[#38BDF8]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                  <span>
                    [C]{' '}
                    {cameraMode === 'rover_first'
                      ? '1ª P.'
                      : cameraMode === 'astronaut_third'
                        ? 'EVA'
                        : '3ª P.'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="mars-reset-btn"
                  onClick={() => worldRef.current?.resetRover()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-300 hover:border-amber-400"
                  title="Reiniciar rover"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>[R]</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setToolsDrawerOpen(false);
                    setActiveOverlay('instruments');
                  }}
                  data-testid="open-mars-instruments"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-[#38BDF8]"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-amber-400" />
                  <span>Instrumentos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToolsDrawerOpen(false);
                    setActiveOverlay('journal');
                  }}
                  data-testid="open-mars-journal"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-emerald-400"
                >
                  <NotebookPen className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Diario ({state.collectedMarsSampleIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMissionOpen((v) => !v)}
                  data-testid="toggle-mars-mission"
                  className={`inline-flex items-center justify-center gap-1.5 rounded border px-2 py-1.5 ${
                    missionDone
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 bg-[#0D1119] text-slate-200 hover:border-amber-400'
                  }`}
                >
                  <Target className="h-3.5 w-3.5 text-amber-400" />
                  <span>{missionDone ? 'Misión OK' : 'Misión'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMuteAudio}
                  data-testid="toggle-mars-audio"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-emerald-400"
                >
                  {audioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span>{audioEnabled ? 'Audio ON' : 'Silencio'}</span>
                </button>
              </div>

              <p className="font-mono text-[10px] text-slate-400 text-center pt-0.5">
                WASD: Mover · Shift: Correr · Q: Agachar · Espacio: Frenar/Saltar
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Discrete Corner Minimap (Bottom Left) */}
      {showMinimap && telemetry && !isPaused && !isTouchViewport && (
        <div className="pointer-events-none fixed bottom-4 left-4 z-30">
          <ScientificMinimap
            destinationId="mars"
            playableRadiusM={MARS_WORLD_PLAYABLE_RADIUS}
            playerX={telemetry.x}
            playerZ={telemetry.z}
            playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
            vehicleX={telemetry.roverX}
            vehicleZ={telemetry.roverZ}
            isOnFoot={telemetry.actorMode === 'astronaut'}
            pois={MARS_POIS}
            discoveredPoiIds={state.discoveredMarsPoiIds}
            collectedSampleIds={state.collectedMarsSampleIds}
            landforms={MARS_CRATERS.map((c) => ({
              id: c.id,
              x: c.x,
              z: c.z,
              radius: c.radius,
            }))}
            obstacles={MARS_OBSTACLES}
            exploredSectors={exploredSectors}
            footActivities={footActivities}
            completedFootIds={completedFootIds}
            customWaypoints={customWaypoints}
            scannerPulseActive={scannerPulse}
            hasNearbySecretSignal={hasNearbySecretSignal}
            accentHex="#f59e0b"
            minimapRotated={state.controlSettings.minimapRotated ?? true}
            onToggleRotate={() =>
              onChangeState((prev) => ({
                ...prev,
                controlSettings: {
                  ...prev.controlSettings,
                  minimapRotated: !(prev.controlSettings.minimapRotated ?? true),
                },
              }))
            }
            onOpenFullMap={() => setActiveOverlay('map')}
          />
        </div>
      )}

      {/* Optional Mission Drawer */}
      {missionOpen && (
        <aside
          className="pointer-events-auto fixed top-24 right-3 sm:right-4 z-30 w-80 rounded-lg border border-amber-500/45 bg-[#080C15]/95 p-4 space-y-2.5 shadow-xl"
          data-testid="mars-optional-mission-panel"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] text-amber-400">
                EXPLORACIÓN LIBRE · MISIÓN OPCIONAL
              </p>
              <h3 className="font-display text-sm font-bold text-white">
                INVESTIGACIÓN DE UNA MUESTRA MARCIANA
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setMissionOpen(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cerrar
            </button>
          </div>
          <ul className="space-y-1.5 text-xs">
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  state.discoveredMarsPoiIds.length > 0 || hasReachedPoiZone
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Conducir hasta un punto de interés</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasDismountedNearPoi || telemetry?.actorMode === 'astronaut'
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Detener el rover y bajar como astronauta [F]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasInspectedRock || state.collectedMarsSampleIds.length > 0
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Acercarse a la roca e investigar [E]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  state.collectedMarsSampleIds.length > 0 ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <span>Recolectar muestra y guardar en el diario</span>
            </li>
          </ul>
          <p className="text-[11px] text-slate-400">
            No es obligatorio completarla para seguir explorando Marte libremente.
          </p>
        </aside>
      )}

      {/* Subtle Toast Notification (top-center) */}
      {toastMsg && (
        <div
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 rounded-md border border-amber-500/50 bg-[#080C15]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-lg"
          data-testid="mars-toast"
        >
          {toastMsg}
        </div>
      )}

      {/* Contextual Interaction Prompts Only */}
      {!isPaused && telemetry && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-2 px-3">
          {canInteractEgg && nearestEgg && (
            <button
              type="button"
              data-testid="mars-egg-prompt"
              onClick={() => setActiveEggModal(nearestEgg.item)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-amber-400/80 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 shadow-lg"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>[E] Inspeccionar hallazgo curioso: {nearestEgg.item.title}</span>
            </button>
          )}

          {canInteractFoot && nearestFootActivity && (
            <button
              type="button"
              data-testid="mars-foot-prompt"
              onClick={() => setActiveFootModal(nearestFootActivity.item)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-emerald-400/80 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 shadow-lg"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>[E] Inspección EVA a pie: {nearestFootActivity.item.zoneLabel}</span>
            </button>
          )}

          {telemetry.canInteractPoi && telemetry.nearestPoi && (
            <button
              type="button"
              data-testid="mars-interact-prompt"
              onClick={() => handleInteractRequest(telemetry)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-emerald-400/70 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 shadow-lg"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>[E] Investigar {telemetry.nearestPoi.rockTitle}</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile / Touch Virtual Joystick & Controls */}
      {isTouchViewport && state.controlSettings.touchControlsEnabled && telemetry && (
        <MarsTouchControls
          actorMode={telemetry.actorMode}
          canDismount={telemetry.canDismount}
          canBoardRover={telemetry.canBoardRover}
          canInteractPoi={telemetry.canInteractPoi || canInteractFoot || canInteractEgg}
          isSprinting={telemetry.isSprinting}
          isCrouching={telemetry.isCrouching}
          onJoystickChange={(jx, jy) => worldRef.current?.setTouchJoystick(jx, jy)}
          onBrakeChange={(b) => worldRef.current?.setTouchBrake(b)}
          onSprintChange={(s) => worldRef.current?.setTouchSprint(s)}
          onJumpChange={(j) => worldRef.current?.setTouchJump(j)}
          onCrouchChange={(c) => worldRef.current?.setTouchCrouch(c)}
          onCameraDrag={(dx, dy) => worldRef.current?.nudgeCamera(dx, dy)}
          onToggleVehicle={() => worldRef.current?.toggleEnterExitRover()}
          onInteract={() => handleInteractRequest(telemetry)}
          onCycleCamera={() => worldRef.current?.cycleCameraMode()}
        />
      )}

      {/* Modals */}
      {activeOverlay === 'map' && telemetry && (
        <MarsMapModal
          telemetry={telemetry}
          discoveredPoiIds={state.discoveredMarsPoiIds}
          collectedSampleIds={state.collectedMarsSampleIds}
          exploredSectors={exploredSectors}
          completedFootIds={completedFootIds}
          customWaypoints={customWaypoints}
          trackedPoiId={trackedPoiId}
          infoDensity={effectiveDensity}
          onTrackPoi={(id) => {
            setTrackedPoiId(id);
            const p = MARS_POIS.find((item) => item.id === id);
            if (p) showToast(`Destino fijado en brújula: ${p.name}`);
          }}
          onSetCustomWaypoint={handleSetCustomWaypoint}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {(activeOverlay === 'instruments' || activeOverlay === 'journal') && telemetry && (
        <MarsInstrumentsJournalModal
          initialTab={activeOverlay}
          telemetry={telemetry}
          nearbyPoi={telemetry.nearestPoi}
          discoveredPoiIds={state.discoveredMarsPoiIds}
          collectedSampleIds={state.collectedMarsSampleIds}
          completedMissionIds={state.completedMissionIds}
          discoveries={state.discoveries}
          infoDensity={effectiveDensity}
          onAddNote={handleAddJournalNote}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {inspectingPoi && (
        <MarsSampleInspectionModal
          poi={inspectingPoi}
          alreadyCollected={state.collectedMarsSampleIds.includes(inspectingPoi.id)}
          isAstronautEva={telemetry?.actorMode === 'astronaut'}
          infoDensity={effectiveDensity}
          onCollectSample={handleCollectSample}
          onClose={() => setInspectingPoi(null)}
        />
      )}

      {activeFootModal && (
        <FootActivityModal
          siteName={localizeGameText('Marte · Cráter Jezero')}
          activity={activeFootModal}
          alreadyDone={completedFootIds.includes(activeFootModal.id)}
          isOnFoot={telemetry?.actorMode === 'astronaut'}
          onComplete={handleCompleteFootActivity}
          onClose={() => setActiveFootModal(null)}
        />
      )}

      {activeEggModal && (
        <EasterEggModal
          egg={activeEggModal}
          alreadyFound={discoveredEggIds.includes(activeEggModal.id)}
          onClaim={handleClaimEasterEgg}
          onClose={() => setActiveEggModal(null)}
        />
      )}

      {activeOverlay === 'pause' && (
        <MarsPauseModal
          controlSettings={state.controlSettings}
          infoDensity={effectiveDensity}
          onChangeInfoDensity={onChangeInfoDensity}
          onUpdateControlSettings={(next) =>
            onChangeState((prev) => ({ ...prev, controlSettings: next }))
          }
          onResetRover={() => worldRef.current?.resetRover()}
          onOpenMap={() => setActiveOverlay('map')}
          onOpenJournal={() => setActiveOverlay('journal')}
          onSaveProgress={() => onChangeState((prev) => ({ ...prev }))}
          missionTitle={uiText('INVESTIGACIÓN DE UNA MUESTRA MARCIANA', 'MARTIAN SAMPLE INVESTIGATION')}
          missionObjectives={[
            { label: 'Conducir hasta un afloramiento en Jezero', done: state.discoveredMarsPoiIds.length > 0 || hasReachedPoiZone },
            { label: 'Detener el rover y bajar en EVA [F]', done: hasDismountedNearPoi || telemetry?.actorMode === 'astronaut' },
            { label: uiText('Investigar afloramiento y recolectar muestra [E]', 'Investigate the outcrop and collect a sample [E]'), done: hasInspectedRock || state.collectedMarsSampleIds.length > 0 },
          ]}
          onResume={() => setActiveOverlay(null)}
          onExitToHub={onExitMars}
          onSwitchToInfoMode={onSwitchToInfoMode}
        />
      )}
    </div>
  );
}
