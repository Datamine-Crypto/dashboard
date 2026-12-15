import Big from 'big.js';
import { Ecosystem } from '@/app/configs/config.common';
import { FluxAddressDetails, FluxAddressLock } from '@/app/interfaces';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { BurnTargetStatus, getBurnTargetRequirement } from '@/utils/mathHelpers';

const { block: blockConfig } = liveDashboardConfig;

interface YearlyIncomeParams {
	burnMultiplier: number;
	/** Locked tokens of the validator, in whole tokens. */
	lockedAmount: number;
	timeMultiplier: number;
	mintableTokenPriceUsd: number;
	/** The validator generates `locked / 10^divisor` tokens each block before the multipliers. */
	mintPerBlockDivisor: number;
}

/**
 * Yearly income of a validator in USD at a given burn multiplier.
 * It uses the current time multiplier and price for the full year (one block each 12 seconds).
 */
export const getYearlyIncomeUsd = ({
	burnMultiplier,
	lockedAmount,
	timeMultiplier,
	mintableTokenPriceUsd,
	mintPerBlockDivisor,
}: YearlyIncomeParams) => {
	const mintPerBlockAmount = (lockedAmount * timeMultiplier * burnMultiplier) / 10 ** mintPerBlockDivisor;
	return mintPerBlockAmount * blockConfig.blocksPerYear * mintableTokenPriceUsd;
};

interface BurnCostParams {
	ecosystem: Ecosystem;
	addressDetails: FluxAddressDetails;
	addressLock: FluxAddressLock;
	targetMultiplier: number;
	mintableTokenPriceUsd: number;
}

export interface BurnCost {
	status: BurnTargetStatus;
	/** USD value of the tokens to burn. Zero when no burn is necessary or the target is not possible. */
	costUsd: number;
}

/**
 * The cost in USD to get a target burn multiplier, at the current price.
 * It uses the smart contract formula of `getBurnTargetRequirement`.
 */
export const getBurnCost = ({
	ecosystem,
	addressDetails,
	addressLock,
	targetMultiplier,
	mintableTokenPriceUsd,
}: BurnCostParams): BurnCost => {
	const { status, fluxRequiredToBurn } = getBurnTargetRequirement({
		ecosystem,
		targetMultiplier,
		globalFluxBurned: new Big(addressDetails.globalBurnedAmount.toString()),
		globalDamLockedIn: new Big(addressDetails.globalLockedAmount.toString()),
		myFluxBurned: new Big(addressLock.burnedAmount.toString()),
		myDamLockedIn: new Big(addressLock.amount.toString()),
	});
	return { status, costUsd: Number(fluxRequiredToBurn.toString()) * mintableTokenPriceUsd };
};
