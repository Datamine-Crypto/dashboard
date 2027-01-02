import { commonLanguage } from '@/app/state/commonLanguage';
import { AppState } from '@/app/state/initialState';
import { withWeb3 } from '@/web3/utils/web3Helpers';
import { QueryHandler } from '@/utils/reducer/sideEffectReducer';
import { devLog } from '@/utils/devLog';
import { isSameAddress } from '@/utils/addressHelpers';
import { getContracts, getSelectedAddress, getPublicClient } from '@/web3/utils/web3ProviderUtils';

/**
 * Locks a specified amount of DAM tokens to start minting FLUX.
 */
export interface GetLockInDamTokensResponseQuery {
	amount: bigint;
	minterAddress: string;
}

/**
 * Locks a specified amount of DAM tokens to start minting FLUX.
 */
export const getLockInDamTokensResponse: QueryHandler<AppState> = async ({ state, query }) => {
	const publicClient = getPublicClient();
	if (!publicClient) {
		throw commonLanguage.errors.Web3NotFound;
	}
	const selectedAddress = await getSelectedAddress();

	// The Start Validator dialog builds the minter address from the account in the app state
	// ("Self Minting" uses it as the minter). If the user changed the account in the wallet after
	// that, the transaction would start a validator for the new account with the old account as minter.
	if (!isSameAddress(selectedAddress, state.selectedAddress)) {
		throw commonLanguage.errors.AccountChanged;
	}

	const { amount, minterAddress } = query.payload as GetLockInDamTokensResponseQuery;

	const contracts = getContracts(publicClient, state.ecosystem);

	const fluxToken = withWeb3(contracts.fluxToken);

	const response = await fluxToken.lock({
		amount,
		minterAddress,
		from: selectedAddress as string,
	});

	devLog('GetLockInDamTokensResponse:', response);

	return { minterAddress };
};
