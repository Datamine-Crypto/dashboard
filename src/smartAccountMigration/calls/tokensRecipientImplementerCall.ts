import { getAbiItem } from 'viem';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { erc1820RegistryAbi } from '@/web3/abis/erc1820Registry';
import { MultiCallParams } from '@/web3/utils/web3multicall';

/**
 * Multicall entry that reads the `ERC777TokensRecipient` of one account from the ERC-1820
 * registry. It goes into the batch of `FindAccountState`, so it adds no RPC call.
 *
 * @param accountAddress The account to read (the account of the wallet, or the displayed account).
 * @param multicallKey Key of the entry in the batch. Each account in one batch has its own key.
 */
export const getTokensRecipientImplementerCall = (
	accountAddress: string,
	multicallKey: string
): Record<string, MultiCallParams> => ({
	[multicallKey]: {
		address: smartAccountMigrationConfig.erc1820RegistryAddress,
		function: {
			signature: getAbiItem({ abi: erc1820RegistryAbi, name: 'getInterfaceImplementer' }),
			parameters: [accountAddress, smartAccountMigrationConfig.tokensRecipientInterfaceHash],
		},

		returns: {
			params: ['address'],
			callback: (tokensRecipientImplementerAddress: string) => {
				return tokensRecipientImplementerAddress;
			},
		},
	},
});
