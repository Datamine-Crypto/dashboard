import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import React from 'react';
import {
	liveAnimations,
	progressTransition,
	REDUCED_MOTION_QUERY,
} from '@/react/liveDashboard/liveDashboard.animations';
import { liveDashboardColors } from '@/theme/appTheme';

/** Bar thickness in px. */
const BAR_HEIGHT_PX = 8;
const PERCENT = 100;
/** Opacity of the light that moves over the filled part. */
const SHIMMER_OPACITY = 0.45;

interface LiveProgressBarProps {
	/** Completed share, 0 to 1. Values outside that range are limited. */
	progress: number;
	/** Text for screen readers. */
	label: string;
	/** Color of the filled part. Defaults to the progress color of the live dashboard. */
	color?: string;
}

/**
 * A thin progress bar that moves smoothly to its new width and has a light that moves over it.
 */
const LiveProgressBar: React.FC<LiveProgressBarProps> = React.memo(function LiveProgressBar({
	progress,
	label,
	color = liveDashboardColors.progress,
}) {
	const progressPercent = Math.min(1, Math.max(0, progress)) * PERCENT;
	return (
		<Box
			role="progressbar"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={PERCENT}
			aria-valuenow={Math.round(progressPercent)}
			sx={{
				height: BAR_HEIGHT_PX,
				borderRadius: `${BAR_HEIGHT_PX}px`,
				backgroundColor: liveDashboardColors.track,
				overflow: 'hidden',
			}}
		>
			<Box
				sx={{
					position: 'relative',
					width: `${progressPercent}%`,
					height: '100%',
					borderRadius: `${BAR_HEIGHT_PX}px`,
					backgroundColor: color,
					transition: progressTransition,
					overflow: 'hidden',
					'&::after': {
						content: '""',
						position: 'absolute',
						inset: 0,
						background: `linear-gradient(90deg, transparent, ${alpha(liveDashboardColors.panel, SHIMMER_OPACITY)}, transparent)`,
						animation: liveAnimations.shimmer,
					},
					[REDUCED_MOTION_QUERY]: {
						transition: 'none',
						'&::after': { animation: 'none', display: 'none' },
					},
				}}
			/>
		</Box>
	);
});

export default LiveProgressBar;
