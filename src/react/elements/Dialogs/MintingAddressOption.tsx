import { Box, FormControlLabel, Radio, Typography } from '@mui/material';
import React from 'react';
import FeatureList, { FeatureListItem } from '@/react/elements/Fragments/FeatureList';

/** One line of the feature list of a minting address option. */
export type MintingAddressOptionFeature = FeatureListItem;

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
					<FeatureList features={features} />
				</Box>
			}
		/>
	);
});

export default MintingAddressOption;
