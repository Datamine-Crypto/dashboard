import { currencyConfig } from '@/currency/currency.config';

const {
	baseCurrencyCode,
	baseExchangeRate,
	numberLocale,
	currencyDisplay,
	defaultDecimals,
	smallAmountSignificantDigits,
	maxDecimals,
	notLoadedText,
} = currencyConfig;

/** The two currency settings of the Settings dialog (a part of `clientSettings`). */
export interface CurrencySettings {
	/** Currency code, for example "USD" or "CAD". */
	currency: string;
	/** How much of the selected currency one USD is. */
	priceMultiplier: number;
}

/**
 * Formats USD amounts in one currency. All functions take the amount in USD.
 * `usdFormatter` shows the amount in USD. The formatter of `getSettingsCurrencyFormatter` converts
 * it to the currency of the Settings dialog first.
 */
export interface CurrencyFormatter {
	/** Code of the currency of the formatter, for example "USD" or "CAD". */
	currencyCode: string;
	/** Converts a USD amount to the currency of the formatter. */
	convert: (usdAmount: number) => number;
	/** Formats with a fixed number of decimals, for example "$1,234.57". The default is 2 decimals. */
	format: (usdAmount: number, decimals?: number) => string;
	/**
	 * Formats and selects the decimals from the size of the amount. One or more shows 2 decimals
	 * ("$850.00"). A smaller amount shows its first significant digits ("$0.0000265"), so a small
	 * gain does not show as "$0.00".
	 */
	formatAuto: (usdAmount: number) => string;
	/** Formats with no decimals. The decimals are removed, not rounded ("$55,501"). */
	formatWhole: (usdAmount: number) => string;
}

/** Number formats are kept, because the live dashboard formats amounts many times each second. */
const numberFormatsByKey = new Map<string, Intl.NumberFormat>();

const createNumberFormat = (currencyCode: string, decimals: number) =>
	new Intl.NumberFormat(numberLocale, {
		style: 'currency',
		currency: currencyCode,
		currencyDisplay,
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	});

/**
 * Gets the number format of a currency and a number of decimals.
 * The currency code comes from `localStorage`. `Intl.NumberFormat` throws for a code that is not
 * valid, so the base currency is used then.
 */
const getNumberFormat = (currencyCode: string, decimals: number) => {
	const safeDecimals = Math.min(maxDecimals, Math.max(0, Math.round(decimals)));
	const formatKey = `${currencyCode}:${safeDecimals}`;
	const keptNumberFormat = numberFormatsByKey.get(formatKey);
	if (keptNumberFormat) {
		return keptNumberFormat;
	}

	const getNewNumberFormat = () => {
		try {
			return createNumberFormat(currencyCode, safeDecimals);
		} catch {
			return createNumberFormat(baseCurrencyCode, safeDecimals);
		}
	};
	const numberFormat = getNewNumberFormat();
	numberFormatsByKey.set(formatKey, numberFormat);
	return numberFormat;
};

/** Decimals of an amount that selects them from its size (see `CurrencyFormatter.formatAuto`). */
const getAutomaticDecimals = (amount: number) => {
	const absoluteAmount = Math.abs(amount);
	if (!Number.isFinite(absoluteAmount) || absoluteAmount === 0 || absoluteAmount >= 1) {
		return defaultDecimals;
	}
	const leadingZeroDecimals = Math.ceil(-Math.log10(absoluteAmount)) - 1;
	return Math.min(maxDecimals, Math.max(defaultDecimals, leadingZeroDecimals + smallAmountSignificantDigits));
};

const createCurrencyFormatter = ({ currency, priceMultiplier }: CurrencySettings): CurrencyFormatter => {
	// The rate comes from `localStorage`. A value that is not a number must not change all amounts to "NaN".
	const exchangeRate = Number.isFinite(priceMultiplier) ? priceMultiplier : baseExchangeRate;

	const convert = (usdAmount: number) => usdAmount * exchangeRate;

	/** Formats an amount that is already in the currency of the formatter. */
	const formatConverted = (amount: number, decimals: number) => {
		if (!Number.isFinite(amount)) {
			return notLoadedText;
		}
		return getNumberFormat(currency, decimals).format(amount);
	};

	return {
		currencyCode: currency,
		convert,
		format: (usdAmount, decimals = defaultDecimals) => formatConverted(convert(usdAmount), decimals),
		formatAuto: (usdAmount) => {
			const amount = convert(usdAmount);
			return formatConverted(amount, getAutomaticDecimals(amount));
		},
		formatWhole: (usdAmount) => formatConverted(Math.trunc(convert(usdAmount)), 0),
	};
};

/**
 * The formatter of all prices and money amounts of the dashboard: USD, with no conversion.
 * Use it for each money amount on screen that is not the unminted balance.
 */
export const usdFormatter: CurrencyFormatter = createCurrencyFormatter({
	currency: baseCurrencyCode,
	priceMultiplier: baseExchangeRate,
});

/** The last settings formatter. The settings change rarely, so one kept formatter is sufficient. */
let keptFormatter: { currency: string; priceMultiplier: number; formatter: CurrencyFormatter } | null = null;

/**
 * Gets the formatter for the currency settings of the Settings dialog. Use it only for the
 * unminted balance: all other amounts show in USD (`usdFormatter`).
 * The same settings give the same object, so it is safe as a dependency of a React hook.
 * In a React component, use `useSettingsCurrencyFormatter`.
 */
export const getSettingsCurrencyFormatter = ({ currency, priceMultiplier }: CurrencySettings): CurrencyFormatter => {
	if (
		keptFormatter &&
		keptFormatter.currency === currency &&
		Object.is(keptFormatter.priceMultiplier, priceMultiplier)
	) {
		return keptFormatter.formatter;
	}
	const formatter = createCurrencyFormatter({ currency, priceMultiplier });
	keptFormatter = { currency, priceMultiplier, formatter };
	return formatter;
};
