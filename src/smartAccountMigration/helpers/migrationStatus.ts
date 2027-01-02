import { Layer } from '@/app/configs/config.common';
import { commonLanguage } from '@/app/state/commonLanguage';
import { AppState } from '@/app/state/initialState';
import { getDisplayedAddress } from '@/react/liveDashboard/helpers/snapshot';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { SmartAccountMigrationStatus } from '@/smartAccountMigration/smartAccountMigration.types';
import { getValidAddress, isSameAddress } from '@/utils/addressHelpers';

/** Locked amount of an account that has no validator. */
const NO_LOCKED_TOKENS = 0n;

/**
 * True when the result of `eth_getCode` shows code on the account.
 * A plain account has no code. An EIP-7702 smart account has a short delegation code, and a
 * contract wallet has its contract code.
 */
export const hasAccountCode = (accountCode: string | null | undefined): boolean =>
	Boolean(accountCode) && accountCode !== smartAccountMigrationConfig.emptyAccountCode;

/**
 * True when the account has an `ERC777TokensRecipient` in the ERC-1820 registry.
 */
export const hasTokensRecipient = (tokensRecipientImplementerAddress: string | null | undefined): boolean =>
	Boolean(tokensRecipientImplementerAddress) &&
	!isSameAddress(tokensRecipientImplementerAddress, smartAccountMigrationConfig.noImplementerAddress);

/**
 * The migration is necessary when the account has code and no `ERC777TokensRecipient`.
 * A plain account does not need it: ERC-777 sends tokens to an account without code.
 */
export const isSmartAccountMigrationNecessary = (
	status: Pick<SmartAccountMigrationStatus, 'hasAccountCode' | 'tokensRecipientImplementerAddress'> | null | undefined
): boolean => {
	if (!status) {
		return false;
	}
	return status.hasAccountCode && !hasTokensRecipient(status.tokensRecipientImplementerAddress);
};

/**
 * The status that the notice shows: the status of the displayed account (the address in the URL,
 * or the connected account).
 *
 * It gives `null` while the status in the app state is of a different account. That is the time
 * between a change of the displayed address and the next account refresh, so the notice of the
 * previous account does not stay on the page.
 */
export const getDisplayedSmartAccountMigration = (
	appState: Pick<AppState, 'address' | 'selectedAddress' | 'displayedSmartAccountMigration'>
): SmartAccountMigrationStatus | null => {
	const status = appState.displayedSmartAccountMigration;
	if (!status || !isSameAddress(status.accountAddress, getDisplayedAddress(appState))) {
		return null;
	}
	return status;
};

/**
 * True when the displayed account uses the validator of the selected ecosystem: it enabled
 * minting (the "Enable" step, the token contract is its operator) or it has locked tokens.
 *
 * The notice shows only then. Before the "Enable" step the account has no validator to mint from
 * or to stop, so the migration is not necessary yet. A validator with locked tokens counts also
 * when the operator was removed later, because its stop still fails without the migration.
 */
export const hasEnabledValidator = (appState: Pick<AppState, 'addressTokenDetails' | 'addressLock'>): boolean => {
	const isMintingEnabled = appState.addressTokenDetails?.isFluxOperator === true;
	const hasLockedTokens = (appState.addressLock?.amount ?? NO_LOCKED_TOKENS) > NO_LOCKED_TOKENS;
	return isMintingEnabled || hasLockedTokens;
};

/**
 * True when the status is about the connected account (the account of the wallet). Only that
 * account can send the migration transaction, so only then the notice has the "Migrate" button.
 */
export const isSmartAccountMigrationOfConnectedAccount = (
	status: SmartAccountMigrationStatus | null | undefined,
	connectedAddress: string | null | undefined
): boolean => Boolean(status) && isSameAddress(status?.accountAddress, connectedAddress);

/**
 * True when the migration transaction can be sent: the receiver contract has code on the network.
 */
export const isSmartAccountMigrationAvailable = (status: SmartAccountMigrationStatus | null | undefined): boolean =>
	status?.isMigrationAvailable === true;

/**
 * True when a read showed that the receiver contract is not deployed on the network.
 * It is false when the result is not known (a failed read), so the dashboard does not tell the
 * user that the migration is not available because of one RPC error.
 */
export const isSmartAccountMigrationNotDeployed = (status: SmartAccountMigrationStatus | null | undefined): boolean =>
	status?.isMigrationAvailable === false;

/**
 * True while the migration transaction of this page is in progress (from the click on "Migrate"
 * to the receipt). The dashboard sends one migration transaction at a time.
 */
export const isSmartAccountMigrationPending = (pendingQueries: readonly { type: string }[]): boolean =>
	pendingQueries.some((pendingQuery) => pendingQuery.type === commonLanguage.queries.SmartAccount.GetMigrateResponse);

/**
 * The receiver contract address of a layer from the config, or `null` when it is not set or not
 * a valid address.
 */
export const getConfiguredTokensRecipientAddress = (layer: Layer): string | null =>
	getValidAddress(smartAccountMigrationConfig.tokensRecipientAddressByLayer[layer]);
