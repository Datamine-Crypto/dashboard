import { Box, Divider } from '@mui/material';
import Grid from '@mui/material/Grid';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import LiveEventFeed from '@/react/liveDashboard/components/LiveEventFeed';
import LiveIncomeRates from '@/react/liveDashboard/components/LiveIncomeRates';
import MultiplierIndicators from '@/react/liveDashboard/components/MultiplierIndicators';
import ValidatorJourney from '@/react/liveDashboard/components/ValidatorJourney';
import {
	selectActiveEvents,
	selectActiveSnapshot,
	useLiveDashboardStore,
} from '@/react/liveDashboard/liveDashboardStore';

/**
 * The live (real time) content of the Liquidity Dashboard card.
 *
 * It shows the dashboard as if a new block arrives each 12 seconds:
 * - the yearly and daily income
 * - the time and burn multipliers
 * - the validator journey, with a milestone for each month and each year
 * - an activity feed of what changed on the network, also between two visits
 *
 * The growing balance is not here: `LiveBalanceTicker` shows it at the bottom right of the card.
 *
 * This component arranges the parts. It has no card of its own: `CallToActionCard` shows it as
 * the body of the Liquidity Dashboard card. `Web3Account` starts the recorder that supplies the data.
 */
const LiveDashboardContent: React.FC = () => {
	const { hasSnapshot, isValidator, hasEvents } = useLiveDashboardStore(
		useShallow((state) => {
			const snapshot = selectActiveSnapshot(state);
			return {
				hasSnapshot: !!snapshot,
				isValidator: snapshot?.isValidator ?? false,
				hasEvents: selectActiveEvents(state).length > 0,
			};
		})
	);

	if (!hasSnapshot) {
		return null;
	}

	const getSectionDivider = () => {
		return (
			<Box sx={{ my: 2 }}>
				<Divider />
			</Box>
		);
	};
	const getValidatorSections = () => {
		if (!isValidator) {
			return null;
		}
		return (
			<>
				<Box>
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
				{getSectionDivider()}
				<ValidatorJourney />
			</>
		);
	};

	// The activity feed shows only after something occurred.
	const getEventFeedSection = () => {
		if (!hasEvents) {
			return null;
		}
		return (
			<>
				{getSectionDivider()}
				<LiveEventFeed />
			</>
		);
	};

	return (
		<Box sx={{ mt: 2 }}>
			{getValidatorSections()}
			{getEventFeedSection()}
		</Box>
	);
};

export default LiveDashboardContent;
