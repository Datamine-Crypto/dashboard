import Big from 'big.js';

import dayjs from 'dayjs';
import { getEcosystemConfig as getConfig, getEcosystemConfig } from '@/app/configs/config';
import { currencyConfig } from '@/currency/currency.config';
import { Ecosystem } from '@/app/configs/config.common';
import { FluxAddressDetails, FluxAddressLock, Token } from '@/app/interfaces';
import { Balances } from '@/app/interfaces';
import { formatUnits, parseUnits } from 'viem';

/**
 * Defines the parameters for functions that toggle or format prices.
 */
interface PriceToggle {
	/**
	 * The numeric value as a bigint to be formatted or used in price calculation.
	 */
	value?: bigint;
	/**
	 * The numeric value as a Big.js object to be formatted or used in price calculation.
	 */
	valueBig?: Big.Big;
	/**
	 * The type of the input token (e.g., ETH, Mintable, Lockable).
	 */
	inputToken: Token;
	/**
	 * The type of the output token (e.g., USDC).
	 */
	outputToken: Token;
	/**
	 * The current token balances and Uniswap reserves, used for price lookups.
	 */
	balances: Balances;
	/**
	 * Optional: The number of decimal places to round the final price to.
	 */
	round?: number;
	/**
	 * Optional: If true, commas will not be added as thousands separators.
	 */
	removeCommas?: boolean;
}

/**
 * Formats a numeric value (bigint) into a price string based on input and output tokens and current balances.
 * It calculates the price using Uniswap reserves and applies formatting options.
 * @param {PriceToggle} params - Object containing value, inputToken, outputToken, balances, optional rounding, and comma removal.
 * @returns {string} The formatted price string.
 */
export const getPriceToggle = ({ value, inputToken, outputToken, balances, round, removeCommas }: PriceToggle) => {
	if (value === null || value === undefined) {
		return '*invalid value*';
	}

	const valueBig = new Big(value.toString());

	return getPriceToggleBig({
		valueBig,
		inputToken,
		outputToken,
		balances,
		round,
		removeCommas,
	});
};

/**
 * Gets the USD value of a token amount as a number, at the current price.
 * Format it with `usdFormatter` (`src/currency/`). Do not show it with a `$` prefix.
 * @param {bigint} value - The token amount in its smallest unit (18 decimals).
 * @param {Token} inputToken - The token the amount is in.
 * @param {Balances} balances - Current balances and reserves, used for price lookups.
 * @returns {number} The USD value. `NaN` while the prices are not loaded (the formatter shows a loading text).
 */
export const getUsdAmount = (value: bigint, inputToken: Token, balances: Balances): number =>
	parseFloat(
		getPriceToggle({
			value,
			inputToken,
			outputToken: Token.USDC,
			balances,
			round: currencyConfig.usdAmountPrecision,
			removeCommas: true,
		})
	);

/**
 * Formats a Big.js numeric value into a price string based on input and output tokens and current balances.
 * It calculates the price using Uniswap reserves and applies formatting options.
 * @param {PriceToggle} params - Object containing valueBig, inputToken, outputToken, balances, optional rounding, and comma removal.
 * @returns {string} The formatted price string.
 */
