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
  MoonInstrumentsJournalModal,
  MoonMapModal,
  MoonPauseModal,
  MoonSampleInspectionModal,
} from './MoonOverlays';
import {
  MOON_GRAVITY_MS2,
  type MoonTelemetrySnapshot,
} from './moonPhysics';
import {
  MOON_CRATERS,
  MOON_OBSTACLES,
  MOON_POIS,
  MOON_WORLD_PLAYABLE_RADIUS,
  type MoonPoiDefinition,
} from './moonTerrain';
import { MoonTouchControls } from './MoonTouchControls';
import {
  MoonWorldCanvas,
  type MoonCameraMode,
  type MoonWorldHandle,
} from './MoonWorldCanvas';

interface MoonGameScreenProps {
  state: GameModeState;
  profile?: UserProfile;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onChangeState: (updater: (prev: GameModeState) => GameModeState) => void;
  onExitMoon: () => void;
  onSwitchToInfoMode: () => void;
}

const OPTIONAL_MISSION_ID = 'moon_taurus_littrow_expedition';

export function MoonGameScreen({
  state,
  profile,
  infoDensity,
  onChangeInfoDensity,
  onChangeState,
  onExitMoon,
  onSwitchToInfoMode,
}: MoonGameScreenProps) {
  const effectiveDensity: InfoDensity =
    infoDensity ?? profile?.preferences.infoDensity ?? 'compact';
  const scientific = isScientificMode(effectiveDensity);
  const worldRef = useRef<MoonWorldHandle | null>(null);
  const coop = useCoopMultiplayer({
    siteId: 'moon',
    explorerName: profile?.explorerName || 'Explorador',
    accentColor: profile?.accentColor || '#e2e8f0',
  });
  const [telemetry, setTelemetry] = useState<MoonTelemetrySnapshot | null>(null);
  const [cameraMode, setCameraMode] = useState<MoonCameraMode>('lrv_third');

  const [activeOverlay, setActiveOverlay] = useState<
    null | 'map' | 'instruments' | 'journal' | 'pause'
  >(null);
  const [inspectingPoi, setInspectingPoi] = useState<MoonPoiDefinition | null>(null);
  const [activeFootModal, setActiveFootModal] = useState<FootActivityDefinition | null>(null);
  const [activeEggModal, setActiveEggModal] = useState<EasterEggDefinition | null>(null);
  const [trackedPoiId, setTrackedPoiId] = useState<string | null>(MOON_POIS[0].id);

  const [missionOpen, setMissionOpen] = useState(false);
  const [hasReachedPoiZone, setHasReachedPoiZone] = useState(false);
  const [hasDismountedEva, setHasDismountedEva] = useState(false);
  const [hasPerformedJump, setHasPerformedJump] = useState(false);
  const [hasInspectedOutcrop, setHasInspectedOutcrop] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [scannerPulse, setScannerPulse] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  const toastTimerRef = useRef<number>(0);
  const scannerTimerRef = useRef<number>(0);

  const discoveredPoiIds = state.discoveredPoiIdsBySite?.moon || [];
  const collectedSampleIds = state.collectedSampleIdsBySite?.moon || [];
  const exploredSectors = state.exploredSectorsBySite?.moon || [];
  const completedFootIds = state.completedFootActivitiesBySite?.moon || [];
  const discoveredEggIds = state.discoveredEasterEggsBySite?.moon || [];
  const customWaypoints = state.customWaypointsBySite?.moon || [];

  const moonPhotosCount = useMemo(
    () => (state.capturedPhotos || []).filter((p) => p.destinationId === 'moon').length,
    [state.capturedPhotos],
  );

  const footActivities = useMemo(() => FOOT_ACTIVITIES_BY_SITE.moon || [], []);
  const siteEggs = useMemo(
    () => EASTER_EGGS_CATALOG.filter((e) => e.siteId === 'moon'),
    [],
  );
  const skinColors = useMemo(() => getEquippedSkinColors(profile), [profile]);
  const equippedSuitId = profile?.progression.equippedSuitRewardId || 'suit_field_khaki';
  // Keep crisp white lunar pressure suit by default unless player unlocked & equipped a specialized space suit
  const lunarSuitHex =
    equippedSuitId === 'suit_field_khaki' ? 0xf1f5f9 : skinColors.explorerJacketHex;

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
    (snap: MoonTelemetrySnapshot) => {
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
          const cur = prev.exploredSectorsBySite?.moon || [];
          if (cur.includes(secKey)) return prev;
          return {
            ...prev,
            exploredSectorsBySite: {
              ...(prev.exploredSectorsBySite || {}),
              moon: [...cur, secKey],
            },
          };
        });
      }

      if (snap.actorMode === 'astronaut') {
        setHasDismountedEva(true);
      }
      if (snap.jumpCount > 0) {
        setHasPerformedJump(true);
      }
      if (snap.nearestPoi && snap.nearestPoiDistM <= snap.nearestPoi.discoverRadiusM) {
        setHasReachedPoiZone(true);
      }
    },
    [coop, onChangeState],
  );

  const handlePoiDiscovered = useCallback(
    (poiId: string) => {
      const poi = MOON_POIS.find((p) => p.id === poiId);
      onChangeState((prev) => {
        const cur = prev.discoveredPoiIdsBySite?.moon || [];
        if (cur.includes(poiId)) return prev;
        return {
          ...prev,
          discoveredPoiIdsBySite: {
            ...(prev.discoveredPoiIdsBySite || {}),
            moon: [...cur, poiId],
          },
        };
      });
      if (poi) {
        showToast(`Zona lunar localizada: ${poi.name}`);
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
    (snap: MoonTelemetrySnapshot) => {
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
        showToast('Acércate a un cráter, roca o baliza EVA para investigar [E]');
        return;
      }
      setHasInspectedOutcrop(true);
      if (!discoveredPoiIds.includes(snap.nearestPoi.id)) {
        handlePoiDiscovered(snap.nearestPoi.id);
      }
      setInspectingPoi(snap.nearestPoi);
    },
    [discoveredPoiIds, footActivities, handlePoiDiscovered, showToast, siteEggs],
  );

  const handleCollectSample = () => {
    if (!inspectingPoi) return;
    const snap = worldRef.current?.getCurrentTelemetry();
    const photoUrl = worldRef.current?.captureSnapshotDataUrl() || undefined;
    const coords = snap
      ? `X ${snap.x.toFixed(1)} m · Z ${snap.z.toFixed(1)} m (Sim.)`
      : `X ${inspectingPoi.x} m · Z ${inspectingPoi.z} m`;

    const isMissionComplete =
      telemetry?.actorMode === 'astronaut' || hasDismountedEva || collectedSampleIds.length >= 0;

    onChangeState((prev) => {
      const prevDisc = prev.discoveredPoiIdsBySite?.moon || [];
      const nextDisc = prevDisc.includes(inspectingPoi.id)
        ? prevDisc
        : [...prevDisc, inspectingPoi.id];

      const prevSamples = prev.collectedSampleIdsBySite?.moon || [];
      const nextSamples = prevSamples.includes(inspectingPoi.id)
        ? prevSamples
        : [...prevSamples, inspectingPoi.id];

      const nextMissions =
        isMissionComplete && !prev.completedMissionIds.includes(OPTIONAL_MISSION_ID)
          ? [...prev.completedMissionIds, OPTIONAL_MISSION_ID]
          : prev.completedMissionIds;

      const newEntry = {
        id: `moon-${inspectingPoi.id}-${Date.now()}`,
        destinationId: 'moon',
        title: `Muestra lunar: ${inspectingPoi.sampleName}`,
        instrument:
          snap?.actorMode === 'astronaut'
            ? 'Martillo geológico + Pinzas EVA'
            : 'Muestreo asistido desde Rover LRV',
        timestampIso: new Date().toISOString(),
        category: 'sample' as const,
        poiId: inspectingPoi.id,
        coordinates: coords,
        photoDataUrl: photoUrl,
      };

      const nextPhotos = photoUrl
        ? [
            {
              id: `photo-moon-${Date.now()}`,
              destinationId: 'moon',
              title: `Muestra lunar: ${inspectingPoi.sampleName}`,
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
        discoveredPoiIdsBySite: {
          ...(prev.discoveredPoiIdsBySite || {}),
          moon: nextDisc,
        },
        collectedSampleIdsBySite: {
          ...(prev.collectedSampleIdsBySite || {}),
          moon: nextSamples,
        },
        completedMissionIds: nextMissions,
        discoveries: [newEntry, ...prev.discoveries],
        capturedPhotos: nextPhotos,
      };
    });

    soundEngine.playSampleCollect();
    showToast(`${uiText('Muestra lunar guardada en Diario', 'Lunar sample saved to Journal')}: ${inspectingPoi.sampleName}`);
    setInspectingPoi(null);
  };

  const handleCompleteFootActivity = () => {
    if (!activeFootModal) return;
    const act = activeFootModal;
    onChangeState((prev) => {
      const cur = prev.completedFootActivitiesBySite?.moon || [];
      if (cur.includes(act.id)) return prev;
      return {
        ...prev,
        completedFootActivitiesBySite: {
          ...(prev.completedFootActivitiesBySite || {}),
          moon: [...cur, act.id],
        },
        discoveries: [
          {
            id: `${act.id}-${Date.now()}`,
            destinationId: 'moon',
            title: `Inspección EVA lunar: ${act.findingTitle}`,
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
    showToast(`Inspección EVA lunar completada (+${act.xpReward} XP)`);
    setActiveFootModal(null);
  };

  const handleClaimEasterEgg = () => {
    if (!activeEggModal) return;
    const egg = activeEggModal;
    const already = discoveredEggIds.includes(egg.id);
    if (!already) {
      onChangeState((prev) => {
        const cur = prev.discoveredEasterEggsBySite?.moon || [];
        if (cur.includes(egg.id)) return prev;
        return {
          ...prev,
          discoveredEasterEggsBySite: {
            ...(prev.discoveredEasterEggsBySite || {}),
            moon: [...cur, egg.id],
          },
        };
      });
      soundEngine.playDiscoveryChime();
      showToast(`${uiText('Homenaje lunar descubierto', 'Lunar tribute discovered')}: ${egg.title} (+${egg.xpReward} XP)`);
    }
    setActiveEggModal(null);
  };

  const handleAddJournalNote = (noteText: string) => {
    const snap = worldRef.current?.getCurrentTelemetry();
    onChangeState((prev) => ({
      ...prev,
      discoveries: [
        {
          id: `moon-note-${Date.now()}`,
          destinationId: 'moon',
          title: noteText,
          instrument: 'Nota de Explorador Lunar',
          timestampIso: new Date().toISOString(),
          category: 'note',
          coordinates: snap ? `X ${snap.x.toFixed(1)} m · Z ${snap.z.toFixed(1)} m (Sim.)` : undefined,
        },
        ...prev.discoveries,
      ],
    }));
    showToast('Nota registrada en el diario lunar');
  };

  const handleSetCustomWaypoint = (wp: CustomMapWaypoint | null) => {
    onChangeState((prev) => ({
      ...prev,
      customWaypointsBySite: {
        ...(prev.customWaypointsBySite || {}),
        moon: wp ? [wp] : [],
      },
    }));
    showToast(wp ? `Marcador lunar fijado (X ${wp.x} · Z ${wp.z})` : 'Marcador lunar eliminado');
  };

  // Handheld EVA Lunar Tools
  const handleUseScanner = () => {
    soundEngine.playScannerPing();
    setScannerPulse(true);
    clearTimeout(scannerTimerRef.current);
    scannerTimerRef.current = window.setTimeout(() => setScannerPulse(false), 3800);

    if (nearestEgg && nearestEgg.dist < 52 && !discoveredEggIds.includes(nearestEgg.item.id)) {
      showToast(`Escáner EVA: placa u homenaje detectado a ${nearestEgg.dist.toFixed(1)} m`);
      return;
    }
    if (nearestFootActivity && !completedFootIds.includes(nearestFootActivity.item.id)) {
      showToast(
        `Escáner EVA: estación a pie "${nearestFootActivity.item.zoneLabel}" a ${nearestFootActivity.dist.toFixed(1)} m`,
      );
      return;
    }
    if (telemetry?.nearestPoi) {
      showToast(
        `Escáner EVA: "${telemetry.nearestPoi.name}" a ${telemetry.nearestPoiDistM.toFixed(1)} m (LRV a ${telemetry.distanceToLrvM.toFixed(1)} m)`,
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
    const label =
      telemetry?.nearestPoi && telemetry.nearestPoiDistM < 25
        ? telemetry.nearestPoi.name
        : 'La Luna · Taurus-Littrow';
    onChangeState((prev) => ({
      ...prev,
      capturedPhotos: [
        {
          id: `cam-moon-${Date.now()}`,
          destinationId: 'moon',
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
    showToast(`Fotografía lunar archivada en Álbum (${label})`);
  };

  const handleUseMagnifier = () => {
    soundEngine.playInstrumentRead();
    if (!scientific) {
      if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
        const plain = explainPoiInPlainSpanish(telemetry.nearestPoi.id, {
          tempC: telemetry.nearestPoi.simulatedReadings.surfaceTempC,
          fallbackDescription: telemetry.nearestPoi.description,
        });
        showToast(`Lupa lunar: ${plain.whatYouSee}`);
      } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
        showToast(`Lupa lunar: ${nearestFootActivity.item.findingTitle}`);
      } else {
        showToast('Lupa lunar: polvo gris muy fino y piedras de impacto sin agua ni viento');
      }
      return;
    }

    const prefix = telemetry?.isCrouching ? 'Micro-inspección lunar (Sim.): ' : 'Analizador/Lupa (Sim.): ';
    if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
      showToast(
        `${prefix}${telemetry.nearestPoi.rockType} · ${telemetry.nearestPoi.simulatedReadings.mineralSignature}`,
      );
    } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
      showToast(`${prefix}${nearestFootActivity.item.findingTitle}`);
    } else {
      showToast(`${prefix}micro-esferas vítreas y regolito anortosítico sin meteorización hídrica`);
    }
  };

  const handleUseEnvMeter = () => {
    soundEngine.playInstrumentRead();
    if (!scientific) {
      showToast(
        `Entorno lunar: sin aire ni sonido · calor solar ~46 °C · ${explainGravityPlain(MOON_GRAVITY_MS2)}`,
      );
      return;
    }
    showToast(
      `Ambiente Lunar (Sim.): T. ~46 °C solar · ${PLANETARY_BODIES.moon.pressureDisplay} · Vacío acústico · g=${MOON_GRAVITY_MS2} m/s²`,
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
    MOON_POIS.find((p) => p.id === trackedPoiId) || telemetry?.nearestPoi || MOON_POIS[0];

  const compassTarget = activeWaypoint
    ? { name: activeWaypoint.label, x: activeWaypoint.x, z: activeWaypoint.z, isCustom: true }
    : { name: trackedPoi.name, x: trackedPoi.x, z: trackedPoi.z, isCustom: false };

  const trackedDist = telemetry
    ? Math.hypot(compassTarget.x - telemetry.x, compassTarget.z - telemetry.z)
    : 0;

  const isDrivingFast =
    state.controlSettings.autoHideHudOnDrive &&
    telemetry?.actorMode === 'lrv' &&
    Math.abs(telemetry.speedMs) > 2.4;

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
      className="fixed inset-0 z-40 flex flex-col bg-[#010205] text-slate-100 select-none overflow-hidden"
      data-testid="moon-game-screen"
    >
      {/* 100% Full-Viewport Interactive 3D Lunar World */}
      <MoonWorldCanvas
        ref={worldRef}
        paused={isPaused}
        cameraSensitivity={state.controlSettings.cameraSensitivity}
        graphicsQuality={state.controlSettings.graphicsQuality}
        audioSettings={state.controlSettings.audio}
        collectedSampleIds={collectedSampleIds}
        discoveredPoiIds={discoveredPoiIds}
        coopPeers={coop.peers}
        lrvAccentHex={skinColors.vehicleAccentHex}
        astronautTrimHex={skinColors.explorerVestHex}
        astronautSuitHex={lunarSuitHex}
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
          data-testid="moon-hud-telemetry"
        >
          <div className="flex items-center gap-2 text-xs">
            <CodedStrongLogo size={18} />
            <span className="font-display font-bold tracking-wider text-[#F1F5F9]">LA LUNA</span>
            <span className="rounded bg-[#0D1119] border border-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8]">
              {telemetry?.actorMode === 'astronaut'
                ? telemetry.isCrouching
                  ? 'EVA · AGACHADO'
                  : telemetry.isSprinting
                    ? 'EVA · SPRINT'
                    : telemetry.isAirborne
                      ? 'EVA · SALTO LUNAR'
                      : 'EVA'
                : 'LRV APOLO'}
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
              {telemetry ? telemetry.batteryPct.toFixed(0) : '98'}%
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
            data-testid="open-moon-map"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">{uiText('Mapa [M]', 'Map [M]')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveOverlay('pause')}
            data-testid="open-moon-pause"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Pause className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span className="hidden md:inline">{uiText('Pausa', 'Pause')}</span>
          </button>

          <button
            type="button"
            data-testid="exit-moon-game"
            onClick={onExitMoon}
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
                onDismountOrBoard={() => worldRef.current?.toggleEnterExitLrv()}
              />

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  data-testid="moon-dismount-btn"
                  onClick={() => worldRef.current?.toggleEnterExitLrv()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-amber-500/45 bg-amber-500/12 px-2 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/22"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{telemetry.actorMode === 'astronaut' ? '[F] LRV' : '[F] EVA'}</span>
                </button>
                <button
                  type="button"
                  data-testid="moon-camera-btn"
                  onClick={() => worldRef.current?.cycleCameraMode()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-[#38BDF8]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                  <span>
                    [C]{' '}
                    {cameraMode === 'lrv_first'
                      ? '1ª P.'
                      : cameraMode === 'astronaut_third'
                        ? 'EVA'
                        : '3ª P.'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="moon-reset-btn"
                  onClick={() => worldRef.current?.resetLrv()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-300 hover:border-amber-400"
                  title="Reiniciar LRV"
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
                  data-testid="open-moon-instruments"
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
                  data-testid="open-moon-journal"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-emerald-400"
                >
                  <NotebookPen className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Diario ({collectedSampleIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMissionOpen((v) => !v)}
                  data-testid="toggle-moon-mission"
                  className={`inline-flex items-center justify-center gap-1.5 rounded border px-2 py-1.5 ${
                    missionDone
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 bg-[#0D1119] text-slate-200 hover:border-sky-400'
                  }`}
                >
                  <Target className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{missionDone ? 'Misión OK' : 'Misión'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMuteAudio}
                  data-testid="toggle-moon-audio"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-emerald-400"
                >
                  {audioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span>{audioEnabled ? 'Audio ON' : 'Silencio'}</span>
                </button>
              </div>

              <p className="font-mono text-[10px] text-slate-400 text-center pt-0.5">
                WASD: Mover · Shift: Correr · Q: Agachar · Espacio: Frenar/Salto
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Discrete Corner Minimap (Bottom Left) */}
      {showMinimap && telemetry && !isPaused && !isTouchViewport && (
        <div className="pointer-events-none fixed bottom-4 left-4 z-30">
          <ScientificMinimap
            destinationId="moon"
            playableRadiusM={MOON_WORLD_PLAYABLE_RADIUS}
            playerX={telemetry.x}
            playerZ={telemetry.z}
            playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
            vehicleX={telemetry.lrvX}
            vehicleZ={telemetry.lrvZ}
            isOnFoot={telemetry.actorMode === 'astronaut'}
            pois={MOON_POIS}
            discoveredPoiIds={discoveredPoiIds}
            collectedSampleIds={collectedSampleIds}
            landforms={MOON_CRATERS.map((c) => ({
              id: c.id,
              x: c.x,
              z: c.z,
              radius: c.radius,
            }))}
            obstacles={MOON_OBSTACLES}
            exploredSectors={exploredSectors}
            footActivities={footActivities}
            completedFootIds={completedFootIds}
            customWaypoints={customWaypoints}
            scannerPulseActive={scannerPulse}
            hasNearbySecretSignal={hasNearbySecretSignal}
            accentHex="#38bdf8"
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
          className="pointer-events-auto fixed top-24 right-3 sm:right-4 z-30 w-80 rounded-lg border border-sky-500/45 bg-[#080C15]/95 p-4 space-y-2.5 shadow-xl"
          data-testid="moon-optional-mission-panel"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] text-sky-400">
                EXPLORACIÓN LIBRE · MISIÓN OPCIONAL
              </p>
              <h3 className="font-display text-sm font-bold text-white">
                EXPEDICIÓN TAURUS-LITTROW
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
                  discoveredPoiIds.length > 0 || hasReachedPoiZone
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Conducir el LRV hasta un punto de interés lunar</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasDismountedEva || telemetry?.actorMode === 'astronaut'
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Detener el LRV y bajar en modo EVA [F]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasPerformedJump || (telemetry?.jumpCount || 0) > 0
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Probar salto lunar controlado [Espacio]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  moonPhotosCount > 0 ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <span>Capturar fotografía científica lunar (Cámara)</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasInspectedOutcrop || collectedSampleIds.length > 0
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>Recolectar muestra con pinzas [E] y guardar en Diario</span>
            </li>
          </ul>
          <p className="text-[11px] text-slate-400">
            {uiText('Es completamente opcional: puedes recorrer libremente todo el valle lunar en cualquier orden.', 'This is entirely optional: you can freely explore the entire lunar valley in any order.')}
          </p>
        </aside>
      )}

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div
          className="pointer-events-none fixed top-40 md:top-20 left-1/2 -translate-x-1/2 z-30 max-w-[90vw] rounded-md border border-sky-500/50 bg-[#080C15]/95 px-4 py-2 text-center text-xs font-medium text-sky-200 shadow-lg"
          data-testid="moon-toast"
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
              data-testid="moon-egg-prompt"
              onClick={() => setActiveEggModal(nearestEgg.item)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-amber-400/80 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 shadow-lg"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>[E] Inspeccionar homenaje lunar: {nearestEgg.item.title}</span>
            </button>
          )}

          {canInteractFoot && nearestFootActivity && (
            <button
              type="button"
              data-testid="moon-foot-prompt"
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
              data-testid="moon-interact-prompt"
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
      {isTouchViewport &&
        state.controlSettings.touchControlsEnabled &&
        telemetry && (
          <MoonTouchControls
            actorMode={telemetry.actorMode}
            canDismount={telemetry.canDismount}
            canBoardLrv={telemetry.canBoardLrv}
            canInteractPoi={telemetry.canInteractPoi || canInteractFoot || canInteractEgg}
            isSprinting={telemetry.isSprinting}
            isCrouching={telemetry.isCrouching}
            onJoystickChange={(jx, jy) => worldRef.current?.setTouchJoystick(jx, jy)}
            onBrakeChange={(b) => worldRef.current?.setTouchBrake(b)}
            onJumpChange={(j) => worldRef.current?.setTouchJump(j)}
            onSprintChange={(s) => worldRef.current?.setTouchSprint(s)}
            onCrouchChange={(c) => worldRef.current?.setTouchCrouch(c)}
            onCameraDrag={(dx, dy) => worldRef.current?.nudgeCamera(dx, dy)}
            onToggleVehicle={() => worldRef.current?.toggleEnterExitLrv()}
            onInteract={() => handleInteractRequest(telemetry)}
            onCycleCamera={() => worldRef.current?.cycleCameraMode()}
          />
        )}

      {/* Modals */}
      {activeOverlay === 'map' && telemetry && (
        <MoonMapModal
          telemetry={telemetry}
          discoveredPoiIds={discoveredPoiIds}
          collectedSampleIds={collectedSampleIds}
          exploredSectors={exploredSectors}
          completedFootIds={completedFootIds}
          customWaypoints={customWaypoints}
          trackedPoiId={trackedPoiId}
          infoDensity={effectiveDensity}
          onTrackPoi={(id) => {
            setTrackedPoiId(id);
            const p = MOON_POIS.find((item) => item.id === id);
            if (p) showToast(`Destino lunar fijado en brújula: ${p.name}`);
          }}
          onSetCustomWaypoint={handleSetCustomWaypoint}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {(activeOverlay === 'instruments' || activeOverlay === 'journal') && telemetry && (
        <MoonInstrumentsJournalModal
          initialTab={activeOverlay}
          telemetry={telemetry}
          nearbyPoi={telemetry.nearestPoi}
          discoveredPoiIds={discoveredPoiIds}
          collectedSampleIds={collectedSampleIds}
          completedMissionIds={state.completedMissionIds}
          discoveries={state.discoveries}
          infoDensity={effectiveDensity}
          onAddNote={handleAddJournalNote}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {inspectingPoi && (
        <MoonSampleInspectionModal
          poi={inspectingPoi}
          alreadyCollected={collectedSampleIds.includes(inspectingPoi.id)}
          isAstronautEva={telemetry?.actorMode === 'astronaut'}
          infoDensity={effectiveDensity}
          onCollectSample={handleCollectSample}
          onClose={() => setInspectingPoi(null)}
        />
      )}

      {activeFootModal && (
        <FootActivityModal
          siteName={localizeGameText('La Luna · Taurus-Littrow')}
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
        <MoonPauseModal
          controlSettings={state.controlSettings}
          infoDensity={effectiveDensity}
          onChangeInfoDensity={onChangeInfoDensity}
          onUpdateControlSettings={(next) =>
            onChangeState((prev) => ({ ...prev, controlSettings: next }))
          }
          onResetLrv={() => worldRef.current?.resetLrv()}
          onOpenMap={() => setActiveOverlay('map')}
          onOpenJournal={() => setActiveOverlay('journal')}
          onSaveProgress={() => onChangeState((prev) => ({ ...prev }))}
          missionTitle="EXPEDICIÓN TAURUS-LITTROW"
          missionObjectives={[
            { label: uiText('Conducir el LRV hacia un cráter o macizo', 'Drive the LRV to a crater or massif'), done: discoveredPoiIds.length > 0 || hasReachedPoiZone },
            { label: 'Bajar en modo EVA [F] y probar salto lunar [Espacio]', done: hasDismountedEva && (hasPerformedJump || (telemetry?.jumpCount || 0) > 0) },
            { label: uiText('Capturar foto científica o recolectar muestra [E]', 'Capture a scientific photo or collect a sample [E]'), done: moonPhotosCount > 0 || hasInspectedOutcrop || collectedSampleIds.length > 0 },
          ]}
          onResume={() => setActiveOverlay(null)}
          onExitToHub={onExitMoon}
          onSwitchToInfoMode={onSwitchToInfoMode}
        />
      )}
    </div>
  );
}
