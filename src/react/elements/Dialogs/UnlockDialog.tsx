import {
	Alert,
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	Typography,
} from '@mui/material';
import React from 'react';
import { useAppStore } from '@/react/utils/appStore';

import { commonLanguage } from '@/app/state/commonLanguage';
import { getEcosystemConfig as getConfig } from '@/app/configs/config';

import { Token } from '@/app/interfaces';
import { theme } from '@/react/utils/theme';
import { formatBigInt, getFormattedMultiplier, getUsdAmount } from '@/utils/mathHelpers';
import { useSettingsCurrencyFormatter } from '@/currency/hooks/useSettingsCurrencyFormatter';
import Web3ErrorDialog from '@/react/elements/Dialogs/Web3ErrorDialog';
import { useShallow } from 'zustand/react/shallow';
import { dispatch as appDispatch } from '@/react/utils/appStore';
import { appPalette } from '@/theme/appTheme';

const localConfig = {
	/**
	 * IF a person will lose at least this amount in USD, show a warning message
	 */
	amountToLoseWarningThreshold: 5,
};

const UnlockDialog: React.FC = () => {
	const { addressDetails, error, ecosystem, balances, addressLock } = useAppStore(
		useShallow((state) => ({
			addressDetails: state.addressDetails,
			error: state.error,
			ecosystem: state.ecosystem,
			balances: state.balances,
			addressLock: state.addressLock,
		}))
	);
	const settingsCurrencyFormatter = useSettingsCurrencyFormatter();

	const amount = formatBigInt(addressLock?.amount ?? null);
	if (!addressDetails) {
		return null;
	}

	const { mintableTokenShortName, lockableTokenShortName } = getConfig(ecosystem);
	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		appDispatch({
			type: commonLanguage.commands.Flux.UnlockDamTokens,
		});
	};
	const onClose = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.Close });
	};
	const onCloseError = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.DismissError });
	};
	const getAmountLostAlert = () => {
		if (!balances) {
			return null;
		}
		const getMintAmount = () => {
			return addressDetails.mintAmount;
		};
		const mintAmount = getMintAmount();
		const unmintedUsdAmount = getUsdAmount(mintAmount, Token.Mintable, balances);
		// Also no warning while the prices are not loaded (the amount is then not a number)
		if (!(unmintedUsdAmount >= localConfig.amountToLoseWarningThreshold)) {
			return null;
		}
		const moneyAmount = settingsCurrencyFormatter.format(unmintedUsdAmount);
		return (
			<Box
				sx={{
					mt: 3,
				}}
			>
				<Alert severity="error">
					<Box
						sx={{
							mb: 1,
							fontWeight: 'bold',
						}}
					>
						WARNING: YOU ARE ABOUT TO LOSE{' '}
						<Box
							style={{ color: appPalette.highlight }}
							sx={{
								fontSize: '1.1rem',
								display: 'inline',
							}}
						>
							{moneyAmount} {settingsCurrencyFormatter.currencyCode}
						</Box>{' '}
						IN UNMINTED {mintableTokenShortName}. IF YOU CONTINUE THIS UNMINTED AMOUNT WILL BE LOST!
					</Box>
					If you are seeing this warning it means you have at least{' '}
					{settingsCurrencyFormatter.format(localConfig.amountToLoseWarningThreshold)} in unminted{' '}
					{mintableTokenShortName}! Please mint your {mintableTokenShortName} first before continuing.
				</Alert>
			</Box>
		);
	};
	return (
		<Dialog open={true} onClose={onClose} aria-labelledby="alert-dialog-title">
			{error ? <Web3ErrorDialog open={true} error={error} onClose={onCloseError} /> : null}
			<form onSubmit={onSubmit}>
				<DialogTitle id="alert-dialog-title">{'Stop Mint?'}</DialogTitle>
				<DialogContent>
					<Box>
						Tokens To Return:{' '}
						<Box
							sx={{
								display: 'inline',
								fontWeight: 'fontWeightBold',
							}}
						>
							{amount} {lockableTokenShortName}
						</Box>
					</Box>
					<Box
						sx={{
							my: 2,
						}}
					>
						<Divider />
					</Box>
					<Box
						sx={{
							mb: 6,
						}}
					>
						<Typography component="div" gutterBottom={true}>
							You can stop your validator at any time to get 100% of your {lockableTokenShortName} tokens back.
						</Typography>
						<Box
							sx={{
								my: 3,
							}}
						>
							<Typography component="div" gutterBottom={true}>
								Please note that stopping a validator will cause you to lose your current{' '}
								<Box
									style={{ whiteSpace: 'nowrap' }}
									sx={{
										fontWeight: 'fontWeightBold',
										display: 'inline',
									}}
								>
									{getFormattedMultiplier(addressDetails.addressTimeMultiplier)}
								</Box>{' '}
								time bonus. Restarting a validator will reset the time bonus.
							</Typography>
						</Box>
						<Typography component="div" style={{ color: theme.classes.palette.highlight }}>
							Important Note:{' '}
							<Box
								sx={{
									fontWeight: 'bold',
									display: 'inline',
								}}
							>
								Any unminted {mintableTokenShortName} tokens will be lost.
							</Box>
						</Typography>
						{getAmountLostAlert()}
					</Box>
				</DialogContent>
				<DialogActions>
					<Box
						sx={{
							mb: 1,
							mr: 2,
						}}
					>
						<Box
							sx={{
								mr: 2,
								display: 'inline-block',
							}}
						>
							<Button onClick={onClose}>Cancel</Button>
						</Box>
						<Button type="submit" color="secondary" size="large" variant="outlined">
							Continue
						</Button>
					</Box>
				</DialogActions>
			</form>
		</Dialog>
	);
};
export default UnlockDialog;
