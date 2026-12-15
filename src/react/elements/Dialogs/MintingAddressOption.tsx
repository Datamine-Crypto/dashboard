import { Box, FormControlLabel, Radio, Typography } from '@mui/material';
import React from 'react';

/** One line of the feature list of a minting address option. */
export interface MintingAddressOptionFeature {
	/** Emoji shown in front of the text. */
	emoji: string;
	/** Short statement of one feature. */
	text: string;
}

interface MintingAddressOptionProps {
	/** Radio value, one of the minting address types of the Start Validator dialog. */
	value: string;
	/** Short name of the option. */
	title: string;
	/** Optional text shown after the title, for example "(Recommended)". */
	titleNote?: string;
	/** When true the title note uses the accent color. */
	isTitleNoteHighlighted?: boolean;
	/** Feature list that explains what the option does. Pass a stable array so memoization works. */
	features: MintingAddressOptionFeature[];
}

/**
 * One radio option of the "Minting Address" group in the Start Validator dialog.
 * Shows a title and a feature list that explains the option.
 */
const MintingAddressOption: React.FC<MintingAddressOptionProps> = React.memo(function MintingAddressOption({
	value,
	title,
	titleNote,
	isTitleNoteHighlighted = false,
	features,
}) {
	const getTitleNote = () => {
		if (!titleNote) {
			return null;
		}
		return (
			<Typography
				component="span"
				color={isTitleNoteHighlighted ? 'secondary' : 'textSecondary'}
				variant="body2"
				sx={{ display: 'inline' }}
			>
				{titleNote}
			</Typography>
		);
	};
	const getFeatureElements = () => {
		return features.map((feature) => (
			<Box key={feature.text} component="li" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 0.5 }}>
				<Box component="span" aria-hidden="true">
					{feature.emoji}
				</Box>
				<Typography component="span" color="textSecondary" variant="body2">
					{feature.text}
				</Typography>
			</Box>
		));
	};
	return (
		<FormControlLabel
			value={value}
			control={<Radio color="secondary" />}
			sx={{ alignItems: 'flex-start', mt: 1 }}
			label={
				<Box sx={{ pt: 1 }}>
					<Typography component="div" sx={{ fontWeight: 'fontWeightBold' }}>
						{title} {getTitleNote()}
					</Typography>
					<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 0.5 }}>
						{getFeatureElements()}
					</Box>
				</Box>
			}
		/>
	);
});

export default MintingAddressOption;
