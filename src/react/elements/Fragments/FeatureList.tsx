import { Box, Typography } from '@mui/material';
import React from 'react';

/** One line of a feature list. */
export interface FeatureListItem {
	/** Emoji shown in front of the text. */
	emoji: string;
	/** Short statement of one feature. */
	text: string;
}

interface FeatureListProps {
	/** The lines of the list. Pass a stable array so memoization works. */
	features: FeatureListItem[];
}

/**
 * A list of short statements, each with an emoji in front of it.
 * Dialogs use it to explain an option or a function without one large block of text.
 */
const FeatureList: React.FC<FeatureListProps> = React.memo(function FeatureList({ features }) {
	return (
		<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 0.5 }}>
			{features.map((feature) => (
				<Box key={feature.text} component="li" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 0.5 }}>
					<Box component="span" aria-hidden="true">
						{feature.emoji}
					</Box>
					<Typography component="span" color="textSecondary" variant="body2">
						{feature.text}
					</Typography>
				</Box>
			))}
		</Box>
	);
});

export default FeatureList;
