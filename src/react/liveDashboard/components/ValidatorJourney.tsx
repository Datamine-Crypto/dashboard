import { CheckCircle, EmojiEvents, RadioButtonUnchecked } from '@mui/icons-material';
import { Box, Chip, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import LightTooltip from '@/react/elements/LightTooltip';
import LiveProgressBar from '@/react/liveDashboard/components/LiveProgressBar';
import ValidatorCharacter from '@/react/liveDashboard/components/ValidatorCharacter';
import { getCharacterProgress, getPickaxeProgress } from '@/react/liveDashboard/helpers/character';
import { getBlocksDurationMs } from '@/react/liveDashboard/helpers/blockClock';
import { formatDuration, formatMultiplier, formatNumber } from '@/react/liveDashboard/helpers/formatting';
import { getJourneyProgress } from '@/react/liveDashboard/helpers/milestones';
import { Milestone } from '@/react/liveDashboard/liveDashboard.types';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { useAppStore } from '@/react/utils/appStore';
import { appPalette, liveDashboardColors } from '@/theme/appTheme';

interface MilestoneChipProps {
	milestone: Milestone;
	isReached: boolean;
}

/**
 * One milestone on the journey track. Reached milestones are highlighted.
 */
const MilestoneChip: React.FC<MilestoneChipProps> = React.memo(function MilestoneChip({ milestone, isReached }) {
	const getIcon = () => {
		if (milestone.isMajor) {
			return <EmojiEvents />;
		}
		return isReached ? <CheckCircle /> : <RadioButtonUnchecked />;
	};
	const reachedColor = milestone.isMajor ? liveDashboardColors.milestone : liveDashboardColors.gain;
	const chipColor = isReached ? reachedColor : appPalette.textDisabled;
	return (
		<Chip
			size="small"
			variant="outlined"
			icon={getIcon()}
			label={milestone.label}
			sx={{
				color: isReached ? appPalette.textPrimary : appPalette.textMuted,
				borderColor: chipColor,
				'& .MuiChip-icon': { color: chipColor },
			}}
		/>
	);
});

/**
 * The journey of the validator: its character, its level, the progress to the next milestone and
 * the milestones around the current position. There is a milestone for each month and each year.
 */
const ValidatorJourney: React.FC = () => {
	const ecosystem = useAppStore((state) => state.ecosystem);
	const { blockNumber, lockBlockNumber, burnMultiplier } = useLiveDashboardStore(
		useShallow((state) => {
			const snapshot = selectActiveSnapshot(state);
			return {
				blockNumber: snapshot?.blockNumber ?? 0,
				lockBlockNumber: snapshot?.lockBlockNumber ?? 0,
				burnMultiplier: snapshot?.burnMultiplier ?? 0,
			};
		})
	);
	const { maxBurnMultiplier } = getEcosystemConfig(ecosystem);

	const validatorAgeBlocks = blockNumber - lockBlockNumber;
	const journeyProgress = getJourneyProgress(validatorAgeBlocks);
	const { level, currentLabel, nextMilestone, progressToNext, blocksToNext, visibleMilestones } = journeyProgress;
	const { tier: characterTier, nextTier: nextCharacterTier } = getCharacterProgress(validatorAgeBlocks);
	const {
		tier: pickaxeTier,
		nextTier: nextPickaxeTier,
		nextTierBurnMultiplier: nextPickaxeBurnMultiplier,
	} = getPickaxeProgress(burnMultiplier, maxBurnMultiplier);

	const getNextMilestoneText = () => {
		if (!nextMilestone) {
			return 'All milestones are reached.';
		}
		return (
			<>
				Next: <strong>{nextMilestone.label}</strong> in {formatDuration(getBlocksDurationMs(blocksToNext))} (
				{formatNumber(blocksToNext, 0)} blocks)
			</>
		);
	};

	const getCharacterTooltip = () => {
		return (
			<>
				<Box>
					<strong>{characterTier.name}</strong> with a <strong>{pickaxeTier.name}</strong>
				</Box>
				<Box sx={{ mt: 1 }}>
					{nextCharacterTier
						? `Validator age gives the outfit. Next: ${nextCharacterTier.upgrade} at ${nextCharacterTier.unlockLabel}.`
						: 'Validator age gives the outfit. This is the best outfit.'}
				</Box>
				<Box sx={{ mt: 1 }}>
					{nextPickaxeTier && nextPickaxeBurnMultiplier !== null
						? `The burn multiplier gives the pickaxe. Next: ${nextPickaxeTier.name} at ${formatMultiplier(nextPickaxeBurnMultiplier)}.`
						: 'The burn multiplier gives the pickaxe. This is the best pickaxe.'}
				</Box>
			</>
		);
	};

	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
			{/* The validator age gives the outfit of the character. The burn multiplier gives its pickaxe. */}
			<LightTooltip title={getCharacterTooltip()}>
				<Box sx={{ flexShrink: 0 }}>
					<ValidatorCharacter characterTier={characterTier} pickaxeTier={pickaxeTier} />
				</Box>
			</LightTooltip>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Box
					sx={{
						display: 'flex',
						flexWrap: 'wrap',
						justifyContent: 'space-between',
						alignItems: 'baseline',
						columnGap: 2,
						mb: 1,
					}}
				>
					<Typography component="div">
						<Typography component="span" sx={{ color: liveDashboardColors.milestone, fontWeight: 'fontWeightBold' }}>
							Level {level}
						</Typography>{' '}
						{currentLabel}{' '}
						<Typography component="span" color="textSecondary" variant="body2">
							(validator age: {formatDuration(getBlocksDurationMs(validatorAgeBlocks))})
						</Typography>
					</Typography>
					<Typography component="div" color="textSecondary" variant="body2">
						{getNextMilestoneText()}
					</Typography>
				</Box>
				<LiveProgressBar
					progress={progressToNext}
					label={nextMilestone ? `Progress to ${nextMilestone.label}` : 'All milestones are reached'}
				/>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
					{visibleMilestones.map(({ milestone, isReached }) => (
						<MilestoneChip key={milestone.blocks} milestone={milestone} isReached={isReached} />
					))}
				</Box>
			</Box>
		</Box>
	);
};

export default ValidatorJourney;
