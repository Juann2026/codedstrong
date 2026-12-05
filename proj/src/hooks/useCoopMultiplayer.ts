import { useCallback, useEffect, useRef, useState } from 'react';
import type { CoopPeerState } from '../types/coop';

interface UseCoopMultiplayerOptions {
  siteId: string;
  explorerName: string;
  accentColor: string;
}

function parseHexColor(color: string): number {
  const clean = color.replace(/^#/, '');
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0x38bdf8;
}

export function useCoopMultiplayer({
  siteId,
  explorerName,
  accentColor,
}: UseCoopMultiplayerOptions) {
  const [roomId, setRoomId] = useState('PUBLIC-ALPHA');
  const [connected, setConnected] = useState(false);
  const [peers, setPeers] = useState<CoopPeerState[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const activeRoomRef = useRef<string>('PUBLIC-ALPHA');
  const peerIdRef = useRef<string>(
    `peer-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-3)}`,
  );
  const lastSendAtRef = useRef(0);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'leave', room: activeRoomRef.current }));
        }
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    setConnected(false);
    setPeers([]);
  }, []);

  const connect = useCallback(
    (targetRoom?: string) => {
      if (typeof window === 'undefined') return;
      disconnect();
      const activeRoom =
        (targetRoom ?? roomId)
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '')
          .slice(0, 20) || 'PUBLIC-ALPHA';
      activeRoomRef.current = activeRoom;
      setRoomId(activeRoom);
      setErrorMsg(null);

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/coop`;

      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          setConnected(true);
          ws.send(
            JSON.stringify({
              type: 'join',
              room: activeRoom,
              peer: {
                id: peerIdRef.current,
                name: explorerName,
                accentHex: parseHexColor(accentColor),
                destinationId: siteId,
                actorMode: 'vehicle',
                x: 0,
                y: 0,
                z: 0,
                yaw: 0,
              },
            }),
          );
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data)) as {
              type?: string;
              peers?: CoopPeerState[];
            };
            if (msg.type === 'peers' && Array.isArray(msg.peers)) {
              setPeers(msg.peers.filter((p) => p.id !== peerIdRef.current));
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onerror = () => {
          setErrorMsg('WebSocket co-op unavailable');
        };

        ws.onclose = () => {
          setConnected(false);
          setPeers([]);
        };
      } catch {
        setErrorMsg('WebSocket initialization failed');
        setConnected(false);
      }
    },
    [accentColor, disconnect, explorerName, roomId, siteId],
  );

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const sendState = useCallback(
    (pose: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      controlMode: 'vehicle' | 'foot';
    }) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const now = performance.now();
      if (now - lastSendAtRef.current < 150) return;
      lastSendAtRef.current = now;

      const actorMode: CoopPeerState['actorMode'] =
        pose.controlMode === 'foot'
          ? siteId === 'moon'
            ? 'astronaut'
            : 'explorer'
          : siteId === 'moon'
            ? 'lrv'
            : siteId === 'mars'
              ? 'rover'
              : 'vehicle';

      ws.send(
        JSON.stringify({
          type: 'state',
          room: activeRoomRef.current,
          peer: {
            id: peerIdRef.current,
            name: explorerName,
            accentHex: parseHexColor(accentColor),
            destinationId: siteId,
            actorMode,
            x: Number(pose.x.toFixed(2)),
            y: Number(pose.y.toFixed(2)),
            z: Number(pose.z.toFixed(2)),
            yaw: Number(pose.yaw.toFixed(3)),
            updatedAt: Date.now(),
          },
        }),
      );
    },
    [accentColor, explorerName, siteId],
  );

  return {
    roomId,
    setRoomId,
    connected,
    peers,
    errorMsg,
    connect,
    disconnect,
    sendState,
  };
}
