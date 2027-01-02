import { Close, ErrorOutlined, Refresh } from '@mui/icons-material';
import { Box, Button, Card, CardActions, CardContent, IconButton, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';
import { AppError, useAppErrorStore } from '@/errors/appErrors/appErrorStore';
import { appErrorCardColors } from '@/theme/appTheme';

const { card: cardConfig, text } = appErrorsConfig;

const dismissAppErrors = () => {
	useAppErrorStore.getState().dismissAppErrors();
};
const retryFailedSections = () => {
	useAppErrorStore.getState().retryFailedSections();
};
const toggleDetails = () => {
	useAppErrorStore.getState().toggleDetails();
};
const refreshPage = () => {
	window.location.reload();
};

/**
 * The red card at the top of the page that shows the exceptions that the error boundaries
 * caught. It does not block the page: the user can continue to use the parts that work.
 *
 * It shows nothing when there is no error. "Try again" makes the hidden parts render again.
 * The close button only closes the card (the hidden parts keep their placeholder).
 *
 * The component reads the app error store, so it is not wrapped in `React.memo`.
 */
const AppErrorCard: React.FC = () => {
	const { appErrors, areDetailsVisible } = useAppErrorStore(
		useShallow((state) => ({
			appErrors: state.appErrors,
			areDetailsVisible: state.areDetailsVisible,
		}))
	);

	if (appErrors.length === 0) {
		return null;
	}

	const hasDetails = appErrors.some((appError) => appError.details);

	const getErrorLine = ({ id, sectionName, message, occurrenceCount, details }: AppError) => {
		const getOccurrenceCount = () => {
			if (occurrenceCount <= 1) {
				return null;
			}
			return (
				<Typography component="span" variant="body2" sx={{ color: appErrorCardColors.mutedText }}>
					{' '}
					({text.occurrenceCountPrefix}
					{occurrenceCount})
				</Typography>
			);
		};
		const getDetails = () => {
			if (!areDetailsVisible || !details) {
				return null;
			}
			return (
				<Box
					component="pre"
					sx={{
						mt: 1,
						mb: 0,
						p: 1,
						maxHeight: cardConfig.detailsMaxHeightPx,
						overflow: 'auto',
						whiteSpace: 'pre-wrap',
						wordBreak: 'break-word',
						typography: 'caption',
						fontFamily: 'monospace',
						backgroundColor: appErrorCardColors.detailsBackground,
						color: appErrorCardColors.text,
						borderRadius: 1,
					}}
				>
					{details}
				</Box>
			);
		};
		return (
			<Box key={id} sx={{ mt: 1 }}>
				<Typography component="div" variant="body2" sx={{ wordBreak: 'break-word' }}>
					<strong>{sectionName}:</strong> {message}
					{getOccurrenceCount()}
				</Typography>
				{getDetails()}
			</Box>
		);
	};

	const getDetailsButton = () => {
		if (!hasDetails) {
			return null;
		}
		return (
			<Button color="inherit" size="small" onClick={toggleDetails}>
				{areDetailsVisible ? text.hideDetailsButton : text.showDetailsButton}
			</Button>
		);
	};

	return (
		<Card
			role="alert"
			elevation={8}
			sx={{
				position: 'fixed',
				top: cardConfig.topOffsetPx,
				left: '50%',
				transform: 'translateX(-50%)',
				// Above the app bar, the drawer and the dialogs, so an error of a dialog also shows
				zIndex: (muiTheme) => muiTheme.zIndex.snackbar,
				width: `min(${cardConfig.maxWidthPx}px, calc(100vw - ${cardConfig.sideSpacePx * 2}px))`,
				maxHeight: `calc(100vh - ${cardConfig.topOffsetPx * 2}px)`,
				overflowY: 'auto',
				backgroundColor: appErrorCardColors.surface,
				color: appErrorCardColors.text,
				border: `1px solid ${appErrorCardColors.border}`,
			}}
		>
			<CardContent sx={{ pb: 1 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<ErrorOutlined sx={{ color: appErrorCardColors.border }} />
					<Typography component="div" variant="subtitle1" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
						{text.cardTitle}
					</Typography>
					<IconButton aria-label={text.dismissLabel} color="inherit" size="small" onClick={dismissAppErrors}>
						<Close fontSize="small" />
					</IconButton>
				</Box>
				{appErrors.map(getErrorLine)}
				<Typography component="div" variant="body2" sx={{ mt: 1, color: appErrorCardColors.mutedText }}>
					{text.cardDescription}
				</Typography>
			</CardContent>
			<CardActions sx={{ px: 2, pb: 1.5, flexWrap: 'wrap' }}>
				<Button color="inherit" variant="outlined" size="small" onClick={retryFailedSections}>
					{text.retryButton}
				</Button>
				<Button color="inherit" size="small" startIcon={<Refresh />} onClick={refreshPage}>
					{text.refreshButton}
				</Button>
				{getDetailsButton()}
			</CardActions>
		</Card>
	);
};

export default AppErrorCard;
