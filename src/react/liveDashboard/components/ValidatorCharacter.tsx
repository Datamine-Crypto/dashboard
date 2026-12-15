import { Box } from '@mui/material';
import React from 'react';
import PixelArtSprite from '@/react/liveDashboard/components/PixelArtSprite';
import {
	AURA_CENTER_X,
	AURA_CENTER_Y,
	AURA_RADIUS,
	bodySprite,
	capeSprite,
	getPickaxePalette,
	HAND_CENTER_X,
	HAND_CENTER_Y,
	headgearSprites,
	hitSparksSprite,
	pickaxeArmSprite,
	pickaxeSparkleSprites,
	pickaxeSprites,
	rockSprite,
	SCENE_HEIGHT,
	SCENE_WIDTH,
	scenePalette,
	SHADOW,
} from '@/react/liveDashboard/helpers/characterSprites';
import {
	liveAnimations,
	REDUCED_MOTION_QUERY,
	secondSparkleDelay,
} from '@/react/liveDashboard/liveDashboard.animations';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { CharacterAura, CharacterTier, PickaxeTier } from '@/react/liveDashboard/liveDashboard.types';
import { validatorCharacterColors as characterColors } from '@/theme/appTheme';

const { character: characterConfig } = liveDashboardConfig;

const SHADOW_OPACITY = 0.3;
/** Opacity of the glow when the animation is off (reduced motion). */
const AURA_STATIC_OPACITY = 0.2;

interface ValidatorCharacterProps {
	/** The outfit of the character, from the validator age. Pass a stable object so memoization works. */
	characterTier: CharacterTier;
	/** The pickaxe of the character, from the burn multiplier. Pass a stable object. */
	pickaxeTier: PickaxeTier;
}

/**
 * The validator character: a pixel art miner that hits a rock with a pickaxe.
 *
 * The validator age gives the outfit: a cap, a helmet, a lamp, a cape, a crown and a glow.
 * The burn multiplier gives the pickaxe, from wood to the legendary pickaxe at the maximum.
 * The animation has two frames, as pixel art does: the pickaxe is up, then it hits the rock.
 */
const ValidatorCharacter: React.FC<ValidatorCharacterProps> = React.memo(function ValidatorCharacter({
	characterTier,
	pickaxeTier,
}) {
	const { headgear, hasCape, aura } = characterTier;
	const pickaxePalette = React.useMemo(
		() => getPickaxePalette({ material: pickaxeTier.material, hasShine: pickaxeTier.hasShine }),
		[pickaxeTier]
	);

	const getAura = () => {
		if (aura === CharacterAura.None) {
			return null;
		}
		return (
			<Box
				component="circle"
				cx={AURA_CENTER_X}
				cy={AURA_CENTER_Y}
				r={AURA_RADIUS}
				opacity={AURA_STATIC_OPACITY}
				shapeRendering="auto"
				fill={aura === CharacterAura.Strong ? characterColors.auraStrong : characterColors.aura}
				sx={{ animation: liveAnimations.auraPulse, [REDUCED_MOTION_QUERY]: { animation: 'none' } }}
			/>
		);
	};
	const getPickaxeSparkles = () => {
		return pickaxeSparkleSprites.slice(0, pickaxeTier.sparkleCount).map((sparkleSprite, sparkleIndex) => (
			<Box
				component="g"
				key={`${sparkleSprite.x}:${sparkleSprite.y}`}
				sx={{
					animation: liveAnimations.sparkle,
					// The sparkles go on in turn
					animationDelay: sparkleIndex % 2 === 1 ? secondSparkleDelay : '0ms',
					[REDUCED_MOTION_QUERY]: { animation: 'none' },
				}}
			>
				<PixelArtSprite sprite={sparkleSprite} palette={scenePalette} />
			</Box>
		));
	};

	return (
		<Box
			component="svg"
			role="img"
			aria-label={`${characterTier.name} with a ${pickaxeTier.name}`}
			viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
			shapeRendering="crispEdges"
			sx={{
				display: 'block',
				flexShrink: 0,
				overflow: 'visible',
				width: { xs: SCENE_WIDTH * characterConfig.pixelSizeXsPx, sm: SCENE_WIDTH * characterConfig.pixelSizeSmPx },
				height: { xs: SCENE_HEIGHT * characterConfig.pixelSizeXsPx, sm: SCENE_HEIGHT * characterConfig.pixelSizeSmPx },
			}}
		>
			{getAura()}
			<rect {...SHADOW} fill={characterColors.shadow} opacity={SHADOW_OPACITY} />
			<PixelArtSprite sprite={rockSprite} palette={scenePalette} />
			{/* The miner moves down one pixel when the pickaxe hits */}
			<Box component="g" sx={{ animation: liveAnimations.minerHit, [REDUCED_MOTION_QUERY]: { animation: 'none' } }}>
				{hasCape ? <PixelArtSprite sprite={capeSprite} palette={scenePalette} /> : null}
				<PixelArtSprite sprite={bodySprite} palette={scenePalette} />
				{headgearSprites[headgear].map((headgearSprite) => (
					<PixelArtSprite
						key={`${headgearSprite.x}:${headgearSprite.y}`}
						sprite={headgearSprite}
						palette={scenePalette}
					/>
				))}
				{/* The pickaxe turns a quarter around the hand: up, then down on the rock */}
				<Box
					component="g"
					sx={{
						transformOrigin: `${HAND_CENTER_X}px ${HAND_CENTER_Y}px`,
						animation: liveAnimations.pickaxeSwing,
						[REDUCED_MOTION_QUERY]: { animation: 'none' },
					}}
				>
					<PixelArtSprite sprite={pickaxeSprites[pickaxeTier.shape]} palette={pickaxePalette} />
					{getPickaxeSparkles()}
				</Box>
				<PixelArtSprite sprite={pickaxeArmSprite} palette={scenePalette} />
			</Box>
			{/* Sparks show for a moment at each hit. They do not show when the animation is off. */}
			<Box
				component="g"
				opacity={0}
				sx={{ animation: liveAnimations.hitSparks, [REDUCED_MOTION_QUERY]: { animation: 'none' } }}
			>
				<PixelArtSprite sprite={hitSparksSprite} palette={scenePalette} />
			</Box>
		</Box>
	);
});

export default ValidatorCharacter;
