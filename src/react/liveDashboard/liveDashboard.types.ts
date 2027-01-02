/**
 * What the dashboard knows at one block, as plain numbers.
 *
 * Token amounts are stored as numbers (not bigint) so the snapshot can be saved in localStorage
 * and compared with the next snapshot. The live layer only uses them for display and for
 * finding changes, so float precision is sufficient.
 */
export interface LiveSnapshot {
	/** `${ecosystem}:${address}` of the address that is shown on the dashboard. */
	key: string;
	/** Wall-clock time when the snapshot was made. */
	timestampMs: number;
	blockNumber: number;

	// --- The world ---
	ethPriceUsd: number;
	mintableTokenPriceUsd: number;
	/** ETH in the mintable token liquidity pool. */
	poolEthAmount: number;
	/** Mintable tokens in the mintable token liquidity pool. */
	poolMintableTokenAmount: number;
	/** Mintable tokens burned by all validators. */
	networkBurnedAmount: number;

	// --- The validator ---
	/** True when the address has tokens locked in a validator. */
	isValidator: boolean;
	/** True when the Automatic Recompounding smart contract is the minter and it is not paused. */
	isAutomaticRecompoundingActive: boolean;
	lockedAmount: number;
	/** Mintable tokens burned to this validator (lifetime). */
	burnedAmount: number;
	/** Mintable tokens that the validator generated and did not mint yet. */
	unmintedAmount: number;
	/** Mintable tokens that the validator generates each block with its current multipliers. */
	mintPerBlockAmount: number;
	/** 1 = 1x. */
	burnMultiplier: number;
	/** 1 = 1x. */
	timeMultiplier: number;
	/** Block when the validator was started. */
	lockBlockNumber: number;
	lastMintBlockNumber: number;
	/** Journey level of the validator (see milestones). */
	level: number;
}

/** Last values that were reported as an event. Slow changes are measured from these values. */
export interface LiveBaselines {
	ethPriceUsd: number;
	mintableTokenPriceUsd: number;
	burnMultiplier: number;
}

export enum LiveEventType {
	Away = 'Away',
	EthPrice = 'EthPrice',
	TokenPrice = 'TokenPrice',
	PoolBuy = 'PoolBuy',
	PoolSell = 'PoolSell',
	PoolLiquidityAdded = 'PoolLiquidityAdded',
	PoolLiquidityRemoved = 'PoolLiquidityRemoved',
	Minted = 'Minted',
	Recompounded = 'Recompounded',
	Burned = 'Burned',
	BurnMultiplier = 'BurnMultiplier',
	TimeBonusFull = 'TimeBonusFull',
	NetworkBurn = 'NetworkBurn',
	LevelUp = 'LevelUp',
}

/** Decides the color of an event. */
export enum LiveEventTone {
	Positive = 'Positive',
	Negative = 'Negative',
	Neutral = 'Neutral',
	Milestone = 'Milestone',
}

export interface LiveEvent {
	id: string;
	type: LiveEventType;
	tone: LiveEventTone;
	timestampMs: number;
	blockNumber: number;
	/** True when the change occurred between two visits. */
	isWhileAway: boolean;
	/**
	 * The texts are saved in the browser. A money amount in them is a USD placeholder
	 * (`getUsdAmountPlaceholder`), not a formatted amount. `LiveEventItem` formats it.
	 */
	title: string;
	detail: string;
}

/** One step of the validator journey. */
export interface Milestone {
	/** Validator age (blocks since the validator started) at which the milestone is reached. */
	blocks: number;
	label: string;
	/** Major milestones (full time bonus, each year) are highlighted. */
	isMajor: boolean;
}

export interface JourneyProgress {
	/** Level 1 is a new validator. Each reached milestone adds one level. */
	level: number;
	/** Label of the last reached milestone, or of the start. */
	currentLabel: string;
	/** Next milestone. Null when all milestones are reached. */
	nextMilestone: Milestone | null;
}

/** Names that event texts need. */
export interface LiveTokenNames {
	mintableTokenShortName: string;
	lockableTokenShortName: string;
}
