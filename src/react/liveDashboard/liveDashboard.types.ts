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
	/** 0 to 1, from the last reached milestone to the next one. */
	progressToNext: number;
	blocksToNext: number;
	/** Milestones around the current position, for the journey track. */
	visibleMilestones: { milestone: Milestone; isReached: boolean }[];
}

/** Names that event texts need. */
export interface LiveTokenNames {
	mintableTokenShortName: string;
	lockableTokenShortName: string;
}

/** Material of the pickaxe of the validator character. The values match the theme color keys. */
export enum PickaxeMaterial {
	Wood = 'wood',
	Stone = 'stone',
	Copper = 'copper',
	Iron = 'iron',
	Gold = 'gold',
	Diamond = 'diamond',
	Legendary = 'legendary',
}

/** Form of the pickaxe head. A better pickaxe has a larger head. */
export enum PickaxeShape {
	/** A small head with one point. */
	Crude = 'Crude',
	/** A head with two points. */
	Standard = 'Standard',
	/** A large head with two points and a center piece. */
	Grand = 'Grand',
}

/** One pickaxe of the validator character. The burn multiplier of the validator selects it. */
export interface PickaxeTier {
	material: PickaxeMaterial;
	/** For example "Gold Pickaxe". */
	name: string;
	shape: PickaxeShape;
	/** Share of the maximum burn multiplier at which the validator gets this pickaxe. */
	minShareOfMaxBurnMultiplier: number;
	/** The head has a white highlight. */
	hasShine: boolean;
	/** Number of sparkles that go on and off around the head. */
	sparkleCount: number;
}

export interface PickaxeProgress {
	tier: PickaxeTier;
	/** Null when the validator has the best pickaxe. */
	nextTier: PickaxeTier | null;
	/** Burn multiplier that gives the next pickaxe. Null when there is no next pickaxe. */
	nextTierBurnMultiplier: number | null;
}

/** What the validator character has on its head. */
export enum CharacterHeadgear {
	None = 'None',
	Cap = 'Cap',
	Helmet = 'Helmet',
	/** A helmet with a lamp. */
	LampHelmet = 'LampHelmet',
	Crown = 'Crown',
}

/** The glow around a high level character. */
export enum CharacterAura {
	None = 'None',
	Normal = 'Normal',
	Strong = 'Strong',
}

/** One outfit of the validator character. The character gets a better outfit as the validator ages. */
export interface CharacterTier {
	/** Validator age (blocks) at which the character gets this outfit. */
	minBlocks: number;
	/** Rank of the character, for example "Master Miner". */
	name: string;
	/** The milestone that gives this outfit, for example "Week 1". */
	unlockLabel: string;
	/** What this outfit adds, for example "a helmet". Empty for the first outfit. */
	upgrade: string;
	headgear: CharacterHeadgear;
	hasCape: boolean;
	aura: CharacterAura;
}

export interface CharacterProgress {
	tier: CharacterTier;
	/** Null when the character has its last outfit. */
	nextTier: CharacterTier | null;
}

/**
 * One piece of pixel art. Each string is one row and each character is one pixel.
 * A character is a key of the palette that the sprite is drawn with. A `.` is an empty pixel.
 */
export interface PixelSprite {
	/** Position of the top left pixel in the scene, in pixels of the pixel art. */
	x: number;
	y: number;
	rows: string[];
}

/** Maps the characters of a sprite to colors. */
export type SpritePalette = Record<string, string>;

/** A horizontal run of pixels of one color. A sprite is drawn as a list of runs. */
export interface SpriteRun {
	x: number;
	y: number;
	width: number;
	paletteKey: string;
}
