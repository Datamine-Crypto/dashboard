import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';

const { block: blockConfig } = liveDashboardConfig;

/** Estimated time until a number of blocks passed. */
export const getBlocksDurationMs = (blocks: number) => blocks * blockConfig.timeMs;

/** Time since the dashboard received the last block. Never negative. */
export const getElapsedSinceBlockMs = (blockObservedAtMs: number, nowMs: number) =>
	Math.max(0, nowMs - blockObservedAtMs);

/**
 * Blocks (with fraction) that passed since the dashboard received the last block,
 * on the assumption that a block arrives each 12 seconds.
 * The result is limited so the estimate cannot run far ahead of real data.
 */
export const getProjectedBlocks = (blockObservedAtMs: number, nowMs: number) =>
	Math.min(blockConfig.maxProjectedBlocks, getElapsedSinceBlockMs(blockObservedAtMs, nowMs) / blockConfig.timeMs);

interface RemainingBlocksDurationParams {
	/** Blocks that remained at the last block the dashboard received. */
	blocksRemainingAtBlock: number;
	blockObservedAtMs: number;
	nowMs: number;
}

/**
 * Estimates the time until a number of blocks passed, at the current moment between two blocks.
 * The result decreases each second, so a countdown can show seconds. Never negative.
 */
export const getRemainingBlocksDurationMs = ({
	blocksRemainingAtBlock,
	blockObservedAtMs,
	nowMs,
}: RemainingBlocksDurationParams) =>
	Math.max(0, getBlocksDurationMs(blocksRemainingAtBlock - getProjectedBlocks(blockObservedAtMs, nowMs)));

interface ProjectedAmountParams {
	/** Amount at the last block the dashboard received. */
	amountAtBlock: number;
	/** Amount added each block. */
	amountPerBlock: number;
	blockObservedAtMs: number;
	nowMs: number;
}

/**
 * Estimates an amount that grows each block, at the current moment between two blocks.
 */
export const getProjectedAmount = ({
	amountAtBlock,
	amountPerBlock,
	blockObservedAtMs,
	nowMs,
}: ProjectedAmountParams) => amountAtBlock + amountPerBlock * getProjectedBlocks(blockObservedAtMs, nowMs);
