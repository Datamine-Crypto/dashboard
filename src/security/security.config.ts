/**
 * Security settings of the built page.
 *
 * GitHub Pages cannot send HTTP security headers. The build writes these settings into
 * `index.html` as `<meta>` elements (see `contentSecurityPolicyPlugin.ts`).
 *
 * The dashboard asks users to sign transactions. Each directive below limits what injected or
 * compromised code can do on the page.
 */

/** Source keywords of the Content Security Policy standard. */
const SELF_SOURCE = "'self'";
const NONE_SOURCE = "'none'";
const UNSAFE_INLINE_SOURCE = "'unsafe-inline'";
const DATA_SCHEME_SOURCE = 'data:';

export const securityConfig = {
	contentSecurityPolicy: {
		/** Hash algorithm for inline scripts, as the Web Crypto API names it. */
		inlineScriptHashAlgorithm: 'SHA-256',
		/** Name of the same algorithm inside a Content Security Policy source. */
		inlineScriptHashSourcePrefix: 'sha256',
		/** The directive that receives the hashes of the inline scripts of `index.html`. */
		inlineScriptDirective: 'script-src',

		/**
		 * One entry for each directive. An empty list is a directive without a value.
		 * A `<meta>` policy cannot contain `frame-ancestors`, `report-uri` or `sandbox`:
		 * `frameGuard.ts` does the work of `frame-ancestors`.
		 */
		directives: {
			/** Fallback for each resource type that has no directive of its own. */
			'default-src': [SELF_SOURCE],
			/** Scripts: only files of this site, plus the hashed inline scripts of `index.html`. No `eval`. */
			'script-src': [SELF_SOURCE],
			/** Emotion (MUI, tss-react) adds `<style>` elements at run time, so inline styles are necessary. */
			'style-src': [SELF_SOURCE, UNSAFE_INLINE_SOURCE],
			/** The build puts small SVG logos into the scripts as `data:` URLs. An image cannot run a script. */
			'img-src': [SELF_SOURCE, DATA_SCHEME_SOURCE],
			'font-src': [SELF_SOURCE],
			/**
			 * The page reads the blockchain through the wallet provider, not through `fetch`. The only
			 * network requests are the help articles of this site. This stops `fetch`, XHR, WebSocket and
			 * beacon requests to other hosts. It does not stop a navigation of the page to another site.
			 */
			'connect-src': [SELF_SOURCE],
			'manifest-src': [SELF_SOURCE],
			'media-src': [NONE_SOURCE],
			'worker-src': [NONE_SOURCE],
			/** The page does not contain other pages. */
			'frame-src': [NONE_SOURCE],
			'object-src': [NONE_SOURCE],
			/** A `<base>` element could send relative script URLs to another host. */
			'base-uri': [NONE_SOURCE],
			/** No form of the dashboard sends data to a server. Each form is handled by a script. */
			'form-action': [NONE_SOURCE],
			'upgrade-insecure-requests': [],
		} as Record<string, string[]>,
	},

	/** Outside sites do not get the address of the page that a link came from. */
	referrerPolicy: 'no-referrer',

	/** Comment in `index.html` that the build replaces with the security `<meta>` elements. */
	metaPlaceholder: '<!-- security-meta -->',
};
