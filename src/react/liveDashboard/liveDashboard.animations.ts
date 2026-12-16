import { keyframes } from '@mui/material/styles';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';

const { animation: animationConfig } = liveDashboardConfig;

/** Largest scale of the "live" status dot ring. */
const PULSE_RING_SCALE = 2.6;
/** How far (px) the "+ amount" label moves up. */
const GAIN_FLOAT_DISTANCE_PX = 28;
/** How far (px) a new event moves in from the side. */
const EVENT_ENTER_DISTANCE_PX = 24;

const pulseRingKeyframes = keyframes`
	0% { transform: scale(1); opacity: 0.7; }
	100% { transform: scale(${PULSE_RING_SCALE}); opacity: 0; }
`;

const spinKeyframes = keyframes`
	from { transform: rotate(0deg); }
	to { transform: rotate(360deg); }
`;

const gainFloatKeyframes = keyframes`
	0% { transform: translateY(0); opacity: 0; }
	15% { opacity: 1; }
	100% { transform: translateY(-${GAIN_FLOAT_DISTANCE_PX}px); opacity: 0; }
`;

const eventEnterKeyframes = keyframes`
	from { transform: translateX(-${EVENT_ENTER_DISTANCE_PX}px); opacity: 0; }
	to { transform: translateX(0); opacity: 1; }
`;

const shimmerKeyframes = keyframes`
	from { transform: translateX(-100%); }
	to { transform: translateX(100%); }
`;

/** Media query of users who asked the operating system for less motion. */
export const REDUCED_MOTION_QUERY = '@media (prefers-reduced-motion: reduce)';

/**
 * Ready-to-use `animation` values of the live dashboard.
 * Components use these and do not define their own keyframes or durations.
 */
export const liveAnimations = {
	pulseRing: `${pulseRingKeyframes} ${animationConfig.pulseDurationMs}ms ease-out infinite`,
	spin: `${spinKeyframes} ${animationConfig.spinDurationMs}ms linear infinite`,
	gainFloat: `${gainFloatKeyframes} ${animationConfig.gainFloatDurationMs}ms ease-out forwards`,
	eventEnter: `${eventEnterKeyframes} ${animationConfig.eventEnterDurationMs}ms ease-out`,
	shimmer: `${shimmerKeyframes} ${animationConfig.shimmerDurationMs}ms linear infinite`,
} as const;

/** `transition` value of progress bars that move to a new width. */
export const progressTransition = `width ${animationConfig.progressTransitionMs}ms ease-out`;
