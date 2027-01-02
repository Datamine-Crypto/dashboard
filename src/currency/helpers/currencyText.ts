import { CurrencyFormatter } from '@/currency/helpers/currencyFormat';

/**
 * Placeholders for money amounts in a text that is saved (for example the activity feed in
 * `localStorage`).
 *
 * A saved text must not contain a formatted amount: a later change of the money format does not
 * change a text that is already saved. The text keeps the USD amount in a placeholder, and
 * `formatUsdAmountPlaceholders` formats it when the text is shown.
 */

const PLACEHOLDER_START = '{{usd:';
const PLACEHOLDER_END = '}}';
const PLACEHOLDER_SEPARATOR = ':';
/** `{{usd:<amount>}}` or `{{usd:<amount>:<decimals>}}`. The amount can be in exponent notation. */
const PLACEHOLDER_PATTERN = /\{\{usd:([^:}]+)(?::(\d+))?\}\}/g;

/**
 * Makes the placeholder of a USD amount.
 * @param usdAmount The amount in USD.
 * @param decimals Fixed decimals. Without it, the decimals come from the size of the amount.
 */
export const getUsdAmountPlaceholder = (usdAmount: number, decimals?: number) => {
	const decimalsText = decimals === undefined ? '' : `${PLACEHOLDER_SEPARATOR}${decimals}`;
	return `${PLACEHOLDER_START}${usdAmount}${decimalsText}${PLACEHOLDER_END}`;
};

/** Replaces each placeholder in a text with the formatted amount, in the currency of the formatter. */
export const formatUsdAmountPlaceholders = (text: string, currencyFormatter: CurrencyFormatter) =>
	text.replace(PLACEHOLDER_PATTERN, (_placeholder, usdAmountText: string, decimalsText: string | undefined) => {
		const usdAmount = Number(usdAmountText);
		return decimalsText === undefined
			? currencyFormatter.formatAuto(usdAmount)
			: currencyFormatter.format(usdAmount, Number(decimalsText));
	});
