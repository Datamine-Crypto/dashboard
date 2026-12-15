/**
 * Settings of the live (real time) layer of the Liquidity Dashboard.
 *
 * The live layer shows the dashboard as if a new block arrives every 12 seconds: balances
 * that grow between blocks, multiplier bars, validator milestones and an activity feed.
 * Every number that controls timing, thresholds or limits is named here.
 */

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** Ethereum block time in seconds (one slot). */
const BLOCK_TIME_SECONDS = 12;

const BLOCKS_PER_DAY = (HOURS_PER_DAY * MINUTES_PER_HOUR * SECONDS_PER_MINUTE) / BLOCK_TIME_SECONDS;
const DAYS_PER_WEEK = 7;
const DAYS_PER_YEAR = 365;
const MONTHS_PER_YEAR = 12;

export const liveDashboardConfig = {
	time: {
		millisecondsPerSecond: MILLISECONDS_PER_SECOND,
		secondsPerMinute: SECONDS_PER_MINUTE,
		minutesPerHour: MINUTES_PER_HOUR,
		hoursPerDay: HOURS_PER_DAY,
	},

	block: {
		/** Time between two blocks. All real time estimates use this value. */
		timeMs: BLOCK_TIME_SECONDS * MILLISECONDS_PER_SECOND,
		blocksPerDay: BLOCKS_PER_DAY,
		blocksPerYear: BLOCKS_PER_DAY * DAYS_PER_YEAR,
		/**
		 * How many blocks the growing balance can run ahead of the last block the dashboard received.
		 * The estimate stops after this many blocks so a lost connection does not show a wrong balance.
		 */
		maxProjectedBlocks: 5,
	},

	ticker: {
		/** How often the growing numbers are redrawn. */
		redrawIntervalMs: 100,
		/** Decimals of the growing USD amount. More decimals are used when the gain per second is small. */
		minUsdDecimals: 2,
		maxUsdDecimals: 10,
		/** The last digit of the growing USD amount changes at least one time in this number of seconds. */
		lastDigitMaxChangeSeconds: 3,
	},

	/** Fixed-point precision of the smart contract multipliers (10000 = 1x). */
	contractMultiplierPrecision: 10000,
	/** The time bonus goes from 1x to this value. */
	minTimeMultiplier: 1,
	maxTimeMultiplier: 3,
	/** Token amounts of the smart contracts have 18 decimals. USDC has 6. */
	tokenDecimals: 18,
	usdcDecimals: 6,

	events: {
		/** Events kept for each address. Older events are removed. */
		maxStoredEvents: 60,
		/** Events shown in the feed before "Show more". */
		maxVisibleEvents: 6,
		/** Addresses kept in the browser storage. The address that was seen longest ago is removed first. */
		maxStoredAddresses: 10,
		/** A gap between two visits longer than this is shown as "While you were away". */
		awayThresholdMs: 5 * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND,
		/** The ETH price must move this much (percent) from the last reported price to make an event. */
		ethPriceChangePercent: 0.5,
		/** The mintable token price must move this much (percent) from the last reported price to make an event. */
		tokenPriceChangePercent: 1,
		/** A pool reserve must change this much (percent) to make an event. This removes rounding dust. */
		poolReserveChangePercent: 0.001,
		/** The burn multiplier must move this much (in "x") from the last reported value to make an event. */
		burnMultiplierChange: 0.01,
		/** The network burned amount must grow this much (percent) to make an event. */
		networkBurnChangePercent: 0.0001,
		/** Smallest token amount that counts as a change. Smaller differences are float rounding. */
		minTokenChange: 1e-9,
	},

	storage: {
		/** localStorage key of the persisted live dashboard state. */
		key: 'liveDashboard',
		/** Version 2: event texts show USD only. Events of an older version are removed on load. */
		version: 2,
	},

	milestones: {
		blocksPerDay: BLOCKS_PER_DAY,
		blocksPerWeek: BLOCKS_PER_DAY * DAYS_PER_WEEK,
		blocksPerMonth: (BLOCKS_PER_DAY * DAYS_PER_YEAR) / MONTHS_PER_YEAR,
		monthsPerYear: MONTHS_PER_YEAR,
		/** Milestones are generated up to this validator age. */
		maxYears: 30,
		/** Milestones shown on the journey track before and after the current position. */
		visibleReachedCount: 2,
		visibleUpcomingCount: 4,
	},

	character: {
		/** Size on screen of one pixel of the pixel art character, on small and on larger screens. */
		pixelSizeXsPx: 2,
		pixelSizeSmPx: 3,
		/** Validator age (months) at which the character gets its later outfit upgrades. */
		capeTierMonths: 1,
		crownTierMonths: 6,
		auraTierMonths: 12,
		strongAuraTierMonths: 24,
		/**
		 * The burn multiplier gives the pickaxe. Each value is the share of the maximum burn
		 * multiplier at which the validator gets that pickaxe (0.5 of a 10x maximum is 5x).
		 */
		pickaxeMinShareOfMaxBurnMultiplier: {
			wood: 0,
			stone: 0.15,
			copper: 0.3,
			iron: 0.5,
			gold: 0.7,
			diamond: 0.9,
			legendary: 1,
		},
	},

	animation: {
		/** One swing of the pickaxe of the validator character: lift, then hit. */
		pickaxeSwingDurationMs: 1000,
		/** One on and off cycle of a sparkle on the best pickaxes. */
		sparkleDurationMs: 1200,
		/** One cycle of the glow around a high level character. */
		auraPulseDurationMs: 2600,
		/** One cycle of the "live" status dot. */
		pulseDurationMs: 2000,
		/** One turn of the recompounding icon. */
		spinDurationMs: 3000,
		/** The "+ amount" label that floats up when a block arrives. */
		gainFloatDurationMs: 2400,
		/** A new event slides into the feed. */
		eventEnterDurationMs: 600,
		/** The light that moves over progress bars. */
		shimmerDurationMs: 2400,
		/** Progress bars move to their new width in this time. */
		progressTransitionMs: 800,
	},
} as const;
