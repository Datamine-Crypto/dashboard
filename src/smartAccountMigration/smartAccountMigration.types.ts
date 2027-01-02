import type { DialogType } from '@/app/interfaces';

/** Why the migration dialog is open. It selects the first text of the dialog. */
export enum SmartAccountMigrationDialogSource {
	/** The dashboard detected an account that must migrate, or the user clicked the button of the notice. */
	Detected = 'DETECTED',
	/** A mint or a validator stop failed: an address cannot receive ERC-777 tokens. */
	TransactionFailed = 'TRANSACTION_FAILED',
}

/** `dialogParams` of `DialogType.SmartAccountMigration`. */
export interface SmartAccountMigrationDialogParams {
	/** The account that must migrate. For a failed mint this is the address that the user entered. */
	accountAddress: string;
	source: SmartAccountMigrationDialogSource;
	/** The dialog of the failed transaction. It opens again after the migration, so the user can try again. */
	returnDialog: DialogType | null;
}

/**
 * What the dashboard knows about one account for the smart account migration.
 * `FindAccountState` reads it each refresh while the config has a receiver address for the layer
 * and the wallet is on the chain of the ecosystem.
 */
export interface SmartAccountMigrationStatus {
	/** The account that this status is about. */
	accountAddress: string;
	/** True when the account has code: an EIP-7702 smart account or a contract wallet. */
	hasAccountCode: boolean;
	/**
	 * The `ERC777TokensRecipient` of the account in the ERC-1820 registry.
	 * The zero address when the account has none.
	 */
	tokensRecipientImplementerAddress: string;
	/**
	 * `true`: the receiver contract has code on the network, so the migration transaction can be
	 * sent. `false`: the receiver is not deployed on the network. `null`: not known (the read
	 * failed). The notice has the "Migrate" button only for `true`.
	 */
	isMigrationAvailable: boolean | null;
}

/**
 * The two statuses that `FindAccountState` reads. They are the same object when the dashboard
 * shows the account of the wallet.
 */
export interface SmartAccountMigrationStatuses {
	/**
	 * Status of the account of the wallet. Only this account can send transactions, so the
	 * "Migrate" command and the Start Validator warning use it.
	 */
	connectedAccount: SmartAccountMigrationStatus | null;
	/** Status of the account that the dashboard shows (address in the URL). The notice uses it. */
	displayedAccount: SmartAccountMigrationStatus | null;
}
