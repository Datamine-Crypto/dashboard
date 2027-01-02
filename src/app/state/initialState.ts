import { getEcosystemConfig } from '@/app/configs/config';
import { Ecosystem, NetworkType } from '@/app/configs/config.common';
import { HelpArticle } from '@/app/helpArticles';
import { devLog } from '@/utils/devLog';
import { getValidAddresses } from '@/utils/addressHelpers';
import { ReducerQuery } from '@/utils/reducer/sideEffectReducer';
import { SmartAccountMigrationStatus } from '@/smartAccountMigration/smartAccountMigration.types';
import {
	ConnectionMethod,
	Game,
	Balances,
	FluxAddressLock,
	FluxAddressDetails,
	FluxAddressTokenDetails,
	DialogType,
	MarketAddresses,
	MarketDetails,
	HodlClickerAddressLockDetailsViewModel,
} from '@/app/interfaces';

const getDefaultEcosystem = () => {
	// Each page of this origin can write `localStorage`. A value that is not an ecosystem would
	// stop the application at start, so it is ignored.
	const targetEcosystem = localStorage.getItem('targetEcosystem');
	const knownEcosystems: string[] = Object.values(Ecosystem);
	if (targetEcosystem && knownEcosystems.includes(targetEcosystem)) {
		return targetEcosystem as Ecosystem;
	}

	// Default to Lockquidity on the first visit.
	// If You are on L1 then it'll auto-fix to Flux (see handling of commonLanguage.queries.FindWeb3Instance)
	return Ecosystem.Lockquidity;
};

const defaultEcosystem = getDefaultEcosystem();

const config = getEcosystemConfig(defaultEcosystem);

const priceMultiplierAmount = localStorage.getItem('clientSettingsPriceMultiplierAmount')
	? (localStorage.getItem('clientSettingsPriceMultiplierAmount') as string)
	: '1.00';
const currency = localStorage.getItem('clientSettingsCurrency')
	? (localStorage.getItem('clientSettingsCurrency') as string)
	: 'USD';
const useEip1559 =
	!localStorage.getItem('clientSettingsUseEip1559') || localStorage.getItem('clientSettingsUseEip1559') === 'true';

const getHelpArticlesNetworkType = () => {
	const defaultHelpArticlesNetworkType = config.isArbitrumOnlyToken ? NetworkType.Arbitrum : NetworkType.Mainnet;
	const helpArticlesNetworkType =
		localStorage.getItem('helpArticlesNetworkType') && !config.isArbitrumOnlyToken
			? (localStorage.getItem('helpArticlesNetworkType') as NetworkType)
			: defaultHelpArticlesNetworkType;

	return helpArticlesNetworkType;
};

const helpArticlesNetworkType = getHelpArticlesNetworkType();

/** An empty gem-address map with every ecosystem key present. */
const getEmptyGemAddresses = (): Record<string, string[]> => ({
	[Ecosystem.Flux]: [],
	[Ecosystem.ArbiFlux]: [],
	[Ecosystem.Lockquidity]: [],
});

/**
 * Parses and validates the persisted gem-address map.
 *
 * Exported as a pure function so the validation can be exercised directly. It validates the
 * SHAPE, not merely that the JSON parsed: localStorage is user-editable and survives across
 * app versions, so syntactically valid JSON is no guarantee of a usable value. Consumers index
 * straight into this map by ecosystem and then call array methods on the result, so a missing
 * or non-array key would throw at runtime rather than degrade.
 *
 * @param rawJson The raw localStorage string, or null when unset.
 * @returns A map guaranteed to contain every ecosystem key, each holding an array of strings.
 */
export const parseStoredGemAddresses = (rawJson: string | null): Record<string, string[]> => {
	const defaults = getEmptyGemAddresses();
	if (!rawJson) {
		return defaults;
	}

	try {
		const parsed = JSON.parse(rawJson);

		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
			devLog('marketGemAddresses ignored: not an object', parsed);
			return defaults;
		}

		// Rebuilt from the defaults so every ecosystem key is guaranteed present, keeping only
		// entries that are valid addresses. Each page of this origin can write `localStorage`, so a
		// stored value is checked like a typed one before it goes into a smart contract call.
		const validated = defaults;
		for (const ecosystemKey of Object.keys(defaults)) {
			const storedAddresses = (parsed as Record<string, unknown>)[ecosystemKey];
			if (Array.isArray(storedAddresses)) {
				validated[ecosystemKey] = getValidAddresses(storedAddresses);
			}
		}
		return validated;
	} catch (err) {
		devLog('marketGemAddresses parse error:', err);
		return defaults;
	}
};

const getCustomMarketAddresses = () => parseStoredGemAddresses(localStorage.getItem('marketGemAddresses'));

