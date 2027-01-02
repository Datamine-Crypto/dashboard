import { Box, Grid, Typography } from '@mui/material';
import React from 'react';
import { tss } from 'tss-react/mui';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import { Ecosystem } from '@/app/configs/config.common';
import { Token } from '@/app/interfaces';
import { getNetworkDropdown } from '@/react/elements/Fragments/EcosystemDropdown';
import arbiFluxLogo from '@/react/svgs/arbiFluxLogo.svg';
import EthereumPurpleLogo from '@/react/svgs/ethereumPurple.svg';
import fluxLogo from '@/react/svgs/fluxLogo.svg';
import lockquidityLogo from '@/react/svgs/lockquidity.svg';
import damLogo from '@/react/svgs/logo.svg';
import { dispatch as appDispatch, useAppStore } from '@/react/utils/appStore';
import { appPalette } from '@/theme/appTheme';
import { getUsdAmount } from '@/utils/mathHelpers';
import { usdFormatter } from '@/currency/helpers/currencyFormat';

/** Width and height of the token and network logos in px. */
const LOGO_SIZE_PX = 24;
/** Width of the ecosystem dropdown in px. */
const ECOSYSTEM_DROPDOWN_WIDTH_PX = 260;
/** One token in its smallest unit (18 decimals). The price row shows the price of one token. */
const ONE_TOKEN = 10n ** 18n;
/** Decimals of the lockable token price and the ETH price. The mintable token decimals come from the ecosystem config. */
const LOCKABLE_TOKEN_PRICE_DECIMALS = 4;
const ETH_PRICE_DECIMALS = 2;
const ETH_SHORT_NAME = 'ETH';

/** Logos of the lockable and the mintable token of each ecosystem. */
const tokenLogos: Record<Ecosystem, { lockable: string; mintable: string }> = {
	[Ecosystem.Flux]: { lockable: damLogo, mintable: fluxLogo },
	[Ecosystem.ArbiFlux]: { lockable: fluxLogo, mintable: arbiFluxLogo },
	[Ecosystem.Lockquidity]: { lockable: arbiFluxLogo, mintable: lockquidityLogo },
};

const useStyles = tss.create(({ theme }) => ({
	price: {
		display: 'inline',
		color: appPalette.textPrimary,
	},
	logo: {
		verticalAlign: 'middle',
	},
	pricesContainer: {
		[theme.breakpoints.down('sm')]: {
			flexDirection: 'column',
		},
	},
	container: {
		[theme.breakpoints.down('xs')]: {
			flexDirection: 'column',
		},
	},
}));

interface TokenPrice {
	token: Token;
	shortName: string;
	logo: string;
	decimals: number;
}

/**
 * The row at the top of the Liquidity Dashboard: the prices of the mintable token, the
 * lockable token and ETH on the left, the ecosystem dropdown on the right. It stays above all
 * dashboard cards. The prices are in USD.
 */
const DashboardPriceBar: React.FC = () => {
	const { balances, ecosystem, connectionMethod, isAccountLoaded } = useAppStore(
		useShallow((state) => ({
			balances: state.balances,
			ecosystem: state.ecosystem,
			connectionMethod: state.connectionMethod,
			// The row shows together with the dashboard cards, after the account data loaded
			isAccountLoaded:
				!!state.addressLock && !!state.selectedAddress && !!state.addressDetails && !!state.addressTokenDetails,
		}))
	);
	const { classes } = useStyles();

	if (!isAccountLoaded || !balances || !connectionMethod) {
		return null;
	}

	const { lockableTokenShortName, mintableTokenShortName, mintableTokenPriceDecimals } = getEcosystemConfig(ecosystem);

	const tokenPrices: TokenPrice[] = [
		{
			token: Token.Mintable,
			shortName: mintableTokenShortName,
			logo: tokenLogos[ecosystem].mintable,
			decimals: mintableTokenPriceDecimals,
		},
		{
			token: Token.Lockable,
			shortName: lockableTokenShortName,
			logo: tokenLogos[ecosystem].lockable,
			decimals: LOCKABLE_TOKEN_PRICE_DECIMALS,
		},
		{
			token: Token.ETH,
			shortName: ETH_SHORT_NAME,
			logo: EthereumPurpleLogo,
			decimals: ETH_PRICE_DECIMALS,
		},
	];

	const getTokenPrice = ({ token, shortName, logo, decimals }: TokenPrice) => {
		const priceText = usdFormatter.format(getUsdAmount(ONE_TOKEN, token, balances), decimals);
		return (
			<Grid key={token}>
				<Box className={classes.price}>
					<img src={logo} width={LOGO_SIZE_PX} height={LOGO_SIZE_PX} className={classes.logo} />{' '}
					<Typography component="div" variant="body2" color="textSecondary" sx={{ display: 'inline' }}>
						{shortName}:
					</Typography>{' '}
					{priceText}
				</Box>
			</Grid>
		);
	};
	return (
		<Grid
			container
			sx={{ justifyContent: 'space-between', alignItems: 'center' }}
			className={classes.container}
			spacing={3}
		>
			<Grid>
				<Grid
					container
					sx={{ justifyContent: 'space-between', alignItems: 'center' }}
					spacing={3}
					className={classes.pricesContainer}
				>
					{tokenPrices.map(getTokenPrice)}
				</Grid>
			</Grid>
			<Grid>
				{getNetworkDropdown({
					ecosystem,
					connectionMethod,
					dispatch: appDispatch,
					width: ECOSYSTEM_DROPDOWN_WIDTH_PX,
				})}
			</Grid>
		</Grid>
	);
};

export default DashboardPriceBar;
