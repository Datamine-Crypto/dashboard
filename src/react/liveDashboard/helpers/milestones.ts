import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { JourneyProgress, Milestone } from '@/react/liveDashboard/liveDashboard.types';
import { TIME_BONUS_FULL_BLOCKS } from '@/utils/mathHelpers';

const { milestones: milestoneConfig } = liveDashboardConfig;

const START_LABEL = 'Validator Started';

/**
 * Builds the label of a month milestone, for example "Month 3" or "Year 2, Month 5".
 */
const getMonthLabel = (monthNumber: number) => {
	const years = Math.floor(monthNumber / milestoneConfig.monthsPerYear);
	const months = monthNumber % milestoneConfig.monthsPerYear;
	if (months === 0) {
		return `Year ${years}`;
	}
	if (years === 0) {
		return `Month ${months}`;
	}
	return `Year ${years}, Month ${months}`;
};

/**
 * Builds all milestones of the validator journey, sorted by validator age.
 * There is a milestone for the first day, the first week, the full time bonus,
 * then for each month and each year.
 */
const buildMilestones = (): Milestone[] => {
	const earlyMilestones: Milestone[] = [
		{ blocks: milestoneConfig.blocksPerDay, label: 'Day 1', isMajor: false },
		{ blocks: milestoneConfig.blocksPerWeek, label: 'Week 1', isMajor: false },
		{ blocks: TIME_BONUS_FULL_BLOCKS, label: 'Full 3x Time Bonus', isMajor: true },
	];
	const monthCount = milestoneConfig.maxYears * milestoneConfig.monthsPerYear;
	const monthMilestones: Milestone[] = Array.from({ length: monthCount }, (_unused, monthIndex) => {
		const monthNumber = monthIndex + 1;
		return {
			blocks: Math.round(milestoneConfig.blocksPerMonth * monthNumber),
			label: getMonthLabel(monthNumber),
			isMajor: monthNumber % milestoneConfig.monthsPerYear === 0,
		};
	});
	return [...earlyMilestones, ...monthMilestones].sort(
		(leftMilestone, rightMilestone) => leftMilestone.blocks - rightMilestone.blocks
	);
};

/** The milestone list never changes, so it is built one time. */
const allMilestones = buildMilestones();

/**
 * Finds the journey position of a validator from its age.
 * @param validatorAgeBlocks Blocks since the validator was started.
 */
export const getJourneyProgress = (validatorAgeBlocks: number): JourneyProgress => {
	const ageBlocks = Math.max(0, validatorAgeBlocks);
	const reachedCount = allMilestones.filter((milestone) => milestone.blocks <= ageBlocks).length;

	const lastReachedMilestone = reachedCount > 0 ? allMilestones[reachedCount - 1] : null;
	const nextMilestone = reachedCount < allMilestones.length ? allMilestones[reachedCount] : null;

	const segmentStartBlocks = lastReachedMilestone ? lastReachedMilestone.blocks : 0;
	const segmentLengthBlocks = nextMilestone ? nextMilestone.blocks - segmentStartBlocks : 0;
	const progressToNext =
		nextMilestone && segmentLengthBlocks > 0 ? (ageBlocks - segmentStartBlocks) / segmentLengthBlocks : 1;

	const firstVisibleIndex = Math.max(0, reachedCount - milestoneConfig.visibleReachedCount);
	const lastVisibleIndex = Math.min(allMilestones.length, reachedCount + milestoneConfig.visibleUpcomingCount);
	const visibleMilestones = allMilestones.slice(firstVisibleIndex, lastVisibleIndex).map((milestone) => ({
		milestone,
		isReached: milestone.blocks <= ageBlocks,
	}));

	return {
		level: reachedCount + 1,
		currentLabel: lastReachedMilestone ? lastReachedMilestone.label : START_LABEL,
		nextMilestone,
		progressToNext: Math.min(1, Math.max(0, progressToNext)),
		blocksToNext: nextMilestone ? nextMilestone.blocks - ageBlocks : 0,
		visibleMilestones,
	};
};