export const getPriceToggleBig = ({
	valueBig,
	inputToken,
	outputToken,
	balances,
	round,
	removeCommas,
}: PriceToggle) => {
	if (!valueBig) {
		return '*invalid value*';
	}

	const commaRegex = /(\d)(?=(\d{3})+(?!\d))/g;

	const div18 = new Big(10).pow(18);
	const div6 = new Big(10).pow(6);

	if (
		!balances.uniswapUsdcEthTokenReserves ||
		!balances.uniswapDamTokenReserves ||
		!balances.uniswapFluxTokenReserves
	) {
		return '*loading*';
	}

	const usdcReserve = new Big(balances.uniswapUsdcEthTokenReserves.usdc.toString(10)).div(div6);
	const ethReserve = new Big(balances.uniswapUsdcEthTokenReserves.eth.toString(10)).div(div18);

	// The check above only proves the reserves object EXISTS; its values can still be zero if a
	// multicall decode failed, the pool address is misconfigured, or we read the wrong network.
	// big.js throws on division by zero (it does not return Infinity), and this function runs
	// during render in many components — so an unguarded divide here takes down the whole tree
	// via the ErrorBoundary rather than degrading to a missing price.
	//
	// Both reserves are checked: a zero ETH reserve breaks `ethPrice` below, and a zero USDC
	// reserve makes `ethPrice` itself zero, which breaks the forecast divide further down.
	if (ethReserve.lte(0) || usdcReserve.lte(0)) {
		return '*loading*';
	}

	const ethPrice = usdcReserve.div(ethReserve);

	const getResult = () => {
		if (inputToken === Token.ETH && outputToken === Token.USDC) {
			const price = ethPrice.mul(valueBig.div(div18)).toFixed(!!round || round === 0 ? round : 2);
			if (removeCommas) {
				return price;
			}
			return price.replace(commaRegex, '$1,');
		}
		if ((inputToken === Token.Lockable || inputToken === Token.Mintable) && outputToken === Token.USDC) {
			const getEthAmount = () => {
				switch (inputToken) {
					case Token.Mintable:
						if (balances.forecastFluxPrice) {
							const price = parseFloat(balances.forecastFluxPrice);
							const newEthCost = new Big(price).div(ethPrice);

							return newEthCost;
						}

						return balances.uniswapFluxTokenReserves!.ethPrice;
					case Token.Lockable:
						return balances.uniswapDamTokenReserves!.ethPrice;
				}
			};

			const ethAmount = getEthAmount();

			const price = ethAmount
				.mul(ethPrice)
				.mul(valueBig.div(div18))
				.toFixed(!!round || round === 0 ? round : 4);

			if (removeCommas) {
				return price;
			}

			const priceLeft = price.split('.')[0];
			const priceRight = price.split('.')[1];

			return `${priceLeft.replace(commaRegex, '$1,')}.${priceRight}`;
		}
		throw `Invalid price pair: ${inputToken} / ${outputToken}`;
	};

	const result = getResult();
	return result;
};

/**
 * A Big.js constant representing 10^18, commonly used for converting raw token amounts
 * (which are typically 18 decimal places) to human-readable decimal values.
 */

/**
 * Calculates the percentage of `bnA` relative to `bnB` or `bnA + bnB`.
 * Useful for displaying proportions or progress.
 * @param {bigint} bnA - The first bigint value.
 * @param {bigint} bnB - The second bigint value.
 * @param {boolean} [shouldAdd=true] - If true, calculates percentage of `bnA / (bnA + bnB)`; otherwise, `bnA / bnB`.
 * @returns {string} The calculated percentage as a string, formatted to two decimal places.
 */
export const formatBigIntPercent = (bnA: bigint, bnB: bigint, shouldAdd = true) => {
	if (bnB === 0n || bnA === 0n) {
		return '0.00';
	}
	const big = new Big(bnA.toString()).div(new Big(shouldAdd ? bnA.toString() : '0').add(bnB.toString())).mul(100);

	return big.toFixed(2);
};

/**
 * Converts a decimal string representation of a number into a BigInt instance,
 * scaling it by 10^18 (common for ERC-20 tokens).
 * @param {string} unformattedInput - The decimal string to convert (e.g., "1.3").
 * @returns {bigint} The converted BigInt.
 */
export const parseBigInt = (unformattedInput?: string | bigint | null) => {
	if (typeof unformattedInput === 'bigint') {
		return unformattedInput;
	}
	if (!unformattedInput) {
		throw new Error('Invalid input');
	}

	// Remove commas if present
	const cleanInput = unformattedInput.replace(/,/g, '');
	return parseUnits(cleanInput, 18);
};

/**
 * Converts a bigint to a human-readable decimal string, with optional formatting.
 * @param {bigint | null} number - The bigint to convert. Can be null.
 * @param {boolean} [addCommas=false] - Whether to add comma separators for thousands.
 * @param {number} [decimals=18] - The number of decimal places to consider for the conversion (e.g., 18 for ETH).
 * @param {number} [round=0] - The number of decimal places to round the final output to.
 * @returns {string | null} The converted decimal string, or null if the input number is null.
 */
