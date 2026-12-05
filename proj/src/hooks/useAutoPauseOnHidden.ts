import { useEffect, useRef } from 'react';

/**
 * Calls `onHidden` when the browser tab becomes hidden (user switches tab or minimizes the window).
 * Used by the exploration games so that the simulation (oxygen, battery, physics) does not keep
 * running while the player is away. The callback is read through a ref, so it always sees the latest
 * state without re-subscribing the listener.
 */
export function useAutoPauseOnHidden(onHidden: () => void): void {
  const callbackRef = useRef(onHidden);
  callbackRef.current = onHidden;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      if (document.hidden) callbackRef.current();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);
}
