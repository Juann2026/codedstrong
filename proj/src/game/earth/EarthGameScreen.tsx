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
  AnalogSite,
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
import type { EarthPoiDefinition, TerrestrialSiteConfig } from './earthConfig';
import {
  EarthInstrumentsJournalModal,
  EarthMapModal,
  EarthPauseModal,
  EarthSampleInspectionModal,
} from './EarthOverlays';
import type { EarthTelemetrySnapshot } from './earthPhysics';
import { buildTerrestrialObstacles } from './earthTerrain';
import { EarthTouchControls } from './EarthTouchControls';
import {
  EarthWorldCanvas,
  type EarthCameraMode,
  type EarthWorldHandle,
} from './EarthWorldCanvas';

interface EarthGameScreenProps {
  siteConfig: TerrestrialSiteConfig;
  siteDoc?: AnalogSite;
  state: GameModeState;
  profile?: UserProfile;
  infoDensity?: InfoDensity;
  onChangeInfoDensity?: (density: InfoDensity) => void;
  onChangeState: (updater: (prev: GameModeState) => GameModeState) => void;
  onExitSite: () => void;
  onSwitchToInfoMode: () => void;
}

export function EarthGameScreen({
  siteConfig,
  siteDoc,
  state,
  profile,
  infoDensity,
  onChangeInfoDensity,
  onChangeState,
  onExitSite,
  onSwitchToInfoMode,
}: EarthGameScreenProps) {
  const effectiveDensity: InfoDensity =
    infoDensity ?? profile?.preferences.infoDensity ?? 'compact';
  const scientific = isScientificMode(effectiveDensity);
  const worldRef = useRef<EarthWorldHandle | null>(null);
  const coop = useCoopMultiplayer({
    siteId: siteConfig.id,
    explorerName: profile?.explorerName || uiText('Explorador', 'Explorer'),
    accentColor: profile?.accentColor || '#38BDF8',
  });
  const [telemetry, setTelemetry] = useState<EarthTelemetrySnapshot | null>(null);
  const [cameraMode, setCameraMode] = useState<EarthCameraMode>('vehicle_third');

  const [activeOverlay, setActiveOverlay] = useState<
    null | 'map' | 'instruments' | 'journal' | 'pause'
  >(null);
  const [inspectingPoi, setInspectingPoi] = useState<EarthPoiDefinition | null>(null);
  const [activeFootModal, setActiveFootModal] = useState<FootActivityDefinition | null>(null);
  const [activeEggModal, setActiveEggModal] = useState<EasterEggDefinition | null>(null);
  const [trackedPoiId, setTrackedPoiId] = useState<string | null>(siteConfig.pois[0]?.id || null);

  const [missionOpen, setMissionOpen] = useState(false);
  const [hasReachedPoiZone, setHasReachedPoiZone] = useState(false);
  const [hasParkedAtPoi, setHasParkedAtPoi] = useState(false);
  const [hasDismountedAtPoi, setHasDismountedAtPoi] = useState(false);
  const [hasInspectedRock, setHasInspectedRock] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [scannerPulse, setScannerPulse] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  const toastTimerRef = useRef<number>(0);
  const scannerTimerRef = useRef<number>(0);

  const discoveredPoiIds = state.discoveredPoiIdsBySite[siteConfig.id] || [];
  const collectedSampleIds = state.collectedSampleIdsBySite[siteConfig.id] || [];
  const exploredSectors = state.exploredSectorsBySite?.[siteConfig.id] || [];
  const completedFootIds = state.completedFootActivitiesBySite?.[siteConfig.id] || [];
  const discoveredEggIds = state.discoveredEasterEggsBySite?.[siteConfig.id] || [];
  const customWaypoints = state.customWaypointsBySite?.[siteConfig.id] || [];
  const siteNotes = state.discoveries.filter((d) => d.destinationId === siteConfig.id);

  const obstacles = useMemo(() => buildTerrestrialObstacles(siteConfig), [siteConfig]);
  const footActivities = useMemo(
    () => FOOT_ACTIVITIES_BY_SITE[siteConfig.id] || [],
    [siteConfig.id],
  );
  const siteEggs = useMemo(
    () => EASTER_EGGS_CATALOG.filter((e) => e.siteId === siteConfig.id),
    [siteConfig.id],
  );
  const skinColors = useMemo(() => getEquippedSkinColors(profile), [profile]);

  const exploredSetRef = useRef<Set<string>>(new Set(exploredSectors));
  useEffect(() => {
    exploredSetRef.current = new Set(exploredSectors);
  }, [exploredSectors, siteConfig.id]);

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
    (snap: EarthTelemetrySnapshot) => {
      setTelemetry(snap);
      if (coop.connected) {
        coop.sendState({
          x: snap.x,
          y: snap.elevationM,
          z: snap.z,
          yaw: (snap.headingDeg * Math.PI) / 180,
          controlMode: snap.actorMode === 'explorer' ? 'foot' : 'vehicle',
        });
      }
      const secKey = computeTerrainSectorKey(snap.x, snap.z);
      if (!exploredSetRef.current.has(secKey)) {
        exploredSetRef.current.add(secKey);
        onChangeState((prev) => {
          const cur = prev.exploredSectorsBySite?.[siteConfig.id] || [];
          if (cur.includes(secKey)) return prev;
          return {
            ...prev,
            exploredSectorsBySite: {
              ...(prev.exploredSectorsBySite || {}),
              [siteConfig.id]: [...cur, secKey],
            },
          };
        });
      }

      if (snap.nearestPoi && snap.nearestPoiDistM <= snap.nearestPoi.discoverRadiusM) {
        setHasReachedPoiZone(true);
        if (snap.actorMode === 'vehicle' && Math.abs(snap.speedMs) <= 0.6) {
          setHasParkedAtPoi(true);
        }
        if (snap.actorMode === 'explorer') {
          setHasParkedAtPoi(true);
          setHasDismountedAtPoi(true);
        }
      }
    },
    [coop, onChangeState, siteConfig.id],
  );

  const handlePoiDiscovered = useCallback(
    (poiId: string) => {
      const poi = siteConfig.pois.find((p) => p.id === poiId);
      onChangeState((prev) => {
        const curList = prev.discoveredPoiIdsBySite[siteConfig.id] || [];
        if (curList.includes(poiId)) return prev;
        return {
          ...prev,
          discoveredPoiIdsBySite: {
            ...prev.discoveredPoiIdsBySite,
            [siteConfig.id]: [...curList, poiId],
          },
        };
      });
      if (poi) {
        showToast(`${uiText('Formación localizada', 'Formation located')}: ${poi.name}`);
      }
    },
    [onChangeState, showToast, siteConfig.id, siteConfig.pois],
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
    (snap: EarthTelemetrySnapshot) => {
      // 1. Check nearby Easter egg
      for (const egg of siteEggs) {
        const dist = Math.hypot(egg.x - snap.x, egg.z - snap.z);
        if (dist <= egg.discoverRadiusM) {
          setActiveEggModal(egg);
          return;
        }
      }
      // 2. Check nearby Foot Activity
      for (const act of footActivities) {
        const dist = Math.hypot(act.x - snap.x, act.z - snap.z);
        if (dist <= act.interactRadiusM) {
          setActiveFootModal(act);
          return;
        }
      }
      // 3. Check POI
      if (!snap.nearestPoi || snap.nearestPoiDistM > snap.nearestPoi.interactRadiusM) {
        showToast(uiText('Acércate a una formación geológica o zona a pie para investigar [E]', 'Move closer to a geological formation or on-foot activity area to investigate [E]'));
        return;
      }
      setHasInspectedRock(true);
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

    onChangeState((prev) => {
      const curDiscovered = prev.discoveredPoiIdsBySite[siteConfig.id] || [];
      const nextDiscovered = curDiscovered.includes(inspectingPoi.id)
        ? curDiscovered
        : [...curDiscovered, inspectingPoi.id];

      const curSamples = prev.collectedSampleIdsBySite[siteConfig.id] || [];
      const nextSamples = curSamples.includes(inspectingPoi.id)
        ? curSamples
        : [...curSamples, inspectingPoi.id];

      const nextMissions = !prev.completedMissionIds.includes(siteConfig.mission.id)
        ? [...prev.completedMissionIds, siteConfig.mission.id]
        : prev.completedMissionIds;

      const newEntry = {
        id: `${siteConfig.id}-${inspectingPoi.id}-${Date.now()}`,
        destinationId: siteConfig.id,
        title: `${uiText('Terrestrial sample', 'Terrestrial sample')}: ${inspectingPoi.sampleName}`,
        instrument:
          snap?.actorMode === 'explorer'
            ? uiText('Explorador a pie · Analizador portátil', 'On-foot explorer · Portable analyzer')
            : uiText('Vehículo 4x4 · Consola geológica', '4x4 vehicle · Geological console'),
        timestampIso: new Date().toISOString(),
        category: 'sample' as const,
        poiId: inspectingPoi.id,
        coordinates: coords,
        photoDataUrl: photoUrl,
      };

      const nextPhotos = photoUrl
        ? [
            {
              id: `photo-${siteConfig.id}-${Date.now()}`,
              destinationId: siteConfig.id,
              title: `${uiText('Muestra', 'Sample')}: ${inspectingPoi.sampleName}`,
              dataUrl: photoUrl,
              actorMode: snap?.actorMode === 'explorer' ? 'explorer' : 'vehicle',
              timestampIso: new Date().toISOString(),
              coordinates: coords,
            },
            ...(prev.capturedPhotos || []),
          ].slice(0, 24)
        : prev.capturedPhotos || [];

      return {
        ...prev,
        discoveredPoiIdsBySite: {
          ...prev.discoveredPoiIdsBySite,
          [siteConfig.id]: nextDiscovered,
        },
        collectedSampleIdsBySite: {
          ...prev.collectedSampleIdsBySite,
          [siteConfig.id]: nextSamples,
        },
        completedMissionIds: nextMissions,
        discoveries: [newEntry, ...prev.discoveries],
        capturedPhotos: nextPhotos,
      };
    });

    soundEngine.playSampleCollect();
    showToast(`${uiText('Muestra terrestre guardada', 'Terrestrial sample saved')}: ${inspectingPoi.sampleName}`);
    setInspectingPoi(null);
  };

  const handleCompleteFootActivity = () => {
    if (!activeFootModal) return;
    const act = activeFootModal;
    onChangeState((prev) => {
      const cur = prev.completedFootActivitiesBySite?.[siteConfig.id] || [];
      if (cur.includes(act.id)) return prev;
      return {
        ...prev,
        completedFootActivitiesBySite: {
          ...(prev.completedFootActivitiesBySite || {}),
          [siteConfig.id]: [...cur, act.id],
        },
        discoveries: [
          {
            id: `${act.id}-${Date.now()}`,
            destinationId: siteConfig.id,
            title: `${uiText('Inspección a pie', 'On-foot inspection')}: ${act.findingTitle}`,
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
    showToast(`${uiText('Inspección a pie completada', 'On-foot inspection completed')} (+${act.xpReward} XP)`);
    setActiveFootModal(null);
  };

  const handleClaimEasterEgg = () => {
    if (!activeEggModal) return;
    const egg = activeEggModal;
    const already = discoveredEggIds.includes(egg.id);
    if (!already) {
      onChangeState((prev) => {
        const cur = prev.discoveredEasterEggsBySite?.[siteConfig.id] || [];
        if (cur.includes(egg.id)) return prev;
        return {
          ...prev,
          discoveredEasterEggsBySite: {
            ...(prev.discoveredEasterEggsBySite || {}),
            [siteConfig.id]: [...cur, egg.id],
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
          id: `${siteConfig.id}-note-${Date.now()}`,
          destinationId: siteConfig.id,
          title: noteText,
          instrument: `Nota de Campo · ${siteConfig.shortName}`,
          timestampIso: new Date().toISOString(),
          category: 'note',
          coordinates: snap ? `X ${snap.x.toFixed(1)} m · Z ${snap.z.toFixed(1)} m (Sim.)` : undefined,
        },
        ...prev.discoveries,
      ],
    }));
    showToast(`Descubrimiento guardado en diario de ${siteConfig.shortName}`);
  };

  const handleSetCustomWaypoint = (wp: CustomMapWaypoint | null) => {
    onChangeState((prev) => ({
      ...prev,
      customWaypointsBySite: {
        ...(prev.customWaypointsBySite || {}),
        [siteConfig.id]: wp ? [wp] : [],
      },
    }));
    showToast(wp ? `Marcador fijado en brújula (X ${wp.x} · Z ${wp.z})` : 'Marcador personalizado eliminado');
  };

  // Handheld Instrument handlers
  const handleUseScanner = () => {
    soundEngine.playScannerPing();
    setScannerPulse(true);
    clearTimeout(scannerTimerRef.current);
    scannerTimerRef.current = window.setTimeout(() => setScannerPulse(false), 3800);

    if (nearestEgg && nearestEgg.dist < 50 && !discoveredEggIds.includes(nearestEgg.item.id)) {
      showToast(`Escáner: señal anómala curiosa detectada a ${nearestEgg.dist.toFixed(1)} m`);
      return;
    }
    if (nearestFootActivity && !completedFootIds.includes(nearestFootActivity.item.id)) {
      showToast(
        `Escáner: zona exclusiva a pie "${nearestFootActivity.item.zoneLabel}" a ${nearestFootActivity.dist.toFixed(1)} m`,
      );
      return;
    }
    if (telemetry?.nearestPoi) {
      showToast(
        `Escáner: formación "${telemetry.nearestPoi.name}" a ${telemetry.nearestPoiDistM.toFixed(1)} m`,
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
      : `${siteConfig.name} · Exploración`;
    onChangeState((prev) => ({
      ...prev,
      capturedPhotos: [
        {
          id: `cam-${siteConfig.id}-${Date.now()}`,
          destinationId: siteConfig.id,
          title: label,
          dataUrl,
          actorMode: telemetry?.actorMode === 'explorer' ? 'explorer' : 'vehicle',
          timestampIso: new Date().toISOString(),
          coordinates: telemetry
            ? `X ${telemetry.x.toFixed(1)} m · Z ${telemetry.z.toFixed(1)} m`
            : undefined,
        },
        ...(prev.capturedPhotos || []),
      ].slice(0, 24),
    }));
    showToast(`Fotografía científica guardada en tu Álbum (${label})`);
  };

  const handleUseMagnifier = () => {
    soundEngine.playInstrumentRead();
    if (!scientific) {
      if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
        const plain = explainPoiInPlainSpanish(telemetry.nearestPoi.id, {
          tempC: telemetry.nearestPoi.simulatedReadings.surfaceTempC,
          moisturePct: telemetry.nearestPoi.simulatedReadings.soilMoisturePct,
          salinityPpt: telemetry.nearestPoi.simulatedReadings.salinityPpt,
          fallbackDescription: telemetry.nearestPoi.description,
        });
        showToast(`Lupa: ${plain.whatYouSee}`);
      } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
        showToast(`Lupa: ${nearestFootActivity.item.findingTitle}`);
      } else {
        showToast(`Lupa: terreno seco con roca y polvo natural de ${siteConfig.shortName}`);
      }
      return;
    }

    const crouchPrefix = telemetry?.isCrouching ? 'Micro-inspección rasante (Sim.): ' : 'Lupa (Sim.): ';
    if (telemetry?.nearestPoi && telemetry.nearestPoiDistM <= 16) {
      showToast(
        `${crouchPrefix}${telemetry.nearestPoi.rockType} · ${telemetry.nearestPoi.simulatedReadings.mineralSignature}`,
      );
    } else if (nearestFootActivity && nearestFootActivity.dist <= 12) {
      showToast(`${crouchPrefix}${nearestFootActivity.item.findingTitle}`);
    } else {
      showToast(`${crouchPrefix}textura superficial ${siteDoc?.terrainType || siteConfig.name}`);
    }
  };

  const handleUseEnvMeter = () => {
    soundEngine.playInstrumentRead();
    const altOffset = telemetry ? telemetry.elevationM * -0.0065 : 0;
    const baseTemp = siteConfig.biome === 'polar_glacier' ? -17.2 : 21.4;
    const numTemp = baseTemp + altOffset;
    const simTemp = numTemp.toFixed(1);
    if (!scientific) {
      showToast(
        `Clima del lugar: ${simTemp} °C (${explainTemperaturePlain(numTemp).toLowerCase()}) · ${explainGravityPlain(siteConfig.gravityMs2)}`,
      );
      return;
    }
    showToast(
      `Ambiente (Sim.): ${simTemp} °C · Presión ref. ${siteDoc?.environmentalMetrics.pressureHpa.value || '820–1013 hPa'} · g=${siteConfig.gravityMs2} m/s²`,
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
    siteConfig.pois.find((p) => p.id === trackedPoiId) || telemetry?.nearestPoi || siteConfig.pois[0];

  const compassTarget = activeWaypoint
    ? { name: activeWaypoint.label, x: activeWaypoint.x, z: activeWaypoint.z, isCustom: true }
    : { name: trackedPoi.name, x: trackedPoi.x, z: trackedPoi.z, isCustom: false };

  const trackedDist = telemetry
    ? Math.hypot(compassTarget.x - telemetry.x, compassTarget.z - telemetry.z)
    : 0;

  const isDrivingFast =
    state.controlSettings.autoHideHudOnDrive &&
    telemetry?.actorMode === 'vehicle' &&
    Math.abs(telemetry.speedMs) > 3.5;

  const missionDone = state.completedMissionIds.includes(siteConfig.mission.id);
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
      className="fixed inset-0 z-40 flex flex-col bg-[#1a140e] text-slate-100 select-none overflow-hidden"
      data-testid="earth-game-screen"
      data-site-id={siteConfig.id}
    >
      {/* Full-Viewport 3D Terrestrial World */}
      <EarthWorldCanvas
        ref={worldRef}
        siteConfig={siteConfig}
        paused={isPaused}
        cameraSensitivity={state.controlSettings.cameraSensitivity}
        graphicsQuality={state.controlSettings.graphicsQuality}
        audioSettings={state.controlSettings.audio}
        collectedSampleIds={collectedSampleIds}
        discoveredPoiIds={discoveredPoiIds}
        coopPeers={coop.peers}
        vehicleAccentHex={skinColors.vehicleAccentHex}
        vehicleBodyHex={skinColors.vehicleBodyHex}
        explorerJacketHex={skinColors.explorerJacketHex}
        explorerVestHex={skinColors.explorerVestHex}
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

      {/* Minimalist Top Bar: Compact Telemetry Left + Essential Actions Right */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-3.5">
        <div
          className={`pointer-events-auto rounded-md border border-slate-700/80 bg-[#06070B]/88 px-3 py-2 transition-opacity duration-200 ${
            isDrivingFast ? 'opacity-65 hover:opacity-100' : 'opacity-100'
          }`}
          data-testid="earth-hud-telemetry"
        >
          <div className="flex items-center gap-2 text-xs">
            <CodedStrongLogo size={18} />
            <span className="font-display font-bold tracking-wider text-[#F1F5F9]">
              {siteConfig.shortName.toUpperCase()}
            </span>
            <span className="rounded bg-[#0D1119] border border-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8]">
              {telemetry?.actorMode === 'explorer'
                ? telemetry.isCrouching
                  ? 'AGACHADO'
                  : telemetry.isSprinting
                    ? 'A PIE · SPRINT'
                    : telemetry.isAirborne
                      ? 'SALTO'
                      : 'A PIE'
                : siteConfig.vehicle.shortLabel}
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
              {telemetry ? telemetry.energyPct.toFixed(0) : '98'}%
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
            data-testid="open-earth-map"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[#38BDF8]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">{uiText('Mapa [M]', 'Map [M]')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveOverlay('pause')}
            data-testid="open-earth-pause"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Pause className="h-3.5 w-3.5 text-[#E11D2E]" />
            <span className="hidden md:inline">{uiText('Pausa', 'Pause')}</span>
          </button>

          <button
            type="button"
            data-testid="exit-earth-game"
            onClick={onExitSite}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-[#06070B]/88 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{uiText('Destinos', 'Destinations')}</span>
          </button>

          {/* Collapsible Secondary Tools & Field Controls Drawer */}
          {toolsDrawerOpen && telemetry && !isPaused && (
            <div
              className="absolute right-0 top-11 z-40 w-[300px] rounded-lg border border-slate-700 bg-[#06070B]/96 p-3 space-y-2.5 shadow-2xl"
              data-testid="tools-drawer-panel"
            >
              <OnFootInstrumentsBar
                isOnFoot={telemetry.actorMode === 'explorer'}
                canInteractNow={telemetry.canInteractPoi || canInteractFoot || canInteractEgg}
                onUseScanner={handleUseScanner}
                onTakePhoto={handleTakePhoto}
                onUseMagnifier={handleUseMagnifier}
                onUseEnvMeter={handleUseEnvMeter}
                onUseCollector={() => handleInteractRequest(telemetry)}
                onDismountOrBoard={() => worldRef.current?.toggleEnterExitVehicle()}
              />

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  data-testid="earth-dismount-btn"
                  onClick={() => worldRef.current?.toggleEnterExitVehicle()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-amber-500/45 bg-amber-500/12 px-2 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/22"
                >
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{telemetry.actorMode === 'explorer' ? '[F] Subir' : '[F] Bajar'}</span>
                </button>
                <button
                  type="button"
                  data-testid="earth-camera-btn"
                  onClick={() => worldRef.current?.cycleCameraMode()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-[#38BDF8]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                  <span>
                    [C]{' '}
                    {cameraMode === 'vehicle_first'
                      ? '1ª P.'
                      : cameraMode === 'explorer_third'
                        ? 'Pie'
                        : '3ª P.'}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="earth-reset-btn"
                  onClick={() => worldRef.current?.resetVehicle()}
                  className="inline-flex items-center justify-center gap-1 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-300 hover:border-amber-400"
                  title="Recuperar vehículo"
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
                  data-testid="open-earth-instruments"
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
                  data-testid="open-earth-journal"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-[#0D1119] px-2 py-1.5 text-slate-200 hover:border-emerald-400"
                >
                  <NotebookPen className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Diario ({collectedSampleIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMissionOpen((v) => !v)}
                  data-testid="toggle-earth-mission"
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
                  data-testid="toggle-earth-audio"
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
            destinationId={siteConfig.id}
            playableRadiusM={siteConfig.playableRadiusM}
            playerX={telemetry.x}
            playerZ={telemetry.z}
            playerYawRad={(telemetry.headingDeg * Math.PI) / 180}
            vehicleX={telemetry.vehicleX}
            vehicleZ={telemetry.vehicleZ}
            isOnFoot={telemetry.actorMode === 'explorer'}
            pois={siteConfig.pois}
            discoveredPoiIds={discoveredPoiIds}
            collectedSampleIds={collectedSampleIds}
            landforms={siteConfig.landforms.map((lf) => ({
              id: lf.id,
              x: lf.x,
              z: lf.z,
              radius: Math.max(lf.radiusX, lf.radiusZ),
              label: lf.label,
            }))}
            obstacles={obstacles}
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
          className="pointer-events-auto fixed top-24 right-3 sm:right-4 z-30 w-80 rounded-lg border border-amber-500/45 bg-[#080C15]/95 p-4 space-y-2.5 shadow-xl"
          data-testid="earth-optional-mission-panel"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] text-amber-400">{siteConfig.mission.subtitle}</p>
              <h3 className="font-display text-sm font-bold text-white">
                MISIÓN: {siteConfig.mission.title}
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
              <span>1. Localizar una formación geológica</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasReachedPoiZone ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <span>2. Llegar con el vehículo 4x4</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasParkedAtPoi || hasDismountedAtPoi ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <span>3. Estacionar (detener con Espacio)</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasDismountedAtPoi || telemetry?.actorMode === 'explorer'
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>4. Bajar del vehículo [F]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  hasInspectedRock || collectedSampleIds.length > 0
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>5. Investigar una roca o depósito [E]</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  collectedSampleIds.length > 0 ? 'text-emerald-400' : 'text-slate-600'
                }`}
              />
              <span>6. Recoger una muestra</span>
            </li>
            <li className="flex items-center gap-2 text-slate-200">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  siteNotes.length > 0 || collectedSampleIds.length > 0
                    ? 'text-emerald-400'
                    : 'text-slate-600'
                }`}
              />
              <span>7. Registrar el descubrimiento en el diario</span>
            </li>
          </ul>
          <p className="text-[11px] text-slate-400">
            Completamente opcional: puedes recorrer {siteConfig.name} libremente en todo momento.
          </p>
        </aside>
      )}

      {/* Top-Center Toast */}
      {toastMsg && (
        <div
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 rounded-md border border-amber-500/50 bg-[#080C15]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-lg"
          data-testid="earth-toast"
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
              data-testid="earth-egg-prompt"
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
              data-testid="earth-foot-prompt"
              onClick={() => setActiveFootModal(nearestFootActivity.item)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-emerald-400/80 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 shadow-lg"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>[E] Inspección a pie: {nearestFootActivity.item.zoneLabel}</span>
            </button>
          )}

          {telemetry.canInteractPoi && telemetry.nearestPoi && (
            <button
              type="button"
              data-testid="earth-interact-prompt"
              onClick={() => handleInteractRequest(telemetry)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-emerald-400/70 bg-[#06070B]/92 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 shadow-lg"
            >
              <Hand className="h-3.5 w-3.5" />
              <span>[E] Investigar {telemetry.nearestPoi.rockTitle}</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile Touch Virtual Joystick & Controls */}
      {isTouchViewport &&
        state.controlSettings.touchControlsEnabled &&
        telemetry && (
          <EarthTouchControls
            actorMode={telemetry.actorMode}
            canDismount={telemetry.canDismount}
            canBoardVehicle={telemetry.canBoardVehicle}
            canInteractPoi={telemetry.canInteractPoi || canInteractFoot || canInteractEgg}
            isSprinting={telemetry.isSprinting}
            isCrouching={telemetry.isCrouching}
            onJoystickChange={(jx, jy) => worldRef.current?.setTouchJoystick(jx, jy)}
            onBrakeChange={(b) => worldRef.current?.setTouchBrake(b)}
            onSprintChange={(s) => worldRef.current?.setTouchSprint(s)}
            onJumpChange={(j) => worldRef.current?.setTouchJump(j)}
            onCrouchChange={(c) => worldRef.current?.setTouchCrouch(c)}
            onCameraDrag={(dx, dy) => worldRef.current?.nudgeCamera(dx, dy)}
            onToggleVehicle={() => worldRef.current?.toggleEnterExitVehicle()}
            onInteract={() => handleInteractRequest(telemetry)}
            onCycleCamera={() => worldRef.current?.cycleCameraMode()}
          />
        )}

      {/* Modals */}
      {activeOverlay === 'map' && telemetry && (
        <EarthMapModal
          siteConfig={siteConfig}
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
            const p = siteConfig.pois.find((item) => item.id === id);
            if (p) showToast(`Destino fijado en brújula: ${p.name}`);
          }}
          onSetCustomWaypoint={handleSetCustomWaypoint}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {(activeOverlay === 'instruments' || activeOverlay === 'journal') && telemetry && (
        <EarthInstrumentsJournalModal
          initialTab={activeOverlay}
          siteConfig={siteConfig}
          siteDoc={siteDoc}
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
        <EarthSampleInspectionModal
          siteName={localizeGameText(siteConfig.name)}
          poi={inspectingPoi}
          alreadyCollected={collectedSampleIds.includes(inspectingPoi.id)}
          isExplorerOnFoot={telemetry?.actorMode === 'explorer'}
          infoDensity={effectiveDensity}
          onCollectSample={handleCollectSample}
          onClose={() => setInspectingPoi(null)}
        />
      )}

      {activeFootModal && (
        <FootActivityModal
          siteName={localizeGameText(siteConfig.name)}
          activity={activeFootModal}
          alreadyDone={completedFootIds.includes(activeFootModal.id)}
          isOnFoot={telemetry?.actorMode === 'explorer'}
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
        <EarthPauseModal
          siteId={siteConfig.id}
          siteName={localizeGameText(siteConfig.name)}
          controlSettings={state.controlSettings}
          infoDensity={effectiveDensity}
          onChangeInfoDensity={onChangeInfoDensity}
          onUpdateControlSettings={(next) =>
            onChangeState((prev) => ({ ...prev, controlSettings: next }))
          }
          onResetVehicle={() => worldRef.current?.resetVehicle()}
          onOpenMap={() => setActiveOverlay('map')}
          onOpenJournal={() => setActiveOverlay('journal')}
          onSaveProgress={() => onChangeState((prev) => ({ ...prev }))}
          missionTitle={siteConfig.mission.title}
          missionObjectives={[
            { label: uiText('Localizar una formación geológica', 'Locate a geological formation'), done: discoveredPoiIds.length > 0 || hasReachedPoiZone },
            { label: uiText('Estacionar y bajar del vehículo [F]', 'Park and exit the vehicle [F]'), done: hasDismountedAtPoi || telemetry?.actorMode === 'explorer' },
            { label: uiText('Investigar formación y recolectar muestra [E]', 'Investigate formation and collect a sample [E]'), done: hasInspectedRock || collectedSampleIds.length > 0 },
            { label: uiText('Registrar hallazgo en el Diario', 'Log the discovery in the Journal'), done: siteNotes.length > 0 || collectedSampleIds.length > 0 },
          ]}
          onResume={() => setActiveOverlay(null)}
          onExitToHub={onExitSite}
          onSwitchToInfoMode={onSwitchToInfoMode}
        />
      )}
    </div>
  );
}
