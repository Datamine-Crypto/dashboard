import { keccak256, toHex, zeroAddress } from 'viem';
import { Layer } from '@/app/configs/config.common';

/**
 * Settings of the smart account migration.
 *
 * DAM, FLUX, ArbiFLUX and LOCK are ERC-777 tokens. An ERC-777 token does not send or mint tokens
 * to an account that has code, unless the account has an `ERC777TokensRecipient` in the ERC-1820
 * registry. An account gets code when its owner changes it to a smart account (EIP-7702, for
 * example a MetaMask Smart Account). After that, a mint to the account and the stop of its
 * validator fail.
 *
 * The migration is one transaction from the account. It registers a shared receiver contract as
 * the `ERC777TokensRecipient` of the account. The receiver accepts all tokens and keeps no state.
 */

/** Name of the interface in the ERC-777 standard. The registry uses the hash of this name. */
const TOKENS_RECIPIENT_INTERFACE_NAME = 'ERC777TokensRecipient';

/**
 * Address of the shared receiver contract (`SmartAccountTokensRecipient`).
 *
 * The contract and its tests are in the `datamine-smart-contract-tests` repository
 * (`contracts/receivers/SmartAccountTokensRecipient.sol`). That file also has the deployer
 * contract (`SmartAccountTokensRecipientDeployer`), which deploys the receiver with CREATE2
 * through the public deterministic deployment proxy. One compilation gives the same address on
 * Ethereum mainnet and on Arbitrum. The address comes from the compiled bytecode, so it is
 * known only after the compilation that is used for the deployment.
 *
 * The address below is `tokensRecipient` of the deployer contract on Arbitrum One (deployed on
 * 2027-01-02). The Ethereum mainnet deployment must use the same compilation in Remix: Solidity
 * 0.8.30, default EVM version, optimizer 200 runs, Via IR off, file `SmartAccountTokensRecipient.sol`
 * in the workspace root, CRLF line endings. Other settings give a different address.
 *
 * While the address has no code on a network (the contract is not deployed there), the notice
 * still shows for a smart account, with no "Migrate" button and with the text
 * `noticeNotAvailable`. `null` sets the feature to off (no notice, no extra reads).
 * The address is fixed here and is never read from a server, the URL or `localStorage`.
 */
const SHARED_TOKENS_RECIPIENT_ADDRESS: string | null = '0x36a84AC7e08c9687418A5De8564c1e02134217F5';
const MAINNET_TOKENS_RECIPIENT_ADDRESS: string | null = SHARED_TOKENS_RECIPIENT_ADDRESS;
const ARBITRUM_TOKENS_RECIPIENT_ADDRESS: string | null = SHARED_TOKENS_RECIPIENT_ADDRESS;

const MILLISECONDS_PER_MINUTE = 60 * 1000;

