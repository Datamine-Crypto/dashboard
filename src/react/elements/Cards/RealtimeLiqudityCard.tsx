import { Box, Card, CardContent, Divider, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import React from 'react';
import { useAppStore } from '@/react/utils/appStore';

import { getEcosystemConfig } from '@/app/configs/config';
import { Layer, LiquidityPoolType } from '@/app/configs/config.common';
import { Token } from '@/app/interfaces';
import { bigIntToChartNumber, formatBigInt, getUsdAmount } from '@/utils/mathHelpers';
import { usdFormatter } from '@/currency/helpers/currencyFormat';
import DonutChart from '@/react/elements/Charts/DonutChart';
import ExploreLiquidityPools, { LiquidityPoolButtonType } from '@/react/elements/Fragments/ExploreLiquidityPools';
import LightTooltip from '@/react/elements/LightTooltip';
import { chartColors } from '@/theme/appTheme';
import { useShallow } from 'zustand/react/shallow';

/** One token in its smallest unit (18 decimals). The page title shows the price of one token. */
const ONE_TOKEN = 10n ** 18n;
/** Decimals of the lockable token price in the page title. The mintable token decimals come from the ecosystem config. */
const LOCKABLE_TOKEN_PRICE_DECIMALS = 4;

/** Clamps a token amount at zero, so a slice can never go negative. */
const atLeastZero = (amount: bigint) => (amount > 0n ? amount : 0n);

const RealtimeLiqudityCard: React.FC = () => {
	const { balances, addressTokenDetails, addressDetails, ecosystem } = useAppStore(
		useShallow((state) => ({
			balances: state.balances,
			addressTokenDetails: state.addressTokenDetails,
			addressDetails: state.addressDetails,
			ecosystem: state.ecosystem,
		}))
	);

	if (!balances || !addressTokenDetails || !addressDetails) {
		return null;
	}

	const config = getEcosystemConfig(ecosystem);
	const { layer, mintableTokenShortName, lockableTokenShortName, liquidityPoolType } = config;
	const { uniswapDamTokenReserves, uniswapFluxTokenReserves, uniswapDamFluxTokenReserves } = balances;
	const poolName = liquidityPoolType === LiquidityPoolType.SushiSwap ? 'SushiSwap' : 'Uniswap';

	// Available liquidity is the token side of the token / ETH pool plus the token side of the Lockable / Mintable pool
	const availableDamLiquidity = uniswapDamTokenReserves.dam + uniswapDamFluxTokenReserves.dam;
	const availableFluxLiquidity = uniswapFluxTokenReserves.flux + uniswapDamFluxTokenReserves.flux;

	const shortDamPrice = usdFormatter.format(
		getUsdAmount(ONE_TOKEN, Token.Lockable, balances),
		LOCKABLE_TOKEN_PRICE_DECIMALS
	);
	const shortFluxPrice = usdFormatter.format(
		getUsdAmount(ONE_TOKEN, Token.Mintable, balances),
		config.mintableTokenPriceDecimals
	);
	document.title = `${mintableTokenShortName}: ${shortFluxPrice} ${lockableTokenShortName}: ${shortDamPrice}`;
	/** Formats the value of a token amount with no decimals, for example "$55,501". */
	const formatWholeValue = (tokenAmount: bigint, token: Token) =>
		usdFormatter.formatWhole(getUsdAmount(tokenAmount, token, balances));

	const getLiquidityLabel = () => `Available liquidity (${poolName})`;

	/**
	 * Slices cover everything ever minted: burned + current supply (burning reduces supply).
	 * Current supply (the market cap, shown in the center) = available liquidity + the rest.
	 */
	const getFluxChart = () => {
		const { fluxTotalSupply } = balances;
		const { globalBurnedAmount } = addressDetails;
		const restOfSupply = atLeastZero(fluxTotalSupply - availableFluxLiquidity);
		const getTokenAmount = (amount: bigint) => `${formatBigInt(amount, true, 18, 2)} ${mintableTokenShortName}`;

		return (
			<DonutChart
				title={`${mintableTokenShortName} Realtime Market Cap:`}
				centerValue={formatWholeValue(fluxTotalSupply, Token.Mintable)}
				centerLabel="Market cap"
				segments={[
					{
						label: getLiquidityLabel(),
						value: bigIntToChartNumber(availableFluxLiquidity),
						valueLabel: formatWholeValue(availableFluxLiquidity, Token.Mintable),
						tooltip: getTokenAmount(availableFluxLiquidity),
						color: chartColors.secondary,
					},
					{
						label: 'Circulating supply',
						value: bigIntToChartNumber(restOfSupply),
						valueLabel: formatWholeValue(restOfSupply, Token.Mintable),
						tooltip: getTokenAmount(restOfSupply),
						color: chartColors.rest,
					},
					{
						label: 'Burned',
						value: bigIntToChartNumber(globalBurnedAmount),
						valueLabel: formatWholeValue(globalBurnedAmount, Token.Mintable),
						tooltip: getTokenAmount(globalBurnedAmount),
						color: chartColors.burned,
					},
				]}
			/>
		);
	};

	/**
	 * Total supply = liquidity + powering validators + other circulating.
	 * Circulating supply (not powering validators) is the liquidity and "other" slices together.
	 */
	const getDamChart = () => {
		const { damTotalSupply } = balances;
		const { globalLockedAmount } = addressDetails;
		const otherCirculating = atLeastZero(damTotalSupply - globalLockedAmount - availableDamLiquidity);
		const getTokenAmount = (amount: bigint) => `${formatBigInt(amount, true, 18, 2)} ${lockableTokenShortName}`;

		return (
			<DonutChart
				title={`${lockableTokenShortName} Realtime Market Cap${layer === Layer.Layer2 ? ' (on L2)' : ''}:`}
				centerValue={formatWholeValue(damTotalSupply, Token.Lockable)}
				centerLabel="Market cap"
				segments={[
					{
						label: getLiquidityLabel(),
						value: bigIntToChartNumber(availableDamLiquidity),
						valueLabel: formatWholeValue(availableDamLiquidity, Token.Lockable),
						tooltip: getTokenAmount(availableDamLiquidity),
						color: chartColors.secondary,
					},
					{
						label: 'Circulating supply',
						value: bigIntToChartNumber(otherCirculating),
						valueLabel: formatWholeValue(otherCirculating, Token.Lockable),
						tooltip: getTokenAmount(otherCirculating),
						color: chartColors.rest,
					},
					{
						label: 'Powering validators',
						value: bigIntToChartNumber(globalLockedAmount),
						valueLabel: formatWholeValue(globalLockedAmount, Token.Lockable),
						tooltip: getTokenAmount(globalLockedAmount),
						color: chartColors.primary,
					},
				]}
			/>
		);
	};

	const getCardTitle = () => {
		if (liquidityPoolType === LiquidityPoolType.SushiSwap) {
			return 'Available Liquidity (SushiSwap L2)';
		}
		return 'Available Liquidity (Uniswap)';
	};

	return (
		<Card>
			<CardContent>
				<Grid container sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
					<Grid>
						<LightTooltip title="Our realtime global liquidity is fetched from Uniswap on-chain data through a smart contract">
							<Typography variant="h5" component="h2">
								{getCardTitle()}
							</Typography>
						</LightTooltip>
					</Grid>
					<Grid>
						<ExploreLiquidityPools buttonType={LiquidityPoolButtonType.SmallButton} ecosystem={ecosystem} />
					</Grid>
				</Grid>
				<Box
					sx={{
						mt: 1,
						mb: 1,
					}}
				>
					<Divider />
				</Box>
				<Grid container>
					<Grid size={{ xs: 12, md: 6 }}>{getDamChart()}</Grid>
					<Grid size={{ xs: 12, md: 6 }}>{getFluxChart()}</Grid>
				</Grid>
			</CardContent>
		</Card>
	);
};

export default RealtimeLiqudityCard;
