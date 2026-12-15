import { isSameAddress } from '@/utils/addressHelpers';

/** Tells if the connected wallet can burn mintable tokens for the address that the dashboard shows. */
export enum BurnAvailability {
	/** The Burn dialog can open. */
	Available = 'Available',
	/** The address has no mintable tokens to burn. */
	NoBalance = 'NoBalance',
	/** The dashboard shows an address that is not the account selected in the wallet. */
	OtherAccount = 'OtherAccount',
}

interface BurnAvailabilityParams {
	/** The account selected in the wallet. */
	selectedAddress: string | null | undefined;
	/** The address that the dashboard shows. */
	displayedAddress: string | null | undefined;
	/** Mintable token balance of the displayed address. */
	mintableTokenBalance: bigint;
}

/**
 * Finds if a burn is possible now, and if not, why.
 * The "Increase Burn Multiplier" button uses it to select the dialog. The burn information dialog uses it to show the reason.
 */
export const getBurnAvailability = ({
	selectedAddress,
	displayedAddress,
	mintableTokenBalance,
}: BurnAvailabilityParams): BurnAvailability => {
	if (mintableTokenBalance === 0n) {
		return BurnAvailability.NoBalance;
	}
	if (!isSameAddress(selectedAddress, displayedAddress)) {
		return BurnAvailability.OtherAccount;
	}
	return BurnAvailability.Available;
};
