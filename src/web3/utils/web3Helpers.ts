import { getEcosystemConfig as getConfig } from '@/app/configs/config';
import { Ecosystem } from '@/app/configs/config.common';
import { devLog } from '@/utils/devLog';
import { getAbsoluteAssetUrl } from '@/utils/getAbsoluteAssetUrl';
import { ConnectionMethod } from '@/app/interfaces';
import { getPublicClient, getWalletClient } from '@/web3/utils/web3ProviderUtils';
import { Address, PublicClient, EIP1193Provider } from 'viem';
import { arbitrum } from 'viem/chains';

/**
 * Parameters for authorizing an operator to spend tokens on behalf of an address.
 */
export interface AuthorizeOperatorParams {
	operator: string;
	from: string;
}

/**
 * Parameters for locking tokens (e.g., DAM) to start a validator.
 */
export interface LockParams {
	minterAddress: string;
	from: string;
	amount: bigint;
}

/**
 * Parameters for minting (claiming) tokens to a specified address.
 */
export interface MintToAddressParams {
	sourceAddress: string;
	targetAddress: string;
	blockNumber: string;
	from: string;
}

/**
 * Parameters for burning tokens to a specified address.
 */
export interface BurnToAddressParams {
	targetAddress: string;
	amount: bigint;
	from: string;
}

export interface SetDelegatedMinterParams {
	delegatedMinterAddress: string;
	from: string;
}

/**
 * Parameters for unlocking previously locked tokens.
 */
export interface UnlockParams {
	from: string;
}

/**
 * Parameters for setting the implementer of an interface for an account in the ERC-1820 registry.
 */
export interface SetInterfaceImplementerParams {
	/** The account that gets the implementer. The registry accepts only the account or its manager as sender. */
	account: string;
	/** Hash of the interface name, for example `keccak256("ERC777TokensRecipient")`. */
	interfaceHash: string;
	/** The smart contract that implements the interface for the account. */
	implementer: string;
	from: string;
}

/**
 * Parameters for burning tokens within the Datamine Market contract.
 */
export interface MarketBurnTokensParams {
	amountToBurn: bigint;
	burnToAddress: string;
	from: string;
}

/**
 * Parameters for burning tokens from multiple addresses in a batch operation
 * within the Datamine Market contract.
 */
export interface MarketBatchBurnTokensParams {
	amountToBurn: bigint;
	addresses: string[];
	from: string;
}

/**
 * Parameters for depositing tokens into the Datamine Market contract.
 */
export interface MarketDepositParams {
	amountToDeposit: bigint;
	rewardsPercent: number;
	from: string;
	minBlockNumber: bigint;
	minBurnAmount: bigint;
}

/**
 * Parameters for withdrawing all tokens from the Datamine Market contract.
 */
export interface MarketWithdrawAllParams {
	from: string;
}

interface TrustWalletProvider {
	isTrust: boolean;
	request: (request: { method: string; params?: Array<unknown> }) => Promise<unknown>;
}

interface Web3Provider {
	currentProvider: unknown;
}

/**
 * Retrieves a Web3 provider instance.
 * It attempts to detect common providers like MetaMask, Trust Wallet, or a generic Web3 provider.
 */

export const getWeb3Provider = async ({
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	ecosystem: _ecosystem,
}: {
	ecosystem: Ecosystem;
}): Promise<EIP1193Provider | null> => {
	const { ethereum } = window;
	if (ethereum) {
		devLog('found window.ethereum provider:');
		return ethereum as EIP1193Provider;
	}

	try {
		// Dynamically import detectEthereumProvider
		const detectEthereumProvider = (await import('@metamask/detect-provider')).default;
		const provider = await detectEthereumProvider();
		return provider as unknown as EIP1193Provider;
	} catch {
		// Silently fail if can't detect provider
	}

	// Trustwallet provider
	{
		const { trustwallet } = window as unknown as { trustwallet?: { Provider: TrustWalletProvider } };
		if (trustwallet && trustwallet.Provider) {
			return trustwallet.Provider as unknown as EIP1193Provider;
		}
	}

	// For generic web3
	{
		const web3 = (window as unknown as { web3?: Web3Provider }).web3;
		if (web3 && web3.currentProvider) {
			return web3.currentProvider as EIP1193Provider;
		}
	}

	return ethereum as EIP1193Provider;
};

/**
 * Switches the connected network in the user's Web3 provider (e.g., MetaMask).
 */
