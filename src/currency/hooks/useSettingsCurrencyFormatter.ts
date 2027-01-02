import { CurrencyFormatter, getSettingsCurrencyFormatter } from '@/currency/helpers/currencyFormat';
import { useAppStore } from '@/react/utils/appStore';

/**
 * Gives the formatter for the currency and the exchange rate of the Settings dialog.
 * The component renders again when one of the two settings changes.
 *
 * Use it only for the unminted balance. All other money amounts show in USD: use `usdFormatter`
 * (`helpers/currencyFormat.ts`) for them. Do not write a `$` in front of a number.
 */
export const useSettingsCurrencyFormatter = (): CurrencyFormatter => {
	const currency = useAppStore((state) => state.clientSettings.currency);
	const priceMultiplier = useAppStore((state) => state.clientSettings.priceMultiplier);
	return getSettingsCurrencyFormatter({ currency, priceMultiplier });
};
