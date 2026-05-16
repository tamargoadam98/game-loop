import { useRef, useCallback } from 'react';

export function useDwellTracker(onImpression) {
  const startTime = useRef(null);
  const currentGameId = useRef(null);

  const startTracking = useCallback((gameId) => {
    currentGameId.current = gameId;
    startTime.current = Date.now();
  }, []);

  const stopTracking = useCallback(() => {
    if (startTime.current === null || currentGameId.current === null) return;
    const dwell = Date.now() - startTime.current;
    if (dwell > 2000) {
      onImpression({ game_id: currentGameId.current, dwell_time: dwell });
    }
    startTime.current = null;
    currentGameId.current = null;
  }, [onImpression]);

  return { startTracking, stopTracking };
}