export const formatBigInt = (number?: bigint | null, addCommas = false, decimals = 18, round = 0): string => {
	if (!number) {
		return '0';
	}

	const getFinalAmount = () => {
		const amount = formatUnits(number, decimals);
		if (round > 0) {
			return new Big(amount).toFixed(round);
		}
		return amount;
	};

	const finalAmount = getFinalAmount();
	if (addCommas) {
		const numberWithCommas = (numberToFormat: string) => {
			const parts = numberToFormat.split('.');
			parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
			return parts.join('.');
		};
		return numberWithCommas(finalAmount);
		//return finalAmount.replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
	}
	return finalAmount;
};

/**
 * Converts a token amount to a plain number for chart proportions (slice sizes).
 * Not exact for large amounts, so never use it for displayed values.
 * @param {bigint} amount - The token amount.
 * @param {number} [decimals=18] - The token's decimals.
 * @returns {number} The amount in whole tokens. Negative amounts return 0.
 */
export const bigIntToChartNumber = (amount: bigint, decimals = 18): number => {
	if (amount <= 0n) {
		return 0;
	}
	return Number(formatUnits(amount, decimals));
};

/**
 * Formats a burn ratio into a human-readable string (e.g., "X FLUX / 1 DAM").
 * @param {bigint} ratio - The bigint representing the burn ratio.
 * @param {Ecosystem} ecosystem - The current ecosystem to retrieve token short names for display.
 * @returns {string} A formatted string showing the burn ratio between mintable and lockable tokens.
 */
/** Burn ratios from the contract are fixed-point numbers with 10 decimals. */
export const BURN_RATIO_DECIMALS = 10;

/** Inputs for burn multiplier simulation. All amounts are in whole tokens. */
export interface BurnSimulationInputs {
	/** Your current burn ratio (burned / locked). */
	currentRatio: number;
	myDamLockedIn: number;
	globalFluxBurned: number;
	globalDamLockedIn: number;
	minBurnMultiplier: number;
	maxBurnMultiplier: number;
}

/**
 * Simulates the burn multiplier at a target burn ratio, using the same model as `getRequiredFluxToBurn`:
 *   multiplier = min + min(yourRatio / globalRatio, max - min)
 * Reaching a higher ratio means burning more, which also raises the global ratio, so the extra burn
 * is added to the global total. A target below the current ratio is treated as the current ratio.
 * @returns The multiplier (capped at the max), the uncapped multiplier (above the max when overburned),
 *   and the extra tokens to burn to reach the target ratio.
 */
export const getSimulatedBurnMultiplier = (targetRatio: number, inputs: BurnSimulationInputs) => {
	const { currentRatio, myDamLockedIn, globalFluxBurned, globalDamLockedIn, minBurnMultiplier, maxBurnMultiplier } =
		inputs;
	const ratio = Math.max(targetRatio, currentRatio);
	const extraBurn = (ratio - currentRatio) * myDamLockedIn;
	const globalRatio = globalDamLockedIn > 0 ? (globalFluxBurned + extraBurn) / globalDamLockedIn : 0;
	if (globalRatio <= 0) {
		return { multiplier: minBurnMultiplier, uncappedMultiplier: minBurnMultiplier, extraBurn };
	}

	const uncappedMultiplier = minBurnMultiplier + ratio / globalRatio;
	return {
		multiplier: Math.min(uncappedMultiplier, maxBurnMultiplier),
		uncappedMultiplier,
		extraBurn,
	};
};

/**
 * The burn ratio at which the multiplier reaches its maximum (solves the model above for the max).
 * @returns The ratio, or null when the max can never be reached (your lock is too large a share of the global lock).
 */
