import { Box, Button, Divider, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import LiveEventItem from '@/react/liveDashboard/components/LiveEventItem';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { selectActiveEvents, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';

const { events: eventConfig } = liveDashboardConfig;

/**
 * The activity feed: what changed on the network and on the validator, newest first.
 * The feed is saved in the browser, so it also shows what changed between two visits.
 * It is the last part of the Liquidity Dashboard card, below the Mint button, so a long feed
 * does not move the Mint button down. It shows only after something occurred.
 */
const LiveEventFeed: React.FC = () => {
	const { liveEvents, activeKey, isEventFeedExpanded, clearEvents, toggleEventFeed } = useLiveDashboardStore(
		useShallow((state) => ({
			liveEvents: selectActiveEvents(state),
			activeKey: state.activeKey,
			isEventFeedExpanded: state.isEventFeedExpanded,
			clearEvents: state.clearEvents,
			toggleEventFeed: state.toggleEventFeed,
		}))
	);

	const visibleEvents = isEventFeedExpanded ? liveEvents : liveEvents.slice(0, eventConfig.maxVisibleEvents);
	const hiddenEventCount = liveEvents.length - eventConfig.maxVisibleEvents;

	const getToggleButton = () => {
		if (hiddenEventCount <= 0) {
			return null;
		}
		return (
			<Button size="small" onClick={toggleEventFeed}>
				{isEventFeedExpanded ? 'Show fewer' : `Show ${hiddenEventCount} more`}
			</Button>
		);
	};
	const getClearButton = () => {
		if (!activeKey) {
			return null;
		}
		return (
			<Button size="small" onClick={() => clearEvents(activeKey)}>
				Clear
			</Button>
		);
	};

	if (liveEvents.length === 0) {
		return null;
	}

	return (
		<Box sx={{ px: 2, pb: 2 }}>
			<Box sx={{ mb: 2 }}>
				<Divider />
			</Box>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
				<Typography component="div" color="textSecondary" variant="body2">
					Live Activity
				</Typography>
				<Box>
					{getToggleButton()}
					{getClearButton()}
				</Box>
			</Box>
			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
				{visibleEvents.map((liveEvent) => (
					<LiveEventItem key={liveEvent.id} liveEvent={liveEvent} />
				))}
			</Box>
		</Box>
	);
};

export default LiveEventFeed;
