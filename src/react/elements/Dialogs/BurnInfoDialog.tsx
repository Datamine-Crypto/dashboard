import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import { Ecosystem } from '@/app/configs/config.common';
import { commonLanguage } from '@/app/state/commonLanguage';
import ExploreLiquidityPools, { LiquidityPoolButtonType } from '@/react/elements/Fragments/ExploreLiquidityPools';
import FeatureList, { FeatureListItem } from '@/react/elements/Fragments/FeatureList';
import BurnIncomeChart from '@/react/liveDashboard/components/BurnIncomeChart';
import { dispatch as appDispatch, useAppStore } from '@/react/utils/appStore';
import { BurnAvailability, getBurnAvailability } from '@/utils/burnHelpers';

const DIALOG_TITLE_ID = 'burn-info-dialog-title';

interface BurnInfoFeaturesParams {
	ecosystem: Ecosystem;
	mintableTokenShortName: string;
	maxBurnMultiplier: number;
	isAutomaticRecompoundingAvailable: boolean;
}

/**
 * Builds the feature list that explains how the burn works in an ecosystem.
 * Burned LOCK goes to the permanent liquidity pool. Burned tokens of the other ecosystems are destroyed.
 */
const getBurnInfoFeatures = ({
	ecosystem,
	mintableTokenShortName,
	maxBurnMultiplier,
	isAutomaticRecompoundingAvailable,
}: BurnInfoFeaturesParams): FeatureListItem[] => {
	const burnedTokensFeature: FeatureListItem =
		ecosystem === Ecosystem.Lockquidity
			? {
					emoji: '💧',
					text: `Burned ${mintableTokenShortName} is not destroyed. Its value goes to the permanent liquidity pool.`,
				}
			: {
					emoji: '📉',
					text: `Burned ${mintableTokenShortName} is destroyed. The supply of ${mintableTokenShortName} decreases.`,
				};
	const automaticRecompoundingFeatures: FeatureListItem[] = isAutomaticRecompoundingAvailable
		? [
				{
					emoji: '🤖',
					text: 'Automatic Recompounding does this for you. You can select it when you start a validator.',
				},
			]
		: [];
	return [
		{
			emoji: '🔥',
			text: `Burn ${mintableTokenShortName} to your address to increase your burn multiplier, up to ${maxBurnMultiplier}x.`,
		},
		{
			emoji: '📈',
			text: `With a higher burn multiplier your validator generates more ${mintableTokenShortName} each block.`,
		},
		{
			emoji: '⚖️',
			text: `The multiplier compares the ${mintableTokenShortName} burned to your address with the average of all validators.`,
		},
		burnedTokensFeature,
		{
			emoji: '🛒',
			text: `To get ${mintableTokenShortName}, mint it with your validator or get it from a liquidity pool.`,
		},
		...automaticRecompoundingFeatures,
	];
};

/**
 * Explains how the burn works in the current ecosystem and how to get tokens to burn.
 * A chart shows the yearly income at each burn multiplier and the cost of the burn that gives it.
 * The burn multiplier button opens it when a burn is not possible now (no tokens, or another account
 * is shown) and when the burn multiplier is at its maximum.
 * It replaces the disabled Burn button of the old dashboard.
 */
const BurnInfoDialog: React.FC = () => {
	const { addressDetails, selectedAddress, address, ecosystem } = useAppStore(
		useShallow((state) => ({
			addressDetails: state.addressDetails,
			selectedAddress: state.selectedAddress,
			address: state.address,
			ecosystem: state.ecosystem,
		}))
	);
	const { mintableTokenShortName, maxBurnMultiplier, gameHodlClickerAddress, isLiquidityPoolsEnabled } =
		getEcosystemConfig(ecosystem);

	const burnInfoFeatures = React.useMemo(
		() =>
			getBurnInfoFeatures({
				ecosystem,
				mintableTokenShortName,
				maxBurnMultiplier,
				isAutomaticRecompoundingAvailable: !!gameHodlClickerAddress,
			}),
		[ecosystem, mintableTokenShortName, maxBurnMultiplier, gameHodlClickerAddress]
	);

	if (!addressDetails) {
		return null;
	}

	const onClose = () => {
		appDispatch({ type: commonLanguage.commands.Dialog.Close });
	};

	const burnAvailability = getBurnAvailability({
		selectedAddress,
		displayedAddress: address ?? selectedAddress,
		mintableTokenBalance: addressDetails.fluxBalance,
	});
	const getReasonText = () => {
		switch (burnAvailability) {
			case BurnAvailability.NoBalance:
				return `This address has no ${mintableTokenShortName} to burn now.`;
			case BurnAvailability.OtherAccount:
				return `Select this account in your wallet to burn ${mintableTokenShortName} for this address.`;
			case BurnAvailability.Available:
				return null;
		}
	};
	const getExploreLiquidityPoolsButton = () => {
		if (!isLiquidityPoolsEnabled) {
			return null;
		}
		return (
			<Box sx={{ mb: 3, mr: 2 }}>
				<ExploreLiquidityPools buttonType={LiquidityPoolButtonType.LargeButton} ecosystem={ecosystem} />
			</Box>
		);
	};

	return (
		<Dialog open={true} onClose={onClose} aria-labelledby={DIALOG_TITLE_ID}>
			<DialogTitle id={DIALOG_TITLE_ID}>Burn {mintableTokenShortName} to increase your Burn Multiplier</DialogTitle>
			<DialogContent>
				<Typography component="div" gutterBottom>
					{getReasonText()}
				</Typography>
				<FeatureList features={burnInfoFeatures} />
				<BurnIncomeChart />
			</DialogContent>
			<DialogActions>
				<Box sx={{ mb: 3, mr: 2 }}>
					<Button onClick={onClose} size="large">
						Close
					</Button>
				</Box>
				{getExploreLiquidityPoolsButton()}
			</DialogActions>
		</Dialog>
	);
};

export default BurnInfoDialog;
