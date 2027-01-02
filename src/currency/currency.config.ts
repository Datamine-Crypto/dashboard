/**
 * Settings of the currency display.
 *
 * All prices of the dashboard come from USDC liquidity pools, so each money amount is a USD
 * amount, and the dashboard shows it in USD (`usdFormatter` in `helpers/currencyFormat.ts`).
 *
 * The unminted balance is the one exception. The user selects a currency and an exchange rate in
 * the Settings dialog (`clientSettings.currency` and `clientSettings.priceMultiplier`), and the
 * unminted balance shows in that currency (`useSettingsCurrencyFormatter`).
 */
export const currencyConfig = {
	/** The currency of all prices. It is also the currency of an amount before a conversion. */
	baseCurrencyCode: 'USD',
	/** The exchange rate of the base currency. It is also used when the saved rate is not a number. */
	baseExchangeRate: 1,

	/** Locale of the number format (thousands separators, decimal point). */
	numberLocale: 'en-US',
	/** The short symbol of the currency, for example `$` and not `CA$`. */
	currencyDisplay: 'narrowSymbol',

	/** Decimals of an amount when the caller gives none. */
	defaultDecimals: 2,
	/** Digits shown after the leading zeros of an amount below one, when the decimals are automatic. */
	smallAmountSignificantDigits: 3,
	/** Most decimals that an amount can show. */
	maxDecimals: 12,

	/**
	 * Decimals of a USD amount that `getUsdAmount` (`src/utils/mathHelpers.ts`) reads from the
	 * price functions. It is more than the decimals on screen, so the conversion does not add a
	 * rounding error.
	 */
	usdAmountPrecision: 12,

	/** Shown in place of an amount that is not a number (the prices are not loaded). */
	notLoadedText: '*loading*',
} as const;