export const getBurnRatioForMaxMultiplier = (inputs: BurnSimulationInputs) => {
	const { currentRatio, myDamLockedIn, globalFluxBurned, globalDamLockedIn, minBurnMultiplier, maxBurnMultiplier } =
		inputs;
	const targetRatioShare = maxBurnMultiplier - minBurnMultiplier;
	const denominator = globalDamLockedIn - targetRatioShare * myDamLockedIn;
	if (denominator <= 0) {
		return null;
	}

	return (targetRatioShare * (globalFluxBurned - currentRatio * myDamLockedIn)) / denominator;
};

/** Burn ratios above this show 2 decimals. Smaller ones show 5, so they stay readable. */
const BURN_RATIO_SMALL_THRESHOLD = 0.1;
const BURN_RATIO_DISPLAY_DECIMALS = 2;
const BURN_RATIO_SMALL_DISPLAY_DECIMALS = 5;

/**
 * Formats a burn ratio given as a plain number (e.g. "2.67 FLUX / 1 DAM").
 * @param {number} ratio - The ratio in whole tokens (burned / locked).
 * @param {Ecosystem} ecosystem - The current ecosystem, for token short names.
 * @returns {string} The formatted ratio.
 */
export const formatBurnRatioValue = (ratio: number, ecosystem: Ecosystem) => {
	const { mintableTokenShortName, lockableTokenShortName } = getEcosystemConfig(ecosystem);
	const decimals = ratio > BURN_RATIO_SMALL_THRESHOLD ? BURN_RATIO_DISPLAY_DECIMALS : BURN_RATIO_SMALL_DISPLAY_DECIMALS;

	return `${numberWithCommas(ratio.toFixed(decimals))} ${mintableTokenShortName} / 1 ${lockableTokenShortName}`;
};

export const getBurnRatio = (ratio: bigint, ecosystem: Ecosystem) => {
	return formatBurnRatioValue(Number(formatUnits(ratio, BURN_RATIO_DECIMALS)), ecosystem);
};

const HOURS_PER_DAY = 24;
const DAYS_PER_YEAR = 365;

/**
 * Formats a duration in hours as hours (up to 24), days (up to 365) or years, e.g. "~4.39 years".
 * @param {number} hours - The duration in hours.
 * @returns {string} The formatted duration.
 */
export const formatHoursDuration = (hours: number) => {
	if (hours <= HOURS_PER_DAY) {
		return `~${hours.toFixed(2)} hours`;
	}
	const days = hours / HOURS_PER_DAY;
	if (days <= DAYS_PER_YEAR) {
		return `~${days.toFixed(2)} days`;
	}
	return `~${(days / DAYS_PER_YEAR).toFixed(2)} years`;
};

/**
 * Blocks from lock-in until the full 3x time bonus: 161,280 blocks (~28 days) plus 5,760 blocks (~1 day).
 */
export const TIME_BONUS_FULL_BLOCKS = 161280 + 5760;

/**
 * Calculates and formats the remaining time or blocks until a specific event.
 * @param {number} startBlockNumber - The Ethereum block number when the event started.
 * @param {number} blockDuration - The total duration of the event in blocks.
 * @param {number} currentBlock - The current Ethereum block number.
 * @param {string} defaultText - The default text to return if `startBlockNumber` is 0 (indicating no active event).
 * @param {boolean} [showBlocks=true] - Whether to include the number of blocks in the returned string.
 * @param {boolean} [showDuration=true] - Whether to include the human-readable duration (hours, days, years) in the returned string.
 * @returns {string} A formatted string indicating the remaining time or blocks (e.g., "~X days (Y blocks)").
 */
export const getBlocksRemaining = (
	startBlockNumber: number,
	blockDuration: number,
	currentBlock: number,
	defaultText: string,
	showBlocks = true,
	showDuration = true
) => {
	if (startBlockNumber === 0) {
		return defaultText;
	}
	const blocksDuration = Math.max(0, startBlockNumber + blockDuration - currentBlock); // This number comes from migration (28 days approx)

	const blocksText = showBlocks ? ` (${blocksDuration} block${blocksDuration > 1 ? 's' : ''})` : '';
	const durationText = showDuration ? formatHoursDuration((blocksDuration * 12) / (60 * 60)) : '';

	return `${durationText}${blocksText}`;
};

