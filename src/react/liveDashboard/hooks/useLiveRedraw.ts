import { useEffect } from 'react';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';

/**
 * Calls `redraw` many times each second while the component is mounted.
 *
 * Growing numbers write their text directly to a DOM element in `redraw`. They do not use
 * React state, so a number that changes ten times each second does not render React again.
 *
 * @param redraw Must be stable (wrap it in `useCallback`). It receives the current time in ms.
 */
export const useLiveRedraw = (redraw: (nowMs: number) => void) => {
	useEffect(() => {
		redraw(Date.now());
		const intervalId = setInterval(() => redraw(Date.now()), liveDashboardConfig.ticker.redrawIntervalMs);
		return () => clearInterval(intervalId);
	}, [redraw]);
};
