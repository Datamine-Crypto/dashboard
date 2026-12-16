import { Box } from '@mui/material';
import Grid from '@mui/material/Grid';
import React from 'react';
import LiveIncomeRates from '@/react/liveDashboard/components/LiveIncomeRates';
import MultiplierIndicators from '@/react/liveDashboard/components/MultiplierIndicators';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';

/**
 * The live (real time) content of the Liquidity Dashboard card.
 *
 * It shows the dashboard as if a new block arrives each 12 seconds:
 * - the monthly and yearly income
 * - the time and burn multipliers
 *
 * The growing balance is not here: `LiveBalanceTicker` shows it at the bottom right of the card.
 * The activity feed is not here: `LiveEventFeed` shows it at the bottom of the card, below the
 * Mint button.
 *
 * This component arranges the parts. It has no card of its own: `CallToActionCard` shows it as
 * the body of the Liquidity Dashboard card. `Web3Account` starts the recorder that supplies the data.
 */
const LiveDashboardContent: React.FC = () => {
	const isValidator = useLiveDashboardStore((state) => selectActiveSnapshot(state)?.isValidator ?? false);

	if (!isValidator) {
		return null;
	}

	return (
		<Box sx={{ mt: 2 }}>
			<Grid container spacing={4}>
				{/* Three columns of the same width on a wide screen: income, time multiplier, burn multiplier */}
				<Grid size={{ xs: 12, md: 4 }}>
					<LiveIncomeRates />
				</Grid>
				<Grid size={{ xs: 12, md: 8 }}>
					<MultiplierIndicators />
				</Grid>
			</Grid>
		</Box>
	);
};

export default LiveDashboardContent;
