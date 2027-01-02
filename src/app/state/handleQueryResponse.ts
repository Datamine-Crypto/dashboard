import { getEcosystemConfig } from '@/app/configs/config';
import { Gem } from '@/react/elements/Fragments/DatamineGemsGame';
import { ReducerQueryHandler } from '@/utils/reducer/sideEffectReducer';
import { devLog } from '@/utils/devLog';
import { commonLanguage } from '@/app/state/commonLanguage';
import { AppState } from '@/app/state/initialState';
import { createWithWithQueries } from '@/utils/reducer/reducerHelpers';
import {
	ConnectionMethod,
	DialogType,
	Balances,
	FluxAddressLock,
	FluxAddressDetails,
	FluxAddressTokenDetails,
	HodlClickerAddressLockDetailsViewModel,
} from '@/app/interfaces';
import { HelpArticle } from '@/app/helpArticles';
import { GetRefreshMarketAddressesResponse } from '@/app/state/queries/web3/MarketQueries';
import { getCorrectedEcosystem } from '@/web3/utils/web3ProviderUtils';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { getParsedWeb3ErrorText, parseWeb3Error } from '@/errors/parseWeb3Error';
import {
	SmartAccountMigrationDialogSource,
	SmartAccountMigrationStatus,
} from '@/smartAccountMigration/smartAccountMigration.types';
import {
	getDetectedMigrationDialogState,
	getMigrationDialogParams,
	getOpenMigrationDialogState,
	isTokensRecipientMissingError,
} from '@/smartAccountMigration/helpers/migrationDialog';
import { GetMintFluxResponseQuery } from '@/app/state/queries/web3/GetMintFluxResponse';

interface FindAccountStateResponse {
	balances: Balances | null;
	selectedAddress: string | null;
	addressLock: FluxAddressLock | null;
	addressDetails: FluxAddressDetails | null;
	addressTokenDetails: FluxAddressTokenDetails | null;
	currentAddressHodlClickerAddressLock: HodlClickerAddressLockDetailsViewModel | null;
	/** Not in the response when no account is connected. */
	smartAccountMigration?: SmartAccountMigrationStatus | null;
	/** Not in the response when no account is connected. */
	displayedSmartAccountMigration?: SmartAccountMigrationStatus | null;
}

/**
 * Handles responses from asynchronous queries executed by Web3Bindings.
 * It updates the state based on the success or failure of the query.
 * @param state - The current state.
 * @param payload - The query response payload, containing the original query, error (if any), and response data.
 * @returns The new state.
 */