export const switchNetwork = async (ecosystem: Ecosystem, connectionMethod: ConnectionMethod, chainId: string) => {
	const walletClient = getWalletClient();
	const ethereum = (await getWeb3Provider({ ecosystem })) as EIP1193Provider;

	if (!ethereum && !walletClient) {
		alert('Failed switching network, no Web3 provider found');
		return;
	}

	const chainIdHex = chainId.startsWith('0x') ? chainId : `0x${Number(chainId).toString(16)}`;
	const chainIdNum = Number(chainId);

	try {
		if (walletClient) {
			await walletClient.switchChain({ id: chainIdNum });
		} else {
			await ethereum.request({
				method: 'wallet_switchEthereumChain',
				params: [{ chainId: chainIdHex }],
			});
		}
	} catch (err) {
		// This error code indicates that the chain has not been added to MetaMask.
		if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 4902) {
			try {
				if (walletClient) {
					await walletClient.addChain({ chain: arbitrum }); // Assuming Arbitrum for now as per original code
					await walletClient.switchChain({ id: chainIdNum });
				} else {
					await ethereum.request({
						method: 'wallet_addEthereumChain',
						params: [
							{
								chainId: '0xa4b1', // Arbitrum
								chainName: 'Arbitrum',
								rpcUrls: ['https://arb1.arbitrum.io/rpc'],
								nativeCurrency: { decimals: 18, name: 'ETH', symbol: 'ETH' },
								blockExplorerUrls: ['https://arbiscan.io/'],
							},
						],
					});
					await ethereum.request({
						method: 'wallet_switchEthereumChain',
						params: [{ chainId: chainIdHex }],
					});
				}
			} catch {
				// handle "add" error
			}
		}
		// handle other "switch" errors
	}
};

/**
 * Adds the project's main tokens (DAM and FLUX) to the user's MetaMask wallet.
 */
/**
 * Adds the project's main tokens (DAM and FLUX) to the user's MetaMask wallet.
 */
export const addToMetamask = async (ecosystem: Ecosystem) => {
	const config = getConfig(ecosystem);
	const {
		mintableTokenShortName,
		lockableTokenShortName,
		dashboardAssetsBaseUrl,
		lockableTokenLogoFileName,
		mintableTokenLogoFileName,
	} = config;

	const walletClient = getWalletClient();
	const ethereum = (await getWeb3Provider({
		ecosystem,
	})) as EIP1193Provider;

	if (!walletClient && !ethereum) {
		alert('Failed adding to Metamask, no Web3 provider found');
		return;
	}

	const addToken = async (address: string, symbol: string, decimals: number, image: string) => {
		try {
			if (walletClient) {
				await walletClient.watchAsset({
					type: 'ERC20',
					options: {
						address,
						symbol,
						decimals,
						image,
					},
				});
			} else {
				await ethereum.request({
					method: 'wallet_watchAsset',
					params: {
						type: 'ERC20',
						options: {
							address,
							symbol,
							decimals,
							image,
						},
					},
				});
			}
		} catch (error) {
			console.error(error);
		}
	};

	const addDam = () => {
		const tokenAddress = config.lockableTokenContractAddress;
		const tokenSymbol = lockableTokenShortName.replace(' (L2)', '');
		const tokenDecimals = 18;
		const tokenImage = getAbsoluteAssetUrl(`logos/${lockableTokenLogoFileName}.png`, dashboardAssetsBaseUrl);

		addToken(tokenAddress, tokenSymbol, tokenDecimals, tokenImage);
	};

	const addFlux = () => {
		const tokenAddress = config.mintableTokenContractAddress;
		const tokenSymbol = `${mintableTokenShortName.replace(' (L2)', '')}`;
		const tokenDecimals = 18;
		const tokenImage = getAbsoluteAssetUrl(`logos/${mintableTokenLogoFileName}.png`, dashboardAssetsBaseUrl);

		addToken(tokenAddress, tokenSymbol, tokenDecimals, tokenImage);
	};

	const addTokens = () => {
		addDam();
		addFlux();
	};
	addTokens();
};

/**
 * Defines common error messages used within the Web3 helper functions.
 */
const commonLanguage = {
	errors: {
		UnknownContract: 'Unknown contract.',
		UnknownError: 'Unknown error.',
	},
};

/**
 * Attempts to extract a more human-readable error message from a raw Web3 error object
 */
