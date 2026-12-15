import { PixelSprite, SpriteRun } from '@/react/liveDashboard/liveDashboard.types';

/** The character of an empty pixel in a sprite row. */
export const EMPTY_PIXEL = '.';

/**
 * Converts a sprite to horizontal runs of pixels of one color.
 * A run is drawn as one rectangle, so a sprite needs fewer elements than one for each pixel.
 */
export const getSpriteRuns = (sprite: PixelSprite): SpriteRun[] => {
	const spriteRuns: SpriteRun[] = [];
	sprite.rows.forEach((row, rowIndex) => {
		let runStart = 0;
		while (runStart < row.length) {
			const paletteKey = row[runStart];
			let runEnd = runStart + 1;
			while (runEnd < row.length && row[runEnd] === paletteKey) {
				runEnd++;
			}
			if (paletteKey !== EMPTY_PIXEL) {
				spriteRuns.push({
					x: sprite.x + runStart,
					y: sprite.y + rowIndex,
					width: runEnd - runStart,
					paletteKey,
				});
			}
			runStart = runEnd;
		}
	});
	return spriteRuns;
};
