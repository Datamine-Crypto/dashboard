import { Autorenew, Pause } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import React from 'react';
import LightTooltip from '@/react/elements/LightTooltip';
import LiveStatusDot from '@/react/liveDashboard/components/LiveStatusDot';
import { liveAnimations, REDUCED_MOTION_QUERY } from '@/react/liveDashboard/liveDashboard.animations';
import { appPalette, liveDashboardColors } from '@/theme/appTheme';

/** Opacity of the panel border. */
const BORDER_OPACITY = 0.5;

interface RecompoundingStatusProps {
	mintableTokenShortName: string;
	/** When set, the Pause button is disabled and this text explains why. */
	pauseDisabledText?: string;
	onPause: () => void;
}

/**
 * Shown in place of the Mint button while Automatic Recompounding is on.
 * A turning icon and a live dot show that recompounding works. The Pause button lets the
 * validator owner pause it to mint to their own address.
 */
const RecompoundingStatus: React.FC<RecompoundingStatusProps> = React.memo(function RecompoundingStatus({
	mintableTokenShortName,
	pauseDisabledText,
	onPause,
}) {
	const getPauseButton = () => {
		const pauseButton = (
			<Button
				size="small"
				variant="outlined"
				color="secondary"
				disabled={!!pauseDisabledText}
				onClick={onPause}
				startIcon={<Pause style={{ color: appPalette.highlight }} />}
			>
				Pause
			</Button>
		);
		if (!pauseDisabledText) {
			return pauseButton;
		}
		return (
			<LightTooltip title={pauseDisabledText}>
				<Box sx={{ display: 'inline-block' }}>{pauseButton}</Box>
			</LightTooltip>
		);
	};
	return (
		<Box
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				flexWrap: 'wrap',
				gap: 2,
				maxWidth: '100%',
				px: 2,
				py: 1,
				borderRadius: 1,
				border: `1px solid ${alpha(liveDashboardColors.live, BORDER_OPACITY)}`,
				backgroundColor: liveDashboardColors.panel,
				verticalAlign: 'middle',
			}}
		>
			{/* The icon and the text stay together. On a small screen the text wraps and the button goes below. */}
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: '1 1 auto', minWidth: 0 }}>
				<Box
					aria-hidden="true"
					sx={{
						display: 'flex',
						color: appPalette.highlight,
						animation: liveAnimations.spin,
						[REDUCED_MOTION_QUERY]: { animation: 'none' },
					}}
				>
					<Autorenew />
				</Box>
				<Box sx={{ minWidth: 0 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
						<Typography component="span">Automatic Recompounding is on</Typography>
						<LiveStatusDot />
					</Box>
					<Typography component="div" color="textSecondary" variant="body2">
						Your {mintableTokenShortName} is minted and burned to this address automatically.
					</Typography>
				</Box>
			</Box>
			{getPauseButton()}
		</Box>
	);
});

export default RecompoundingStatus;
