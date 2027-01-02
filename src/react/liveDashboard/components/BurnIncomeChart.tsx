import { Box, Slider, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { getEcosystemConfig } from '@/app/configs/config';
import { usdFormatter } from '@/currency/helpers/currencyFormat';
import { getBurnCost, getYearlyIncomeUsd } from '@/react/liveDashboard/helpers/burnIncome';
import { getAxisTicks } from '@/react/liveDashboard/helpers/chartAxis';
import { formatMultiplier } from '@/react/liveDashboard/helpers/formatting';
import { selectActiveSnapshot, useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { useAppStore } from '@/react/utils/appStore';
import { appPalette, chartColors } from '@/theme/appTheme';
import { BurnTargetStatus } from '@/utils/mathHelpers';

/** Height of the plot in px. */
const PLOT_HEIGHT_PX = 170;
/** The plot is drawn in a square of this size and stretched to the plot area. */
const VIEW_BOX_SIZE = 100;
/** Free space above the highest point of the line, in percent of the plot height. The "Now" label needs it. */
const PLOT_HEADROOM_PERCENT = 22;
const PERCENT = 100;
const LINE_WIDTH_PX = 2;
const HAIRLINE_WIDTH_PX = 1;
/** Width of the space left of the plot for the income labels of the y axis. */
const Y_AXIS_WIDTH_PX = 60;
/** Distance between a y axis label and the plot. */
const Y_AXIS_LABEL_GAP_PX = 8;
/** Approximate number of gridlines above the zero line. */
const Y_AXIS_TARGET_TICK_COUNT = 4;
/** Free space right of the plot, so the dots and the slider thumb stay inside the dialog. */
const PLOT_RIGHT_SPACE_PX = 12;
/** The lines from the selected point to the axes. */
const CROSSHAIR_WIDTH_PX = 1.5;
const CROSSHAIR_DASH = '4 3';
/** Opacity of the fill below the income line. */
const AREA_OPACITY = 0.1;
/** Diameter of the two dots on the line, and the ring that separates a dot from the line. */
const SELECTED_DOT_SIZE_PX = 12;
/** The dot of the current multiplier is the largest mark of the chart. */
const CURRENT_DOT_SIZE_PX = 18;
const DOT_RING_WIDTH_PX = 2;
/** The transparent ring around the dot of the current multiplier. */
const CURRENT_DOT_HALO_WIDTH_PX = 6;
const CURRENT_DOT_HALO_OPACITY = 0.3;
/** Distance from the center of the current dot to the bottom of its "Now" label. */
const CURRENT_LABEL_OFFSET_PX = CURRENT_DOT_SIZE_PX / 2 + CURRENT_DOT_HALO_WIDTH_PX + 2;
const CURRENT_LABEL = 'Now';
/** Size of the color dot in front of a value below the plot. */
const SWATCH_SIZE_PX = 10;
/** Number of slider steps from the minimum to the maximum multiplier. */
const SLIDER_STEPS = 1000;

interface ChartValue {
	label: string;
	value: React.ReactNode;
	/** Color of the dot on the line that this value belongs to. */
	swatchColor?: string;
}

/**
 * Yearly income of the validator against its burn multiplier, from no burn to the maximum.
 *
 * The line shows how much more the validator generates with a higher burn multiplier. The part up
 * to the current multiplier has the primary color (the income that the validator has now). The part
 * above it has the "potential" color (the income that a burn can add). Drag the
 * plot or the slider to select a multiplier. The values below the plot then show the yearly income
 * at that multiplier and the cost of the burn that gives it. A multiplier below the current one
 * can also be selected: it shows the income that the validator loses if its multiplier decreases.
 *
 * All amounts are in USD.
 */
const BurnIncomeChart: React.FC = () => {
	const { addressDetails, addressLock, ecosystem } = useAppStore(
		useShallow((state) => ({
			addressDetails: state.addressDetails,
			addressLock: state.addressLock,
			ecosystem: state.ecosystem,
		}))
	);
	const { isValidator, lockedAmount, timeMultiplier, burnMultiplier, mintableTokenPriceUsd } = useLiveDashboardStore(
		useShallow((state) => {
			const snapshot = selectActiveSnapshot(state);
			return {
				isValidator: snapshot?.isValidator ?? false,
				lockedAmount: snapshot?.lockedAmount ?? 0,
				timeMultiplier: snapshot?.timeMultiplier ?? 0,
				burnMultiplier: snapshot?.burnMultiplier ?? 0,
				mintableTokenPriceUsd: snapshot?.mintableTokenPriceUsd ?? 0,
			};
		})
	);
	// The multiplier that the user selected. Null until the first drag: the chart then shows the maximum.
	const [selectedMultiplier, setSelectedMultiplier] = React.useState<number | null>(null);

	const { minBurnMultiplier, maxBurnMultiplier, mintableTokenMintPerBlockDivisor } = getEcosystemConfig(ecosystem);

	if (!isValidator || !addressDetails || !addressLock) {
		return null;
	}

	const multiplierRange = maxBurnMultiplier - minBurnMultiplier;
	const limitMultiplier = (multiplier: number) => Math.min(maxBurnMultiplier, Math.max(minBurnMultiplier, multiplier));
	const currentMultiplier = limitMultiplier(burnMultiplier);
	const displayedMultiplier = limitMultiplier(selectedMultiplier ?? maxBurnMultiplier);
	const isBelowCurrentMultiplier = displayedMultiplier < currentMultiplier;

	const getIncomeUsd = (multiplier: number) =>
		getYearlyIncomeUsd({
			burnMultiplier: multiplier,
			lockedAmount,
			timeMultiplier,
			mintableTokenPriceUsd,
			mintPerBlockDivisor: mintableTokenMintPerBlockDivisor,
		});
	const maxIncomeUsd = getIncomeUsd(maxBurnMultiplier);
	const currentIncomeUsd = getIncomeUsd(currentMultiplier);
	const displayedIncomeUsd = getIncomeUsd(displayedMultiplier);
	const burnCost = getBurnCost({
		ecosystem,
		addressDetails,
		addressLock,
		targetMultiplier: displayedMultiplier,
		mintableTokenPriceUsd,
	});

	// Positions in percent of the plot area. The y axis starts at zero income.
	const getXPercent = (multiplier: number) => ((multiplier - minBurnMultiplier) / multiplierRange) * PERCENT;
	const getYPercent = (incomeUsd: number) => {
		const incomeShare = maxIncomeUsd > 0 ? incomeUsd / maxIncomeUsd : 0;
		return PERCENT - incomeShare * (PERCENT - PLOT_HEADROOM_PERCENT);
	};
	// The income at the top edge of the plot. It is above the maximum income because of the headroom.
	const axisMaxIncomeUsd = (maxIncomeUsd * PERCENT) / (PERCENT - PLOT_HEADROOM_PERCENT);
	const incomeTicks = getAxisTicks(axisMaxIncomeUsd, Y_AXIS_TARGET_TICK_COUNT);
	const toViewBox = (percent: number) => (percent / PERCENT) * VIEW_BOX_SIZE;
	const lineStartY = toViewBox(getYPercent(getIncomeUsd(minBurnMultiplier)));
	const lineEndY = toViewBox(getYPercent(maxIncomeUsd));
	const selectedX = toViewBox(getXPercent(displayedMultiplier));
	const selectedY = toViewBox(getYPercent(displayedIncomeUsd));
	const currentX = toViewBox(getXPercent(currentMultiplier));
	const currentY = toViewBox(getYPercent(currentIncomeUsd));
	// Above the current multiplier the selection is income to get. Below it, it is income to lose.
	const selectedColor = isBelowCurrentMultiplier ? chartColors.reference : chartColors.potential;

	const selectFromPointer = (pointerEvent: React.PointerEvent<HTMLDivElement>) => {
		const plotBounds = pointerEvent.currentTarget.getBoundingClientRect();
		const pointerShare = Math.min(1, Math.max(0, (pointerEvent.clientX - plotBounds.left) / plotBounds.width));
		setSelectedMultiplier(minBurnMultiplier + pointerShare * multiplierRange);
	};
	const onPlotPointerDown = (pointerEvent: React.PointerEvent<HTMLDivElement>) => {
		pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
		selectFromPointer(pointerEvent);
	};
	const onPlotPointerMove = (pointerEvent: React.PointerEvent<HTMLDivElement>) => {
		// Only while the pointer is down on the plot
		if (pointerEvent.currentTarget.hasPointerCapture(pointerEvent.pointerId)) {
			selectFromPointer(pointerEvent);
		}
	};

	const getDot = (multiplier: number, incomeUsd: number, sizePx: number, color: string, haloWidthPx = 0) => {
		return (
			<Box
				sx={{
					boxShadow: haloWidthPx > 0 ? `0 0 0 ${haloWidthPx}px ${alpha(color, CURRENT_DOT_HALO_OPACITY)}` : 'none',
					position: 'absolute',
					left: `${getXPercent(multiplier)}%`,
					top: `${getYPercent(incomeUsd)}%`,
					width: sizePx,
					height: sizePx,
					borderRadius: '50%',
					backgroundColor: color,
					border: `${DOT_RING_WIDTH_PX}px solid ${appPalette.background}`,
					transform: 'translate(-50%, -50%)',
					pointerEvents: 'none',
				}}
			/>
		);
	};
	const getIncomeGridline = (tickIncome: number) => {
		const tickY = toViewBox(getYPercent(tickIncome));
		return (
			<line
				key={tickIncome}
				x1={0}
				y1={tickY}
				x2={VIEW_BOX_SIZE}
				y2={tickY}
				stroke={chartColors.grid}
				strokeWidth={HAIRLINE_WIDTH_PX}
				vectorEffect="non-scaling-stroke"
			/>
		);
	};
	const getIncomeAxisLabel = (tickIncome: number) => {
		return (
			<Typography
				key={tickIncome}
				component="div"
				color="textSecondary"
				variant="caption"
				sx={{
					position: 'absolute',
					right: '100%',
					top: `${getYPercent(tickIncome)}%`,
					pr: `${Y_AXIS_LABEL_GAP_PX}px`,
					transform: 'translateY(-50%)',
					whiteSpace: 'nowrap',
					fontVariantNumeric: 'tabular-nums',
					pointerEvents: 'none',
				}}
			>
				{usdFormatter.format(tickIncome, incomeTicks.decimals)}
			</Typography>
		);
	};
	const getBurnCostText = () => {
		switch (burnCost.status) {
			case BurnTargetStatus.BurnRequired:
				return usdFormatter.formatAuto(burnCost.costUsd);
			case BurnTargetStatus.AlreadyReached:
				return isBelowCurrentMultiplier ? 'No burn necessary (below your multiplier now)' : 'No burn necessary';
			case BurnTargetStatus.NotReachable:
				return 'Not possible with this validator size';
		}
	};
	// Negative when the selected multiplier is below the current one
	const incomeChangeUsd = displayedIncomeUsd - currentIncomeUsd;
	const incomeChangeSign = incomeChangeUsd < 0 ? '-' : '+';

	const chartValues: ChartValue[] = [
		{
			label: `Now, at ${formatMultiplier(currentMultiplier)}`,
			value: `${usdFormatter.formatAuto(currentIncomeUsd)} each year`,
			swatchColor: chartColors.primary,
		},
		{
			label: `With ${formatMultiplier(displayedMultiplier)}`,
			value: (
				<>
					{usdFormatter.formatAuto(displayedIncomeUsd)} each year{' '}
					<Typography component="span" color="textSecondary" variant="body2">
						({incomeChangeSign}
						{usdFormatter.formatAuto(Math.abs(incomeChangeUsd))})
					</Typography>
				</>
			),
			swatchColor: selectedColor,
		},
		{
			label: `Burn cost for ${formatMultiplier(displayedMultiplier)}`,
			value: getBurnCostText(),
		},
	];
	const getChartValue = ({ label, value, swatchColor }: ChartValue) => {
		return (
			<Box key={label} sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
				{swatchColor ? (
					<Box
						aria-hidden="true"
						sx={{
							width: SWATCH_SIZE_PX,
							height: SWATCH_SIZE_PX,
							borderRadius: '50%',
							flexShrink: 0,
							backgroundColor: swatchColor,
						}}
					/>
				) : null}
				<Box>
					<Typography component="div" color="textSecondary" variant="body2">
						{label}
					</Typography>
					<Typography component="div" sx={{ fontVariantNumeric: 'tabular-nums' }}>
						{value}
					</Typography>
				</Box>
			</Box>
		);
	};

	return (
		<Box sx={{ mt: 3 }}>
			<Typography component="div" color="textSecondary" variant="body2">
				Yearly income ({usdFormatter.currencyCode}) by burn multiplier. Drag to see the cost.
			</Typography>
			{/* The left space holds the y axis labels. The plot, the slider and the x labels share one width. */}
			<Box sx={{ pl: `${Y_AXIS_WIDTH_PX}px`, pr: `${PLOT_RIGHT_SPACE_PX}px`, mt: 1.5 }}>
				<Box
					onPointerDown={onPlotPointerDown}
					onPointerMove={onPlotPointerMove}
					sx={{ position: 'relative', height: PLOT_HEIGHT_PX, cursor: 'ew-resize', touchAction: 'pan-y' }}
				>
					<svg
						aria-hidden="true"
						width="100%"
						height="100%"
						viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
						preserveAspectRatio="none"
						style={{ display: 'block', overflow: 'visible' }}
					>
						{/* Area below the income line: the income now, then the income that a burn can add */}
						<polygon
							points={`0,${VIEW_BOX_SIZE} 0,${lineStartY} ${currentX},${currentY} ${currentX},${VIEW_BOX_SIZE}`}
							fill={alpha(chartColors.primary, AREA_OPACITY)}
						/>
						<polygon
							points={`${currentX},${VIEW_BOX_SIZE} ${currentX},${currentY} ${VIEW_BOX_SIZE},${lineEndY} ${VIEW_BOX_SIZE},${VIEW_BOX_SIZE}`}
							fill={alpha(chartColors.potential, AREA_OPACITY)}
						/>
						{/* One horizontal gridline for each income label of the y axis. The first is zero income. */}
						{incomeTicks.values.map(getIncomeGridline)}
						{/* Y axis */}
						<line
							x1={0}
							y1={0}
							x2={0}
							y2={VIEW_BOX_SIZE}
							stroke={chartColors.grid}
							strokeWidth={HAIRLINE_WIDTH_PX}
							vectorEffect="non-scaling-stroke"
						/>
						{/* Lines from the selected point to the two axes */}
						<polyline
							points={`0,${selectedY} ${selectedX},${selectedY} ${selectedX},${VIEW_BOX_SIZE}`}
							fill="none"
							stroke={chartColors.crosshair}
							strokeWidth={CROSSHAIR_WIDTH_PX}
							strokeDasharray={CROSSHAIR_DASH}
							vectorEffect="non-scaling-stroke"
						/>
						{/* Yearly income from the current multiplier to the maximum: what a burn can add */}
						<line
							x1={currentX}
							y1={currentY}
							x2={VIEW_BOX_SIZE}
							y2={lineEndY}
							stroke={chartColors.potential}
							strokeWidth={LINE_WIDTH_PX}
							strokeLinecap="round"
							vectorEffect="non-scaling-stroke"
						/>
						{/* Yearly income from no burn to the current multiplier: what the validator has */}
						<line
							x1={0}
							y1={lineStartY}
							x2={currentX}
							y2={currentY}
							stroke={chartColors.primary}
							strokeWidth={LINE_WIDTH_PX}
							strokeLinecap="round"
							vectorEffect="non-scaling-stroke"
						/>
					</svg>
					{incomeTicks.values.map(getIncomeAxisLabel)}
					{getDot(displayedMultiplier, displayedIncomeUsd, SELECTED_DOT_SIZE_PX, selectedColor)}
					{/* The current multiplier: the largest dot, on top of the others, with a label */}
					{getDot(
						currentMultiplier,
						currentIncomeUsd,
						CURRENT_DOT_SIZE_PX,
						chartColors.primary,
						CURRENT_DOT_HALO_WIDTH_PX
					)}
					<Typography
						component="div"
						variant="caption"
						sx={{
							position: 'absolute',
							left: `${getXPercent(currentMultiplier)}%`,
							top: `${getYPercent(currentIncomeUsd)}%`,
							transform: `translate(-50%, calc(-100% - ${CURRENT_LABEL_OFFSET_PX}px))`,
							fontWeight: 'fontWeightBold',
							lineHeight: 1,
							whiteSpace: 'nowrap',
							pointerEvents: 'none',
						}}
					>
						{CURRENT_LABEL}
					</Typography>
				</Box>
				<Slider
					aria-label="Burn multiplier"
					value={displayedMultiplier}
					min={minBurnMultiplier}
					max={maxBurnMultiplier}
					step={multiplierRange / SLIDER_STEPS}
					valueLabelDisplay="auto"
					valueLabelFormat={formatMultiplier}
					getAriaValueText={formatMultiplier}
					onChange={(_event: Event, newMultiplier: number | number[]) => {
						setSelectedMultiplier(newMultiplier as number);
					}}
					track={false}
					sx={{ color: selectedColor, display: 'block' }}
				/>
				<Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
					<Typography component="span" color="textSecondary" variant="caption">
						{formatMultiplier(minBurnMultiplier)} (no burn)
					</Typography>
					<Typography component="span" color="textSecondary" variant="caption">
						{formatMultiplier(maxBurnMultiplier)} (maximum)
					</Typography>
				</Box>
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1.5, mt: 2 }}>
				{chartValues.map(getChartValue)}
			</Box>
			{isBelowCurrentMultiplier ? (
				<Typography component="div" color="textSecondary" variant="body2" sx={{ mt: 1.5 }}>
					Your burn multiplier decreases when other validators burn and you do not.
				</Typography>
			) : null}
		</Box>
	);
};

export default BurnIncomeChart;
