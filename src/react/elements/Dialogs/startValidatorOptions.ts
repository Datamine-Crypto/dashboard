import { FeatureListItem } from '@/react/elements/Fragments/FeatureList';

/**
 * The minting address options of the Start Validator dialog (`DamLockDialog.tsx`) and their texts.
 *
 * The minter is the address that is allowed to mint the tokens of the validator. The token smart
 * contract keeps it from the start of the validator (`lock`) to its stop (`unlock`). Only the
 * minter can call `mintToAddress` for the validator, and the minter selects the target address.
 */
export enum MintingAddressType {
	/** The Automatic Recompounding smart contract mints and burns for the validator. */
	AutomaticRecompounding = 'AutomaticRecompounding',
	/** The validator owner is the minter. */
	SelfMinting = 'SelfMinting',
	/** A different address, entered by the validator owner, is the minter. */
	DelegatedMinting = 'DelegatedMinting',
}

export interface MintingAddressOptionDetails {
	type: MintingAddressType;
	title: string;
	titleNote: string;
	isTitleNoteHighlighted: boolean;
	features: FeatureListItem[];
}

interface MintingAddressOptionsParams {
	lockableTokenShortName: string;
	mintableTokenShortName: string;
	isAutomaticRecompoundingAvailable: boolean;
}

/** Texts of the Start Validator dialog that are not part of one option. */
export const startValidatorText = {
	mintingAddressGroupLabel: 'Minting Address',
	getDelegatedMinterAddressLabel: (mintableTokenShortName: string) =>
		`Minter Address (Who can mint your ${mintableTokenShortName} tokens?)`,
	/** Shown below the minter address field. A wrong address cannot be corrected without a stop of the validator. */
	delegatedMinterAddressHelp:
		'Check each character. Only this address can mint for your validator. To change it, you must stop the validator.',
} as const;

/**
 * Builds the list of minting address options for the current ecosystem.
 * Automatic Recompounding is only listed for ecosystems that have the recompounding smart contract.
 * The first option in the list is the default selection.
 *
 * Self Minting and Delegated Minting set the minter in the token smart contract itself.
 * The validator mints with `mintToAddress` of the token, with no other smart contract between.
 */
export const getMintingAddressOptions = ({
	lockableTokenShortName,
	mintableTokenShortName,
	isAutomaticRecompoundingAvailable,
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
	const selfMintingOption: MintingAddressOptionDetails = {
		type: MintingAddressType.SelfMinting,
		title: 'Self Minting',
		titleNote: `(I want to mint my own ${mintableTokenShortName} tokens)`,
		isTitleNoteHighlighted: false,
		features: [
			{ emoji: '👆', text: `You mint your ${mintableTokenShortName} tokens manually, when you choose.` },
			{ emoji: '👛', text: `Minted tokens go to your wallet, or to an address that you select for each mint.` },
			{ emoji: '⚖️', text: `You decide if you hold, sell or burn them.` },
			{ emoji: '🚫', text: `Nothing is burned to your validator automatically.` },
			{ emoji: '🤝', text: `Your address is the minter.` },
		],
	};
	const delegatedMintingOption: MintingAddressOptionDetails = {
		type: MintingAddressType.DelegatedMinting,
		title: 'Delegated Minting',
		titleNote: `(Another address mints ${mintableTokenShortName} for me)`,
		isTitleNoteHighlighted: false,
		features: [
			{
				emoji: '🤝',
				text: `You enter the minter address. Only this address can mint the ${mintableTokenShortName} tokens of your validator. Your address cannot mint.`,
			},
			{
				emoji: '🎯',
				text: `The minter can send the minted tokens to any address, also to its own. Use an address that you control or trust.`,
			},
			{ emoji: '🔒', text: `The minter cannot unlock or move your ${lockableTokenShortName} tokens.` },
			{
				emoji: '⚠️',
				text: `To change the minter, you must stop your validator and start it again. The stop loses all unminted ${mintableTokenShortName} tokens and the time bonus.`,
			},
		],
	};
	if (isAutomaticRecompoundingAvailable) {
		return [automaticRecompoundingOption, selfMintingOption, delegatedMintingOption];
	}
	return [selfMintingOption, delegatedMintingOption];
};
