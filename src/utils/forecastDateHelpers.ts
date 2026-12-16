import dayjs, { Dayjs } from 'dayjs';

/** Ethereum blocks in one minute (one block each 12 seconds). */
const BLOCKS_PER_MINUTE = 5;

/**
 * Start of the current day (local time) in milliseconds.
 * The forecasting calculator stores its dates as a number of blocks from this point.
 */
export const getStartOfTodayMs = () => dayjs().startOf('day').valueOf();

/**
 * Converts a number of blocks from the start of the current day to a date.
 * @param startOfTodayMs Result of `getStartOfTodayMs`.
 * @param forecastBlocks Blocks from the start of the current day (a number as text).
 */
export const getForecastDate = (startOfTodayMs: number, forecastBlocks: string): Dayjs =>
	dayjs(startOfTodayMs).add(parseFloat(forecastBlocks) / BLOCKS_PER_MINUTE, 'minutes');

/**
 * Converts a date of the date picker to a number of blocks from the start of the current day.
 * The time of day is ignored.
 */
export const getForecastBlocks = (date: Dayjs): string => {
	const minutesFromToday = date.startOf('day').diff(dayjs().startOf('day'), 'minutes');
	return (minutesFromToday * BLOCKS_PER_MINUTE).toString();
};
