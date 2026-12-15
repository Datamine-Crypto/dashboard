import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Typography } from '@mui/material';
import React from 'react';
import { useAppStore } from '@/react/utils/appStore';

import { commonLanguage } from '@/app/state/commonLanguage';
import { getEcosystemConfig as getConfig } from '@/app/configs/config';

import { theme } from '@/react/utils/theme';
import Web3ErrorDialog from '@/react/elements/Dialogs/Web3ErrorDialog';
import { useShallow } from 'zustand/react/shallow';
import { dispatch as appDispatch } from '@/react/utils/appStore';

const GamePauseResumeDialog: React.FC = () => {
	const { addressDetails, error, ecosystem, currentAddressHodlClickerAddressLock } = useAppStore(
		useShallow((state) => ({
			addressDetails: state.addressDetails,
			error: state.error,
			ecosystem: state.ecosystem,
			currentAddressHodlClickerAddressLock: state.currentAddressHodlClickerAddressLock,
		}))
	);

	const isPaused = currentAddressHodlClickerAddressLock?.isPaused;

	if (!addressDetails) {
		return null;
	}

	const { mintableTokenShortName } = getConfig(ecosystem);
	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		appDispatch({
			type: isPaused ? commonLanguage.commands.GameFi.ResumeGame : commonLanguage.commands.GameFi.PauseGame,
		});
	};
	const onClose = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.Close });
	};
	const onCloseError = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.DismissError });
	};
	return (
		<Dialog open={true} onClose={onClose} aria-labelledby="alert-dialog-title">
			{error ? <Web3ErrorDialog open={true} error={error} onClose={onCloseError} /> : null}
			<form onSubmit={onSubmit}>
				<DialogTitle id="alert-dialog-title">
					{isPaused ? 'Resume Automatic Recompounding?' : 'Pause Automatic Recompounding?'}
				</DialogTitle>
				<DialogContent>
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
							You can pause or resume Automatic Recompounding at any time <strong>without any penalties</strong>. Use
							this feature to mint {mintableTokenShortName} tokens to any Ethereum address.
						</Typography>
						<Box
							sx={{
								my: 3,
							}}
						>
							<Typography component="div" gutterBottom={true}>
								You do not lose any time bonus when you pause or resume. Use pause when you need extra liquidity (to
								sell minted tokens), then resume Automatic Recompounding.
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
								While paused, your {mintableTokenShortName} tokens are not minted or burned automatically. Only you can
								mint tokens while paused.
							</Box>
						</Typography>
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
export default GamePauseResumeDialog;
