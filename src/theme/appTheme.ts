import { createTheme } from '@mui/material/styles';

/**
 * ============================================================================
 * appTheme.ts — THE SINGLE SOURCE OF TRUTH FOR ALL COLORS AND THEME STYLES
 * ============================================================================
 *
 * Per Rule 9 of our code standards (see AGENTS.md):
 *
 *   - Zero color hexes or style literals are permitted inside components.
 *   - Chart code imports its hexes from this file rather than defining its own.
 *   - This file itself uses NAMED COLOR CONSTANTS composed into a semantic
 *     palette, so a color is defined exactly once and described by what it IS
 *     before it is assigned to what it DOES.
 *
 * The two-layer structure matters:
 *
 *   Layer 1 — `colors`:      raw values, named by appearance (CYAN, GRAY_400).
 *   Layer 2 — `appPalette`:  semantic roles, named by purpose (textMuted).
 *
 * Components should import from Layer 2 wherever a semantic role exists, and
 * only reach for Layer 1 for genuinely decorative values (e.g. medal tiers,
 * chart series). Changing the brand color should mean editing ONE constant.
 */

// ============================================================================
// LAYER 1 — Named color constants (raw values, named by appearance)
// ============================================================================

/**
 * Every raw color value used anywhere in the application.
 *
 * Naming follows a lightness scale where a family has multiple shades: a higher
 * number is darker for neutrals (GRAY_700 is darker than GRAY_200), matching the
 * convention most of this palette was originally drawn from.
 *
 * NOTE: `#0FF` and `#00FFFF` are the same color. They were previously used
 * interchangeably across the codebase; both now resolve to `CYAN`.
 */
export const colors = {
	// --- Brand -------------------------------------------------------------
	/** Primary brand accent. The Datamine cyan used for highlights and CTAs. */
	CYAN: '#00FFFF',
	/** Darker cyan, used for hover states on cyan-filled surfaces. */
	CYAN_DARK: '#00CCCC',

	// --- Core neutrals -----------------------------------------------------
	WHITE: '#FFFFFF',
	BLACK: '#000000',

	// --- Gray scale (light to dark) ---------------------------------------
	GRAY_100: '#F3F4F6',
	GRAY_200: '#E5E7EB',
	GRAY_300: '#D1D5DB',
	/** Neutral used for disabled and de-emphasised chrome. */
	GRAY_350: '#BFBFC3',
	GRAY_400: '#9CA3AF',
	GRAY_500: '#6B7280',
	GRAY_600: '#4B5563',
	GRAY_700: '#374151',
	GRAY_900: '#111827',

	// --- Application surfaces (the dark navy family) ----------------------
	/** Default page/card surface. */
	NAVY_800: '#272936',
	/** Recessed surface, used behind the default surface for contrast. */
	NAVY_900: '#202336',
	/** Slightly lifted surface used by some dialogs and inner panels. */
	NAVY_850: '#22242E',
	/** Muted border/divider tone that reads against the navy surfaces. */
	NAVY_600: '#40486C',

	/** Muted teal used for outlined call-to-action borders. */
	TEAL_DARK: '#187A82',
	/** MUI teal, used for the active-gems icon state. */
	TEAL: '#009688',
	/** Neutral dark surface used by call-to-action cards. */
	NEUTRAL_800: '#303030',
	/** Border tone sitting just above the navy surfaces. */
	NAVY_750: '#32333D',
	/** Raised navy used by the drawer background. */
	NAVY_700: '#333851',
	/** Near-black gradient stops used by the stats panel. */
	BLACK_900: '#1A1A1A',
	BLACK_950: '#0D0D0D',

	// --- Accents -----------------------------------------------------------
	GOLD: '#FFD700',
	SILVER: '#C0C0C0',
	BRONZE: '#CD7F32',
	ORANGE: '#FF9B00',
	ORANGE_DARK: '#FF8C00',
	/** Deeper orange for chart marks. The UI oranges are too light for filled marks on the navy surface. */
	ORANGE_600: '#D97706',
	/** Error / destructive state. */
	RED: '#F87171',
	/** Deep red used as the dark end of error-themed surfaces. */
	RED_900: '#7F1D1D',
	GREEN: '#4ADE80',
	/** Desaturated green used for inline lock/secure icons. */
	GREEN_MUTED: '#3FB57F',
	/** Deep green used as the dark end of success-themed surfaces. */
	GREEN_900: '#064E3B',
	EMERALD: '#10B981',
	BLUE: '#60A5FA',
	BLUE_600: '#3B82F6',
	/** Deep blue used as the dark end of info-themed surfaces. */
	BLUE_900: '#1E3A8A',
	PURPLE: '#A855F7',
	PURPLE_DARK: '#581C87',
	PURPLE_DEEP: '#4C1D95',
	MAGENTA: '#E040FB',
	PINK: '#F472B6',
	PINK_DARK: '#831843',

	// --- Validator character (the miner of the live dashboard) -------------
	/** Skin tone of the character. */
	PEACH: '#F2C6A0',
	/** Shaded skin. */
	PEACH_DARK: '#D9A47C',
	/** Light wood: the first pickaxe, tool handles and boots. */
	BROWN: '#A9713C',
	/** Dark wood, hair and belt. */
	BROWN_DARK: '#5C3A1E',
	/** Shaded shirt of the character. */
	BLUE_800: '#1E40AF',
	/** Shaded red, the brim of the cap. */
	RED_600: '#DC2626',
	/** Highlight on the orange helmet. */
	ORANGE_LIGHT: '#FFC766',
	/** Shaded gold. */
	GOLD_DARK: '#C99A00',
	COPPER: '#D9824B',
	COPPER_DARK: '#9C5527',
	/** Highlight of the diamond pickaxe. */
	CYAN_LIGHT: '#B5FAFA',
} as const;

