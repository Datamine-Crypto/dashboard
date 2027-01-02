import { WarningAmber as WarningIcon } from '@mui/icons-material';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { commonLanguage } from '@/app/state/commonLanguage';
import { dispatch as appDispatch, useAppStore } from '@/react/utils/appStore';
import { getMigrationDialogParams } from '@/smartAccountMigration/helpers/migrationDialog';
import {
	isSmartAccountMigrationAvailable,
	isSmartAccountMigrationNecessary,
	isSmartAccountMigrationNotDeployed,
	isSmartAccountMigrationPending,
} from '@/smartAccountMigration/helpers/migrationStatus';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';
import { SmartAccountMigrationDialogSource } from '@/smartAccountMigration/smartAccountMigration.types';
import { appPalette } from '@/theme/appTheme';
import { isSameAddress } from '@/utils/addressHelpers';

const { dialogText } = smartAccountMigrationConfig;

const DIALOG_TITLE_ID = 'smart-account-migration-dialog-title';

const startMigration = () => {
	appDispatch({ type: commonLanguage.commands.SmartAccount.Migrate });
};

const closeDialog = () => {
	appDispatch({ type: commonLanguage.commands.Dialog.Close });
};

/**
 * Explains the smart account migration and starts it.
 *
 * It opens in three ways (see `helpers/migrationDialog.ts`): the dashboard detected that the
 * connected account must migrate, a mint or a validator stop failed because an address cannot
 * receive ERC-777 tokens, or the user clicked the button of the notice.
 *
 * The address in the dialog is the address that could not receive the tokens. It can be a
 * different account (a mint to a different address). Only the account itself can migrate, so the
 * "Migrate" button shows only for the connected account.
 *
 * The component reads the app store, so it is not wrapped in `React.memo`.
 */
const SmartAccountMigrationDialog: React.FC = () => {
	const { dialogParams, connectedAddress, isMigrationNecessary, isMigrationAvailable, isNotDeployed, isPending } =
		useAppStore(
			useShallow((state) => ({
				dialogParams: getMigrationDialogParams(state),
				connectedAddress: state.selectedAddress,
				isMigrationNecessary: isSmartAccountMigrationNecessary(state.smartAccountMigration),
				// The receiver is the same for all accounts of a network, so the status of the connected account tells it
				isMigrationAvailable: isSmartAccountMigrationAvailable(state.smartAccountMigration),
				isNotDeployed: isSmartAccountMigrationNotDeployed(state.smartAccountMigration),
				isPending: isSmartAccountMigrationPending(state.pendingQueries),
			}))
		);

	if (!dialogParams) {
		return null;
	}

	const { accountAddress, source, returnDialog } = dialogParams;
	const isConnectedAccount = isSameAddress(accountAddress, connectedAddress);
	const isTransactionFailed = source === SmartAccountMigrationDialogSource.TransactionFailed;

	const returnToPreviousDialog = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog: returnDialog } });
	};

	const getProblemText = () => {
		if (isTransactionFailed) {
			return dialogText.problemTransactionFailed;
		}
		return isConnectedAccount ? dialogText.problemDetected : dialogText.problemOtherAccount;
	};

	const getExplanation = () => (
		<>
			<Typography variant="subtitle1" component="div" sx={{ fontWeight: 'bold' }}>
				{dialogText.explanationTitle}
			</Typography>
			<Box component="ul" sx={{ mt: 1, mb: 0, pl: 3, color: appPalette.textSecondary }}>
				{dialogText.explanation.map((explanationItem) => (
					<Typography key={explanationItem} component="li" sx={{ mb: 1 }}>
						{explanationItem}
					</Typography>
				))}
			</Box>
		</>
	);

	const getNextStep = () => {
		if (isNotDeployed) {
			return <Typography>{dialogText.notAvailable}</Typography>;
		}
		if (!isConnectedAccount) {
			return <Typography>{isTransactionFailed ? dialogText.otherTargetAccount : dialogText.selectAccount}</Typography>;
		}
		return (
			<>
				{getExplanation()}
				{isTransactionFailed ? <Typography sx={{ mt: 2 }}>{dialogText.returnAfterMigration}</Typography> : null}
			</>
		);
	};

	const getMigrateButton = () => {
		if (!isConnectedAccount || isNotDeployed) {
			return null;
		}
		// Disabled until an account refresh confirms the facts that the "Migrate" command needs
		return (
			<Button
				onClick={startMigration}
				disabled={isPending || !isMigrationNecessary || !isMigrationAvailable}
				color="warning"
				size="large"
				variant="contained"
			>
				{isPending ? dialogText.migratePendingButton : dialogText.migrateButton}
			</Button>
		);
	};

	return (
		<Dialog open={true} onClose={closeDialog} maxWidth="sm" fullWidth aria-labelledby={DIALOG_TITLE_ID}>
			<DialogTitle id={DIALOG_TITLE_ID} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
				<WarningIcon fontSize="large" sx={{ color: appPalette.warning }} />
				{dialogText.title}
			</DialogTitle>
			<DialogContent>
				<Typography>{getProblemText()}</Typography>
				<Box sx={{ my: 3, p: 1.5, borderRadius: 1, bgcolor: appPalette.secondaryBackground }}>
					<Typography variant="caption" component="div" sx={{ color: appPalette.textMuted }}>
						{isConnectedAccount ? dialogText.connectedAccountLabel : dialogText.otherAccountLabel}
					</Typography>
					<Typography sx={{ fontWeight: 'bold', wordBreak: 'break-all' }}>{accountAddress}</Typography>
				</Box>
				{getNextStep()}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
				{!isConnectedAccount && returnDialog ? (
					<Button onClick={returnToPreviousDialog} color="secondary" size="large" variant="outlined">
						{dialogText.backButton}
					</Button>
				) : null}
				<Button onClick={closeDialog}>{getMigrateButton() ? dialogText.notNowButton : dialogText.closeButton}</Button>
				{getMigrateButton()}
			</DialogActions>
		</Dialog>
	);
};

export default SmartAccountMigrationDialog;
