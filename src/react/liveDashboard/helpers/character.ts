import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import {
	CharacterAura,
	CharacterHeadgear,
	CharacterProgress,
	CharacterTier,
	PickaxeMaterial,
	PickaxeProgress,
	PickaxeShape,
	PickaxeTier,
} from '@/react/liveDashboard/liveDashboard.types';
import { TIME_BONUS_FULL_BLOCKS } from '@/utils/mathHelpers';

const { milestones: milestoneConfig, character: characterConfig } = liveDashboardConfig;
const { pickaxeMinShareOfMaxBurnMultiplier: pickaxeMinShares } = characterConfig;

/** Tolerance for the comparison of a burn multiplier share with a pickaxe limit. */
const SHARE_TOLERANCE = 1e-9;

const getMonthBlocks = (months: number) => Math.round(milestoneConfig.blocksPerMonth * months);

/**
 * All outfits of the validator character, sorted by validator age.
 * Each outfit starts at a milestone of the validator journey and adds one piece.
 * The pickaxe is not a part of the outfit: the burn multiplier gives it (see `pickaxeTiers`).
 */
const characterTiers: CharacterTier[] = [
	{
		minBlocks: 0,
		name: 'Novice Miner',
		unlockLabel: 'Validator Started',
		upgrade: '',
		headgear: CharacterHeadgear.None,
		hasCape: false,
		aura: CharacterAura.None,
	},
	{
		minBlocks: milestoneConfig.blocksPerDay,
		name: 'Apprentice Miner',
		unlockLabel: 'Day 1',
		upgrade: 'a cap',
		headgear: CharacterHeadgear.Cap,
		hasCape: false,
		aura: CharacterAura.None,
	},
	{
		minBlocks: milestoneConfig.blocksPerWeek,
		name: 'Miner',
		unlockLabel: 'Week 1',
		upgrade: 'a helmet',
		headgear: CharacterHeadgear.Helmet,
		hasCape: false,
		aura: CharacterAura.None,
	},
	{
		minBlocks: TIME_BONUS_FULL_BLOCKS,
		name: 'Veteran Miner',
		unlockLabel: 'Full 3x Time Bonus',
		upgrade: 'a lamp on the helmet',
		headgear: CharacterHeadgear.LampHelmet,
		hasCape: false,
		aura: CharacterAura.None,
	},
	{
		minBlocks: getMonthBlocks(characterConfig.capeTierMonths),
		name: 'Expert Miner',
		unlockLabel: 'Month 1',
		upgrade: 'a cape',
		headgear: CharacterHeadgear.LampHelmet,
		hasCape: true,
		aura: CharacterAura.None,
	},
	{
		minBlocks: getMonthBlocks(characterConfig.crownTierMonths),
		name: 'Master Miner',
		unlockLabel: 'Month 6',
		upgrade: 'a crown',
		headgear: CharacterHeadgear.Crown,
		hasCape: true,
		aura: CharacterAura.None,
	},
	{
		minBlocks: getMonthBlocks(characterConfig.auraTierMonths),
		name: 'Grand Master Miner',
		unlockLabel: 'Year 1',
		upgrade: 'a glow',
		headgear: CharacterHeadgear.Crown,
		hasCape: true,
		aura: CharacterAura.Normal,
	},
	{
		minBlocks: getMonthBlocks(characterConfig.strongAuraTierMonths),
		name: 'Legendary Miner',
		unlockLabel: 'Year 2',
		upgrade: 'a gold glow',
		headgear: CharacterHeadgear.Crown,
		hasCape: true,
		aura: CharacterAura.Strong,
	},
];

/**
 * All pickaxes, from the worst to the best. The burn multiplier of the validator selects one:
 * a validator with no burn has the wood pickaxe, and the maximum burn multiplier gives the best one.
 */
const pickaxeTiers: PickaxeTier[] = [
	{
		material: PickaxeMaterial.Wood,
		name: 'Wood Pickaxe',
		shape: PickaxeShape.Crude,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.wood,
		hasShine: false,
		sparkleCount: 0,
	},
	{
		material: PickaxeMaterial.Stone,
		name: 'Stone Pickaxe',
		shape: PickaxeShape.Crude,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.stone,
		hasShine: false,
		sparkleCount: 0,
	},
	{
		material: PickaxeMaterial.Copper,
		name: 'Copper Pickaxe',
		shape: PickaxeShape.Standard,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.copper,
		hasShine: false,
		sparkleCount: 0,
	},
	{
		material: PickaxeMaterial.Iron,
		name: 'Iron Pickaxe',
		shape: PickaxeShape.Standard,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.iron,
		hasShine: false,
		sparkleCount: 0,
	},
	{
		material: PickaxeMaterial.Gold,
		name: 'Gold Pickaxe',
		shape: PickaxeShape.Standard,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.gold,
		hasShine: true,
		sparkleCount: 0,
	},
	{
		material: PickaxeMaterial.Diamond,
		name: 'Diamond Pickaxe',
		shape: PickaxeShape.Grand,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.diamond,
		hasShine: true,
		sparkleCount: 1,
	},
	{
		material: PickaxeMaterial.Legendary,
		name: 'Legendary Pickaxe',
		shape: PickaxeShape.Grand,
		minShareOfMaxBurnMultiplier: pickaxeMinShares.legendary,
		hasShine: true,
		sparkleCount: 2,
	},
];

/**
 * Finds the outfit of the validator character from the validator age, and the next outfit.
 * @param validatorAgeBlocks Blocks since the validator was started.
 */
export const getCharacterProgress = (validatorAgeBlocks: number): CharacterProgress => {
	const ageBlocks = Math.max(0, validatorAgeBlocks);
	const reachedCount = characterTiers.filter((characterTier) => characterTier.minBlocks <= ageBlocks).length;
	return {
		tier: characterTiers[Math.max(0, reachedCount - 1)],
		nextTier: characterTiers[reachedCount] ?? null,
	};
};

/**
 * Finds the pickaxe of the validator character from the burn multiplier, and the next pickaxe.
 * @param burnMultiplier Burn multiplier of the validator, for example 4.2.
 * @param maxBurnMultiplier Maximum burn multiplier of the ecosystem, for example 10.
 */
export const getPickaxeProgress = (burnMultiplier: number, maxBurnMultiplier: number): PickaxeProgress => {
	const shareOfMaxBurnMultiplier = maxBurnMultiplier > 0 ? burnMultiplier / maxBurnMultiplier : 0;
	const reachedCount = pickaxeTiers.filter(
		(pickaxeTier) => shareOfMaxBurnMultiplier + SHARE_TOLERANCE >= pickaxeTier.minShareOfMaxBurnMultiplier
	).length;
	const nextTier = pickaxeTiers[reachedCount] ?? null;
	return {
		tier: pickaxeTiers[Math.max(0, reachedCount - 1)],
		nextTier,
		nextTierBurnMultiplier: nextTier ? nextTier.minShareOfMaxBurnMultiplier * maxBurnMultiplier : null,
	};
};

/** All outfits of the character, for previews and tests. */
export const getAllCharacterTiers = () => characterTiers;

/** All pickaxes, for previews and tests. */
export const getAllPickaxeTiers = () => pickaxeTiers;
