import { Upgrade as UpgradeIcon } from '@mui/icons-material';
import { Alert, AlertTitle, Box, Button, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { commonLanguage } from '@/app/state/commonLanguage';
import { dispatch as appDispatch, useAppStore } from '@/react/utils/appStore';
import {
	getDisplayedSmartAccountMigration,
	hasEnabledValidator,
	isSmartAccountMigrationAvailable,
	isSmartAccountMigrationNecessary,
	isSmartAccountMigrationNotDeployed,
	isSmartAccountMigrationOfConnectedAccount,
} from '@/smartAccountMigration/helpers/migrationStatus';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';

const { text } = smartAccountMigrationConfig;

const showMigrationDialog = () => {
	appDispatch({ type: commonLanguage.commands.SmartAccount.ShowMigrationDialog });
};

/**
 * Notice for a displayed account that is a smart account (it has code) and has no
 * `ERC777TokensRecipient` in the ERC-1820 registry. The displayed account is the address in the
 * URL, or the connected account when the URL has no address.
 *
 * It shows nothing for a plain account, for a migrated account, and when the feature is off
 * (see `smartAccountMigration.config.ts`). It also shows nothing before the account enabled its
 * validator in the selected ecosystem (the "Enable" step, see `hasEnabledValidator`).
 *
 * The "Migrate account" button opens `SmartAccountMigrationDialog`, which explains the migration
 * and sends the one registration transaction. Only the account itself can send it, so the button shows only when the displayed account is the connected account. For a
 * different account the notice tells the user to select that account in the wallet.
 * The notice goes away after the next account refresh.
 *
 * The second paragraph and the button depend on the receiver contract:
 * - deployed on the network: the button for the connected account,
 * - not deployed on the network: the migration is not available, and what to do until then,
 * - not known (a failed read): no second paragraph and no button until the next refresh.
 *
 * The component reads the app store, so it is not wrapped in `React.memo`. The selector gives
 * booleans and one address, so it renders again only when one of them changes.
 */
const SmartAccountMigrationNotice: React.FC = () => {
	const { accountAddress, isConnectedAccount, isMigrationNecessary, isMigrationAvailable, isMigrationNotDeployed } =
		useAppStore(
			useShallow((state) => {
				const status = getDisplayedSmartAccountMigration(state);
				return {
					accountAddress: status?.accountAddress ?? null,
					isConnectedAccount: isSmartAccountMigrationOfConnectedAccount(status, state.selectedAddress),
					isMigrationNecessary: isSmartAccountMigrationNecessary(status) && hasEnabledValidator(state),
					isMigrationAvailable: isSmartAccountMigrationAvailable(status),
					isMigrationNotDeployed: isSmartAccountMigrationNotDeployed(status),
				};
			})
		);

	if (!isMigrationNecessary) {
		return null;
	}

	const getMigrateButton = () => {
		if (!isMigrationAvailable || !isConnectedAccount) {
			return null;
		}
		return (
			<Button
				color="warning"
				variant="contained"
				size="large"
				startIcon={<UpgradeIcon />}
				onClick={showMigrationDialog}
				sx={{ mt: 1.5, fontWeight: 'bold' }}
			>
				{text.noticeMigrateButton}
			</Button>
		);
	};

	const getNextStepText = () => {
		if (isMigrationAvailable) {
			return isConnectedAccount ? null : text.noticeSelectAccount;
		}
		if (isMigrationNotDeployed) {
			return text.noticeNotAvailable;
		}
		return null;
	};
	const nextStepText = getNextStepText();

	return (
		<Box sx={{ mb: 3 }}>
			<Alert severity="warning" variant="outlined">
				<AlertTitle>{text.noticeTitle}</AlertTitle>
				<Typography component="div" variant="body2" gutterBottom={true}>
					{text.noticeAccountLabel} {accountAddress}
				</Typography>
				<Typography component="div" variant="body2" gutterBottom={nextStepText !== null}>
					{isConnectedAccount ? text.noticeProblem : text.noticeProblemOtherAccount}
				</Typography>
				{nextStepText !== null ? (
					<Typography component="div" variant="body2">
						{nextStepText}
					</Typography>
				) : null}
				{getMigrateButton()}
			</Alert>
		</Box>
	);
};

export default SmartAccountMigrationNotice;
