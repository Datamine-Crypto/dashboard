import { getUsdAmountPlaceholder } from '@/currency/helpers/currencyText';
import {
	formatDuration,
	formatMultiplier,
	formatNumber,
	formatPercent,
} from '@/react/liveDashboard/helpers/formatting';
import { getJourneyProgress } from '@/react/liveDashboard/helpers/milestones';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import {
	LiveBaselines,
	LiveEvent,
	LiveEventTone,
	LiveEventType,
	LiveSnapshot,
	LiveTokenNames,
} from '@/react/liveDashboard/liveDashboard.types';

const { events: eventConfig, maxTimeMultiplier } = liveDashboardConfig;

const PERCENT = 100;
const ETH_PRICE_DECIMALS = 2;
const TOKEN_PRICE_DECIMALS = 4;

/**
 * Event texts are saved in the browser, so they do not contain formatted money amounts. Each
 * amount is a placeholder with the USD amount (see `src/currency/helpers/currencyText.ts`).
 * `LiveEventItem` formats it in USD when the event is shown.
 */
const getMoneyText = getUsdAmountPlaceholder;

interface DetectionContext {
	previousSnapshot: LiveSnapshot;
	currentSnapshot: LiveSnapshot;
	baselines: LiveBaselines;
	tokenNames: LiveTokenNames;
}

/** An event before it gets its id, time and block. */
type EventDraft = Pick<LiveEvent, 'type' | 'tone' | 'title' | 'detail'>;

/** Change from one value to the next, in percent of the first value. */
const getChangePercent = (previousValue: number, currentValue: number) => {
	if (previousValue <= 0) {
		return 0;
	}
	return ((currentValue - previousValue) / previousValue) * PERCENT;
};

/**
 * USD value of a mintable token amount at the current price.
 * The live dashboard shows money amounts only. It does not show token amounts.
 */
const getMintableUsd = (amount: number, snapshot: LiveSnapshot) => Math.abs(amount) * snapshot.mintableTokenPriceUsd;

/** USD value of an ETH amount at the current price. */
const getEthUsd = (amount: number, snapshot: LiveSnapshot) => Math.abs(amount) * snapshot.ethPriceUsd;

/** Builds the starting baselines from the first snapshot of an address. */
export const getBaselinesFromSnapshot = (snapshot: LiveSnapshot): LiveBaselines => ({
	ethPriceUsd: snapshot.ethPriceUsd,
	mintableTokenPriceUsd: snapshot.mintableTokenPriceUsd,
	burnMultiplier: snapshot.burnMultiplier,
});

/** ETH price moved away from the last reported price. */
const detectEthPrice = ({ currentSnapshot, baselines }: DetectionContext): EventDraft[] => {
	const changePercent = getChangePercent(baselines.ethPriceUsd, currentSnapshot.ethPriceUsd);
	if (Math.abs(changePercent) < eventConfig.ethPriceChangePercent) {
		return [];
	}
	const isUp = changePercent > 0;
	return [
		{
			type: LiveEventType.EthPrice,
			tone: isUp ? LiveEventTone.Positive : LiveEventTone.Negative,
			title: `Ethereum price went ${isUp ? 'up' : 'down'} ${formatPercent(Math.abs(changePercent))}`,
			detail: `ETH is now ${getMoneyText(currentSnapshot.ethPriceUsd, ETH_PRICE_DECIMALS)}.`,
		},
	];
};

/** Mintable token price moved away from the last reported price. */
const detectTokenPrice = ({ currentSnapshot, baselines, tokenNames }: DetectionContext): EventDraft[] => {
	const changePercent = getChangePercent(baselines.mintableTokenPriceUsd, currentSnapshot.mintableTokenPriceUsd);
	if (Math.abs(changePercent) < eventConfig.tokenPriceChangePercent) {
		return [];
	}
	const isUp = changePercent > 0;
	return [
		{
			type: LiveEventType.TokenPrice,
			tone: isUp ? LiveEventTone.Positive : LiveEventTone.Negative,
			title: `${tokenNames.mintableTokenShortName} price went ${isUp ? 'up' : 'down'} ${formatPercent(Math.abs(changePercent))}`,
			detail: `${tokenNames.mintableTokenShortName} is now ${getMoneyText(currentSnapshot.mintableTokenPriceUsd, TOKEN_PRICE_DECIMALS)}.`,
		},
	];
};

