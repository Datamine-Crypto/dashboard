import React from 'react';
import { getSpriteRuns } from '@/react/liveDashboard/helpers/pixelSprite';
import { PixelSprite, SpritePalette } from '@/react/liveDashboard/liveDashboard.types';

/** Height of one row of pixels, in pixels of the pixel art. */
const PIXEL_ROW_HEIGHT = 1;

interface PixelArtSpriteProps {
	/** Pass a stable object so memoization works. */
	sprite: PixelSprite;
	palette: SpritePalette;
}

/**
 * Draws one sprite of pixel art as SVG rectangles. Use it inside an `<svg>` element that has a
 * view box in pixels of the pixel art and `shapeRendering="crispEdges"`.
 */
const PixelArtSprite: React.FC<PixelArtSpriteProps> = React.memo(function PixelArtSprite({ sprite, palette }) {
	const spriteRuns = React.useMemo(() => getSpriteRuns(sprite), [sprite]);
	return (
		<>
			{spriteRuns.map((spriteRun) => (
				<rect
					key={`${spriteRun.x}:${spriteRun.y}`}
					x={spriteRun.x}
					y={spriteRun.y}
					width={spriteRun.width}
					height={PIXEL_ROW_HEIGHT}
					fill={palette[spriteRun.paletteKey]}
				/>
			))}
		</>
	);
});

export default PixelArtSprite;