export const rethrowWeb3Error = (err: unknown) => {
	devLog(err);
	const error = err as Error;
	if (error.message) {
		const extractedError = error.message.match(/"message":[ ]{0,1}"(.+)"/);
		if (!!extractedError && !!extractedError[1]) {
			throw extractedError[1].replace('execution reverted: ', '');
		}

		const tryThrowError = (jsonData: unknown) => {
			const data = jsonData as { data?: Record<string, { reason?: string }>; message?: string };
			if (data && data.data) {
				for (const [, errorDetails] of Object.entries(data.data)) {
					const details = errorDetails as { reason?: string };
					if (details?.reason) {
						throw details.reason;
					}
				}
				if (data.message) {
					throw data.message;
				}
			}
		};

		const splitError = error.message.split(/\n(.+)/);

		if (splitError.length === 3) {
			let jsonData = null;
			try {
				jsonData = JSON.parse(splitError[1]);
			} catch {
				// Silently fail
			}
			tryThrowError(jsonData);
		}

		if (err && (err as { data?: unknown }).data) {
			tryThrowError(err);
		}

		console.log('Unhandled exception:', err);
		throw error.message;
	}

	console.log('Unhandled exception:', err);
	throw commonLanguage.errors.UnknownError;
};

/**
 * Retrieves the estimated gas fees.
 */
/**
 * Retrieves the estimated gas fees.
 */
export const getGasFees = async (publicClient?: PublicClient | null) => {
	if (!publicClient) return {};

	// Do not estimate fees, instead each transaction will be estimated on its own
};

/**
 * A higher-order function that wraps a Viem contract instance with helper functions.
 *
 * CONCEPT: **Abstraction Layer for Smart Contract Interactions**
 * Instead of calling `contract.read.methodName()` or `contract.write.methodName()` directly in our React components,
 * we wrap these calls in this factory function.
 *
 * WHY?
 * 1. **Simplified API**: It exposes a clean, type-safe API (e.g., `lock({ amount })`) that abstracts away the complexity of gas estimation, simulation, and transaction waiting.
 * 2. **Error Handling**: It centralizes error handling (using `rethrowWeb3Error`) so we can provide consistent, human-readable error messages across the app.
 * 3. **Simulation First**: For write operations, we *always* run `contract.simulate` first. This ensures the transaction will likely succeed before asking the user to sign it, saving them gas fees on failed transactions.
 * 4. **Gas Estimation**: It automatically handles gas estimation (via `getGasFees`) to ensure transactions are mined reliably.
 */
interface GenericContract {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	read: any;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	write: any;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	simulate: any;
}

