/**
 * Settings of the app error display.
 *
 * An exception during the render of a component must not remove the full page. Each important
 * part of the page is in an `ErrorBoundary` (`components/ErrorBoundary.tsx`). When a part throws,
 * only that part is hidden, and `AppErrorCard` shows the error in a red card at the top of the
 * page. The other parts of the page continue to work.
 */
export const appErrorsConfig = {
	/** The card keeps this many different errors. Older errors are removed. */
	maxStoredErrors: 5,

	card: {
		/** Distance from the top of the window in px. */
		topOffsetPx: 12,
		/** Most width of the card in px. On a small screen the card uses the window width. */
		maxWidthPx: 640,
		/** Free space on the two sides of the card on a small screen, in px. */
		sideSpacePx: 16,
		/** Most height of the technical details in px. Longer details scroll. */
		detailsMaxHeightPx: 220,
	},

	/**
	 * Names of the page parts that have an error boundary. The card shows the name, so the user
	 * knows which part is hidden.
	 */
	sectionNames: {
		page: 'Page',
		navigation: 'Navigation',
		pageContent: 'Page content',
		dialog: 'Dialog',
		priceBar: 'Price bar',
		smartAccountNotice: 'Smart account notice',
		liquidityDashboard: 'Liquidity Dashboard',
		realtimeLiquidity: 'Market cap',
		mintStats: 'Validator statistics',
		accountBalances: 'Account balances',
	},

	text: {
		cardTitle: 'Something went wrong',
		cardDescription: 'The part of the page with the error is hidden. The other parts continue to work.',
		/** Shown in place of the message of an error that has no message. */
		unknownErrorMessage: 'Unknown error',
		/** Shown after the message of an error that occurred more than one time, in front of the count. */
		occurrenceCountPrefix: 'x',
		showDetailsButton: 'Show details',
		hideDetailsButton: 'Hide details',
		retryButton: 'Try again',
		refreshButton: 'Refresh page',
		dismissLabel: 'Close',
		/** Shown in the page, in place of the part that has the error. */
		sectionPlaceholder: 'is not available because of an error.',
		/** Titles of the two parts of the technical details. */
		errorStackTitle: 'Error',
		componentStackTitle: 'Component stack',
	},
} as const;
