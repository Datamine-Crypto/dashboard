import {
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	FormControl,
	FormLabel,
	RadioGroup,
	TextField,
	Typography,
} from '@mui/material';
import React from 'react';
import { getEcosystemConfig } from '@/app/configs/config';

import { formatBigInt } from '@/utils/mathHelpers';
import { useAppStore } from '@/react/utils/appStore';

import { commonLanguage } from '@/app/state/commonLanguage';
import { useShallow } from 'zustand/react/shallow';
import { dispatch as appDispatch } from '@/react/utils/appStore';
import MintingAddressOption from '@/react/elements/Dialogs/MintingAddressOption';
import {
	getMintingAddressOptions,
	MintingAddressType,
	startValidatorText,
} from '@/react/elements/Dialogs/startValidatorOptions';
import SmartAccountStartValidatorWarning from '@/smartAccountMigration/components/SmartAccountStartValidatorWarning';

/** The values of the Start Validator form. */
interface StartValidatorForm {
	/** Validator size, as the user entered it. */
	amount: string;
	minterType: MintingAddressType;
	/** The minter address that the user entered. Only used for Delegated Minting. */
	delegatedMinterAddress: string;
}

const DamLockDialog: React.FC = () => {
	const { balances, selectedAddress, error, ecosystem } = useAppStore(
		useShallow((state) => ({
			balances: state.balances,
			selectedAddress: state.selectedAddress,
			error: state.error,
			ecosystem: state.ecosystem,
		}))
	);

	const total = formatBigInt(balances?.damToken ?? null);

	const { lockableTokenShortName, mintableTokenShortName, gameHodlClickerAddress } = getEcosystemConfig(ecosystem);

	// Memoized so each option gets a stable feature list (MintingAddressOption is a React.memo component)
	const mintingAddressOptions = React.useMemo(
		() =>
			getMintingAddressOptions({
				lockableTokenShortName,
				mintableTokenShortName,
				isAutomaticRecompoundingAvailable: !!gameHodlClickerAddress,
			}),
		[lockableTokenShortName, mintableTokenShortName, gameHodlClickerAddress]
	);

	// One small form object. The dialog is mounted again each time it opens, so the form starts new.
	const [form, setForm] = React.useState<StartValidatorForm>({
		amount: total,
		minterType: mintingAddressOptions[0].type,
		delegatedMinterAddress: '',
	});
	const updateForm = (formChanges: Partial<StartValidatorForm>) => {
		setForm((currentForm) => ({ ...currentForm, ...formChanges }));
	};

	if (!balances || !selectedAddress) {
		return null;
	}

	const isDelegatedMinting = form.minterType === MintingAddressType.DelegatedMinting;
	// The address error belongs to the minter address field. All other errors belong to the amount field.
	const isMinterAddressError = error === commonLanguage.errors.InvalidAddress;

	/**
	 * Changes the minter (the option or the entered address). An address error is for the old
	 * minter, so it is removed. If not, it would stay on the screen for an option that has no address field.
	 */
	const updateMinter = (minterChanges: Pick<Partial<StartValidatorForm>, 'minterType' | 'delegatedMinterAddress'>) => {
		if (isMinterAddressError) {
			appDispatch({ type: commonLanguage.commands.Dialog.DismissError });
		}
		updateForm(minterChanges);
	};

	/**
	 * Finds the address that is allowed to mint for this validator.
	 * Automatic Recompounding uses the recompounding smart contract.
	 * Self Minting uses the connected address. Delegated Minting uses the entered address
	 * (`handleCommand.ts` checks it with `getValidAddress` before the transaction starts).
	 */
	const getMinterAddress = () => {
		if (form.minterType === MintingAddressType.AutomaticRecompounding && gameHodlClickerAddress) {
			return gameHodlClickerAddress;
		}
		if (isDelegatedMinting) {
			return form.delegatedMinterAddress;
		}
		return selectedAddress;
	};
	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		appDispatch({
			type: commonLanguage.commands.Flux.LockInDamTokens,
			payload: {
				amount: form.amount,
				minterAddress: getMinterAddress(),
			},
		});
	};
	const onClose = (_event: object, reason?: string) => {
		// Prevent closing by clicking outside dialog
		if (reason === 'backdropClick') {
			return;
		}
		appDispatch({ type: commonLanguage.commands.Dialog.Close });
	};
	const getMintingAddressOptionElements = () => {
		return mintingAddressOptions.map((mintingAddressOption) => (
			<MintingAddressOption
				key={mintingAddressOption.type}
				value={mintingAddressOption.type}
				title={mintingAddressOption.title}
				titleNote={mintingAddressOption.titleNote}
				isTitleNoteHighlighted={mintingAddressOption.isTitleNoteHighlighted}
				features={mintingAddressOption.features}
			/>
		));
	};
	/** The minter address field. It shows only for Delegated Minting. */
	const getDelegatedMinterAddressField = () => {
		if (!isDelegatedMinting) {
			return null;
		}
		return (
			<Box
				sx={{
					my: 1,
				}}
			>
				<TextField
					id="delegatedMinterAddress"
					label={startValidatorText.getDelegatedMinterAddressLabel(mintableTokenShortName)}
					type="text"
					variant="outlined"
					value={form.delegatedMinterAddress}
					onChange={(event) => updateMinter({ delegatedMinterAddress: event.target.value })}
					error={isMinterAddressError}
					helperText={isMinterAddressError ? error : startValidatorText.delegatedMinterAddressHelp}
					fullWidth
				/>
			</Box>
		);
	};
	return (
		<Dialog open={true} onClose={onClose} aria-labelledby="form-dialog-title">
			<form onSubmit={onSubmit}>
				<DialogTitle id="form-dialog-title">Start {mintableTokenShortName} Validator</DialogTitle>
				<DialogContent>
					<SmartAccountStartValidatorWarning />
					<Box>
						From Address:{' '}
						<Box
							sx={{
								display: 'inline',
								fontWeight: 'fontWeightBold',
							}}
						>
							{selectedAddress}
						</Box>
					</Box>
					<Box
						sx={{
							my: 1,
						}}
					>
						Current Balance:{' '}
						<Box
							sx={{
								display: 'inline',
								fontWeight: 'fontWeightBold',
							}}
						>
							{formatBigInt(balances.damToken, true)} {lockableTokenShortName}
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
							mb: 4,
						}}
					>
						<Typography component="div">
							To continue select how many {lockableTokenShortName} tokens you wish to start your validator with. You can
							stop your validator to get 100% of {lockableTokenShortName} tokens back at any time.
						</Typography>
					</Box>
					<Box
						sx={{
							my: 1,
						}}
					>
						<TextField
							autoFocus
							id="name"
							label={`Validator Size (${lockableTokenShortName}) Tokens)`}
							type="text"
							variant="outlined"
							value={form.amount}
							onChange={(event) => updateForm({ amount: event.target.value })}
							error={!!error && !isMinterAddressError}
							helperText={isMinterAddressError ? null : error}
							fullWidth
						/>
					</Box>
					<Box
						sx={{
							my: 3,
						}}
					>
						<FormControl component="fieldset">
							<FormLabel component="legend">{startValidatorText.mintingAddressGroupLabel}</FormLabel>
							<RadioGroup
								aria-label={startValidatorText.mintingAddressGroupLabel}
								name="mintingAddressType"
								value={form.minterType}
								onChange={(event) => updateMinter({ minterType: event.target.value as MintingAddressType })}
							>
								{getMintingAddressOptionElements()}
							</RadioGroup>
						</FormControl>
					</Box>
					{getDelegatedMinterAddressField()}
					<Box
						sx={{
							mt: 2,
						}}
					>
						<Divider />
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
export default DamLockDialog;
