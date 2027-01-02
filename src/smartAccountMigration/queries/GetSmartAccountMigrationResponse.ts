import { Address } from 'viem';
import { getEcosystemConfig } from '@/app/configs/config';
import { commonLanguage } from '@/app/state/commonLanguage';
import { AppState } from '@/app/state/initialState';
import {
	getConfiguredTokensRecipientAddress,
	hasAccountCode,
	isSmartAccountMigrationNecessary,
} from '@/smartAccountMigration/helpers/migrationStatus';
import { readIsReceiverDeployed } from '@/smartAccountMigration/helpers/receiverAvailability';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { getValidAddress, isSameAddress } from '@/utils/addressHelpers';
import { devLog } from '@/utils/devLog';
import { QueryHandler } from '@/utils/reducer/sideEffectReducer';
import { withWeb3 } from '@/web3/utils/web3Helpers';
import { getContracts, getPublicClient, getSelectedAddress } from '@/web3/utils/web3ProviderUtils';

/** Receipt status of a transaction that the network accepted and did not revert. */
const SUCCESSFUL_RECEIPT_STATUS = 'success';

/** What the handler gives to `handleQueryResponse`. */
export interface GetSmartAccountMigrationResponse {
	/** False when the handler found that the migration is not necessary and sent no transaction. */
	isTransactionSent: boolean;
}

/**
 * Sends the smart account migration transaction: the connected account registers the shared
 * receiver contract as its `ERC777TokensRecipient` in the ERC-1820 registry.
 *
 * The receiver address comes from the fixed config only. The registry accepts the transaction
 * only from the account itself (or its manager), so the account can register only for itself.
 *
 * The handler does not use the status in the app state to decide. Immediately before the
 * transaction it reads all facts again, because the account and the network of the wallet can
 * change between two refreshes:
 * 1. The account of the wallet must be the connected account in the app state and the account of the notice.
 * 2. The receiver must have code on the network (a new read, not the kept result).
 * 3. The account must have code and no `ERC777TokensRecipient`. If not, no transaction is sent.
 *
 * `handleQuery.ts` wraps the handler in `withNetworkGuard` (wallet chain id check).
 */
export const getSmartAccountMigrationResponse: QueryHandler<AppState> = async ({
	state,
}): Promise<GetSmartAccountMigrationResponse> => {
	const publicClient = getPublicClient();
	if (!publicClient) {
		throw commonLanguage.errors.Web3NotFound;
	}

	const connectedAddress = getValidAddress(await getSelectedAddress());
	if (!connectedAddress) {
		throw commonLanguage.errors.InvalidAddress;
	}
	// The account of the wallet must be the connected account in the app state, and also the
	// account that the notice shows (the status can be older than `selectedAddress` for a short time).
	const noticeAccountAddress = state.smartAccountMigration?.accountAddress;
	if (
		!isSameAddress(connectedAddress, state.selectedAddress) ||
		!isSameAddress(connectedAddress, noticeAccountAddress)
	) {
		throw commonLanguage.errors.AccountChanged;
	}

	const { layer, chainId } = getEcosystemConfig(state.ecosystem);
	const tokensRecipientAddress = getConfiguredTokensRecipientAddress(layer);
	if (!tokensRecipientAddress) {
		throw smartAccountMigrationConfig.errors.ReceiverNotAvailable;
	}
	const isReceiverDeployed = await readIsReceiverDeployed({
		publicClient,
		tokensRecipientAddress,
		chainId,
		isKeptResultAllowed: false,
	});
	// `null`: the read failed or the network changed. That does not show that the receiver is absent.
	if (isReceiverDeployed === null) {
		throw smartAccountMigrationConfig.errors.ReceiverNotRead;
	}
	if (!isReceiverDeployed) {
		throw smartAccountMigrationConfig.errors.ReceiverNotAvailable;
	}

	const contracts = getContracts(publicClient, state.ecosystem);
	if (!contracts.erc1820Registry) {
		throw smartAccountMigrationConfig.errors.ReceiverNotAvailable;
	}

	const [accountCode, tokensRecipientImplementerAddress] = await Promise.all([
		publicClient.getCode({ address: connectedAddress as Address }),
		contracts.erc1820Registry.read.getInterfaceImplementer([
			connectedAddress as Address,
			smartAccountMigrationConfig.tokensRecipientInterfaceHash,
		]),
	]);
	const isMigrationNecessary = isSmartAccountMigrationNecessary({
		hasAccountCode: hasAccountCode(accountCode),
		tokensRecipientImplementerAddress,
	});
	if (!isMigrationNecessary) {
		// For example a second click after the migration. The refresh that follows removes the notice.
		devLog('GetSmartAccountMigrationResponse: the migration is not necessary, no transaction sent');
		return { isTransactionSent: false };
	}

	const erc1820Registry = withWeb3(contracts.erc1820Registry);

	const response = await erc1820Registry.setInterfaceImplementer({
		account: connectedAddress,
		interfaceHash: smartAccountMigrationConfig.tokensRecipientInterfaceHash,
		implementer: tokensRecipientAddress,
		from: connectedAddress,
	});

	devLog('GetSmartAccountMigrationResponse:', response);

	// The simulation passed, but the transaction can still revert on the network. Do not show it as done.
	if (response?.status !== SUCCESSFUL_RECEIPT_STATUS) {
		throw smartAccountMigrationConfig.errors.TransactionReverted;
	}

	return { isTransactionSent: true };
};
