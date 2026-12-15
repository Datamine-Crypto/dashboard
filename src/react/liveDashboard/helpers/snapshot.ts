import { formatUnits } from 'viem';
import { getEcosystemConfig } from '@/app/configs/config';
import { AppState } from '@/app/state/initialState';
import { getJourneyProgress } from '@/react/liveDashboard/helpers/milestones';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { LiveSnapshot } from '@/react/liveDashboard/liveDashboard.types';
import { isSameAddress, normalizeAddress } from '@/utils/addressHelpers';

const { tokenDecimals, usdcDecimals, contractMultiplierPrecision } = liveDashboardConfig;

/** Converts a smart contract token amount (18 decimals) to a number of tokens. */
const toTokenAmount = (rawAmount: bigint) => Number(formatUnits(rawAmount, tokenDecimals));

/** Builds the key that identifies one address in one ecosystem. */
export const getLiveSnapshotKey = (ecosystem: string, address: string) => `${ecosystem}:${normalizeAddress(address)}`;

/**
 * Finds the address that the dashboard shows: the address from the URL, or the wallet address.
 */
export const getDisplayedAddress = (appState: Pick<AppState, 'address' | 'selectedAddress'>) =>
	appState.address ?? appState.selectedAddress;

/**
 * Converts the application state to a plain snapshot of the current block.
 * @returns Null when the account state is not loaded yet.
 */
export const buildLiveSnapshot = (appState: AppState, timestampMs: number): LiveSnapshot | null => {
	const { balances, addressDetails, addressLock, ecosystem, currentAddressHodlClickerAddressLock } = appState;
	const displayedAddress = getDisplayedAddress(appState);
	if (!balances || !addressDetails || !addressLock || !displayedAddress) {
		return null;
	}

	const { mintableTokenMintPerBlockDivisor, gameHodlClickerAddress } = getEcosystemConfig(ecosystem);

	const usdcReserve = Number(formatUnits(balances.uniswapUsdcEthTokenReserves.usdc, usdcDecimals));
	const ethReserve = toTokenAmount(balances.uniswapUsdcEthTokenReserves.eth);
	const ethPriceUsd = ethReserve > 0 ? usdcReserve / ethReserve : 0;
	// `ethPrice` of the mintable token reserves is the price of one mintable token in ETH
	const mintableTokenPriceEth = Number(balances.uniswapFluxTokenReserves.ethPrice.toString());

	const multiplierPrecision = BigInt(contractMultiplierPrecision);
	const mintPerBlockRawAmount =
		(addressLock.amount *
			BigInt(addressDetails.addressTimeMultiplierRaw) *
			BigInt(addressDetails.addressBurnMultiplierRaw)) /
		(10n ** BigInt(mintableTokenMintPerBlockDivisor) * multiplierPrecision * multiplierPrecision);

	const isValidator = addressLock.amount > 0n;
	const isAutomaticRecompounding = isSameAddress(addressLock.minterAddress, gameHodlClickerAddress);
	const isAutomaticRecompoundingPaused = currentAddressHodlClickerAddressLock?.isPaused === true;

	return {
		key: getLiveSnapshotKey(ecosystem, displayedAddress),
		timestampMs,
		blockNumber: addressDetails.blockNumber,

		ethPriceUsd,
		mintableTokenPriceUsd: Number.isFinite(mintableTokenPriceEth) ? mintableTokenPriceEth * ethPriceUsd : 0,
		poolEthAmount: toTokenAmount(balances.uniswapFluxTokenReserves.eth),
		poolMintableTokenAmount: toTokenAmount(balances.uniswapFluxTokenReserves.flux),
		networkBurnedAmount: toTokenAmount(addressDetails.globalBurnedAmount),

		isValidator,
		isAutomaticRecompoundingActive: isValidator && isAutomaticRecompounding && !isAutomaticRecompoundingPaused,
		lockedAmount: toTokenAmount(addressLock.amount),
		burnedAmount: toTokenAmount(addressLock.burnedAmount),
		unmintedAmount: toTokenAmount(addressDetails.mintAmount),
		mintPerBlockAmount: toTokenAmount(mintPerBlockRawAmount),
		burnMultiplier: Number(addressDetails.addressBurnMultiplierRaw) / contractMultiplierPrecision,
		timeMultiplier: Number(addressDetails.addressTimeMultiplierRaw) / contractMultiplierPrecision,
		lockBlockNumber: addressLock.blockNumber,
		lastMintBlockNumber: addressLock.lastMintBlockNumber,
		level: isValidator ? getJourneyProgress(addressDetails.blockNumber - addressLock.blockNumber).level : 0,
	};
};

/**
 * Compares two snapshots and ignores the time they were made.
 * The dashboard can load the same block more than one time. Such a snapshot has no new data.
 */
export const hasSnapshotChanged = (previousSnapshot: LiveSnapshot, currentSnapshot: LiveSnapshot) => {
	const snapshotFields = Object.keys(currentSnapshot) as (keyof LiveSnapshot)[];
	return snapshotFields.some(
		(snapshotField) =>
			snapshotField !== 'timestampMs' && previousSnapshot[snapshotField] !== currentSnapshot[snapshotField]
	);
};
