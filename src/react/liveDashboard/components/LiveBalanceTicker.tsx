import { Box, Typography } from '@mui/material';
import React, { useCallback, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSettingsCurrencyFormatter } from '@/currency/hooks/useSettingsCurrencyFormatter';
import { getProjectedAmount } from '@/react/liveDashboard/helpers/blockClock';
import { getMovingDecimals } from '@/react/liveDashboard/helpers/formatting';
import { useLiveRedraw } from '@/react/liveDashboard/hooks/useLiveRedraw';
import { liveAnimations, REDUCED_MOTION_QUERY } from '@/react/liveDashboard/liveDashboard.animations';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { appPalette, liveDashboardColors } from '@/theme/appTheme';

const { block: blockConfig, ticker: tickerConfig, time: timeConfig } = liveDashboardConfig;

const BLOCK_TIME_SECONDS = blockConfig.timeMs / timeConfig.millisecondsPerSecond;

/**
 * The unminted balance of the validator as a money amount that grows many times each second.
 * Between two blocks the number is an estimate (one block each 12 seconds).
 * When a block arrives the number is set to the real value from the smart contract.
 *
 * The amount is in the currency of the Settings dialog. The currency code shows in the label, for
 * example "Unminted balance (CAD)", and not after the amount.
 * It is the only amount of the live content that is not in USD.
 *
 * `CallToActionCard` shows it at the bottom right of the Liquidity Dashboard card, next to the
 * Mint button. It is the only place that shows the balance. The text aligns to the right.
 */
const LiveBalanceTicker: React.FC = () => {
	const {
		blockNumber,
		unmintedAmount,
		mintPerBlockAmount,
		mintableTokenPriceUsd,
		isAutomaticRecompoundingActive,
		blockObservedAtMs,
	} = useLiveDashboardStore(
		useShallow((state) => {
			const snapshot = selectActiveSnapshot(state);
			return {
				blockNumber: snapshot?.blockNumber ?? 0,
				unmintedAmount: snapshot?.unmintedAmount ?? 0,
				mintPerBlockAmount: snapshot?.mintPerBlockAmount ?? 0,
				mintableTokenPriceUsd: snapshot?.mintableTokenPriceUsd ?? 0,
				isAutomaticRecompoundingActive: snapshot?.isAutomaticRecompoundingActive ?? false,
				blockObservedAtMs: state.blockObservedAtMs,
			};
		})
	);
	const settingsCurrencyFormatter = useSettingsCurrencyFormatter();
	const moneyAmountElementRef = useRef<HTMLSpanElement>(null);

	// The decimals come from the gain in the selected currency, because that is the number on screen
	const moneyDecimals = getMovingDecimals({
		gainPerSecond: settingsCurrencyFormatter.convert((mintPerBlockAmount / BLOCK_TIME_SECONDS) * mintableTokenPriceUsd),
		minDecimals: tickerConfig.minMoneyDecimals,
		maxDecimals: tickerConfig.maxMoneyDecimals,
		lastDigitMaxChangeSeconds: tickerConfig.lastDigitMaxChangeSeconds,
	});

	const redrawAmount = useCallback(
		(nowMs: number) => {
			const moneyAmountElement = moneyAmountElementRef.current;
			if (!moneyAmountElement) {
				return;
			}
			const projectedAmount = getProjectedAmount({
				amountAtBlock: unmintedAmount,
				amountPerBlock: mintPerBlockAmount,
				blockObservedAtMs,
				nowMs,
			});
			moneyAmountElement.textContent = settingsCurrencyFormatter.format(
				projectedAmount * mintableTokenPriceUsd,
				moneyDecimals
			);
		},
		[
			unmintedAmount,
			mintPerBlockAmount,
			blockObservedAtMs,
			mintableTokenPriceUsd,
			moneyDecimals,
			settingsCurrencyFormatter,
		]
	);
	useLiveRedraw(redrawAmount);

	return (
		<Box sx={{ textAlign: 'right' }}>
			<Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'baseline', gap: 1 }}>
				{/* A new element for each block, so the "+ amount" label floats up one time per block. */}
				{/* It is in the label row, so it stays inside the card on all screen sizes. */}
				<Typography
					key={blockNumber}
					component="span"
					variant="body2"
					aria-hidden="true"
					sx={{
						whiteSpace: 'nowrap',
						color: liveDashboardColors.gain,
						fontVariantNumeric: 'tabular-nums',
						opacity: 0,
						animation: liveAnimations.gainFloat,
						[REDUCED_MOTION_QUERY]: { animation: 'none' },
					}}
				>
					+{settingsCurrencyFormatter.formatAuto(mintPerBlockAmount * mintableTokenPriceUsd)}
				</Typography>
				<Typography component="span" color="textSecondary" variant="body2">
					{isAutomaticRecompoundingActive ? 'Next recompound' : 'Unminted balance'} (
					{settingsCurrencyFormatter.currencyCode})
				</Typography>
			</Box>
			<Typography
				component="div"
				sx={{
					typography: { xs: 'h5', sm: 'h4' },
					color: appPalette.highlight,
					fontVariantNumeric: 'tabular-nums',
					wordBreak: 'break-all',
				}}
			>
				<span ref={moneyAmountElementRef} />
			</Typography>
		</Box>
	);
};

export default LiveBalanceTicker;