export const handleQueryResponse = ({ state, payload }: ReducerQueryHandler<AppState>) => {
	const { query, err, response } = payload;

	const config = getEcosystemConfig(state.ecosystem);

	const withQueries = createWithWithQueries(state);

	/**
	 * State after a failed transaction that gives tokens to `tokensTargetAddress` (a mint or a
	 * validator stop). When the target cannot receive ERC-777 tokens, the migration dialog opens in
	 * place of the error dialog. The account refresh gives the dialog the current migration status.
	 */
	const getTokensTransactionErrorState = (
		tokensTargetAddress: string | null | undefined,
		returnDialog: DialogType
	): AppState => {
		if (tokensTargetAddress && isTokensRecipientMissingError(err)) {
			devLog('The target of the tokens has no ERC777TokensRecipient:', { tokensTargetAddress, err });
			return {
				...state,
				...getOpenMigrationDialogState(state, {
					accountAddress: tokensTargetAddress,
					source: SmartAccountMigrationDialogSource.TransactionFailed,
					returnDialog,
				}),
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}
		return {
			...state,
			error: err instanceof Error ? err.message : String(err),
		};
	};

	switch (query.type) {
		case commonLanguage.queries.Web3.FindWeb3Instance: {
			if (err) {
				const errorMessage = err instanceof Error ? err.message : String(err);
				devLog('FindWeb3Instance reducer err:', { err, message: errorMessage });
				return {
					...state,
					hasWeb3: false,
				};
			}

			const { selectedAddress, networkType, chainId } = response as {
				selectedAddress: string;
				networkType: string;
				chainId: number;
			};

			const isArbitrumMainnet = chainId === 42161;
			devLog('FindWeb3Instance reducer isArbitrumMainnet:', {
				networkType,
				chainId,
				isArbitrumMainnet,
				ecosystem: state.ecosystem,
				targetEcosystem: state.targetEcosystem,
			});

			const updatedEcosystem = !state.targetEcosystem
				? getCorrectedEcosystem(state.ecosystem, isArbitrumMainnet)
				: getCorrectedEcosystem(state.targetEcosystem, isArbitrumMainnet);

			const isUnsupportedNetwork = config.isArbitrumOnlyToken && !isArbitrumMainnet;

			if ((networkType !== 'main' && chainId !== 1) || isUnsupportedNetwork) {
				// private is for cloudflare RPC. chainId 1 is Ehtereum Mainnet (others is BSC for example)

				if (!isArbitrumMainnet || isUnsupportedNetwork) {
					return {
						...state,
						isIncorrectNetwork: true,
					};
				}
			}

			return {
				...state,
				hasWeb3: true,
				selectedAddress,
				connectionMethod: ConnectionMethod.MetaMask,
				isArbitrumMainnet,
				ecosystem: updatedEcosystem,
				...withQueries(
					selectedAddress
						? [
								{ type: commonLanguage.queries.FindAccountState, payload: { updateEthBalance: true } },
								{ type: commonLanguage.queries.Market.GetRefreshMarketAddressesResponse },
							]
						: [{ type: commonLanguage.queries.Market.GetRefreshMarketAddressesResponse }]
				),
			};
		}
		case commonLanguage.queries.Web3.EnableWeb3: {
			if (err) {
				return state;
			}

			const { selectedAddress } = response as { selectedAddress: string };

			const connectionMethod = ConnectionMethod.MetaMask;

			return {
				...state,
				selectedAddress,
				connectionMethod,
				...withQueries(
					selectedAddress
						? [{ type: commonLanguage.queries.FindAccountState, payload: { updateEthBalance: true } }]
						: []
				),
			};
		}
		case commonLanguage.queries.FindAccountState: {
			if (err) {
				devLog('FindAccountState Error:', err);

				return {
					...state,
					isLate: true,
				};
			}

			const {
				balances,
				selectedAddress,
				addressLock,
				addressDetails,
				addressTokenDetails,
				currentAddressHodlClickerAddressLock,
				smartAccountMigration,
				displayedSmartAccountMigration,
				//marketAddressLock,
				//currentAddressMarketAddressLock,
				//currentAddressMintableBalance,
			} = response as FindAccountStateResponse;

			const getBlancesWithForecasting = () => {
				if (!balances) {
					return balances;
				}
				return {
					...balances,
					forecastFluxPrice: state.forecastSettings.forecastFluxPrice,
				};
			};

			const refreshedState: AppState = {
				...state,
				isLate: false,
				balances: getBlancesWithForecasting(),
				selectedAddress,
				addressLock,
				addressDetails,
				addressTokenDetails,
				currentAddressHodlClickerAddressLock,
				smartAccountMigration: smartAccountMigration ?? null,
				displayedSmartAccountMigration: displayedSmartAccountMigration ?? null,
				//marketAddressLock,
				//currentAddressMarketAddressLock,
				//currentAddressMintableBalance,
			};
			return { ...refreshedState, ...getDetectedMigrationDialogState(refreshedState) };
		}
		case commonLanguage.queries.Flux.GetLockInDamTokensResponse: {
			if (err) {
				return {
					...state,
					error: err instanceof Error ? err.message : String(err),
				};
			}
			const { minterAddress } = response as { minterAddress: string };

			const dialog =
				minterAddress.toLowerCase() === config.batchMinterAddress?.toLowerCase() ? DialogType.MintSettings : null;

			return {
				...state,
				dialog,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}
		case commonLanguage.queries.Flux.GetMintResponse: {
			if (err) {
				const { targetAddress } = query.payload as GetMintFluxResponseQuery;
				return getTokensTransactionErrorState(targetAddress, DialogType.Mint);
			}

			return {
				...state,
				dialog: null,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}
		case commonLanguage.queries.Flux.GetBurnResponse:
		case commonLanguage.queries.Flux.GetSetMintSettingsResponse:
		case commonLanguage.queries.Market.GetDepositMarketResponse:
		case commonLanguage.queries.Market.GetWithdrawMarketResponse: {
			if (err) {
				if (err instanceof Error) {
					return {
						...state,
						error: err.message,
					};
				}
				return {
					...state,
					error: String(err),
				};
			}

			return {
				...state,
				dialog: null,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}
		case commonLanguage.queries.Market.GetMarketBurnFluxResponse: {
			if (err) {
				if (err instanceof Error) {
					return {
						...state,
						error: err.message,
					};
				}
				return {
					...state,
					error: String(err),
				};
			}

			if (!response) {
				return {
					...state,
					// Don't close dialog
					...withQueries([
						{ type: commonLanguage.queries.FindAccountState },
						{ type: commonLanguage.queries.Market.GetRefreshMarketAddressesResponse },
					]),
				};
			}

			const { gems }: { gems: Gem[] } = response as { gems: Gem[] };

			const totalDollarAmountOfGems = gems.reduce((total, gem) => total + gem.dollarAmount, 0);

			const gemsCollected = {
				count: state.market.gemsCollected.count + gems.length,
				sumDollarAmount: state.market.gemsCollected.sumDollarAmount + totalDollarAmountOfGems,
			};

			localStorage.setItem('marketGemsCollected', JSON.stringify(gemsCollected));

			return {
				...state,
				// Don't close dialog
				...withQueries([
					{ type: commonLanguage.queries.FindAccountState },
					{ type: commonLanguage.queries.Market.GetRefreshMarketAddressesResponse },
				]),
				market: {
					...state.market,
					gemsCollected,
				},
			};
		}
		case commonLanguage.queries.Market.GetRefreshMarketAddressesResponse: {
			if (err) {
				if (err instanceof Error) {
					return {
						...state,
						error: err.message,
					};
				}
				return {
					...state,
					error: String(err),
				};
			}

			if (!response) {
				return state;
			}

			const {
				marketAddresses,
				currentAddressMintableBalance,
				game,
				totalContractRewardsAmount,
				totalContractLockedAmount,
			} = response as GetRefreshMarketAddressesResponse;

			return {
				...state,
				currentAddressMintableBalance,

				games: {
					...state.games,
					[game]: {
						marketAddresses,
						totalContractRewardsAmount,
						totalContractLockedAmount,
					},
				},
			};
		}
		case commonLanguage.queries.GameFi.GetPauseGameResponse:
		case commonLanguage.queries.GameFi.GetResumeGameResponse: {
			if (err) {
				return {
					...state,
					error: err instanceof Error ? err.message : String(err),
				};
			}

			return {
				...state,
				dialog: null,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}

		case commonLanguage.queries.Flux.GetUnlockDamTokensResponse: {
			if (err) {
				// A validator stop returns the locked tokens to the connected account
				return getTokensTransactionErrorState(state.selectedAddress, DialogType.Unlock);
			}

			return {
				...state,
				dialog: null,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}

		case commonLanguage.queries.Flux.GetAuthorizeOperatorResponse: {
			if (err) {
				// This step starts from a card, not from a dialog that shows `state.error`. Without a
				// message the button seems to do nothing when the wallet is on the wrong network.
				if (err === commonLanguage.errors.WrongNetwork) {
					return {
						...state,
						dialog: DialogType.TitleMessage,
						dialogParams: {
							title: commonLanguage.errors.WrongNetworkTitle,
							message: commonLanguage.errors.WrongNetwork,
						},
					};
				}
				return state;
			}

			return {
				...state,
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}

		case commonLanguage.queries.SmartAccount.GetMigrateResponse: {
			if (err) {
				// The dialog shows a short text. The full error is here for the developer.
				devLog('GetSmartAccountMigrationResponse Error:', err);

				const parsedError = parseWeb3Error(err);
				// The user cancelled in the wallet. That is not a failure, so no dialog shows.
				if (parsedError.isUserRejection) {
					return state;
				}

				// The migration dialog does not show `state.error`.
				// The error is shown in a dialog, so the button does not seem to do nothing.
				const isWrongNetwork = err === commonLanguage.errors.WrongNetwork;
				return {
					...state,
					dialog: DialogType.TitleMessage,
					dialogParams: {
						title: isWrongNetwork
							? commonLanguage.errors.WrongNetworkTitle
							: smartAccountMigrationConfig.text.failedDialogTitle,
						message: getParsedWeb3ErrorText(parsedError),
					},
				};
			}

			// The migration dialog closes. After a failed mint or validator stop, the dialog of that
			// transaction opens again. The refresh reads the registry again, so the notice goes away.
			const migrationDialogParams = getMigrationDialogParams(state);
			return {
				...state,
				...(migrationDialogParams ? { dialog: migrationDialogParams.returnDialog, dialogParams: undefined } : {}),
				...withQueries([{ type: commonLanguage.queries.FindAccountState }]),
			};
		}

		case commonLanguage.queries.Help.PerformSearch: {
			return {
				...state,
				helpArticles: response as HelpArticle[],
			};
		}
		case commonLanguage.queries.Help.GetFullArticle: {
			return {
				...state,
				helpArticle: response as HelpArticle,
			};
		}
	}
	return state;
};
