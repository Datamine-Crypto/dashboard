import { Box, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usdFormatter } from '@/currency/helpers/currencyFormat';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';

const { block: blockConfig } = liveDashboardConfig;

interface IncomeRate {
	label: string;
	usdAmount: number;
}

/**
 * The income of the validator for a month and for a year, at the rate of the current block
 * (the current multipliers and price). With Automatic Recompounding on, it also shows the value
 * that was burned to the validator until now. The amounts are in USD.
 */
const LiveIncomeRates: React.FC = () => {
	const { mintPerBlockAmount, mintableTokenPriceUsd, burnedAmount, isAutomaticRecompoundingActive } =
		useLiveDashboardStore(
			useShallow((state) => {
				const snapshot = selectActiveSnapshot(state);
				return {
					mintPerBlockAmount: snapshot?.mintPerBlockAmount ?? 0,
					mintableTokenPriceUsd: snapshot?.mintableTokenPriceUsd ?? 0,
					burnedAmount: snapshot?.burnedAmount ?? 0,
					isAutomaticRecompoundingActive: snapshot?.isAutomaticRecompoundingActive ?? false,
				};
			})
		);

	const usdPerBlock = mintPerBlockAmount * mintableTokenPriceUsd;
	const incomeRates: IncomeRate[] = [
		{ label: 'Monthly income', usdAmount: usdPerBlock * blockConfig.blocksPerMonth },
		{ label: 'Yearly income', usdAmount: usdPerBlock * blockConfig.blocksPerYear },
	];

	const getIncomeRate = ({ label, usdAmount }: IncomeRate) => {
		return (
			<Box key={label}>
				<Typography component="div" color="textSecondary" variant="body2">
					{label}
				</Typography>
				<Typography component="div" variant="h5" sx={{ fontVariantNumeric: 'tabular-nums' }}>
					+{usdFormatter.formatAuto(usdAmount)}
				</Typography>
			</Box>
		);
	};
	const getRecompoundingNote = () => {
		if (!isAutomaticRecompoundingActive) {
			return null;
		}
		return (
			<Typography component="div" color="textSecondary" variant="body2" sx={{ mt: 2 }}>
				Automatic Recompounding mints your balance and burns it to this address. Burned to this address until now:{' '}
				<Typography component="span" color="textPrimary" variant="body2">
					{usdFormatter.formatAuto(burnedAmount * mintableTokenPriceUsd)}
				</Typography>
			</Typography>
		);
	};

	return (
		<Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1 }}>{incomeRates.map(getIncomeRate)}</Box>
			{getRecompoundingNote()}
		</Box>
	);
};

export default LiveIncomeRates;
