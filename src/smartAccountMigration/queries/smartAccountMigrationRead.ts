import { Address, PublicClient } from 'viem';
import { Layer } from '@/app/configs/config.common';
import { getTokensRecipientImplementerCall } from '@/smartAccountMigration/calls/tokensRecipientImplementerCall';
import { getConfiguredTokensRecipientAddress, hasAccountCode } from '@/smartAccountMigration/helpers/migrationStatus';
import { readIsReceiverDeployed, readIsWalletOnChain } from '@/smartAccountMigration/helpers/receiverAvailability';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import {
	SmartAccountMigrationStatus,
	SmartAccountMigrationStatuses,
} from '@/smartAccountMigration/smartAccountMigration.types';
import { getValidAddress, isSameAddress } from '@/utils/addressHelpers';
import { devLog } from '@/utils/devLog';
import { MultiCallParams } from '@/web3/utils/web3multicall';

interface SmartAccountMigrationReadParams {
	publicClient: PublicClient;
	/** Layer of the selected ecosystem. */
	layer: Layer;
	/** Chain id of the selected ecosystem. */
	chainId: number;
	/** The account of the wallet. Only this account can send the migration transaction. */
	connectedAddress: string;
	/** The account that the dashboard shows. It is a different account when the URL has an address. */
	displayedAddress: string;
}

export interface SmartAccountMigrationRead {
	/** Entries to add to the multicall batch of `FindAccountState`. Empty when the feature is off. */
	multicallCalls: Record<string, MultiCallParams>;
	/** Builds the statuses from the decoded multicall results. Both are `null` when the feature is off. */
	getStatuses: (multicallDecodedResults: Record<string, unknown>) => Promise<SmartAccountMigrationStatuses>;
}

/** The read of one account: its multicall entry and the function that builds its status. */
interface AccountMigrationRead {
	multicallCalls: Record<string, MultiCallParams>;
	getStatus: (
		multicallDecodedResults: Record<string, unknown>,
		isMigrationAvailable: boolean | null
	) => Promise<SmartAccountMigrationStatus | null>;
}

/** The read when the feature is off: no multicall entry, no more RPC calls, no status. */
const disabledSmartAccountMigrationRead: SmartAccountMigrationRead = {
	multicallCalls: {},
	getStatuses: async () => ({ connectedAccount: null, displayedAccount: null }),
};

/** The read of an account that has no valid address: no multicall entry and no status. */
const disabledAccountMigrationRead: AccountMigrationRead = {
	multicallCalls: {},
	getStatus: async () => null,
};

/**
 * Starts the reads for one account: the account code (one `eth_getCode`, it starts here, so it
 * runs at the same time as the multicall batch) and the registry entry (in the multicall batch).
 *
 * A failed read gives no status, so no notice shows. It does not stop the account refresh.
 */
const startAccountMigrationRead = (
	publicClient: PublicClient,
	accountAddress: string | null,
	multicallKey: string
): AccountMigrationRead => {
	if (!accountAddress) {
		return disabledAccountMigrationRead;
	}

	const accountCodeRead = publicClient
		.getCode({ address: accountAddress as Address })
		.then((accountCode) => ({ isRead: true, accountCode }))
		.catch((err: unknown) => {
			devLog('SmartAccountMigration account code read failed:', err);
			return { isRead: false, accountCode: undefined };
		});

	const getStatus = async (multicallDecodedResults: Record<string, unknown>, isMigrationAvailable: boolean | null) => {
		const tokensRecipientImplementerAddress = multicallDecodedResults[multicallKey];
		const { isRead, accountCode } = await accountCodeRead;
		if (!isRead || typeof tokensRecipientImplementerAddress !== 'string') {
			devLog('SmartAccountMigration status not read:', { accountAddress, isRead, tokensRecipientImplementerAddress });
			return null;
		}

		const status: SmartAccountMigrationStatus = {
			accountAddress,
			hasAccountCode: hasAccountCode(accountCode),
			tokensRecipientImplementerAddress,
			isMigrationAvailable,
		};
		// `accountCode` of an EIP-7702 smart account is `0xef0100` and then the delegate address
		devLog('SmartAccountMigration status:', { accountCode, ...status });
		return status;
	};

	return {
		multicallCalls: getTokensRecipientImplementerCall(accountAddress, multicallKey),
		getStatus,
	};
};

/**
 * Starts the reads for the smart account migration of the account of the wallet and of the
 * displayed account.
 *
 * Step 1: the config must have a receiver address for the layer. If not, the feature is off.
 * Step 2: the wallet must be on the chain of the ecosystem (the wallet gives its chain id). If
 * not, the feature is off: a read on a different chain gives a status that is not true.
 * Step 3: the code of the receiver is read (kept for each chain, see `receiverAvailability.ts`).
 * It tells if the migration transaction can be sent. It runs at the same time as the batch.
 * Step 4: the code and the registry entry of the account of the wallet are read
 * (see `startAccountMigrationRead`).
 * Step 5: when the dashboard shows a different account (address in the URL), the code and the
 * registry entry of that account are read too. If not, the two statuses are the same object.
 *
 * The account status does not depend on the receiver. An account that has code and no registry
 * entry gets the notice also before the receiver is deployed, with no "Migrate" button.
 */
export const startSmartAccountMigrationRead = async ({
	publicClient,
	layer,
	chainId,
	connectedAddress,
	displayedAddress,
}: SmartAccountMigrationReadParams): Promise<SmartAccountMigrationRead> => {
	const tokensRecipientAddress = getConfiguredTokensRecipientAddress(layer);
	if (!tokensRecipientAddress) {
		return disabledSmartAccountMigrationRead;
	}

	if (!(await readIsWalletOnChain(publicClient, chainId))) {
		devLog('SmartAccountMigration is off: the wallet is not on the chain of the ecosystem', { chainId });
		return disabledSmartAccountMigrationRead;
	}

	// It does not reject: a failed receiver read gives `null` (see `receiverAvailability.ts`).
	const receiverDeployedRead = readIsReceiverDeployed({
		publicClient,
		tokensRecipientAddress,
		chainId,
		isKeptResultAllowed: true,
	});

	const connectedAccountRead = startAccountMigrationRead(
		publicClient,
		connectedAddress,
		smartAccountMigrationConfig.implementerMulticallKey
	);

	// The displayed address can come from the URL, so it is checked before it goes into a read.
	const isConnectedAccountDisplayed = isSameAddress(connectedAddress, displayedAddress);
	const displayedAccountRead = isConnectedAccountDisplayed
		? connectedAccountRead
		: startAccountMigrationRead(
				publicClient,
				getValidAddress(displayedAddress),
				smartAccountMigrationConfig.displayedImplementerMulticallKey
			);

	const getStatuses = async (multicallDecodedResults: Record<string, unknown>) => {
		const isMigrationAvailable = await receiverDeployedRead;
		const connectedAccount = await connectedAccountRead.getStatus(multicallDecodedResults, isMigrationAvailable);
		const displayedAccount = isConnectedAccountDisplayed
			? connectedAccount
			: await displayedAccountRead.getStatus(multicallDecodedResults, isMigrationAvailable);
		return { connectedAccount, displayedAccount };
	};

	return {
		multicallCalls: { ...connectedAccountRead.multicallCalls, ...displayedAccountRead.multicallCalls },
		getStatuses,
	};
};
