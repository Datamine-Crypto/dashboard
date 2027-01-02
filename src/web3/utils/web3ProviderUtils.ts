import {
	createPublicClient,
	createWalletClient,
	custom,
	getContract,
	PublicClient,
	WalletClient,
	Address,
	EIP1193Provider,
} from 'viem';
import { damAbi as damTokenAbi } from '@/web3/abis/dam';
import { fluxAbi as fluxTokenAbi } from '@/web3/abis/flux';
import { batchMinterAbi } from '@/web3/abis/batchMinter';
import { marketAbi } from '@/web3/abis/games/datamineGems';
import { gameHodlClickerAbi } from '@/web3/abis/games/gameHodlClicker';
import { multicallAbi } from '@/web3/abis/multicall';
import { uniswapPairV3Abi } from '@/web3/abis/uniswapPairV3';
import { erc1820RegistryAbi } from '@/web3/abis/erc1820Registry';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';

import { getEcosystemConfig } from '@/app/configs/config';
import { Ecosystem, Layer } from '@/app/configs/config.common';
import { arbitrum, mainnet } from 'viem/chains';
import { devLog } from '@/utils/devLog';
import { ReducerDispatch } from '@/app/interfaces';
import { commonLanguage } from '@/app/state/commonLanguage';

/**
 * @var walletClient - Holds the current Viem Wallet Client instance.
 */
let walletClient: WalletClient | null = null;

/**
 * @var publicClient - Holds the current Viem Public Client instance.
 */
let publicClient: PublicClient | null = null;

/**
 * @var preselectedAddress - Stores the user's address before full initialization, useful for early UI updates.
 */
let preselectedAddress: Address | null = null;

export const setWeb3Provider = async (provider: EIP1193Provider | null) => {
	if (provider) {
		const chainIdHex = await provider.request({ method: 'eth_chainId' });
		const currentChainId = parseInt(chainIdHex as string, 16);
		const chain = currentChainId === 42161 ? arbitrum : mainnet;

		walletClient = createWalletClient({
			chain,
			transport: custom(provider),
		});
		publicClient = createPublicClient({
			chain,
			transport: custom(provider),
		});
	} else {
		walletClient = null;
		publicClient = null;
	}
};

export const getWalletClient = () => {
	return walletClient;
};

export const getPublicClient = () => {
	return publicClient;
};

export const setPreselectedAddress = (address: string | null) => {
	preselectedAddress = address as Address;
};

export const getPreselectedAddress = () => {
	return preselectedAddress;
};

/**
 * Retrieves the currently selected Ethereum address from the wallet client.
 * @returns The selected Ethereum address or null if not available.
 */
export const getSelectedAddress = async () => {
	if (!walletClient) {
		return null;
	}

	try {
		const addresses = await walletClient.getAddresses();
		if (addresses.length > 0) {
			return addresses[0];
		}
	} catch {
		// Silently fail
	}

	if (preselectedAddress) {
		return preselectedAddress;
	}

	return null;
};

/**
 * Prompts the user to connect their wallet and pre-selects the first available address.
 * @returns An array of available addresses.
 */
export const preselectAddress = async () => {
	if (!walletClient) {
		return [];
	}

	try {
		const addresses = await walletClient.requestAddresses();

		devLog('enable:', addresses);
		if (addresses && addresses.length > 0) {
			preselectedAddress = addresses[0];
			return addresses;
		}
	} catch {
		// Silently fail if can't find any addresses or enable() fails
	}

	const selectedAddress = await getSelectedAddress();
	if (selectedAddress) {
		return [selectedAddress];
	}

	return [];
};

/**
 * Initializes and returns contract instances based on the selected ecosystem.
 * @param publicClient - The Viem Public Client instance.
 * @param ecosystem - The currently selected ecosystem (e.g., DAM->FLUX L1).
 * @returns An object containing all necessary contract instances.
 */
export const getContracts = (publicClient: PublicClient, ecosystem: Ecosystem) => {
	const config = getEcosystemConfig(ecosystem);

	// Helper to create contract
	const createContract = <TAbi extends readonly unknown[]>(address: string | null | undefined, abi: TAbi) => {
		if (!address || address === '0x0') return null;
		return getContract({
			address: address as Address,
			abi,
			client: publicClient,
		});
	};

	return {
		damToken: createContract(config.lockableTokenContractAddress, damTokenAbi),
		fluxToken: createContract(config.mintableTokenContractAddress, fluxTokenAbi),
		batchMinter: createContract(config.batchMinterAddress, batchMinterAbi),

		// Datamine Gems
		market: createContract(config.marketAddress, marketAbi),

		// HODL Clicker
		gameHodlClicker: createContract(config.gameHodlClickerAddress, gameHodlClickerAbi),

		uniswapV3DamToken: createContract(config.lockableUniswapV3L1EthTokenContractAddress, uniswapPairV3Abi),
		uniswapV3FluxToken: createContract(config.mintableUniswapV3L1EthTokenContractAddress, uniswapPairV3Abi),
		uniswapV3UsdcEthToken: createContract(config.uniswapV3UsdcEthTokenContractAddress, uniswapPairV3Abi),

		multicall: createContract(config.uniswapMulticallAdress, multicallAbi),

		// ERC-1820 registry (smart account migration). Same address on each network
		erc1820Registry: createContract(smartAccountMigrationConfig.erc1820RegistryAddress, erc1820RegistryAbi),
	};
};

/**
 * Local configuration for Web3 bindings.
 */
export const localConfig = {
	/**
	 * Always show connection buttons
	 */
	skipInitialConnection: false,

	/**
	 * How often to fetch new blocks? Ethereum block time is average of 12 seconds.
	 * We'll add 200ms latency to capture the majority of blocks (they're ~12.06-12.09 on average so 200ms should be plenty)
	 */
	blockUpdatesIntervalMs: 12000 + 200,
};

/**
 * Subscribes to new block updates and dispatches a refresh command periodically.
 * @param publicClient - The Viem Public Client instance.
 * @param dispatch - The reducer's dispatch function.
 */
export const subscribeToBlockUpdates = (publicClient: PublicClient, dispatch: ReducerDispatch) => {
	// Viem's watchBlocks could be used, but for now we'll keep the interval approach to match existing behavior
	// or we can switch to watchBlocks if preferred.
	// publicClient.watchBlocks({ onBlock: () => dispatch({ type: commonLanguage.commands.RefreshAccountState }) });

	setInterval(() => {
		dispatch({ type: commonLanguage.commands.RefreshAccountState });
	}, localConfig.blockUpdatesIntervalMs);
};

/**
 * Possibly override the current ecosystem once we figure out what network we're on
 * For example if we're on L1 and last known ecosystem selected was L2 then change it to L1 and user doesn't have to refresh anything
 * @todo the ecosystems are hard-coded here just change it to have some setting for which ecosystem is "default" for that layer (or pick first one from the layers)
 */
export const getCorrectedEcosystem = (ecosystem: Ecosystem, isArbitrumMainnet: boolean) => {
	const ecosystemConfig = getEcosystemConfig(ecosystem);
	// Default to Flux (L1) if not on Arbitrum
	if (ecosystemConfig.layer === Layer.Layer2 && !isArbitrumMainnet) {
		return Ecosystem.Flux;
	}
	// Default to Lockquidity (L2) if  on Arbitrum
	if (ecosystemConfig.layer === Layer.Layer1 && isArbitrumMainnet) {
		return Ecosystem.Lockquidity;
	}

	// Return whatever user selected last
	return ecosystem;
};
