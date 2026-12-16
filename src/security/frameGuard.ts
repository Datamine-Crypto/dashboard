/**
 * Clickjacking protection.
 *
 * An attacker page can show the dashboard in an invisible frame and make the user click a
 * button in it (for example a transaction button). The usual protection is the
 * `frame-ancestors` directive, but GitHub Pages cannot send it and a `<meta>` policy cannot
 * contain it. Thus the dashboard does not show its interface when it is inside a frame.
 */

/**
 * @returns `true` when another page shows this page in a frame.
 */
export const isPageFramed = (): boolean => {
	try {
		return window.self !== window.top;
	} catch {
		// The browser blocks access to `window.top` from some frames. Only a framed page gets this error.
		return true;
	}
};
