import { Box } from '@mui/material';
import React from 'react';
import { liveAnimations, REDUCED_MOTION_QUERY } from '@/react/liveDashboard/liveDashboard.animations';
import { liveDashboardColors } from '@/theme/appTheme';

/** Diameter of the dot in px. */
const DOT_SIZE_PX = 10;

/**
 * A dot with a ring that expands again and again. It shows that the dashboard runs in real time.
 */
const LiveStatusDot: React.FC = React.memo(function LiveStatusDot() {
	return (
		<Box
			aria-hidden="true"
			sx={{
				position: 'relative',
				width: DOT_SIZE_PX,
				height: DOT_SIZE_PX,
				borderRadius: '50%',
				backgroundColor: liveDashboardColors.live,
				flexShrink: 0,
				'&::after': {
					content: '""',
					position: 'absolute',
					inset: 0,
					borderRadius: '50%',
					backgroundColor: liveDashboardColors.live,
					animation: liveAnimations.pulseRing,
				},
				[REDUCED_MOTION_QUERY]: {
					'&::after': { animation: 'none', opacity: 0 },
				},
			}}
		/>
	);
});

export default LiveStatusDot;