/** Semi-transparent values that cannot be expressed as a plain hex constant. */
export const overlays = {
	/** Backdrop scrim behind modals and dialogs. */
	MODAL_SCRIM: 'rgba(0, 0, 0, 0.50)',
} as const;

// ============================================================================
// LAYER 2 — Semantic palette (roles, named by purpose)
// ============================================================================

/**
 * Semantic color roles. Components should prefer these over raw `colors`,
 * because a role can be re-pointed at a different constant without touching
 * a single component.
 */
export const appPalette = {
	/** Primary brand accent used for highlights, icons and emphasis. */
	highlight: colors.CYAN,
	/** Hover state for surfaces filled with `highlight`. */
	highlightHover: colors.CYAN_DARK,

	/** Default surface color for cards, papers and page background. */
	background: colors.NAVY_800,
	/** Recessed surface, sits behind `background` for layered contrast. */
	secondaryBackground: colors.NAVY_900,
	/** Lifted surface for inner panels and some dialogs. */
	elevatedBackground: colors.NAVY_850,

	/** Highest-contrast body text. */
	textPrimary: colors.WHITE,
	/** Standard body copy on dark surfaces. */
	textSecondary: colors.GRAY_200,
	/** Supporting copy, captions and secondary detail. */
	textMuted: colors.GRAY_400,
	/** De-emphasised or disabled text. */
	textDisabled: colors.GRAY_500,

	/** Standard divider and outline color. */
	border: colors.GRAY_700,
	/** Divider tone tuned for the navy surfaces. */
	borderSubtle: colors.NAVY_600,

	/** Positive/success state. */
	success: colors.GREEN,
	/** Informational state. */
	info: colors.BLUE,
	/** Warning/attention state. */
	warning: colors.ORANGE,
	/** Error / failure state. */
	error: colors.RED,

	/** Surface tint behind an informational callout. */
	infoSurface: colors.BLUE_900,
	/** Surface tint behind a warning callout. */
	warningSurface: colors.NEUTRAL_800,
	/** Surface tint behind an error callout. */
	errorSurface: colors.RED_900,
} as const;

