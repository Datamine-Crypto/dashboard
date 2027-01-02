import { Address, PublicClient } from 'viem';
import { hasAccountCode } from '@/smartAccountMigration/helpers/migrationStatus';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { devLog } from '@/utils/devLog';

interface ReceiverCheck {
	isDeployed: boolean;
	checkedAtMs: number;
}

/**
 * Result of the receiver code check for each chain id. The key is the chain id that the wallet
 * gave at the time of the read, not the chain id of the selected ecosystem.
 *
 * The check does not run each block: a receiver that has code is checked one time in a page
 * visit, and a receiver without code is checked again only after `receiverRecheckIntervalMs`.
 */
const receiverCheckByChainId = new Map<number, ReceiverCheck>();

/** A check is current when it found the receiver, or when it is newer than the recheck interval. */
const isReceiverCheckCurrent = (receiverCheck: ReceiverCheck, nowMs: number): boolean =>
	receiverCheck.isDeployed || nowMs - receiverCheck.checkedAtMs < smartAccountMigrationConfig.receiverRecheckIntervalMs;

/**
 * Asks the wallet for its chain id and compares it with the chain id of the ecosystem.
 *
 * `publicClient.chain` is not used for this: it is a label that is set when the wallet connects.
 * It is `mainnet` for each chain that is not Arbitrum, and it can be old for a short time after
 * the user changes the network.
 *
 * @returns `false` also when the read fails, so no read of the feature goes to an unknown chain.
 */
export const readIsWalletOnChain = async (publicClient: PublicClient, chainId: number): Promise<boolean> => {
	try {
		return (await publicClient.getChainId()) === chainId;
	} catch (err) {
		devLog('SmartAccountMigration chain id read failed:', err);
		return false;
	}
};

interface ReceiverDeployedReadParams {
	publicClient: PublicClient;
	/** The receiver contract address from the config (`getConfiguredTokensRecipientAddress`). */
	tokensRecipientAddress: string;
	/** Chain id of the selected ecosystem. */
	chainId: number;
	/**
	 * `true` for the account refresh: a kept result is used. `false` before a transaction: the
	 * code is read again, so the transaction does not depend on an old result.
	 */
	isKeptResultAllowed: boolean;
}

/**
 * Reads if the receiver contract has code on the chain of the ecosystem.
 *
 * @returns `true` or `false` from a kept result or from a new read. `null` when a new read is
 * necessary and its result is not known: the wallet is on a different chain, or the read failed.
 * A result that is not known is not kept, so the next refresh tries again.
 */
export const readIsReceiverDeployed = async ({
	publicClient,
	tokensRecipientAddress,
	chainId,
	isKeptResultAllowed,
}: ReceiverDeployedReadParams): Promise<boolean | null> => {
	// A kept result is a fact about the chain `chainId`. It was kept only after two checks of the
	// wallet chain (see below), so it needs no new check of the wallet chain.
	const nowMs = Date.now();
	const receiverCheck = receiverCheckByChainId.get(chainId);
	if (isKeptResultAllowed && receiverCheck && isReceiverCheckCurrent(receiverCheck, nowMs)) {
		return receiverCheck.isDeployed;
	}

	if (!(await readIsWalletOnChain(publicClient, chainId))) {
		return null;
	}

	try {
		const receiverCode = await publicClient.getCode({ address: tokensRecipientAddress as Address });

		// The user can change the network while the read runs. Then the code is from an unknown chain.
		if (!(await readIsWalletOnChain(publicClient, chainId))) {
			return null;
		}

		const isDeployed = hasAccountCode(receiverCode);
		receiverCheckByChainId.set(chainId, { isDeployed, checkedAtMs: nowMs });
		return isDeployed;
	} catch (err) {
		devLog('SmartAccountMigration receiver code read failed:', err);
		return null;
	}
};
