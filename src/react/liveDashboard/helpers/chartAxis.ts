/** A tick step is one of these values times a power of ten, so the labels are round numbers. */
const ROUND_STEP_FACTORS = [1, 2, 5, 10];
const DECIMAL_BASE = 10;
/** Decimals of a money tick label when the step is below one unit of the currency. */
const MIN_FRACTION_DECIMALS = 2;

export interface AxisTicks {
	/** Tick values from zero up, all at or below the axis maximum. */
	values: number[];
	/** Decimals that show each tick value without rounding. */
	decimals: number;
}

/**
 * Finds round tick values for an axis that starts at zero.
 * @param axisMaxValue The value at the top of the axis.
 * @param targetTickCount The approximate number of ticks above zero.
 */
export const getAxisTicks = (axisMaxValue: number, targetTickCount: number): AxisTicks => {
	if (!Number.isFinite(axisMaxValue) || axisMaxValue <= 0) {
		return { values: [0], decimals: 0 };
	}
	const exactStep = axisMaxValue / targetTickCount;
	const stepMagnitude = DECIMAL_BASE ** Math.floor(Math.log10(exactStep));
	const roundStepFactor =
		ROUND_STEP_FACTORS.find((stepFactor) => stepFactor * stepMagnitude >= exactStep) ?? DECIMAL_BASE;
	const step = roundStepFactor * stepMagnitude;

	const tickCount = Math.floor(axisMaxValue / step + Number.EPSILON) + 1;
	const values = Array.from({ length: tickCount }, (_unused, tickIndex) => tickIndex * step);
	const decimals = step >= 1 ? 0 : Math.max(MIN_FRACTION_DECIMALS, Math.ceil(-Math.log10(stepMagnitude)));
	return { values, decimals };
};
