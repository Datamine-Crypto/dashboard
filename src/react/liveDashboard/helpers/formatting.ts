import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';

const { time } = liveDashboardConfig;

const NUMBER_LOCALE = 'en-US';

/**
 * Formats a number with thousands separators and a fixed number of decimals.
 */
export const formatNumber = (value: number, decimals: number) => {
	if (!Number.isFinite(value)) {
		return '0';
	}
	return value.toLocaleString(NUMBER_LOCALE, {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	});
};

/** Formats a USD amount with a `$` prefix. */
export const formatUsd = (value: number, decimals: number) => `$${formatNumber(value, decimals)}`;

/** Decimals of a USD amount of one dollar or more. */
const USD_DECIMALS = 2;
/** Digits shown after the leading zeros of a USD amount below one dollar. */
const SMALL_USD_SIGNIFICANT_DIGITS = 3;
/** Most decimals a USD amount can show. */
const MAX_USD_DECIMALS = 12;

/**
 * Formats a USD amount and selects the decimals from its size.
 * One dollar or more shows cents ("$850.00"). A smaller amount shows its first significant
 * digits ("$0.0000265"), so a small gain does not show as "$0.00".
 */
export const formatUsdAuto = (value: number) => {
	const absoluteValue = Math.abs(value);
	if (!Number.isFinite(absoluteValue) || absoluteValue === 0 || absoluteValue >= 1) {
		return formatUsd(value, USD_DECIMALS);
	}
	const leadingZeroDecimals = Math.ceil(-Math.log10(absoluteValue)) - 1;
	const decimals = Math.min(
		MAX_USD_DECIMALS,
		Math.max(USD_DECIMALS, leadingZeroDecimals + SMALL_USD_SIGNIFICANT_DIGITS)
	);
	return formatUsd(value, decimals);
};

/** Formats a multiplier, for example "2.31x". */
export const formatMultiplier = (multiplier: number) => `${formatNumber(multiplier, 2)}x`;

/** Formats a percent, for example "0.62%". */
export const formatPercent = (percent: number) => `${formatNumber(percent, 2)}%`;

/**
 * Formats a duration as its two largest units, for example "3h 12m", "2d 4h" or "45s".
 */
export const formatDuration = (durationMs: number) => {
	const totalSeconds = Math.max(0, Math.floor(durationMs / time.millisecondsPerSecond));
	const totalMinutes = Math.floor(totalSeconds / time.secondsPerMinute);
	const totalHours = Math.floor(totalMinutes / time.minutesPerHour);
	const totalDays = Math.floor(totalHours / time.hoursPerDay);

	if (totalDays > 0) {
		return `${totalDays}d ${totalHours % time.hoursPerDay}h`;
	}
	if (totalHours > 0) {
		return `${totalHours}h ${totalMinutes % time.minutesPerHour}m`;
	}
	if (totalMinutes > 0) {
		return `${totalMinutes}m ${totalSeconds % time.secondsPerMinute}s`;
	}
	return `${totalSeconds}s`;
};

/** Digits of each countdown unit after the first one, so the text keeps its width while it counts. */
const COUNTDOWN_UNIT_DIGITS = 2;

/**
 * Formats a countdown with all units down to seconds, for example "27d 03h 12m 08s" or "12m 08s".
 * Units before the first one that is not zero are left out.
 */
export const formatCountdown = (durationMs: number) => {
	const totalSeconds = Math.max(0, Math.floor(durationMs / time.millisecondsPerSecond));
	const totalMinutes = Math.floor(totalSeconds / time.secondsPerMinute);
	const totalHours = Math.floor(totalMinutes / time.minutesPerHour);
	const totalDays = Math.floor(totalHours / time.hoursPerDay);

	const countdownUnits = [
		{ value: totalDays, suffix: 'd' },
		{ value: totalHours % time.hoursPerDay, suffix: 'h' },
		{ value: totalMinutes % time.minutesPerHour, suffix: 'm' },
		{ value: totalSeconds % time.secondsPerMinute, suffix: 's' },
	];
	const firstUnitIndex = countdownUnits.findIndex((countdownUnit) => countdownUnit.value > 0);
	const visibleUnits = firstUnitIndex === -1 ? countdownUnits.slice(-1) : countdownUnits.slice(firstUnitIndex);

	return visibleUnits
		.map(({ value, suffix }, unitIndex) => {
			const valueText = unitIndex === 0 ? `${value}` : `${value}`.padStart(COUNTDOWN_UNIT_DIGITS, '0');
			return `${valueText}${suffix}`;
		})
		.join(' ');
};

/** Formats a wall-clock time, for example "10:42:05". */
export const formatClockTime = (timestampMs: number) => new Date(timestampMs).toLocaleTimeString();

interface MovingDecimalsParams {
	/** How much the value grows each second. */
	gainPerSecond: number;
	minDecimals: number;
	maxDecimals: number;
	/** The last digit on screen must change at least one time in this number of seconds. */
	lastDigitMaxChangeSeconds: number;
}

/**
 * Finds how many decimals a growing number shows: the last digit is the smallest one that
 * changes at least one time in `lastDigitMaxChangeSeconds`. Digits that change faster than
 * that are not shown, and all digits on screen are seen to move.
 * A value that grows $0.00013 each second and a limit of 3 seconds gives 4 decimals: the 4th
 * decimal changes each 0.8 seconds, and the 3rd decimal changes only each 8 seconds.
 */
export const getMovingDecimals = ({
	gainPerSecond,
	minDecimals,
	maxDecimals,
	lastDigitMaxChangeSeconds,
}: MovingDecimalsParams) => {
	if (!Number.isFinite(gainPerSecond) || gainPerSecond <= 0) {
		return minDecimals;
	}
	const gainInChangeTime = gainPerSecond * lastDigitMaxChangeSeconds;
	const lastMovingDecimal = Math.ceil(-Math.log10(gainInChangeTime));
	return Math.min(maxDecimals, Math.max(minDecimals, lastMovingDecimal));
};
