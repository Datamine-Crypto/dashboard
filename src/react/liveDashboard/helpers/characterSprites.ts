import {
	CharacterHeadgear,
	PickaxeMaterial,
	PickaxeShape,
	PixelSprite,
	SpritePalette,
} from '@/react/liveDashboard/liveDashboard.types';
import { validatorCharacterColors as characterColors } from '@/theme/appTheme';

/**
 * The pixel art of the validator character.
 *
 * The scene is a grid of pixels. The miner stands on the left and looks to the right. It holds a
 * pickaxe in front of it and hits a rock on the right. All positions are in pixels of the grid.
 * Each sprite is a list of rows, and each character of a row is one pixel (see `PixelSprite`).
 */

/** Size of the scene. */
export const SCENE_WIDTH = 46;
export const SCENE_HEIGHT = 32;

/** Left edge of the miner sprites. The body, the cape and the headgear all have this left edge. */
const MINER_X = 8;
/** Width of the miner sprites. */
const MINER_WIDTH = 16;
const BODY_Y = 4;

/**
 * The hand that holds the pickaxe. The pickaxe turns around the center of the hand.
 * The center is on a corner between four pixels, so a quarter turn keeps the pixels on the grid.
 */
export const HAND_CENTER_X = MINER_X + 20;
export const HAND_CENTER_Y = 17;

/** Center and radius of the glow behind a high level miner. */
export const AURA_CENTER_X = MINER_X + MINER_WIDTH / 2;
export const AURA_CENTER_Y = 17;
export const AURA_RADIUS = 15;

/** The shadow below the miner: one row of pixels on the ground. */
export const SHADOW = { x: MINER_X + 1, y: SCENE_HEIGHT - 1, width: MINER_WIDTH - 2, height: 1 };

/**
 * Colors of all sprites but the pickaxe.
 * o outline, s skin, S skin shadow, h hair, e eyes, u mouth, b shirt, B shirt shadow,
 * t trousers, T trousers shadow, l belt, y buckle, k boots, K boots shadow,
 * c cap, C cap shadow, n helmet, N helmet highlight, x helmet shadow, q lamp,
 * g crown, G crown shadow, j crown gem, p cape, P cape shadow,
 * R rock, D rock shadow, a ore, f spark, W sparkle.
 */
export const scenePalette: SpritePalette = {
	o: characterColors.outline,
	s: characterColors.skin,
	S: characterColors.skinShadow,
	h: characterColors.hair,
	e: characterColors.eyes,
	u: characterColors.mouth,
	b: characterColors.shirt,
	B: characterColors.shirtShadow,
	t: characterColors.trousers,
	T: characterColors.trousersShadow,
	l: characterColors.belt,
	y: characterColors.buckle,
	k: characterColors.boots,
	K: characterColors.bootsShadow,
	c: characterColors.cap,
	C: characterColors.capShadow,
	n: characterColors.helmet,
	N: characterColors.helmetHighlight,
	x: characterColors.helmetShadow,
	q: characterColors.lamp,
	g: characterColors.crown,
	G: characterColors.crownShadow,
	j: characterColors.crownGem,
	p: characterColors.cape,
	P: characterColors.capeShadow,
	R: characterColors.rock,
	D: characterColors.rockShadow,
	a: characterColors.ore,
	f: characterColors.spark,
	W: characterColors.shine,
};

/** The miner without headgear: head with hair, body, the arm at its back, legs and boots. */
export const bodySprite: PixelSprite = {
	x: MINER_X,
	y: BODY_Y,
	rows: [
		'....oooooooo....',
		'...ohhhhhhhho...',
		'..ohhhhhhhhhho..',
		'..ohhsssssssso..',
		'..ohssssssssso..',
		'..ohsssessesso..',
		'..oSssssssssso..',
		'..oSsssssuusso..',
		'...oSSsssssso...',
		'...oooooooooo...',
		'..obbbbbbbbbbo..',
		'.obbbbbbbbbbbo..',
		'.obBbbbbbbbbbo..',
		'.obBbbbbbbbbbo..',
		'.obBbbbbbbbbbo..',
		'.osBbbbbbbbbbo..',
		'.oollllyyllllo..',
		'..otttttttttto..',
		'..otttttttttto..',
		'..ottttTTtttto..',
		'..ottttootttto..',
		'..ottttootttto..',
		'..ottttootttto..',
		'..okkkkookkkko..',
		'..okkkkkokkkkko.',
		'..oKKKKKoKKKKKo.',
		'..ooooooooooooo.',
	],
};

/** The arm that holds the pickaxe. It is drawn on top of the pickaxe handle. */
export const pickaxeArmSprite: PixelSprite = {
	x: MINER_X + 12,
	y: HAND_CENTER_Y - 2,
	rows: ['.oooooooo.', 'bbbbbbbsso', 'BBBBBBBsSo', '.oooooooo.'],
};

/** The cape hangs behind the body. Only the parts next to the body and the legs show. */
export const capeSprite: PixelSprite = {
	x: MINER_X,
	y: 14,
	rows: [
		'..oppppppppppo..',
		'.opppppppppppo..',
		'.oppppppppppppo.',
		'.oppppppppppppo.',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oppppppppppppppo',
		'oPPPPPPPPPPPPPPo',
		'.oooooooooooooo.',
	],
};

const capSprite: PixelSprite = {
	x: MINER_X,
	y: 3,
	rows: [
		'....oooooooo....',
		'...occcccccco...',
		'..occcccccccco..',
		'..occcccccccco..',
		'..oCCCCCCCCCCCCo',
		'.............ooo',
	],
};

