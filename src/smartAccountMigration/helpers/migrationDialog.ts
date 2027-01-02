import { getEcosystemConfig } from '@/app/configs/config';
import { DialogType } from '@/app/interfaces';
import { AppState } from '@/app/state/initialState';
import { parseWeb3Error } from '@/errors/parseWeb3Error';
import {
	getDisplayedSmartAccountMigration,
	hasEnabledValidator,
	isSmartAccountMigrationAvailable,
	isSmartAccountMigrationNecessary,
	isSmartAccountMigrationOfConnectedAccount,
} from '@/smartAccountMigration/helpers/migrationStatus';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import {
	SmartAccountMigrationDialogParams,
	SmartAccountMigrationDialogSource,
} from '@/smartAccountMigration/smartAccountMigration.types';

/** The part of the app state that opens the migration dialog. */
type MigrationDialogState = Pick<
	AppState,
	'dialog' | 'dialogParams' | 'error' | 'shownSmartAccountMigrationDialogKeys'
>;

/** The migration is necessary one time for each account on each network, so the key has both. */
const getDialogKey = (appState: Pick<AppState, 'ecosystem'>, accountAddress: string): string =>
	`${getEcosystemConfig(appState.ecosystem).layer}:${accountAddress.toLowerCase()}`;

/**
 * Opens the migration dialog and remembers that it was shown for this account on this network,
 * so the dashboard does not open it again without an action of the user.
 * It clears `error`: the migration dialog replaces the error dialog.
 */
export const getOpenMigrationDialogState = (
	appState: Pick<AppState, 'ecosystem' | 'shownSmartAccountMigrationDialogKeys'>,
	dialogParams: SmartAccountMigrationDialogParams
): MigrationDialogState => {
	const dialogKey = getDialogKey(appState, dialogParams.accountAddress);
	const shownKeys = appState.shownSmartAccountMigrationDialogKeys;
	return {
		dialog: DialogType.SmartAccountMigration,
		dialogParams: { ...dialogParams },
		error: null,
		shownSmartAccountMigrationDialogKeys: shownKeys.includes(dialogKey) ? shownKeys : [...shownKeys, dialogKey],
	};
};

/**
 * Opens the migration dialog after an account refresh that detected a smart account that must migrate.
 *
 * It gives an empty object (no change) when:
 * - a different dialog is open (the next refresh tries again),
 * - the dialog was shown before for this account on this network in this page visit,
 * - the displayed account is not the connected account, or the receiver is not deployed: the user
 *   cannot migrate then, so only the notice on the page shows.
 *
 * @param appState The app state with the result of the refresh.
 */
export const getDetectedMigrationDialogState = (appState: AppState): Partial<MigrationDialogState> => {
	const status = getDisplayedSmartAccountMigration(appState);
	const isDialogNecessary =
		appState.dialog === null &&
		isSmartAccountMigrationNecessary(status) &&
		isSmartAccountMigrationAvailable(status) &&
		isSmartAccountMigrationOfConnectedAccount(status, appState.selectedAddress) &&
		hasEnabledValidator(appState);
	if (!status || !isDialogNecessary) {
		return {};
	}
	if (appState.shownSmartAccountMigrationDialogKeys.includes(getDialogKey(appState, status.accountAddress))) {
		return {};
	}
	return getOpenMigrationDialogState(appState, {
		accountAddress: status.accountAddress,
		source: SmartAccountMigrationDialogSource.Detected,
		returnDialog: null,
	});
};

/**
 * True when a token contract refused to give tokens to an address that has code and no
 * `ERC777TokensRecipient`. The migration of that address corrects this error.
 */
export const isTokensRecipientMissingError = (error: unknown): boolean => {
	const { message, revertReason, technicalDetails } = parseWeb3Error(error);
	return [message, revertReason, technicalDetails].some((errorText) =>
		errorText?.includes(smartAccountMigrationConfig.tokensRecipientMissingReason)
	);
};

/** Reads the params of the open migration dialog, or `null` when they are not there. */
export const getMigrationDialogParams = (
	appState: Pick<AppState, 'dialog' | 'dialogParams'>
): SmartAccountMigrationDialogParams | null => {
	if (appState.dialog !== DialogType.SmartAccountMigration || !appState.dialogParams?.accountAddress) {
		return null;
	}
	return appState.dialogParams as unknown as SmartAccountMigrationDialogParams;
};
