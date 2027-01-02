/**
 * ABI of the ERC-1820 registry. Only the functions that the dashboard uses.
 *
 * The registry keeps, for each account, the smart contract that implements an interface for that
 * account. ERC-777 tokens (DAM, FLUX, ArbiFLUX, LOCK) read it to find the `ERC777TokensRecipient`
 * of an account before they send tokens to it.
 *
 * The address of the registry is in `src/smartAccountMigration/smartAccountMigration.config.ts`.
 */
export const erc1820RegistryAbi = [
	{
		name: 'getInterfaceImplementer',
		type: 'function',
		stateMutability: 'view',
		inputs: [
			{ type: 'address', name: '_addr' },
			{ type: 'bytes32', name: '_interfaceHash' },
		],
		outputs: [{ type: 'address', name: '' }],
	},
	{
		name: 'setInterfaceImplementer',
		type: 'function',
		stateMutability: 'nonpayable',
		inputs: [
			{ type: 'address', name: '_addr' },
			{ type: 'bytes32', name: '_interfaceHash' },
			{ type: 'address', name: '_implementer' },
		],
		outputs: [],
	},
] as const;