/**
 * Ranking tiers used by leaderboards and any other placement display.
 * Kept separate from `appPalette` because these are decorative rather than
 * semantic UI roles.
 */
export const rankTierColors = {
	first: colors.GOLD,
	second: colors.SILVER,
	third: colors.BRONZE,
} as const;

/**
 * Chart colors, in fixed order. `primary` is the brand highlight by choice: it is lighter than the
 * dataviz lightness band but passes CVD separation and 3:1 contrast. `secondary` and `burned` pass
 * every dataviz palette check against `appPalette.background`.
 * `rest` is the neutral "everything else" slice. It is just under 3:1, so charts always show
 * a legend with values next to it.
 */
export const chartColors = {
	primary: appPalette.highlight,
	secondary: colors.PURPLE,
	/** Anything burned (FLUX burned, burn ratio). */
	burned: colors.ORANGE_600,
	rest: colors.GRAY_500,
	/** A reference point on a chart, for example the current value next to a simulated value. */
	reference: appPalette.textSecondary,
	/** A value that the user does not have now but can get, next to `primary` for the value they have. */
	potential: appPalette.success,
	/** Gridlines and the baseline of a chart. */
	grid: appPalette.borderSubtle,
	/** The lines from a selected point to the axes of a chart. */
	crosshair: appPalette.textMuted,
} as const;

/**
 * Colors of the validator character (the pixel art miner next to the validator level).
 * The pickaxe keys match `PickaxeMaterial` of the live dashboard.
 */
export const validatorCharacterColors = {
	outline: colors.GRAY_900,
	skin: colors.PEACH,
	skinShadow: colors.PEACH_DARK,
	hair: colors.BROWN_DARK,
	eyes: colors.GRAY_900,
	mouth: colors.RED_900,
	shirt: colors.BLUE_600,
	shirtShadow: colors.BLUE_800,
	trousers: colors.GRAY_500,
	trousersShadow: colors.GRAY_600,
	belt: colors.BROWN_DARK,
	buckle: colors.GOLD,
	boots: colors.BROWN,
	bootsShadow: colors.BROWN_DARK,
	cap: colors.RED,
	capShadow: colors.RED_600,
	helmet: colors.ORANGE,
	helmetHighlight: colors.ORANGE_LIGHT,
	helmetShadow: colors.ORANGE_600,
	lamp: colors.WHITE,
	lampGlow: colors.GOLD,
	crown: colors.GOLD,
	crownShadow: colors.GOLD_DARK,
	crownGem: colors.MAGENTA,
	cape: colors.PURPLE,
	capeShadow: colors.PURPLE_DARK,
	/** The rock that the miner hits, and the ore in it. */
	rock: colors.GRAY_400,
	rockShadow: colors.GRAY_600,
	ore: colors.CYAN,
	/** The sparks of a pickaxe hit. */
	spark: colors.GOLD,
	/** The shine and the sparkles of the best pickaxes. */
	shine: colors.WHITE,
	shadow: colors.BLACK,
	handle: colors.BROWN,
	handleShadow: colors.BROWN_DARK,
	/** Head of the pickaxe, by material: lit side, shaded side and the gem of the best pickaxe. */
	pickaxe: {
		wood: { light: colors.BROWN, dark: colors.BROWN_DARK, gem: colors.BROWN_DARK },
		stone: { light: colors.GRAY_400, dark: colors.GRAY_600, gem: colors.GRAY_600 },
		copper: { light: colors.COPPER, dark: colors.COPPER_DARK, gem: colors.COPPER_DARK },
		iron: { light: colors.GRAY_100, dark: colors.GRAY_400, gem: colors.GRAY_400 },
		gold: { light: colors.GOLD, dark: colors.GOLD_DARK, gem: colors.GOLD_DARK },
		diamond: { light: colors.CYAN_LIGHT, dark: colors.CYAN_DARK, gem: colors.CYAN },
		legendary: { light: colors.MAGENTA, dark: colors.PURPLE, gem: colors.CYAN },
	},
	aura: colors.CYAN,
	auraStrong: colors.GOLD,
} as const;