/**
 * The liquidity pool changed. The direction of both reserves tells what occurred:
 * ETH in and tokens out is a buy, ETH out and tokens in is a sell,
 * both in is added liquidity, both out is removed liquidity.
 */
const detectPoolChange = ({ previousSnapshot, currentSnapshot, tokenNames }: DetectionContext): EventDraft[] => {
	const ethChange = currentSnapshot.poolEthAmount - previousSnapshot.poolEthAmount;
	const tokenChange = currentSnapshot.poolMintableTokenAmount - previousSnapshot.poolMintableTokenAmount;
	const ethChangePercent = Math.abs(getChangePercent(previousSnapshot.poolEthAmount, currentSnapshot.poolEthAmount));
	const tokenChangePercent = Math.abs(
		getChangePercent(previousSnapshot.poolMintableTokenAmount, currentSnapshot.poolMintableTokenAmount)
	);
	if (
		ethChangePercent < eventConfig.poolReserveChangePercent &&
		tokenChangePercent < eventConfig.poolReserveChangePercent
	) {
		return [];
	}

	const { mintableTokenShortName } = tokenNames;
	const ethUsd = getEthUsd(ethChange, currentSnapshot);
	const tradeText = getMoneyText(ethUsd);
	const liquidityText = getMoneyText(ethUsd + getMintableUsd(tokenChange, currentSnapshot));
	const poolUsd =
		getEthUsd(currentSnapshot.poolEthAmount, currentSnapshot) +
		getMintableUsd(currentSnapshot.poolMintableTokenAmount, currentSnapshot);
	const poolText = `The pool now holds ${getMoneyText(poolUsd)}.`;

	if (ethChange > 0 && tokenChange < 0) {
		return [
			{
				type: LiveEventType.PoolBuy,
				tone: LiveEventTone.Positive,
				title: `${tradeText} of ${mintableTokenShortName} bought from the pool`,
				detail: poolText,
			},
		];
	}
	if (ethChange < 0 && tokenChange > 0) {
		return [
			{
				type: LiveEventType.PoolSell,
				tone: LiveEventTone.Negative,
				title: `${tradeText} of ${mintableTokenShortName} sold to the pool`,
				detail: poolText,
			},
		];
	}
	if (ethChange >= 0 && tokenChange >= 0) {
		return [
			{
				type: LiveEventType.PoolLiquidityAdded,
				tone: LiveEventTone.Positive,
				title: `The ${mintableTokenShortName} liquidity pool grew`,
				detail: `${liquidityText} was added. ${poolText}`,
			},
		];
	}
	return [
		{
			type: LiveEventType.PoolLiquidityRemoved,
			tone: LiveEventTone.Negative,
			title: `Liquidity left the ${mintableTokenShortName} pool`,
			detail: `${liquidityText} was removed. ${poolText}`,
		},
	];
};