/**
 * Calculates a future date and time based on a given number of blocks from the current time.
 * @param {number} blocksDuration - The number of blocks to add.
 * @returns {dayjs.Dayjs} A Day.js object representing the calculated future date and time.
 */
export const getBlocksDateFromNow = (blocksDuration: number) => {
	return dayjs().add(blocksDuration * 12, 'seconds');
};

/**
 * Formats a raw multiplier value (typically from smart contracts) into a human-readable string
 * with a leading "x" (e.g., "x 1.2345").
 * @param {number} multiplier - The raw multiplier value (e.g., 10000 for 1x, 30000 for 3x).
 * @returns {string} A formatted string representing the multiplier.
 */
export const getFormattedMultiplier = (multiplier: number) => {
	return `x ${(multiplier / 10000).toFixed(4)}`;
};

/**
 * Result type of `getBurnTargetRequirement`.
 */
export enum BurnTargetStatus {
	/** The address must burn more tokens to get the target burn multiplier. */
	BurnRequired = 'BurnRequired',
	/** The tokens that the address burned before are sufficient for the target burn multiplier. */
	AlreadyReached = 'AlreadyReached',
	/** No burn amount gives the target burn multiplier with this locked amount. */
	NotReachable = 'NotReachable',
}

/** Smart contract token amounts have 18 decimals. */
const TOKEN_AMOUNT_DIVISOR = new Big(10).pow(18);

/**
 * Calculates the amount of FLUX to burn to get a specified burn multiplier.
 *
 * The contract formula is:
 * `multiplier - minimum = (myFluxBurned / myDamLockedIn) / (globalFluxBurned / globalDamLockedIn)`.
 * A burn increases `myFluxBurned` and `globalFluxBurned` by the same amount.
 *
 * `globalDamLockedIn` must include `myDamLockedIn`. For an address that is not locked, the caller
 * must add the forecasted amount to the global total (a lock increases the two values).
 *
 * @param {object} params - The parameters for the calculation.
 * @param {Ecosystem} params.ecosystem - The current blockchain ecosystem.
 * @param {Big} params.globalFluxBurned - The total amount of FLUX burned globally.
 * @param {number} params.targetMultiplier - The desired burn multiplier to achieve.
 * @param {Big} params.globalDamLockedIn - The total amount of DAM locked globally.
 * @param {Big} params.myFluxBurned - The amount of FLUX burned by the current user.
 * @param {Big} params.myDamLockedIn - The amount of DAM locked by the current user.
 * @returns The status of the target and the amount of FLUX (in decimal form) left to burn.
 */
export const getBurnTargetRequirement = ({
	ecosystem,
	globalFluxBurned,
	targetMultiplier,
	globalDamLockedIn,
	myFluxBurned,
	myDamLockedIn,
}: {
	ecosystem: Ecosystem;
	globalFluxBurned: Big;
	targetMultiplier: number;
	globalDamLockedIn: Big;
	myFluxBurned: Big;
	myDamLockedIn: Big;
}) => {
	const { minBurnMultiplier } = getEcosystemConfig(ecosystem);

	const targetBurnRatio = new Big(targetMultiplier - minBurnMultiplier);

	// Zero or less: the tokens that the address burned before already give the target multiplier.
	const missingBurnWeight = targetBurnRatio
		.mul(globalFluxBurned)
		.mul(myDamLockedIn)
		.sub(globalDamLockedIn.mul(myFluxBurned));
	if (missingBurnWeight.lte(0)) {
		return { status: BurnTargetStatus.AlreadyReached, fluxRequiredToBurn: new Big(0) };
	}

	// Each burned token also increases the global burned total, thus the burn ratio has a limit of
	// `globalDamLockedIn / myDamLockedIn`. Zero or less: the target is at or above that limit.
	const lockedAmountMargin = globalDamLockedIn.sub(targetBurnRatio.mul(myDamLockedIn));
	if (lockedAmountMargin.lte(0)) {
		return { status: BurnTargetStatus.NotReachable, fluxRequiredToBurn: new Big(0) };
	}

	return {
		status: BurnTargetStatus.BurnRequired,
		fluxRequiredToBurn: missingBurnWeight.div(lockedAmountMargin).div(TOKEN_AMOUNT_DIVISOR),
	};
};

