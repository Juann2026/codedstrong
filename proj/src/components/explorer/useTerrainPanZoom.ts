import { useCallback, useRef, useState } from 'react';
import type React from 'react';

export function useTerrainPanZoom(isWidePanorama: boolean | undefined, measureMode: boolean) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const handleZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.6, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (measureMode) return;
      if (zoom <= 1 && !isWidePanorama) return;
      setIsDragging(true);
      dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    },
    [measureMode, zoom, isWidePanorama, pan.x, pan.y],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const limit = zoom > 1 ? 260 * (zoom - 1) : 120;
      setPan({
        x: Math.max(-limit, Math.min(limit, dragStartRef.current.panX + dx)),
        y: Math.max(-limit * 0.6, Math.min(limit * 0.6, dragStartRef.current.panY + dy)),
      });
    },
    [isDragging, zoom],
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  return {
    zoom,
    pan,
    handleZoom,
    resetView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
