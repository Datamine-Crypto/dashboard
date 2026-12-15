import { keyframes } from '@mui/material/styles';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';

const { animation: animationConfig } = liveDashboardConfig;

/** Largest scale of the "live" status dot ring. */
const PULSE_RING_SCALE = 2.6;
/** How far (px) the "+ amount" label moves up. */
const GAIN_FLOAT_DISTANCE_PX = 28;
/** How far (px) a new event moves in from the side. */
const EVENT_ENTER_DISTANCE_PX = 24;

/**
 * The pixel art character moves in whole steps (no in-between positions), as pixel art does.
 * A swing has two frames: the pickaxe is up, then it turns a quarter and hits the rock.
 */
const PICKAXE_HIT_DEG = 90;
/** Point of the swing (percent) at which the pickaxe hits, and at which the sparks go off. */
const PICKAXE_HIT_AT_PERCENT = 60;
const SPARKS_END_AT_PERCENT = 80;
/** How far (in pixels of the pixel art) the miner moves down with the hit. */
const MINER_HIT_DROP_PX = 1;
/** Point of the sparkle cycle (percent) at which a sparkle goes off. */
const SPARKLE_OFF_AT_PERCENT = 50;
/** Opacity of the character glow at its weakest and strongest point. */
const AURA_MIN_OPACITY = 0.1;
const AURA_MAX_OPACITY = 0.3;

const pickaxeSwingKeyframes = keyframes`
	0% { transform: rotate(0deg); }
	${PICKAXE_HIT_AT_PERCENT}%, 100% { transform: rotate(${PICKAXE_HIT_DEG}deg); }
`;

const minerHitKeyframes = keyframes`
	0% { transform: translateY(0); }
	${PICKAXE_HIT_AT_PERCENT}%, 100% { transform: translateY(${MINER_HIT_DROP_PX}px); }
`;

const hitSparksKeyframes = keyframes`
	0% { opacity: 0; }
	${PICKAXE_HIT_AT_PERCENT}% { opacity: 1; }
	${SPARKS_END_AT_PERCENT}%, 100% { opacity: 0; }
`;

const sparkleKeyframes = keyframes`
	0% { opacity: 1; }
	${SPARKLE_OFF_AT_PERCENT}%, 100% { opacity: 0; }
`;

const auraPulseKeyframes = keyframes`
	0%, 100% { opacity: ${AURA_MIN_OPACITY}; }
	50% { opacity: ${AURA_MAX_OPACITY}; }
`;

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
	pickaxeSwing: `${pickaxeSwingKeyframes} ${animationConfig.pickaxeSwingDurationMs}ms step-end infinite`,
	minerHit: `${minerHitKeyframes} ${animationConfig.pickaxeSwingDurationMs}ms step-end infinite`,
	hitSparks: `${hitSparksKeyframes} ${animationConfig.pickaxeSwingDurationMs}ms step-end infinite`,
	sparkle: `${sparkleKeyframes} ${animationConfig.sparkleDurationMs}ms step-end infinite`,
	auraPulse: `${auraPulseKeyframes} ${animationConfig.auraPulseDurationMs}ms ease-in-out infinite`,
} as const;

/** Delay of the second sparkle, so the two sparkles of a pickaxe go on in turn. */
export const secondSparkleDelay = `-${animationConfig.sparkleDurationMs / 2}ms`;

/** `transition` value of progress bars that move to a new width. */
export const progressTransition = `width ${animationConfig.progressTransitionMs}ms ease-out`;