/**
 * Styles of the notice that replaces the dashboard inside a frame of another page
 * (`src/security/FramedPageNotice.tsx`). The notice has no theme provider, so it uses plain
 * style objects.
 */
export const framedPageNoticeStyles = {
	notice: {
		color: appPalette.textPrimary,
		textAlign: 'center',
		padding: '32px',
	},
	link: {
		color: appPalette.highlight,
	},
} as const;

/**
 * Colors of the live (real time) layer of the Liquidity Dashboard: block progress, growing
 * balances, validator journey and the activity feed.
 */
export const liveDashboardColors = {
	/** The "live" status dot and anything that confirms the dashboard is running in real time. */
	live: appPalette.success,
	/** A value went up (balance gain, price up, liquidity added). */
	gain: appPalette.success,
	/** A value went down (price down, liquidity removed). */
	loss: appPalette.error,
	/** A change that is neither good nor bad. */
	neutral: appPalette.info,
	/** Reached milestones and level ups. */
	milestone: colors.GOLD,
	/** Filled part of progress bars. */
	progress: appPalette.highlight,
	/** Empty part of progress bars. */
	track: appPalette.borderSubtle,
	/** Inner panels of the live card. */
	panel: appPalette.elevatedBackground,
} as const;

// ============================================================================
// Backwards-compatible palette shape
// ============================================================================

/**
 * The original three-key palette that existing components consume via
 * `theme.classes.palette`. Preserved verbatim so no consumer breaks, but now
 * sourced from the semantic palette above rather than defining its own hexes.
 */
const legacyPalette = {
	highlight: appPalette.highlight,
	background: appPalette.background,
	secondaryBackground: appPalette.secondaryBackground,
};

const classes = {
	palette: legacyPalette,
};

// ============================================================================
// Material-UI theme
// ============================================================================

/**
 * The Material-UI theme instance. Configured with a dark palette and component
 * overrides that match our design system. Every color below is drawn from the
 * constants above — no literals.
 */
const muiTheme = createTheme({
	palette: {
		mode: 'dark',
		primary: {
			main: colors.WHITE,
			contrastText: colors.CYAN,
		},
		secondary: {
			main: colors.CYAN,
			contrastText: colors.WHITE,
		},
		text: {},
		// Used by `getContrastText()` to maximize contrast between background and text.
		contrastThreshold: 3,
		// Shifts a color's luminance by roughly two indexes within its tonal palette.
		tonalOffset: 0.2,
	},
	components: {
		MuiButton: {
			styleOverrides: {
				root: {
					fontWeight: 400,
				},
			},
		},
		MuiBackdrop: {
			styleOverrides: {
				root: {
					backgroundColor: overlays.MODAL_SCRIM,
				},
			},
		},
		MuiPaper: {
			styleOverrides: {
				root: {
					backgroundColor: appPalette.background,
					// Removes MUI's extra elevation overlay, which otherwise brightens our surfaces.
					'--Paper-overlay': 'none !important',
				},
			},
		},
		MuiFormLabel: {
			styleOverrides: {
				root: {
					'&.Mui-focused': {
						color: appPalette.highlight,
					},
				},
			},
		},
		MuiOutlinedInput: {
			styleOverrides: {
				root: {
					'&$focused $notchedOutline': {
						borderColor: appPalette.highlight,
						borderWidth: 1,
					},
				},
			},
		},
		MuiChip: {
			styleOverrides: {
				// Selected help-article category chips.
				colorPrimary: {
					backgroundColor: appPalette.textPrimary,
					color: colors.BLACK,
				},
				// Unselected help-article category chips.
				colorDefault: {
					backgroundColor: appPalette.background,
					color: appPalette.textPrimary,
				},
			},
		},
	},
});

export type DatamineTheme = typeof muiTheme;

/**
 * Bundled theme object consumed by `ThemeProvider` and by components that need
 * direct palette access.
 */
const theme = {
	muiTheme,
	classes,
};

export { theme, muiTheme, classes };