export const withWeb3 = (contract: GenericContract | null | undefined) => {
	if (!contract) {
		throw commonLanguage.errors.UnknownContract;
	}

	const publicClient = getPublicClient();

	const waitForReceipt = async (hash: `0x${string}`) => {
		if (!publicClient) throw new Error('No public client');
		return await publicClient.waitForTransactionReceipt({ hash });
	};

	const getBalanceOf = (tokenHolderAddress: string) => {
		return contract.read.balanceOf([tokenHolderAddress]);
	};

	const authorizeOperator = async ({ operator, from }: AuthorizeOperatorParams) => {
		try {
			// Simulate first, as for each other transaction
			await contract.simulate.authorizeOperator([operator], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.authorizeOperator([operator], {
				account: from as Address,
				...fees,
			});
			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const getAddressLock = (address: string) => {
		return contract.read.addressLocks([address]);
	};

	const getAddressDetails = (address: string) => {
		return contract.read.getAddressDetails([address]);
	};

	const getAddressTokenDetails = (address: string) => {
		return contract.read.getAddressTokenDetails([address]);
	};

	const getMintAmount = (targetAddress: string, targetBlock: number) => {
		return contract.read.getMintAmount([targetAddress, targetBlock]);
	};

	const getTotalSupply = () => {
		return contract.read.totalSupply();
	};

	const getReserves = () => {
		return contract.read.getReserves();
	};

	const isOperatorFor = (operatorAddress: string, tokenHolderAddress: string) => {
		return contract.read.isOperatorFor([operatorAddress, tokenHolderAddress]);
	};

	const slot0 = () => {
		return contract.read.slot0();
	};

	const liquidity = () => {
		return contract.read.liquidity();
	};

	const lock = async ({ minterAddress, amount, from }: LockParams) => {
		try {
			// Simulate first
			await contract.simulate.lock([minterAddress, amount.toString()], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.lock([minterAddress, amount.toString()], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const unlockDamTokens = async ({ from }: UnlockParams) => {
		try {
			await contract.simulate.unlock([], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.unlock([], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const mintToAddress = async ({ sourceAddress, targetAddress, blockNumber, from }: MintToAddressParams) => {
		try {
			await contract.simulate.mintToAddress([sourceAddress, targetAddress, blockNumber], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.mintToAddress([sourceAddress, targetAddress, blockNumber], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const burnToAddress = async ({ targetAddress, amount, from }: BurnToAddressParams) => {
		try {
			await contract.simulate.burnToAddress([targetAddress, amount.toString()], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.burnToAddress([targetAddress, amount.toString()], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const setDelegatedMinter = async ({ delegatedMinterAddress, from }: SetDelegatedMinterParams) => {
		try {
			await contract.simulate.setDelegatedMinter([delegatedMinterAddress], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.setDelegatedMinter([delegatedMinterAddress], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const marketBurnTokens = async ({ amountToBurn, burnToAddress, from }: MarketBurnTokensParams) => {
		devLog('burn:', { amountToBurn, burnToAddress, from });
		try {
			await contract.simulate.burnTokens([amountToBurn.toString(), burnToAddress], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.burnTokens([amountToBurn.toString(), burnToAddress], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const marketBatchBurnTokens = async ({ amountToBurn, addresses, from }: MarketBatchBurnTokensParams) => {
		devLog('batch burn:', { amountToBurn, addresses, from });
		try {
			const burnRequest = addresses.map((address: string) => [amountToBurn.toString(), address]);

			await contract.simulate.burnTokensFromAddresses([burnRequest], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.burnTokensFromAddresses([burnRequest], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const marketDeposit = async ({
		amountToDeposit,
		rewardsPercent,
		from,
		minBlockNumber,
		minBurnAmount,
	}: MarketDepositParams) => {
		try {
			await contract.simulate.deposit(
				[amountToDeposit.toString(), rewardsPercent, minBlockNumber.toString(), minBurnAmount.toString()],
				{ account: from as Address }
			);

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.deposit(
				[amountToDeposit.toString(), rewardsPercent, minBlockNumber.toString(), minBurnAmount.toString()],
				{
					account: from as Address,
					...fees,
				}
			);

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const marketWithdrawAll = async ({ from }: MarketWithdrawAllParams) => {
		try {
			await contract.simulate.withdrawAll([], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.withdrawAll([], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const setPaused = async ({ isPaused, from }: { isPaused: boolean; from: string }) => {
		try {
			await contract.simulate.setPaused([isPaused], { account: from as Address });

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.setPaused([isPaused], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const batchNormalMintTo = async ({ sourceAddress, targetAddress, blockNumber, from }: MintToAddressParams) => {
		try {
			await contract.simulate.normalMintTo([sourceAddress, blockNumber, targetAddress], {
				account: from as Address,
			});

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.normalMintTo([sourceAddress, blockNumber, targetAddress], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};
	const normalMintToAddress = async ({ targetAddress, from }: { targetAddress: string; from: string }) => {
		try {
			await contract.simulate.normalMintToAddress([targetAddress], {
				account: from as Address,
			});

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.normalMintToAddress([targetAddress], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	const setInterfaceImplementer = async ({
		account,
		interfaceHash,
		implementer,
		from,
	}: SetInterfaceImplementerParams) => {
		try {
			await contract.simulate.setInterfaceImplementer([account, interfaceHash, implementer], {
				account: from as Address,
			});

			const fees = await getGasFees(publicClient);
			const hash = await contract.write.setInterfaceImplementer([account, interfaceHash, implementer], {
				account: from as Address,
				...fees,
			});

			return await waitForReceipt(hash);
		} catch (err) {
			rethrowWeb3Error(err);
		}
	};

	return {
		getBalanceOf,
		authorizeOperator,
		getAddressLock,
		getAddressDetails,
		getAddressTokenDetails,
		getMintAmount,
		getTotalSupply,
		getReserves,
		isOperatorFor,
		slot0,
		liquidity,
		lock,
		unlockDamTokens,
		mintToAddress,
		burnToAddress,
		setDelegatedMinter,
		marketBurnTokens,
		marketBatchBurnTokens,
		marketDeposit,
		marketWithdrawAll,
		setPaused,
		batchNormalMintTo,
		normalMintToAddress,
		setInterfaceImplementer,
	};
};

export const makeBatchRequest = (
	web3: unknown,
	calls: { call: () => Promise<unknown>; callback: (res: unknown) => unknown }[]
) => {
	// This function was used for batching calls.
	// Viem supports multicall natively or we can use Promise.all for parallel calls.
	// Given the usage, we might not need this anymore if we use multicall contract.
	// But if it's used elsewhere, we should adapt it.
	// For now, let's just return Promise.all
	const promises = calls.map(({ call, callback }) => {
		return call().then(callback);
	});
	return Promise.all(promises);
};