/** The validator minted, was recompounded, or received a burn. */
const detectValidatorActivity = ({ previousSnapshot, currentSnapshot, tokenNames }: DetectionContext): EventDraft[] => {
	if (!currentSnapshot.isValidator || !previousSnapshot.isValidator) {
		return [];
	}
	const { mintableTokenShortName } = tokenNames;
	const burnedChange = currentSnapshot.burnedAmount - previousSnapshot.burnedAmount;
	const hasBurn = burnedChange > eventConfig.minTokenChange;
	const hasMint = currentSnapshot.lastMintBlockNumber > previousSnapshot.lastMintBlockNumber;
	const burnText = getMoneyText(getMintableUsd(burnedChange, currentSnapshot));

	if (hasMint && hasBurn && previousSnapshot.isAutomaticRecompoundingActive) {
		return [
			{
				type: LiveEventType.Recompounded,
				tone: LiveEventTone.Positive,
				title: 'Automatic Recompounding ran',
				detail: `${burnText} was minted and burned to this address.`,
			},
		];
	}
	const mintEvents: EventDraft[] = hasMint
		? [
				{
					type: LiveEventType.Minted,
					tone: LiveEventTone.Positive,
					title: `${mintableTokenShortName} minted`,
					detail: `The unminted ${mintableTokenShortName} of this validator was minted.`,
				},
			]
		: [];
	const burnEvents: EventDraft[] = hasBurn
		? [
				{
					type: LiveEventType.Burned,
					tone: LiveEventTone.Positive,
					title: `${burnText} burned to this address`,
					detail: `Lifetime burned: ${getMoneyText(getMintableUsd(currentSnapshot.burnedAmount, currentSnapshot))}.`,
				},
			]
		: [];
	return [...mintEvents, ...burnEvents];
};

/** The burn multiplier moved away from the last reported value. */
const detectBurnMultiplier = ({ currentSnapshot, baselines }: DetectionContext): EventDraft[] => {
	if (!currentSnapshot.isValidator) {
		return [];
	}
	const multiplierChange = currentSnapshot.burnMultiplier - baselines.burnMultiplier;
	if (Math.abs(multiplierChange) < eventConfig.burnMultiplierChange) {
		return [];
	}
	const isUp = multiplierChange > 0;
	return [
		{
			type: LiveEventType.BurnMultiplier,
			tone: isUp ? LiveEventTone.Positive : LiveEventTone.Neutral,
			title: `Burn multiplier went ${isUp ? 'up' : 'down'} to ${formatMultiplier(currentSnapshot.burnMultiplier)}`,
			detail: isUp
				? 'This validator now generates more each block.'
				: 'Other validators burned more. Burn to increase your multiplier.',
		},
	];
};

/** The time bonus reached its maximum. */
const detectTimeBonus = ({ previousSnapshot, currentSnapshot }: DetectionContext): EventDraft[] => {
	const isNowFull = currentSnapshot.timeMultiplier >= maxTimeMultiplier;
	const wasFull = previousSnapshot.timeMultiplier >= maxTimeMultiplier;
	if (!currentSnapshot.isValidator || !previousSnapshot.isValidator || !isNowFull || wasFull) {
		return [];
	}
	return [
		{
			type: LiveEventType.TimeBonusFull,
			tone: LiveEventTone.Milestone,
			title: `Full ${formatMultiplier(maxTimeMultiplier)} time bonus reached`,
			detail: 'This validator now generates at its maximum time bonus.',
		},
	];
};

/** Other validators burned tokens. */
const detectNetworkBurn = ({ previousSnapshot, currentSnapshot }: DetectionContext): EventDraft[] => {
	const ownBurnChange = Math.max(0, currentSnapshot.burnedAmount - previousSnapshot.burnedAmount);
	const networkBurnChange = currentSnapshot.networkBurnedAmount - previousSnapshot.networkBurnedAmount - ownBurnChange;
	const changePercent = getChangePercent(
		previousSnapshot.networkBurnedAmount,
		previousSnapshot.networkBurnedAmount + networkBurnChange
	);
	if (networkBurnChange <= eventConfig.minTokenChange || changePercent < eventConfig.networkBurnChangePercent) {
		return [];
	}
	return [
		{
			type: LiveEventType.NetworkBurn,
			tone: LiveEventTone.Neutral,
			title: `${getMoneyText(getMintableUsd(networkBurnChange, currentSnapshot))} burned by other validators`,
			detail: `Network total burned: ${getMoneyText(getMintableUsd(currentSnapshot.networkBurnedAmount, currentSnapshot))}.`,
		},
	];
};

