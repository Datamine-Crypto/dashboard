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
import MintingAddressOption, { MintingAddressOptionFeature } from '@/react/elements/Dialogs/MintingAddressOption';

enum MintingAddressType {
	/** The Automatic Recompounding smart contract mints and burns for the validator. */
	AutomaticRecompounding = 'AutomaticRecompounding',
	/** The validator owner mints. The owner can later delegate another address. */
	DelegatedMinting = 'DelegatedMinting',
}

interface MintingAddressOptionDetails {
	type: MintingAddressType;
	title: string;
	titleNote: string;
	isTitleNoteHighlighted: boolean;
	features: MintingAddressOptionFeature[];
}

interface MintingAddressOptionsParams {
	lockableTokenShortName: string;
	mintableTokenShortName: string;
	isAutomaticRecompoundingAvailable: boolean;
	isMintSettingsAvailable: boolean;
}

/**
 * Builds the list of minting address options for the current ecosystem.
 * Automatic Recompounding is only listed for ecosystems that have the recompounding smart contract.
 * The first option in the list is the default selection.
 */
const getMintingAddressOptions = ({
	lockableTokenShortName,
	mintableTokenShortName,
	isAutomaticRecompoundingAvailable,
	isMintSettingsAvailable,
}: MintingAddressOptionsParams): MintingAddressOptionDetails[] => {
	const automaticRecompoundingOption: MintingAddressOptionDetails = {
		type: MintingAddressType.AutomaticRecompounding,
		title: 'Automatic Recompounding',
		titleNote: '(Recommended)',
		isTitleNoteHighlighted: true,
		features: [
			{ emoji: '🤖', text: `A smart contract mints your ${mintableTokenShortName} tokens for you. No manual minting.` },
			{ emoji: '🔥', text: `Minted ${mintableTokenShortName} tokens are burned to your validator.` },
			{
				emoji: '📈',
				text: `Each burn increases your burn multiplier, so you generate more ${mintableTokenShortName}.`,
			},
			{ emoji: '💸', text: `A share of each mint pays for the automated transaction.` },
			{ emoji: '🔒', text: `The smart contract cannot unlock or move your ${lockableTokenShortName} tokens.` },
			{
				emoji: '⏸️',
				text: `Pause at any time, without penalty, to mint ${mintableTokenShortName} to your own address.`,
			},
		],
	};
	const delegatedMinterFeature: MintingAddressOptionFeature = isMintSettingsAvailable
		? {
				emoji: '🤝',
				text: `Your address is the minter by default. You can let another address mint for you in "Mint Settings".`,
			}
		: { emoji: '🤝', text: `Your address is the minter.` };
	const delegatedMintingOption: MintingAddressOptionDetails = {
		type: MintingAddressType.DelegatedMinting,
		title: 'Delegated Minting',
		titleNote: `(I want to mint my own ${mintableTokenShortName} tokens)`,
		isTitleNoteHighlighted: false,
		features: [
			{ emoji: '👆', text: `You mint your ${mintableTokenShortName} tokens manually, when you choose.` },
			{ emoji: '👛', text: `Minted tokens go to your wallet.` },
			{ emoji: '⚖️', text: `You decide if you hold, sell or burn them.` },
			{ emoji: '🚫', text: `Nothing is burned to your validator automatically.` },
			delegatedMinterFeature,
		],
	};
	if (isAutomaticRecompoundingAvailable) {
		return [automaticRecompoundingOption, delegatedMintingOption];
	}
	return [delegatedMintingOption];
};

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

	const { lockableTokenShortName, mintableTokenShortName, gameHodlClickerAddress, batchMinterAddress } =
		getEcosystemConfig(ecosystem);

	// Memoized so each option gets a stable feature list (MintingAddressOption is a React.memo component)
	const mintingAddressOptions = React.useMemo(
		() =>
			getMintingAddressOptions({
				lockableTokenShortName,
				mintableTokenShortName,
				isAutomaticRecompoundingAvailable: !!gameHodlClickerAddress,
				isMintSettingsAvailable: !!batchMinterAddress,
			}),
		[lockableTokenShortName, mintableTokenShortName, gameHodlClickerAddress, batchMinterAddress]
	);

	const [amount, setAmount] = React.useState(total);
	const [minterType, setMinterType] = React.useState(mintingAddressOptions[0].type);

	if (!balances || !selectedAddress) {
		return null;
	}

	/**
	 * Finds the address that is allowed to mint for this validator.
	 * Automatic Recompounding uses the recompounding smart contract.
	 * Delegated Minting uses the batch minter (it supports Smart Accounts) or the selected address.
	 */
	const getMinterAddress = () => {
		if (minterType === MintingAddressType.AutomaticRecompounding && gameHodlClickerAddress) {
			return gameHodlClickerAddress;
		}
		return batchMinterAddress ?? selectedAddress;
	};
	const onSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		appDispatch({
			type: commonLanguage.commands.Flux.LockInDamTokens,
			payload: {
				amount,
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
	return (
		<Dialog open={true} onClose={onClose} aria-labelledby="form-dialog-title">
			<form onSubmit={onSubmit}>
				<DialogTitle id="form-dialog-title">Start {mintableTokenShortName} Validator</DialogTitle>
				<DialogContent>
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
							value={amount}
							onChange={(e) => setAmount(e.target.value)}
							error={!!error}
							helperText={error}
							fullWidth
						/>
					</Box>
					<Box
						sx={{
							my: 3,
						}}
					>
						<FormControl component="fieldset">
							<FormLabel component="legend">Minting Address</FormLabel>
							<RadioGroup
								aria-label="Minting Address"
								name="mintingAddressType"
								value={minterType}
								onChange={(event) => setMinterType(event.target.value as MintingAddressType)}
							>
								{getMintingAddressOptionElements()}
							</RadioGroup>
						</FormControl>
					</Box>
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