export const smartAccountMigrationConfig = {
	/** The ERC-1820 registry. It has the same address on Ethereum mainnet and on Arbitrum. */
	erc1820RegistryAddress: '0x1820a4B7618BdE71Dce8cdc73aAB6C95905faD24',

	tokensRecipientInterfaceName: TOKENS_RECIPIENT_INTERFACE_NAME,
	/** Key of the interface in the registry: `keccak256("ERC777TokensRecipient")`. */
	tokensRecipientInterfaceHash: keccak256(toHex(TOKENS_RECIPIENT_INTERFACE_NAME)),

	/** The shared receiver contract for each layer. See the constants above. */
	tokensRecipientAddressByLayer: {
		[Layer.Layer1]: MAINNET_TOKENS_RECIPIENT_ADDRESS,
		[Layer.Layer2]: ARBITRUM_TOKENS_RECIPIENT_ADDRESS,
	} as Record<Layer, string | null>,

	/** Part of the revert reason of an ERC-777 token when the target has code and no `ERC777TokensRecipient`. */
	tokensRecipientMissingReason: 'token recipient contract has no implementer for ERC777TokensRecipient',

	/** The registry gives this address for an account that has no `ERC777TokensRecipient`. */
	noImplementerAddress: zeroAddress,
	/** `eth_getCode` gives this value for an account without code (a plain account). */
	emptyAccountCode: '0x',

	/**
	 * When the receiver address has no code on the network, the dashboard reads its code again
	 * only after this time. A receiver that has code is not read again in the same page visit.
	 */
	receiverRecheckIntervalMs: 10 * MILLISECONDS_PER_MINUTE,

	/** Key of the registry read for the account of the wallet in the multicall batch of `FindAccountState`. */
	implementerMulticallKey: 'tokensRecipientImplementerAddress',
	/**
	 * Key of the registry read for the displayed account (address in the URL) in the same batch.
	 * It is used only when the displayed account is not the account of the wallet.
	 */
	displayedImplementerMulticallKey: 'displayedTokensRecipientImplementerAddress',

	errors: {
		ReceiverNotAvailable: 'The smart account migration is not available on this network.',
		ReceiverNotRead:
			'The dashboard could not read the network to prepare the migration. No transaction was sent. Try again.',
		TransactionReverted:
			'The network reverted the migration transaction. Your account is not migrated. Try the migration again.',
	},

	text: {
		noticeTitle: 'Smart account migration is necessary',
		/** Shown in front of the displayed account address, so the user knows which account the notice is about. */
		noticeAccountLabel: 'Account:',
		noticeProblem:
			'Your account is a smart account with no registered ERC-777 token receiver. Until you migrate, a direct mint to your address fails and you cannot stop your validator.',
		/** The problem text when the displayed account is not the account of the wallet. */
		noticeProblemOtherAccount:
			'This account is a smart account with no registered ERC-777 token receiver. Until the account is migrated, a direct mint to its address fails and its validator cannot be stopped.',
		/** Shown in place of the "Migrate" button when the displayed account is not the account of the wallet. */
		noticeSelectAccount: 'Only this account can do the migration. To migrate, select this account in your wallet.',
		noticeNotAvailable:
			'The migration is not available on this network at this time. Until it is available, an EIP-7702 smart account (for example a MetaMask Smart Account) can change back to a standard account in the wallet. Then the mint and the validator stop work.',
		/** Shown in the Start Validator dialog for an account that needs the migration. */
		startValidatorWarning:
			'Your account is a smart account with no registered ERC-777 token receiver. If you start a validator now, a direct mint to your address fails and you cannot stop the validator. Do the smart account migration first (see the notice on the dashboard), or use a standard account.',
		/** Opens the migration dialog. */
		noticeMigrateButton: 'Migrate account',
		pendingDialogTitle: 'Awaiting Smart Account Migration Confirmation',
		pendingDialogTransactionName: 'Smart Account Migration',
		failedDialogTitle: 'Smart Account Migration Failed',
	},

	/** Texts of `SmartAccountMigrationDialog`. */
	dialogText: {
		title: 'Smart account migration is necessary',
		problemDetected:
			'Your account is a smart account. It cannot receive new tokens from your validator yet. Until you migrate, a direct mint to your address fails and you cannot stop your validator.',
		problemOtherAccount:
			'This account is a smart account. Until it is migrated, a direct mint to its address fails and its validator cannot be stopped.',
		problemTransactionFailed:
			'Your transaction was not sent, because it would fail. The address below is a smart account or a contract, and it cannot receive these tokens yet.',
		connectedAccountLabel: 'Your account',
		otherAccountLabel: 'Account',
		explanationTitle: 'What the migration does',
		explanation: [
			'It registers a token receiver for your account, so your account can receive DAM, FLUX, ArbiFLUX and LOCK.',
			'It is one transaction. You pay only the network fee. It is necessary one time on each network.',
			'It does not move your tokens and it gives no permission to spend them.',
			'Your validator continues to run and keeps its multipliers.',
		],
		returnAfterMigration: 'After the migration you go back to the previous step, and you can try again.',
		selectAccount: 'Only this account can do the migration. To migrate, select this account in your wallet.',
		otherTargetAccount:
			'Only this account can do the migration. To continue now, go back and enter a different address. To migrate, select this account in your wallet.',
		notAvailable:
			'The migration is not available on this network at this time. Until it is available, an EIP-7702 smart account (for example a MetaMask Smart Account) can change back to a standard account in the wallet. Then the mint and the validator stop work.',
		migrateButton: 'Migrate now',
		migratePendingButton: 'Migration in progress',
		notNowButton: 'Not now',
		backButton: 'Back',
		closeButton: 'Close',
	},
} as const;
