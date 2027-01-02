import { Alert, Button } from '@mui/material';
import React from 'react';
import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';
import { useAppErrorStore } from '@/errors/appErrors/appErrorStore';

const { text } = appErrorsConfig;

const retryFailedSections = () => {
	useAppErrorStore.getState().retryFailedSections();
};

interface SectionErrorPlaceholderProps {
	/** Name of the page part that is hidden. */
	sectionName: string;
}

/**
 * Shows in the page, in place of a part that threw an exception. It stays after the user closes
 * the error card, so the user can see which part is hidden and can try again.
 */
const SectionErrorPlaceholder: React.FC<SectionErrorPlaceholderProps> = React.memo(function SectionErrorPlaceholder({
	sectionName,
}) {
	return (
		<Alert
			severity="error"
			variant="outlined"
			action={
				<Button color="inherit" size="small" onClick={retryFailedSections}>
					{text.retryButton}
				</Button>
			}
		>
			{sectionName} {text.sectionPlaceholder}
		</Alert>
	);
});

export default SectionErrorPlaceholder;
