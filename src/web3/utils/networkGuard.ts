import { getEcosystemConfig } from '@/app/configs/config';
import { Ecosystem } from '@/app/configs/config.common';
import { commonLanguage } from '@/app/state/commonLanguage';
import { AppState } from '@/app/state/initialState';
import { QueryHandler } from '@/utils/reducer/sideEffectReducer';
import { getWalletClient } from '@/web3/utils/web3ProviderUtils';

/**
 * Makes sure that the wallet is on the network of the ecosystem.
 *
 * Each ecosystem has its smart contracts on one network only. On a different network the same
 * address can have no smart contract, or a different one. The check asks the wallet for its
 * chain id immediately before a transaction, because the user can change the network of the
 * wallet at any time.
 *
 * @throws `commonLanguage.errors.WrongNetwork` when the networks are different.
 */
export const assertWalletOnEcosystemNetwork = async (ecosystem: Ecosystem): Promise<void> => {
	const walletClient = getWalletClient();
	if (!walletClient) {
		throw commonLanguage.errors.Web3NotFound;
	}

	const walletChainId = await walletClient.getChainId();
	const { chainId: ecosystemChainId } = getEcosystemConfig(ecosystem);

	if (walletChainId !== ecosystemChainId) {
		throw commonLanguage.errors.WrongNetwork;
	}
};

/**
 * Adds the network check to a query handler that sends a transaction.
 * Use it for each handler that asks the wallet for a signature.
 */
export const withNetworkGuard =
	(transactionQueryHandler: QueryHandler<AppState>): QueryHandler<AppState> =>
	async (queryParams) => {
		await assertWalletOnEcosystemNetwork(queryParams.state.ecosystem);
		return transactionQueryHandler(queryParams);
	};