/** The validator reached a journey milestone. */
const detectLevelUp = ({ previousSnapshot, currentSnapshot }: DetectionContext): EventDraft[] => {
	const isSameValidator = currentSnapshot.lockBlockNumber === previousSnapshot.lockBlockNumber;
	if (!currentSnapshot.isValidator || !isSameValidator || currentSnapshot.level <= previousSnapshot.level) {
		return [];
	}
	const journeyProgress = getJourneyProgress(currentSnapshot.blockNumber - currentSnapshot.lockBlockNumber);
	return [
		{
			type: LiveEventType.LevelUp,
			tone: LiveEventTone.Milestone,
			title: `Level ${currentSnapshot.level} reached: ${journeyProgress.currentLabel}`,
			detail: journeyProgress.nextMilestone
				? `Next milestone: ${journeyProgress.nextMilestone.label}.`
				: 'All milestones are reached.',
		},
	];
};

/** Summary of the time between two visits. */
const getAwayEvent = ({ previousSnapshot, currentSnapshot }: DetectionContext): EventDraft => {
	const awayDurationMs = currentSnapshot.timestampMs - previousSnapshot.timestampMs;
	const awayBlocks = Math.max(0, currentSnapshot.blockNumber - previousSnapshot.blockNumber);
	const generatedAmount = awayBlocks * currentSnapshot.mintPerBlockAmount;
	const generatedText = currentSnapshot.isValidator
		? ` This validator generated about ${getMoneyText(getMintableUsd(generatedAmount, currentSnapshot))}.`
		: '';
	return {
		type: LiveEventType.Away,
		tone: LiveEventTone.Neutral,
		title: `Welcome back. You were away for ${formatDuration(awayDurationMs)}`,
		detail: `${formatNumber(awayBlocks, 0)} blocks passed.${generatedText}`,
	};
};

/** Moves a baseline to the current value when its event was reported. */
const getUpdatedBaselines = (
	baselines: LiveBaselines,
	currentSnapshot: LiveSnapshot,
	eventDrafts: EventDraft[]
): LiveBaselines => {
	const hasEventType = (eventType: LiveEventType) => eventDrafts.some((eventDraft) => eventDraft.type === eventType);
	return {
		ethPriceUsd: hasEventType(LiveEventType.EthPrice) ? currentSnapshot.ethPriceUsd : baselines.ethPriceUsd,
		mintableTokenPriceUsd: hasEventType(LiveEventType.TokenPrice)
			? currentSnapshot.mintableTokenPriceUsd
			: baselines.mintableTokenPriceUsd,
		burnMultiplier: hasEventType(LiveEventType.BurnMultiplier)
			? currentSnapshot.burnMultiplier
			: baselines.burnMultiplier,
	};
};

interface DetectLiveEventsResult {
	/** New events, newest first. */
	events: LiveEvent[];
	baselines: LiveBaselines;
}

/**
 * Compares the last snapshot with the current one and returns what changed, as events.
 * When the two snapshots are far apart in time, the events are marked as "while you were away"
 * and a summary event is added.
 */
export const detectLiveEvents = (context: DetectionContext): DetectLiveEventsResult => {
	const { previousSnapshot, currentSnapshot, baselines } = context;
	const isWhileAway = currentSnapshot.timestampMs - previousSnapshot.timestampMs > eventConfig.awayThresholdMs;

	const changeDrafts: EventDraft[] = [
		...detectLevelUp(context),
		...detectTimeBonus(context),
		...detectValidatorActivity(context),
		...detectBurnMultiplier(context),
		...detectPoolChange(context),
		...detectNetworkBurn(context),
		...detectTokenPrice(context),
		...detectEthPrice(context),
	];
	const eventDrafts = isWhileAway ? [getAwayEvent(context), ...changeDrafts] : changeDrafts;

	return {
		events: eventDrafts.map((eventDraft, eventIndex) => ({
			...eventDraft,
			id: `${currentSnapshot.blockNumber}-${currentSnapshot.timestampMs}-${eventIndex}`,
			timestampMs: currentSnapshot.timestampMs,
			blockNumber: currentSnapshot.blockNumber,
			isWhileAway,
		})),
		baselines: getUpdatedBaselines(baselines, currentSnapshot, changeDrafts),
	};
};