const helmetSprite: PixelSprite = {
	x: MINER_X,
	y: 2,
	rows: [
		'.....oooooo.....',
		'...oonnnnnnoo...',
		'..onnNNnnnnnno..',
		'..onnNnnnnnnno..',
		'.onnnnnnnnnnnno.',
		'oxxxxxxxxxxxxxxo',
		'oo............oo',
	],
};

/** The lamp on the front of the helmet. */
const helmetLampSprite: PixelSprite = {
	x: MINER_X + 10,
	y: 3,
	rows: ['.oo.', 'oqqo', 'oqqo', '.oo.'],
};

const crownSprite: PixelSprite = {
	x: MINER_X,
	y: 0,
	rows: [
		'..oo...oo...oo..',
		'.oggo.oggo.oggo.',
		'.oggggggggggggo.',
		'.ogjgggjjgggjgo.',
		'.oGGGGGGGGGGGGo.',
		'..oooooooooooo..',
	],
};

/** The sprites of each headgear, in the order in which they are drawn on top of the head. */
export const headgearSprites: Record<CharacterHeadgear, PixelSprite[]> = {
	[CharacterHeadgear.None]: [],
	[CharacterHeadgear.Cap]: [capSprite],
	[CharacterHeadgear.Helmet]: [helmetSprite],
	[CharacterHeadgear.LampHelmet]: [helmetSprite, helmetLampSprite],
	[CharacterHeadgear.Crown]: [crownSprite],
};

/** The rock that the pickaxe hits, with ore in it. */
export const rockSprite: PixelSprite = {
	x: HAND_CENTER_X + 7,
	y: 23,
	rows: [
		'...oooo...',
		'..oRRRRo..',
		'.oRRDRRRo.',
		'oRRaRRDRRo',
		'oRDRRRaRRo',
		'oRRRaRRRDo',
		'oDRRRRRDDo',
		'oooooooooo',
	],
};

/** The sparks that fly off the rock at a hit. */
export const hitSparksSprite: PixelSprite = {
	x: HAND_CENTER_X + 4,
	y: 20,
	rows: ['.f...', '...f.', 'f....', '....f'],
};

const SPARKLE_ROWS = ['.W.', 'WWW', '.W.'];

/** The sparkles around the head of the best pickaxes. A pickaxe shows the first sparkles of this list. */
export const pickaxeSparkleSprites: PixelSprite[] = [
	{ x: HAND_CENTER_X + 6, y: 1, rows: SPARKLE_ROWS },
	{ x: HAND_CENTER_X + 4, y: 8, rows: SPARKLE_ROWS },
];

/** A pickaxe sprite has this height. The handle goes from the head down to below the hand. */
const PICKAXE_HEIGHT = 21;
const PICKAXE_HANDLE_ROW = '....ohHo....';
const PICKAXE_HANDLE_END_ROW = '....oooo....';
/** The handle is at this column of the pickaxe sprite. It is at the center of the hand. */
const PICKAXE_HANDLE_COLUMN = 6;

/**
 * Builds a full pickaxe from the rows of its head: the handle and its end are added below the head.
 * The pickaxe is drawn upright. The swing animation turns it.
 */
const buildPickaxeSprite = (headRows: string[]): PixelSprite => {
	const handleRowCount = PICKAXE_HEIGHT - headRows.length - 1;
	return {
		x: HAND_CENTER_X - PICKAXE_HANDLE_COLUMN,
		y: 0,
		rows: [...headRows, ...Array<string>(handleRowCount).fill(PICKAXE_HANDLE_ROW), PICKAXE_HANDLE_END_ROW],
	};
};

/**
 * The pickaxe of each shape. A pickaxe has its own palette (see `pickaxePalettes`):
 * o outline, h handle, H handle shadow, L head, d head shadow, i center piece, W shine.
 */
export const pickaxeSprites: Record<PickaxeShape, PixelSprite> = {
	[PickaxeShape.Crude]: buildPickaxeSprite([
		'............',
		'....ooooo...',
		'...oLWLLdo..',
		'....ohHodLo.',
		'....ohHoooo.',
	]),
	[PickaxeShape.Standard]: buildPickaxeSprite([
		'............',
		'....oooo....',
		'..ooLLLLoo..',
		'.oLWddddLLo.',
		'oLdoohHoodLo',
		'oLo.ohHo.oLo',
		'.o..ohHo..o.',
	]),
	[PickaxeShape.Grand]: buildPickaxeSprite([
		'...oooooo...',
		'.ooLWLLLLoo.',
		'oLWLddddLLLo',
		'oLddoiioddLo',
		'oLdoohHoodLo',
		'oLo.ohHo.oLo',
		'oLo.ohHo.oLo',
		'.o..ohHo..o.',
	]),
};

interface PickaxePaletteParams {
	material: PickaxeMaterial;
	hasShine: boolean;
}

/**
 * Builds the palette of a pickaxe from its material.
 * Without shine, the shine pixels have the color of the head.
 */
export const getPickaxePalette = ({ material, hasShine }: PickaxePaletteParams): SpritePalette => {
	const materialColors = characterColors.pickaxe[material];
	return {
		o: characterColors.outline,
		h: characterColors.handle,
		H: characterColors.handleShadow,
		L: materialColors.light,
		d: materialColors.dark,
		i: materialColors.gem,
		W: hasShine ? characterColors.shine : materialColors.light,
	};
};
