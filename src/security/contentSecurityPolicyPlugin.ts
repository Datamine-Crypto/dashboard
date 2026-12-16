import type { Plugin } from 'vite';
import { securityConfig } from './security.config';

/** Finds each `<script>` element that has no `src` attribute. Group 1 is the script text. */
const INLINE_SCRIPT_PATTERN = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi;

/** The browser changes each Windows line end to a line feed before it calculates a script hash. */
const WINDOWS_LINE_END_PATTERN = /\r\n?/g;

/**
 * Calculates the Content Security Policy hash source of one inline script.
 * Uses the Web Crypto API, which Node and the browser both supply.
 */
const getInlineScriptHashSource = async (scriptText: string): Promise<string> => {
	const { inlineScriptHashAlgorithm, inlineScriptHashSourcePrefix } = securityConfig.contentSecurityPolicy;

	const normalizedScriptText = scriptText.replace(WINDOWS_LINE_END_PATTERN, '\n');
	const digest = await crypto.subtle.digest(inlineScriptHashAlgorithm, new TextEncoder().encode(normalizedScriptText));
	const digestBase64 = btoa(String.fromCharCode(...new Uint8Array(digest)));

	return `'${inlineScriptHashSourcePrefix}-${digestBase64}'`;
};

const getInlineScriptHashSources = async (html: string): Promise<string[]> => {
	const inlineScriptTexts = [...html.matchAll(INLINE_SCRIPT_PATTERN)].map((match) => match[1]);
	return Promise.all(inlineScriptTexts.map(getInlineScriptHashSource));
};

/**
 * Builds the policy text. The hashes of the inline scripts go into the script directive, so an
 * inline script that is not in `index.html` at build time cannot run.
 */
export const getContentSecurityPolicy = (inlineScriptHashSources: string[]): string => {
	const { directives, inlineScriptDirective } = securityConfig.contentSecurityPolicy;

	return Object.entries(directives)
		.map(([directiveName, sources]) => {
			const allSources = directiveName === inlineScriptDirective ? [...sources, ...inlineScriptHashSources] : sources;
			return [directiveName, ...allSources].join(' ');
		})
		.join('; ');
};

const getSecurityMetaHtml = (contentSecurityPolicy: string): string =>
	[
		`<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}" />`,
		`<meta name="referrer" content="${securityConfig.referrerPolicy}" />`,
	].join('\n\t\t');

/**
 * Vite plugin: writes the Content Security Policy and the referrer policy into the built
 * `index.html`. It runs only for a build, because the Vite dev server needs inline scripts.
 * The build fails if `index.html` does not contain the placeholder, so a page without a policy
 * cannot be deployed by accident.
 */
export const contentSecurityPolicyPlugin = (): Plugin => ({
	name: 'datamine-content-security-policy',
	apply: 'build',
	transformIndexHtml: {
		order: 'post',
		handler: async (html) => {
			const { metaPlaceholder } = securityConfig;

			if (!html.includes(metaPlaceholder)) {
				throw new Error(`index.html must contain ${metaPlaceholder} for the security meta elements.`);
			}

			const inlineScriptHashSources = await getInlineScriptHashSources(html);
			const contentSecurityPolicy = getContentSecurityPolicy(inlineScriptHashSources);

			return html.replace(metaPlaceholder, getSecurityMetaHtml(contentSecurityPolicy));
		},
	},
});
