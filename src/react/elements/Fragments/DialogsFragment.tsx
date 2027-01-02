import React, { lazy } from 'react';
import { DialogType } from '@/app/interfaces';
import { useAppStore, dispatch as appDispatch } from '@/react/utils/appStore';
import { commonLanguage } from '@/app/state/commonLanguage';
import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';
import ErrorBoundary from '@/errors/appErrors/components/ErrorBoundary';
import BurnDialog from '@/react/elements/Dialogs/BurnDialog';
import BurnInfoDialog from '@/react/elements/Dialogs/BurnInfoDialog';
import DamLockDialog from '@/react/elements/Dialogs/DamLockDialog';
import MarketDepositWithdrawDialog from '@/react/elements/Dialogs/GameFi/MarketDepositWithdrawDialog';
import MessageDialog from '@/react/elements/Dialogs/MessageDialog';
import MintDialog from '@/react/elements/Dialogs/MintDialog';
import SettingsDialog from '@/react/elements/Dialogs/SettingsDialog';
import UnlockDialog from '@/react/elements/Dialogs/UnlockDialog';
import MintSettingsDialog from '@/react/elements/Dialogs/MinterSettingsDialog';
import SmartAccountMigrationDialog from '@/smartAccountMigration/components/SmartAccountMigrationDialog';
import { useShallow } from 'zustand/react/shallow';
import PauseResumeGameDialog from '@/react/elements/Dialogs/GameFi/PauseResumeGameDialog';

const MarketCollectRewardsDialog = lazy(() => import('@/react/elements/Dialogs/GameFi/MarketCollectRewardsDialog'));
const ZeroBalanceDialog = lazy(() => import('@/react/elements/Dialogs/ZeroBalanceDialog'));

/** A dialog that throws is closed, so it does not stay open in the app state with nothing on screen. */
const closeDialog = () => {
	appDispatch({ type: commonLanguage.commands.Dialog.Close });
};

/**
 * Shows the open dialog of the app state. The dialog is in an error boundary: an exception in a
 * dialog closes that dialog and shows in the red error card. The page stays in use, and the
 * next dialog opens as usual (`resetKey` is the dialog type).
 */
const DialogsFragment: React.FC = () => {
	const { dialog, dialogParams } = useAppStore(
		useShallow((state) => ({
			dialog: state.dialog,
			dialogParams: state.dialogParams,
		}))
	);

	const getDialog = () => {
		const onClose = closeDialog;
		if (!dialog) {
			return null;
		}
		switch (dialog) {
			case DialogType.Mint:
				return <MintDialog />;
			case DialogType.LockIn:
				return <DamLockDialog />;
			case DialogType.Burn:
				return <BurnDialog />;
			case DialogType.BurnInfo:
				return <BurnInfoDialog />;
			case DialogType.Unlock:
				return <UnlockDialog />;
			case DialogType.MintSettings:
				return <MintSettingsDialog />;
			case DialogType.PauseResumeGame:
				return <PauseResumeGameDialog />;

			case DialogType.SmartAccountMigration:
				return <SmartAccountMigrationDialog />;

			case DialogType.ZeroEth:
			case DialogType.ZeroDam:
				return <ZeroBalanceDialog dialogType={dialog} />;
			case DialogType.TitleMessage: {
				// Read defensively rather than destructuring: this runs during render, so a
				// missing `dialogParams` would throw and take down the entire dialog tree
				// instead of simply failing to show one dialog.
				const { title, message } = (dialogParams ?? {}) as { title?: React.ReactNode; message?: React.ReactNode };
				if (!title && !message) {
					return null;
				}
				return <MessageDialog title={title} message={message} open={true} onClose={onClose} />;
			}
			case DialogType.ClientSettings: {
				return <SettingsDialog />;
			}
			// Market dialogs
			case DialogType.MarketCollectRewards:
				return <MarketCollectRewardsDialog />;
			case DialogType.MarketDepositWithdraw:
				return <MarketDepositWithdrawDialog />;
		}
	};
	return (
		<ErrorBoundary
			sectionName={appErrorsConfig.sectionNames.dialog}
			resetKey={dialog}
			isPlaceholderHidden
			onError={closeDialog}
		>
			{getDialog()}
		</ErrorBoundary>
	);
};
export default DialogsFragment;
