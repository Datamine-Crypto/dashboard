import { Whatshot } from '@mui/icons-material';
import { Button } from '@mui/material';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import { DialogType } from '@/app/interfaces';
import { commonLanguage } from '@/app/state/commonLanguage';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { dispatch as appDispatch, useAppStore } from '@/react/utils/appStore';
import { appPalette } from '@/theme/appTheme';
import { isSameAddress } from '@/utils/addressHelpers';
import { BurnAvailability, getBurnAvailability } from '@/utils/burnHelpers';

/**
 * The "Increase Burn Multiplier" button below the burn multiplier bar. It can always be clicked,
 * and its text tells the validator owner that the multiplier can be increased.
 * When a burn is possible it opens the Burn dialog. When it is not (no tokens, or another account
 * is shown) it opens a dialog that explains the burn and how to get tokens.
 *
 * At the maximum burn multiplier a burn adds no income. The button then has the text
 * "Burn Multiplier Details" and opens the explanation dialog with the income chart.
 *
 * A validator with Automatic Recompounding does not show it: the smart contract does the burns.
 */
const BurnMultiplierButton: React.FC = () => {
	const { addressLock, addressDetails, selectedAddress, address, ecosystem } = useAppStore(
		useShallow((state) => ({
			addressLock: state.addressLock,
			addressDetails: state.addressDetails,
			selectedAddress: state.selectedAddress,
			address: state.address,
			ecosystem: state.ecosystem,
		}))
	);
	const burnMultiplier = useLiveDashboardStore((state) => selectActiveSnapshot(state)?.burnMultiplier ?? 0);
	const { gameHodlClickerAddress, maxBurnMultiplier } = getEcosystemConfig(ecosystem);

	if (!addressLock || !addressDetails || isSameAddress(gameHodlClickerAddress, addressLock.minterAddress)) {
		return null;
	}

	const burnAvailability = getBurnAvailability({
		selectedAddress,
		displayedAddress: address ?? selectedAddress,
		mintableTokenBalance: addressDetails.fluxBalance,
	});
	const isMaxReached = burnMultiplier >= maxBurnMultiplier;
	const showBurnDialog = () => {
		const isBurnUseful = burnAvailability === BurnAvailability.Available && !isMaxReached;
		const dialog = isBurnUseful ? DialogType.Burn : DialogType.BurnInfo;
		appDispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog } });
	};

	return (
		<Button
			size="small"
			variant="outlined"
			color="secondary"
			onClick={showBurnDialog}
			startIcon={<Whatshot style={{ color: appPalette.warning }} />}
		>
			{isMaxReached ? 'Burn Multiplier Details' : 'Increase Burn Multiplier'}
		</Button>
	);
};

export default BurnMultiplierButton;