const getMarketGemsCollected = () => {
	const defaultMarketGemsCollected = {
		count: 0,
		sumDollarAmount: 0,
	};

	const marketGemsCollectedJson = localStorage.getItem('marketGemsCollected');
	if (!marketGemsCollectedJson) {
		return defaultMarketGemsCollected;
	}
	try {
		const marketGemsCollected = JSON.parse(marketGemsCollectedJson);
		return marketGemsCollected;
	} catch (err) {
		devLog('marketGemsCollected parse error:', err);
		return defaultMarketGemsCollected;
	}
};

export const initialState = {
	//#region Pending Queries (Side-Effects Reducer pattern)

	/**
	 * The queries that are currently pending (waiting for a response)
	 */
	pendingQueries: [] as ReducerQuery[],
	/**
	 * Which new queries to add to pendingQueries after state changes (these are added at the end of the pendingQueries)
	 */
	query: undefined as ReducerQuery[] | undefined,
	/**
	 * The number of queries that have been added to pendingQueries. This number only increases and never decreases.
	 */
	queriesCount: 0,

	//#endregion

	forecastSettings: {
		amount: 0n,
		enabled: false,
		blocks: 0,

		forecastBurn: 0,
		forecastBurnAmount: '0',

		forecastTime: 0,
		forecastTimeAmount: '0',

		forecastAmount: '0', // This is used as Big in some places, but string in initial state.
		forecastBlocks: '0', // Used as number in some places, string in initial
		forecastStartBlocks: '0',
		forecastFluxPrice: '',
		alreadyMintedBlocks: 0,
	},
	isInitialized: false,
	isDisplayingLinks: false,
	hasWeb3: null as boolean | null,
	balances: null as Balances | null,
	selectedAddress: null as string | null,
	address: null as string | null,
	error: null as string | null,

	addressLock: null as FluxAddressLock | null,
	addressDetails: null as FluxAddressDetails | null,
	addressTokenDetails: null as FluxAddressTokenDetails | null,
	dialog: null as DialogType | null,
	dialogParams: undefined as Record<string, unknown> | undefined,

	lastDismissedPendingActionCount: 0,

	isIncorrectNetwork: false,
	isLate: false,

	searchQuery: '',

	/**
	 * These will come from fuse.js search
	 */
	helpArticles: [] as HelpArticle[],
	helpArticle: null as HelpArticle | null,
	helpArticlesNetworkType,

	isMobileDrawerOpen: false,
	connectionMethod: ConnectionMethod.MetaMask,
	ecosystem: defaultEcosystem,
	targetEcosystem: null as Ecosystem | null,

	clientSettings: {
		priceMultiplier: parseFloat(priceMultiplierAmount),
		priceMultiplierAmount,
		currency,
		useEip1559,
	},

	lastAccountRefreshTimestampMs: 0,

	//@todo merge these into market: {}
	//marketAddressLock: null,
	currentAddressMintableBalance: null as bigint | null,
	//urrentAddressMarketAddressLock: null,

	games: {
		[Game.DatamineGems]: {
			marketAddresses: null as MarketAddresses | null,
			totalContractRewardsAmount: null as bigint | null,
			totalContractLockedAmount: null as bigint | null,
		},
		[Game.HodlClicker]: {
			marketAddresses: null as MarketAddresses | null,
			totalContractRewardsAmount: null as bigint | null,
			totalContractLockedAmount: null as bigint | null,
		},
	},

	market: {
		gemAddresses: getCustomMarketAddresses(),
		gemsCollected: getMarketGemsCollected(),
	} as MarketDetails,

	// By default Hodl Clicker will be selected as the game, the UI will change the game on selection and update this variable
	game: Game.HodlClicker,

	currentAddressHodlClickerAddressLock: null as HodlClickerAddressLockDetailsViewModel | null,

	/**
	 * Smart account migration status of the connected account (see `src/smartAccountMigration/`).
	 * `null` when the feature is off (no receiver address in the config, or the wallet is on a
	 * different network) or the status is not known.
	 */
	smartAccountMigration: null as SmartAccountMigrationStatus | null,

	/**
	 * Smart account migration status of the displayed account (the address in the URL, or the
	 * connected account). The notice on the dashboard uses it. It is the same object as
	 * `smartAccountMigration` when the dashboard shows the connected account.
	 */
	displayedSmartAccountMigration: null as SmartAccountMigrationStatus | null,

	/**
	 * Accounts (with the network) for which the migration dialog was shown in this page visit.
	 * The dashboard opens the dialog by itself one time for each of them.
	 */
	shownSmartAccountMigrationDialogKeys: [] as string[],
};

export type AppState = typeof initialState;