/**
 * Formats a number string by adding commas as thousands separators.
 * @param {string} numberToFormat - The number string to format.
 * @returns {string} The formatted number string.
 */
export const numberWithCommas = (numberToFormat: string) => {
	const parts = numberToFormat.split('.');
	parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return parts.join('.');
};

/**
 * Calculates the required amount of FLUX to burn to achieve a target burn multiplier.
 * This function integrates with the application's state (address details, balances) and ecosystem configuration.
 * @param {object} params - The parameters for the calculation.
 * @param {FluxAddressDetails} params.addressDetails - Detailed information about the user's Flux address.
 * @param {FluxAddressLock} params.addressLock - The lock details for the user's Flux address.
 * @param {Balances} params.balances - The current token balances of the user.
 * @param {Ecosystem} params.ecosystem - The current blockchain ecosystem.
 * @param {Big} [params.targetMultiplier=new Big('9')] - The desired target multiplier (defaulting to 9).
 * @returns {object} An object containing the required FLUX to burn (formatted and raw), its USD value as a number, and a boolean indicating if the target is reached.
 */
export const getRequiredFluxToBurn = ({
	addressDetails,
	addressLock,
	balances,
	ecosystem,
	targetMultiplier = new Big('9'),
}: {
	addressDetails: FluxAddressDetails;
	addressLock: FluxAddressLock;
	balances: Balances;
	ecosystem: Ecosystem;
	targetMultiplier?: Big;
}) => {
	const { maxBurnMultiplier, mintableTokenPriceDecimals } = getConfig(ecosystem);

	const globalFluxBurned = new Big(addressDetails.globalBurnedAmount.toString());
	const globalDamLockedIn = new Big(addressDetails.globalLockedAmount.toString());

	const myFluxBurned = new Big(addressLock.burnedAmount.toString());
	const myDamLockedIn = new Big(addressLock.amount.toString());

	const negative = new Big('-1');

	/*
	a = globalFluxBurned
	b = fluxToBurn
	c = globalDamLockedIn
	d = myFluxBurned
	f = myDamLockedIn
	t = targetMultiplier - 1

	(−taf+cd) / (−c+tf)
	*/

	const top = negative
		.mul(targetMultiplier)
		.mul(globalFluxBurned)
		.mul(myDamLockedIn)
		.add(globalDamLockedIn.mul(myFluxBurned));
	const bottom = negative.mul(globalDamLockedIn).add(targetMultiplier.mul(myDamLockedIn));

	const getFluxRequired = () => {
		// Must be `.eq()`, not `==`: big.js values are objects, so `==` compares references and
		// is never true for two separate instances. The guard silently did nothing and the
		// divide below threw "Division by zero" whenever `bottom` was zero.
		if (bottom.eq(new Big(0))) {
			return new Big(0);
		}

		return top.div(bottom);
	};
	const fluxRequired = getFluxRequired();

	// Same big.js pitfall as the guard above: `==` compares object references and is never true
	// for two separate instances, so this half of the condition never contributed. `isTargetReached`
	// only ever became true via the burn-multiplier check on the right.
	const isTargetReached =
		fluxRequired.eq(new Big(0)) || addressDetails.addressBurnMultiplier === 10000 * maxBurnMultiplier;

	const fluxRequiredBn = fluxRequired.abs().round(0).toFixed();
	const fluxRequiredBigInt = BigInt(fluxRequiredBn);

	const fluxRequiredToBurn = formatBigInt(fluxRequiredBigInt, true, 18, mintableTokenPriceDecimals);

	// A number in USD. The caller formats it with the currency formatter (`src/currency/`).
	const fluxRequiredToBurnUsd = getUsdAmount(fluxRequiredBigInt, Token.Mintable, balances);

	return {
		fluxRequiredToBurn,
		fluxRequiredToBurnRaw: fluxRequired.abs(),
		fluxRequiredToBurnUsd,
		isTargetReached,
	};
};
