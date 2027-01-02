import {
	AddShoppingCart,
	Autorenew,
	EmojiEvents,
	Public,
	Redeem,
	Sell,
	Speed,
	TrendingDown,
	TrendingUp,
	WaterDrop,
	WavingHand,
	Whatshot,
} from '@mui/icons-material';
import { Box, Chip, Typography } from '@mui/material';
import React from 'react';
import { formatUsdAmountPlaceholders } from '@/currency/helpers/currencyText';
import { usdFormatter } from '@/currency/helpers/currencyFormat';
import { formatClockTime, formatNumber } from '@/react/liveDashboard/helpers/formatting';
import { liveAnimations, REDUCED_MOTION_QUERY } from '@/react/liveDashboard/liveDashboard.animations';
import { LiveEvent, LiveEventTone, LiveEventType } from '@/react/liveDashboard/liveDashboard.types';
import { liveDashboardColors } from '@/theme/appTheme';

/** Width in px of the colored line at the start of an event. */
const TONE_LINE_WIDTH_PX = 3;

const toneColors: Record<LiveEventTone, string> = {
	[LiveEventTone.Positive]: liveDashboardColors.gain,
	[LiveEventTone.Negative]: liveDashboardColors.loss,
	[LiveEventTone.Neutral]: liveDashboardColors.neutral,
	[LiveEventTone.Milestone]: liveDashboardColors.milestone,
};

/**
 * Finds the icon of an event. Price events use the direction of the change.
 */
const getEventIcon = (liveEvent: LiveEvent) => {
	switch (liveEvent.type) {
		case LiveEventType.Away:
			return <WavingHand />;
		case LiveEventType.EthPrice:
		case LiveEventType.TokenPrice:
			return liveEvent.tone === LiveEventTone.Negative ? <TrendingDown /> : <TrendingUp />;
		case LiveEventType.PoolBuy:
			return <AddShoppingCart />;
		case LiveEventType.PoolSell:
			return <Sell />;
		case LiveEventType.PoolLiquidityAdded:
		case LiveEventType.PoolLiquidityRemoved:
			return <WaterDrop />;
		case LiveEventType.Minted:
			return <Redeem />;
		case LiveEventType.Recompounded:
			return <Autorenew />;
		case LiveEventType.Burned:
			return <Whatshot />;
		case LiveEventType.BurnMultiplier:
			return <Speed />;
		case LiveEventType.NetworkBurn:
			return <Public />;
		case LiveEventType.TimeBonusFull:
		case LiveEventType.LevelUp:
			return <EmojiEvents />;
	}
};

interface LiveEventItemProps {
	liveEvent: LiveEvent;
}

/**
 * One line of the activity feed. A new event slides in from the side.
 *
 * The saved texts of an event have placeholders for money amounts. They are formatted here, in
 * USD, so a change of the money format also changes old events.
 */
const LiveEventItem: React.FC<LiveEventItemProps> = React.memo(function LiveEventItem({ liveEvent }) {
	const toneColor = toneColors[liveEvent.tone];
	const getAwayChip = () => {
		if (!liveEvent.isWhileAway || liveEvent.type === LiveEventType.Away) {
			return null;
		}
		return <Chip size="small" variant="outlined" label="While you were away" sx={{ ml: 1 }} />;
	};
	return (
		<Box
			component="li"
			sx={{
				display: 'grid',
				// Small screen: icon and text, with the time below the text. Wider screen: the time is a third column.
				gridTemplateColumns: { xs: 'auto 1fr', sm: 'auto 1fr auto' },
				alignItems: 'start',
				columnGap: 1.5,
				py: 1,
				pl: 1.5,
				borderLeft: `${TONE_LINE_WIDTH_PX}px solid ${toneColor}`,
				animation: liveAnimations.eventEnter,
				[REDUCED_MOTION_QUERY]: { animation: 'none' },
			}}
		>
			<Box aria-hidden="true" sx={{ display: 'flex', color: toneColor, mt: 0.25 }}>
				{getEventIcon(liveEvent)}
			</Box>
			<Box sx={{ minWidth: 0 }}>
				<Typography component="div">
					{formatUsdAmountPlaceholders(liveEvent.title, usdFormatter)}
					{getAwayChip()}
				</Typography>
				<Typography component="div" color="textSecondary" variant="body2">
					{formatUsdAmountPlaceholders(liveEvent.detail, usdFormatter)}
				</Typography>
			</Box>
			<Typography
				component="div"
				color="textSecondary"
				variant="caption"
				sx={{
					gridColumn: { xs: 2, sm: 3 },
					textAlign: { xs: 'left', sm: 'right' },
					whiteSpace: 'nowrap',
					fontVariantNumeric: 'tabular-nums',
				}}
			>
				<Box component="span" sx={{ display: { xs: 'inline', sm: 'block' }, mr: { xs: 1, sm: 0 } }}>
					{formatClockTime(liveEvent.timestampMs)}
				</Box>
				<Box component="span" sx={{ display: { xs: 'inline', sm: 'block' } }}>
					Block {formatNumber(liveEvent.blockNumber, 0)}
				</Box>
			</Typography>
		</Box>
	);
});

export default LiveEventItem;
