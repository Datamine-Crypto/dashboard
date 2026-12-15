import { Box, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import React, { useCallback, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import BurnMultiplierButton from '@/react/liveDashboard/components/BurnMultiplierButton';
import LiveProgressBar from '@/react/liveDashboard/components/LiveProgressBar';
import { getRemainingBlocksDurationMs } from '@/react/liveDashboard/helpers/blockClock';
import { formatCountdown, formatMultiplier } from '@/react/liveDashboard/helpers/formatting';
import { useLiveRedraw } from '@/react/liveDashboard/hooks/useLiveRedraw';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { useAppStore } from '@/react/utils/appStore';
import { liveDashboardColors } from '@/theme/appTheme';
import { TIME_BONUS_FULL_BLOCKS } from '@/utils/mathHelpers';

const { minTimeMultiplier, maxTimeMultiplier } = liveDashboardConfig;

interface MultiplierIndicator {
	name: string;
	/** Optional control shown below the caption. */
	action?: React.ReactNode;
	multiplier: number;
	maxMultiplier: number;
	/** Filled share of the bar, 0 to 1. */
	progress: number;
	/** Text below the bar while the maximum is not reached. */
	caption: React.ReactNode;
}

/**
 * Two small bars for the time multiplier and the burn multiplier of the validator, side by side
 * (one below the other on a small screen).
 *
 * The time multiplier bar shows the time that passed on the way to the full time bonus, with a
 * countdown in seconds (one block each 12 seconds). The smart contract keeps the multiplier at its
 * minimum for the first day, so a bar of the multiplier value would stay empty during that time.
 *
 * The burn multiplier bar shows the multiplier from its minimum to its maximum. Below it, the
 * burn button tells the validator owner that a burn increases the multiplier.
 */
const MultiplierIndicators: React.FC = () => {
	const ecosystem = useAppStore((state) => state.ecosystem);
	const { timeMultiplier, burnMultiplier, validatorAgeBlocks, isAutomaticRecompoundingActive, blockObservedAtMs } =
		useLiveDashboardStore(
			useShallow((state) => {
				const snapshot = selectActiveSnapshot(state);
				return {
					timeMultiplier: snapshot?.timeMultiplier ?? minTimeMultiplier,
					burnMultiplier: snapshot?.burnMultiplier ?? 0,
					validatorAgeBlocks: snapshot ? snapshot.blockNumber - snapshot.lockBlockNumber : 0,
					isAutomaticRecompoundingActive: snapshot?.isAutomaticRecompoundingActive ?? false,
					blockObservedAtMs: state.blockObservedAtMs,
				};
			})
		);
	const { maxBurnMultiplier, minBurnMultiplier, mintableTokenShortName } = getEcosystemConfig(ecosystem);

	const timeRemainingElementRef = useRef<HTMLSpanElement>(null);
	const blocksToFullTimeBonus = Math.max(0, TIME_BONUS_FULL_BLOCKS - validatorAgeBlocks);

	const redrawTimeRemaining = useCallback(
		(nowMs: number) => {
			const timeRemainingElement = timeRemainingElementRef.current;
			if (!timeRemainingElement) {
				return;
			}
			timeRemainingElement.textContent = formatCountdown(
				getRemainingBlocksDurationMs({ blocksRemainingAtBlock: blocksToFullTimeBonus, blockObservedAtMs, nowMs })
			);
		},
		[blocksToFullTimeBonus, blockObservedAtMs]
	);
	useLiveRedraw(redrawTimeRemaining);

	const multiplierIndicators: MultiplierIndicator[] = [
		{
			name: 'Time Multiplier',
			multiplier: timeMultiplier,
			maxMultiplier: maxTimeMultiplier,
			progress: validatorAgeBlocks / TIME_BONUS_FULL_BLOCKS,
			caption: (
				<>
					Full {formatMultiplier(maxTimeMultiplier)} in{' '}
					<Box component="span" ref={timeRemainingElementRef} sx={{ fontVariantNumeric: 'tabular-nums' }} />
				</>
			),
		},
		{
			name: 'Burn Multiplier',
			action: <BurnMultiplierButton />,
			multiplier: burnMultiplier,
			maxMultiplier: maxBurnMultiplier,
			progress: (burnMultiplier - minBurnMultiplier) / (maxBurnMultiplier - minBurnMultiplier),
			caption: isAutomaticRecompoundingActive
				? `Automatic Recompounding burns ${mintableTokenShortName} to your address and increases it for you.`
				: `Grows when ${mintableTokenShortName} is burned to your address.`,
		},
	];

	const getIndicator = ({ name, action, multiplier, maxMultiplier, progress, caption }: MultiplierIndicator) => {
		const isMaxReached = multiplier >= maxMultiplier;
		return (
			<Grid key={name} size={{ xs: 12, sm: 6 }}>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
					<Typography component="span" color="textSecondary" variant="body2">
						{name}
					</Typography>
					<Typography component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
						{formatMultiplier(multiplier)}{' '}
						<Typography component="span" color="textSecondary" variant="body2">
							of {formatMultiplier(maxMultiplier)}
						</Typography>
					</Typography>
				</Box>
				<LiveProgressBar
					progress={isMaxReached ? 1 : progress}
					label={`${name}: ${formatMultiplier(multiplier)} of ${formatMultiplier(maxMultiplier)}`}
					color={isMaxReached ? liveDashboardColors.milestone : liveDashboardColors.progress}
				/>
				<Typography component="div" color="textSecondary" variant="caption" sx={{ mt: 0.5 }}>
					{isMaxReached ? 'Maximum reached.' : caption}
				</Typography>
				{action ? <Box sx={{ mt: 1 }}>{action}</Box> : null}
			</Grid>
		);
	};

	return (
		<Grid container spacing={4}>
			{multiplierIndicators.map(getIndicator)}
		</Grid>
	);
};

export default MultiplierIndicators;
