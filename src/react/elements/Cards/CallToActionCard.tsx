import {
	Box,
	Button,
	Card,
	CardActions,
	CardContent,
	Divider,
	FormControlLabel,
	Grid,
	LinearProgress,
	Slider,
	Switch,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableRow,
	TextField,
	Typography,
} from '@mui/material';
import React, { useEffect, useMemo, useState } from 'react';
import Big from 'big.js';

import { useAppStore } from '@/react/utils/appStore';
import { commonLanguage } from '@/app/state/commonLanguage';
import {
	Alarm as AlarmIcon,
	Apps as AppsIcon,
	AttachMoney as AttachMoneyIcon,
	AvTimer as AddIcon,
	DateRange as DateRangeIcon,
	PlayArrow as LockIcon,
	PowerSettingsNew as PowerSettingsNewIcon,
	Redeem as RedeemIcon,
	Whatshot as WhatshotIcon,
	InsertInvitation,
} from '@mui/icons-material';
import { Dayjs } from 'dayjs';
import { Layer } from '@/app/configs/config.common';
import { DialogType, Token } from '@/app/interfaces';
import { usdFormatter } from '@/currency/helpers/currencyFormat';
import { useSettingsCurrencyFormatter } from '@/currency/hooks/useSettingsCurrencyFormatter';
import { isSameAddress } from '@/utils/addressHelpers';
import { getForecastBlocks, getForecastDate, getStartOfTodayMs } from '@/utils/forecastDateHelpers';
import LiveBalanceTicker from '@/react/liveDashboard/components/LiveBalanceTicker';
import LiveDashboardContent from '@/react/liveDashboard/components/LiveDashboardContent';
import LiveEventFeed from '@/react/liveDashboard/components/LiveEventFeed';
import RecompoundingStatus from '@/react/liveDashboard/components/RecompoundingStatus';
import {
	BurnTargetStatus,
	getBurnTargetRequirement,
	getRequiredFluxToBurn,
	numberWithCommas,
} from '@/utils/mathHelpers';
import {
	formatBigInt,
	getBlocksRemaining,
	getFormattedMultiplier,
	getPriceToggle,
	getPriceToggleBig,
	getUsdAmount,
	TIME_BONUS_FULL_BLOCKS,
} from '@/utils/mathHelpers';
import { currencyConfig } from '@/currency/currency.config';
import LightTooltip from '@/react/elements/LightTooltip';
import { tss } from 'tss-react/mui';
import { getEcosystemConfig as getConfig, getEcosystemConfig } from '@/app/configs/config';
import { useShallow } from 'zustand/react/shallow';
import { dispatch as appDispatch } from '@/react/utils/appStore';
import { LocalizationProviderProps } from '@mui/x-date-pickers/LocalizationProvider';
import { MobileDatePickerProps } from '@mui/x-date-pickers/MobileDatePicker';
import { AdapterDayjs as AdapterDayjsType } from '@mui/x-date-pickers/AdapterDayjs';
import { appPalette, colors } from '@/theme/appTheme';

/** Decimals of the amounts in the tooltip of the forecast amount (with and without multipliers). */
const MULTIPLIER_TOOLTIP_DECIMALS = 6;

const useStyles = tss.create(() => ({
	progressBarLeft: {
		height: '15px',
		borderTopLeftRadius: '5px',
		borderBottomLeftRadius: '5px',
	},
	progressBarRight: {
		height: '15px',
		borderTopRightRadius: '5px',
		borderBottomRightRadius: '5px',
	},
	formCell: {
		paddingTop: 0,
		paddingBottom: 0,
	},
	largeSlider: {
		'& .MuiSlider-rail': {
			height: 15,
			borderRadius: 5,
		},
		'& .MuiSlider-track': {
			height: 15,
			borderRadius: 5,
		},
		'& .MuiSlider-thumb': {
			width: 26,
			height: 26,
			border: `2px solid ${colors.TEAL_DARK}`,
		},
	},
	datePicker: {
		'& .MuiPickersDay-current': {
			color: appPalette.highlight,
		},
		'& .MuiPickersYear-yearSelected': {
			color: appPalette.highlight,
		},
		'& .MuiPickersDay-daySelected': {
			backgroundColor: `${colors.NEUTRAL_800}`,
		},
	},
	tableContainer: {
		'& .MuiTableCell-root': {
			padding: 11,
			borderBottomColor: `${colors.NAVY_750}`,
		},
	},
}));

/**
 * Dependencies for the date picker, dynamically loaded.
 */
interface DatePickerDependencies {
	// NOTE (x-date-pickers v9): `LocalizationProviderProps` is generic over the *locale* type,
	// not the date type. AdapterDayjs uses string locales, so this is `string` rather than `Dayjs`.
	LocalizationProvider: React.ElementType<LocalizationProviderProps<string>> | null;
	// NOTE (x-date-pickers v9): `MobileDatePickerProps` is no longer generic.
	MobileDatePicker: React.ElementType<MobileDatePickerProps> | null;
	AdapterDayjs: typeof AdapterDayjsType | null;
}

const CallToActionCard: React.FC = () => {
	const {
		addressLock,
		address,
		selectedAddress,
		addressDetails,
		addressTokenDetails,
		balances,
		forecastSettings,
		ecosystem,
		connectionMethod,
		currentAddressHodlClickerAddressLock,
	} = useAppStore(
		useShallow((state) => ({
			addressLock: state.addressLock,
			address: state.address,
			selectedAddress: state.selectedAddress,
			addressDetails: state.addressDetails,
			addressTokenDetails: state.addressTokenDetails,
			balances: state.balances,
			forecastSettings: state.forecastSettings,
			ecosystem: state.ecosystem,
			connectionMethod: state.connectionMethod,
			currentAddressHodlClickerAddressLock: state.currentAddressHodlClickerAddressLock,
		}))
	);
	const { classes } = useStyles();
	const dispatch = appDispatch;
	// The unminted balance is in the currency of the Settings dialog. All other amounts are in USD.
	const settingsCurrencyFormatter = useSettingsCurrencyFormatter();

	const {
		isArbitrumOnlyToken,
		lockableTokenShortName,
		mintableTokenShortName,

		maxBurnMultiplier,
		minBurnMultiplier,
		mintableTokenMintPerBlockDivisor,

		batchMinterAddress,
	} = getConfig(ecosystem);

	const isAutomaticRecompoundingPaused = currentAddressHodlClickerAddressLock?.isPaused;

	const ecosystemConfig = getEcosystemConfig(ecosystem);
	const isArbitrumMainnet = ecosystemConfig.layer === Layer.Layer2;
	// Automatic Recompounding: the recompounding smart contract is the minter of this validator
	const isAutomaticRecompounding =
		!!addressLock && isSameAddress(ecosystemConfig.gameHodlClickerAddress, addressLock.minterAddress);
	const [datePickerDeps, setDatePickerDeps] = useState<DatePickerDependencies>({
		LocalizationProvider: null,
		MobileDatePicker: null,
		AdapterDayjs: null,
	});

	/**
	 * Effect hook to dynamically load date picker dependencies when the forecasting mode is enabled.
	 * This optimizes bundle size by only loading these components when needed.
	 */
	useEffect(() => {
		let isMounted = true;
		if (forecastSettings.enabled && !datePickerDeps.AdapterDayjs) {
			// Check for one, assume all load together
			const loadDependencies = async () => {
				try {
					const [lpModule, mdpModule, amModule] = await Promise.all([
						import('@mui/x-date-pickers/LocalizationProvider'),
						import('@mui/x-date-pickers/MobileDatePicker'),
						import('@mui/x-date-pickers/AdapterDayjs'),
					]);
					if (isMounted) {
						setDatePickerDeps({
							LocalizationProvider: lpModule.LocalizationProvider,
							MobileDatePicker: mdpModule.MobileDatePicker,
							AdapterDayjs: amModule.AdapterDayjs,
						});
					}
				} catch (err) {
					console.error('Failed to load date picker dependencies', err);
				}
			};
			loadDependencies();
		}
		return () => {
			isMounted = false;
		};
	}, [forecastSettings.enabled, datePickerDeps.AdapterDayjs]);

	// The date pickers compare their value by object identity. A new date object on each render
	// (each new block) makes an open picker drop the selection and go back to the saved date.
	// These values change only when the forecast blocks or the current day change.
	const startOfTodayMs = getStartOfTodayMs();
	const forecastStartDate = useMemo(
		() => getForecastDate(startOfTodayMs, forecastSettings.forecastStartBlocks),
		[startOfTodayMs, forecastSettings.forecastStartBlocks]
	);
	const forecastEndDate = useMemo(
		() => getForecastDate(startOfTodayMs, forecastSettings.forecastBlocks),
		[startOfTodayMs, forecastSettings.forecastBlocks]
	);

	// Prevent inputs from autofills
	const removeAutocompleteProps = {
		'data-lpignore': 'true',
		'data-form-type': 'other',
		autoComplete: 'off',
	};

	if (!addressLock || !selectedAddress || !addressDetails || !addressTokenDetails || !balances || !connectionMethod) {
		return null;
	}
	const displayedAddress = address ?? selectedAddress;

	const getMintHeaderLabel = () => {
		if (!isArbitrumMainnet || isArbitrumOnlyToken) {
			return null;
		}
		return (
			<>
				<Typography
					component="div"
					color="textSecondary"
					sx={{
						display: 'inline',
					}}
				>
					&nbsp;(Arbitrum L2)
				</Typography>
			</>
		);
	};
	/**
	 * Card title with the forecasting calculator toggle on the right.
	 * All validator states use it (minting not enabled, validator not started, validator started).
	 */
	const getTitleWithForecastToggle = (titleText: React.ReactNode) => {
		return (
			<Grid container sx={{ justifyContent: 'space-between' }}>
				<Grid>{titleText}</Grid>
				<Grid>
					<FormControlLabel
						value="start"
						control={
							<Switch
								checked={forecastSettings.enabled}
								color="secondary"
								onChange={() => dispatch({ type: commonLanguage.commands.Forecasting.ToggleMode })}
							/>
						}
						label={
							<Grid container sx={{ alignItems: 'center' }}>
								<Grid>
									<Box
										sx={{
											mr: 0.5,
										}}
									>
										<DateRangeIcon color={forecastSettings.enabled ? 'secondary' : undefined} />
									</Box>
								</Grid>
								<Grid>
									{forecastSettings.enabled ? (
										<Typography component="div" color="secondary">
											Forecasting Calculator Enabled
										</Typography>
									) : (
										<Typography component="div">Forecasting Calculator</Typography>
									)}
								</Grid>
							</Grid>
						}
						labelPlacement="start"
					/>
				</Grid>
			</Grid>
		);
	};
	const liquidityDashboardTitle = getTitleWithForecastToggle(<>Liquidity Dashboard{getMintHeaderLabel()}</>);
	const getCtaDetails = () => {
		const isForecastingModeEnabled = forecastSettings.enabled;
		if (addressTokenDetails.isFluxOperator || isForecastingModeEnabled) {
			if (addressLock && addressDetails) {
				const lockedInDamAmount = addressLock.amount;
				const isLocked = lockedInDamAmount !== 0n;
				if (isLocked || isForecastingModeEnabled) {
					const { minterAddress } = addressLock;
					const isDelegatedMinter = selectedAddress?.toLowerCase() === minterAddress?.toLowerCase();

					const isBatchMinter = batchMinterAddress && minterAddress?.toLowerCase() === batchMinterAddress.toLowerCase();
					const getLockedInAmountArea = () => {
						const getAmount = () => {
							return addressLock.amount;
						};
						const amount = getAmount();
						if (forecastSettings.enabled) {
							return (
								<>
									<TextField
										label={`${lockableTokenShortName} Amount`}
										variant="outlined"
										size="small"
										autoFocus
										onFocus={(e) => e.target.select()}
										value={forecastSettings.forecastAmount}
										onChange={(e) =>
											dispatch({ type: commonLanguage.commands.Forecasting.SetAmount, payload: e.target.value })
										}
									/>
								</>
							);
						}
						return `${formatBigInt(amount, true)}`;
					};
					const getUnmintedBlocks = () => {
						if (forecastSettings.enabled) {
							return forecastSettings.blocks;
						}
						return addressDetails.blockNumber - addressLock.lastMintBlockNumber;
					};
					const isCurrentAddress = selectedAddress?.toLowerCase() === displayedAddress?.toLowerCase();
					const getBurnButton = () => {
						if (isAutomaticRecompounding) {
							return;
						}
						const showBurnDialog = () => {
							dispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog: DialogType.Burn } });
						};
						const getButton = () => {
							const isDisabled = !isCurrentAddress || addressDetails.fluxBalance === 0n;
							const button = (
								<Button
									disabled={isDisabled}
									size="small"
									variant="outlined"
									onClick={() => showBurnDialog()}
									startIcon={<WhatshotIcon style={{ color: appPalette.warning }} />}
								>
									Burn {mintableTokenShortName}
								</Button>
							);
							if (addressDetails.fluxBalance === 0n) {
								return (
									<LightTooltip title={`This address must have ${mintableTokenShortName} tokens to burn.`}>
										<Box
											sx={{
												display: 'inline-block',
											}}
										>
											{button}
										</Box>
									</LightTooltip>
								);
							}
							if (!isCurrentAddress) {
								return (
									<LightTooltip
										title={`You must select this account in your wallet to Burn ${mintableTokenShortName} for this address.`}
									>
										<Box
											sx={{
												display: 'inline-block',
											}}
										>
											{button}
										</Box>
									</LightTooltip>
								);
							}
							return button;
						};
						return (
							<Box
								sx={{
									mx: 1,
									display: 'inline-block',
								}}
							>
								{getButton()}
							</Box>
						);
					};
					const unmintedBlocks = getUnmintedBlocks();
					const getLockedInAmount = () => {
						if (forecastSettings.enabled) {
							return forecastSettings.amount;
						}
						return addressLock.amount;
					};
					const rawAmount =
						(getLockedInAmount() / 10n ** BigInt(mintableTokenMintPerBlockDivisor)) * BigInt(unmintedBlocks);
					const rawAmountBig = new Big(rawAmount.toString(10));
					const blanceWithoutBonusesInUsdc = getPriceToggleBig({
						valueBig: rawAmountBig.mul(minBurnMultiplier),
						inputToken: Token.Mintable,
						outputToken: Token.USDC,
						balances,
						round: MULTIPLIER_TOOLTIP_DECIMALS,
						removeCommas: true,
					});
					const blanceWitMaxBonusesInUsdc = getPriceToggle({
						value: rawAmount * BigInt(3 * maxBurnMultiplier),
						inputToken: Token.Mintable,
						outputToken: Token.USDC,
						balances,
						round: MULTIPLIER_TOOLTIP_DECIMALS,
						removeCommas: true,
					});
					const getMintAmount = () => {
						if (forecastSettings.enabled) {
							const percentMultiplier = 10000n;
							return (
								(((rawAmount * BigInt(forecastSettings.forecastBurn)) / percentMultiplier) *
									BigInt(forecastSettings.forecastTime)) /
								percentMultiplier
							);
						}
						return addressDetails.mintAmount;
					};
					const getUsdcMint = () => {
						const mintAmount = getMintAmount();
						const balanceInUsdc = getPriceToggle({
							value: mintAmount,
							inputToken: Token.Mintable,
							outputToken: Token.USDC,
							balances,
							round: 6,
							removeCommas: true,
						});
						const getMintTooltip = () => {
							const getMaxMultipliers = () => {
								if (blanceWitMaxBonusesInUsdc === blanceWithoutBonusesInUsdc) {
									return null;
								}
								return (
									<TableRow>
										<TableCell>With x{3 * maxBurnMultiplier} Multiplier</TableCell>
										<TableCell align="right">
											{settingsCurrencyFormatter.format(
												parseFloat(blanceWitMaxBonusesInUsdc),
												MULTIPLIER_TOOLTIP_DECIMALS
											)}
										</TableCell>
									</TableRow>
								);
							};
							return (
								<>
									<Table size="small">
										<TableBody>
											<TableRow>
												<TableCell width={20}>Without Multipliers</TableCell>
												<TableCell align="right">
													{settingsCurrencyFormatter.format(
														parseFloat(blanceWithoutBonusesInUsdc),
														MULTIPLIER_TOOLTIP_DECIMALS
													)}
												</TableCell>
											</TableRow>
											{getMaxMultipliers()}
										</TableBody>
									</Table>
								</>
							);
						};
						const moneyAmount = settingsCurrencyFormatter.format(parseFloat(balanceInUsdc));
						return (
							<>
								<LightTooltip title={getMintTooltip()}>
									<Box>
										{moneyAmount}{' '}
										<Typography
											component="div"
											color="textSecondary"
											sx={{
												display: 'inline',
											}}
										>
											{settingsCurrencyFormatter.currencyCode}
										</Typography>
									</Box>
								</LightTooltip>
							</>
						);
					};
					const { isTargetReached, fluxRequiredToBurn, fluxRequiredToBurnUsd } = getRequiredFluxToBurn({
						addressDetails,
						addressLock,
						balances,
						ecosystem,
						targetMultiplier: new Big(maxBurnMultiplier - minBurnMultiplier),
					});
					const getFluxBurnTooltip = () => {
						const getBurnTooltip = () => {
							return (
								<>
									<Box
										sx={{
											fontWeight: 'bold',
										}}
									>
										{fluxRequiredToBurn} {mintableTokenShortName}
									</Box>
									<Box
										sx={{
											fontWeight: 'bold',
										}}
									>
										{usdFormatter.format(fluxRequiredToBurnUsd)}
									</Box>
								</>
							);
						};
						const getDescription = () => {
							if (isTargetReached) {
								return (
									<>
										You&apos;ve burned enough {mintableTokenShortName}for x10 burn bonus.{' '}
										<Typography
											component="div"
											color="secondary"
											sx={{
												display: 'inline',
											}}
										>
											OVERBURNED
										</Typography>{' '}
										{mintableTokenShortName}remaining:{' '}
									</>
								);
							}
							return (
								<>
									The amount of {mintableTokenShortName} you burn is permanent and will be used in the burn ratio
									equation. To get the full {maxBurnMultiplier}x burn bonus you will need to burn
								</>
							);
						};
						return (
							<>
								{getDescription()}
								<Box
									sx={{
										py: 2,
									}}
								>
									<Divider />
								</Box>
								<Box
									sx={{
										fontWeight: 'bold',
									}}
								>
									{getBurnTooltip()}
								</Box>
							</>
						);
					};
					const getStartDateArea = () => {
						if (!forecastSettings.enabled) {
							return null;
						}
						const getStartArea = () => {
							const getBlocksDropdown = () => {
								if (
									!datePickerDeps.LocalizationProvider ||
									!datePickerDeps.MobileDatePicker ||
									!datePickerDeps.AdapterDayjs
								) {
									return (
										<Typography variant="caption" component="div">
											Loading date picker...
										</Typography>
									);
								}
								const { LocalizationProvider, MobileDatePicker, AdapterDayjs } = datePickerDeps;
								return (
									<LocalizationProvider dateAdapter={AdapterDayjs}>
										<MobileDatePicker
											closeOnSelect={true}
											value={forecastStartDate}
											label="From"
											onChange={(date: Dayjs | null) => {
												if (date) {
													dispatch({
														type: commonLanguage.commands.Forecasting.SetStartBlocks,
														payload: getForecastBlocks(date),
													});
												}
											}}
											slotProps={{
												textField: {
													type: 'text',
													name: 'startBlocks',
													size: 'small',
													inputProps: removeAutocompleteProps,
													// eslint-disable-next-line @typescript-eslint/no-explicit-any
												} as any,
												mobilePaper: { className: classes.datePicker },
											}}
										/>
									</LocalizationProvider>
								);
							};
							return (
								<>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
										}}
									>
										{getBlocksDropdown()}
									</Box>
								</>
							);
						};
						return (
							<TableRow>
								<TableCell align="left">
									<Typography component="div" color="textSecondary" variant="body1">
										Mint Start Date / Last Mint Date
									</Typography>
								</TableCell>
								<TableCell align="left">
									<InsertInvitation style={{ color: appPalette.highlight, verticalAlign: 'middle' }} />
								</TableCell>
								<TableCell component="th" scope="row" align="left">
									{getStartArea()}
								</TableCell>
							</TableRow>
						);
					};
					const getUnmintedBlocksArea = () => {
						const blocksDiff = addressDetails.blockNumber - addressLock.lastMintBlockNumber;
						if (forecastSettings.enabled) {
							//const additionalBlocks = forecastSettings.forecastStartBlocks
							const getBlocksDropdown = () => {
								if (
									!datePickerDeps.LocalizationProvider ||
									!datePickerDeps.MobileDatePicker ||
									!datePickerDeps.AdapterDayjs
								) {
									return (
										<Typography variant="caption" component="div">
											Loading date picker...
										</Typography>
									);
								}
								const { LocalizationProvider, MobileDatePicker, AdapterDayjs } = datePickerDeps;
								return (
									<LocalizationProvider dateAdapter={AdapterDayjs}>
										<MobileDatePicker
											closeOnSelect={true}
											label="To"
											value={forecastEndDate}
											onChange={(date: Dayjs | null) => {
												if (date) {
													dispatch({
														type: commonLanguage.commands.Forecasting.SetBlocks,
														payload: getForecastBlocks(date),
													});
												}
											}}
											slotProps={{
												textField: {
													type: 'text',
													name: 'endBlocks',
													size: 'small',
													inputProps: removeAutocompleteProps,
													// eslint-disable-next-line @typescript-eslint/no-explicit-any
												} as any,
												mobilePaper: { className: classes.datePicker },
											}}
										/>
									</LocalizationProvider>
								);
							};
							return (
								<>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
										}}
									>
										{getBlocksDropdown()}
									</Box>
								</>
							);
						}
						return <>x {blocksDiff}</>;
					};
					const getUnmintedBlocksDuration = () => {
						if (forecastSettings.enabled) {
							const blocksRemaining = getBlocksRemaining(forecastSettings.blocks, 0, 0, 'None', false);
							const getForecastedDate = () => {
								return null;
							};
							return (
								<>
									{blocksRemaining}
									{getForecastedDate()}
								</>
							);
						}
						return getBlocksRemaining(addressDetails.blockNumber, 0, addressLock.lastMintBlockNumber, 'None', false);
					};
					const getBurnSlider = () => {
						if (forecastSettings.enabled) {
							return (
								<Slider
									color="secondary"
									valueLabelDisplay="off"
									value={forecastSettings.forecastBurn}
									className={classes.largeSlider}
									min={10000 * minBurnMultiplier}
									max={10000 * maxBurnMultiplier}
									onChange={(event: Event, newValue: number | number[]) => {
										dispatch({ type: commonLanguage.commands.Forecasting.SetBurn, payload: newValue as number });
									}}
								/>
							);
						}
						const maxBurnBarWidth = 10000 * maxBurnMultiplier;
						return (
							<Box
								sx={{
									mt: 0.5,
								}}
							>
								<Grid container>
									<Grid
										style={{
											width: `${Math.floor((addressDetails.addressBurnMultiplier / maxBurnBarWidth) * 100)}%`,
										}}
									>
										<LightTooltip title={getFluxBurnTooltip()}>
											<LinearProgress
												variant="determinate"
												value={100}
												color="secondary"
												className={classes.progressBarLeft}
											/>
										</LightTooltip>
									</Grid>
									<Grid
										style={{
											width: `${Math.ceil(((maxBurnBarWidth - addressDetails.addressBurnMultiplier) / maxBurnBarWidth) * 100)}%`,
										}}
									>
										<LightTooltip title={getFluxBurnTooltip()}>
											<LinearProgress
												variant="determinate"
												value={0}
												color="secondary"
												className={classes.progressBarRight}
											/>
										</LightTooltip>
									</Grid>
								</Grid>
							</Box>
						);
					};
					const getTimeSlider = () => {
						if (forecastSettings.enabled) {
							return (
								<Slider
									color="secondary"
									valueLabelDisplay="off"
									value={forecastSettings.forecastTime}
									className={classes.largeSlider}
									min={10000}
									max={30000}
									onChange={(event: Event, newValue: number | number[]) => {
										dispatch({ type: commonLanguage.commands.Forecasting.SetTime, payload: newValue as number });
									}}
								/>
							);
						}
						return (
							<Box
								sx={{
									mt: 0.5,
								}}
							>
								<Grid container>
									<Grid style={{ width: `${Math.floor((addressDetails.addressTimeMultiplier / 30000) * 100)}%` }}>
										<LightTooltip title="Your current bonus is permanent for duration of your started mint. If you stop your validator this bonus is reset.">
											<LinearProgress
												variant="determinate"
												value={100}
												color="secondary"
												className={classes.progressBarLeft}
											/>
										</LightTooltip>
									</Grid>
									<Grid
										style={{ width: `${Math.ceil(((30000 - addressDetails.addressTimeMultiplier) / 30000) * 100)}%` }}
									>
										<LightTooltip
											title={`You will receive the full x3 Time Bonus multiplier after leaving your ${lockableTokenShortName} locked-in for another ${getBlocksRemaining(addressLock.blockNumber, TIME_BONUS_FULL_BLOCKS, addressDetails.blockNumber, 'Awaiting Mint Start')}`}
										>
											<LinearProgress
												variant="determinate"
												value={0}
												color="secondary"
												className={classes.progressBarRight}
											/>
										</LightTooltip>
									</Grid>
								</Grid>
							</Box>
						);
					};
					const getBurnMultiplierText = () => {
						if (forecastSettings.enabled) {
							return (
								<>
									<TextField
										label="Burn Multiplier"
										variant="outlined"
										size="small"
										slotProps={{
											htmlInput: { maxLength: 7 },
										}}
										onFocus={(e) => e.target.select()}
										value={forecastSettings.forecastBurnAmount}
										onChange={(e) =>
											dispatch({ type: commonLanguage.commands.Forecasting.SetBurnAmount, payload: e.target.value })
										}
									/>
								</>
							);
						}
						return getFormattedMultiplier(addressDetails.addressBurnMultiplier);
					};
					const getTimeMultiplierText = () => {
						if (forecastSettings.enabled) {
							return (
								<>
									<TextField
										label="Mint Age Multiplier"
										variant="outlined"
										size="small"
										slotProps={{
											htmlInput: { maxLength: 7 },
										}}
										onFocus={(e) => e.target.select()}
										value={forecastSettings.forecastTimeAmount}
										onChange={(e) =>
											dispatch({ type: commonLanguage.commands.Forecasting.SetTimeAmount, payload: e.target.value })
										}
									/>
								</>
							);
						}
						return getFormattedMultiplier(addressDetails.addressTimeMultiplier);
					};
					const getBurnBonusDescription = () => {
						const defaultDescription = <>{`(Applied at time of mint, x${maxBurnMultiplier} max)`}</>;
						const targetBurnMultiplier = forecastSettings.forecastBurn / 10000;
						// The minimum multiplier needs no burn, and a zero amount has no burn ratio.
						if (
							!forecastSettings.enabled ||
							forecastSettings.amount === 0n ||
							targetBurnMultiplier <= minBurnMultiplier
						) {
							return defaultDescription;
						}
						const targetBurnMultiplierText = `x ${targetBurnMultiplier.toFixed(4)} burn multiplier`;

						// The forecasted amount replaces the amount that this address has locked now (zero if the
						// validator is not started). The global total must change by the same difference.
						const forecastGlobalLockedAmount =
							addressDetails.globalLockedAmount - addressLock.amount + forecastSettings.amount;

						// With no validator started, the forecast is for a new validator: no tokens burned yet.
						// Burns from an earlier lock of this address are ignored.
						const forecastBurnedAmount = isLocked ? addressLock.burnedAmount : 0n;

						const { status, fluxRequiredToBurn } = getBurnTargetRequirement({
							ecosystem,
							globalFluxBurned: new Big(addressDetails.globalBurnedAmount.toString()),
							targetMultiplier: targetBurnMultiplier,
							globalDamLockedIn: new Big(forecastGlobalLockedAmount.toString()),
							myFluxBurned: new Big(forecastBurnedAmount.toString()),
							myDamLockedIn: new Big(forecastSettings.amount.toString()),
						});

						switch (status) {
							case BurnTargetStatus.AlreadyReached:
								return (
									<>
										(no more {mintableTokenShortName} to burn for {targetBurnMultiplierText})
									</>
								);
							case BurnTargetStatus.NotReachable:
								return (
									<>
										({targetBurnMultiplierText} is not possible with this {lockableTokenShortName} amount)
									</>
								);
							case BurnTargetStatus.BurnRequired: {
								const actualFluxRequiredToBurn = fluxRequiredToBurn.mul(new Big(10).pow(18)).round(0).toFixed();
								const amountToBurnUsd = getUsdAmount(BigInt(actualFluxRequiredToBurn), Token.Mintable, balances);
								return (
									<>
										{' (~'}
										<strong style={{ color: appPalette.highlight }}>
											{numberWithCommas(fluxRequiredToBurn.toFixed(4))} {mintableTokenShortName}
										</strong>{' '}
										/ <strong style={{ color: appPalette.highlight }}>{usdFormatter.format(amountToBurnUsd)}</strong>{' '}
										left to burn for {targetBurnMultiplierText}
										{')'}
									</>
								);
							}
						}
					};
					const getDisabledText = () => {
						if (!isLocked) {
							return <>This option will be available once you start your validator in this address.</>;
						}
						if (isAutomaticRecompounding) {
							if (!isCurrentAddress) {
								return (
									<>
										You must select <strong>{displayedAddress}</strong> in your wallet to mint for this address.
									</>
								);
							}
						} else if (!isDelegatedMinter && !isBatchMinter) {
							return (
								<>
									Select the{' '}
									<Box
										sx={{
											fontWeight: 'bold',
											display: 'inline',
										}}
									>
										Delegated Minter Address
									</Box>{' '}
									account in your wallet to mint for this address.
								</>
							);
						}
						if (isForecastingModeEnabled) {
							return <>You must disable forecasting mode to mint.</>;
						}
						return null;
					};
					const getFluxPriceRow = () => {
						if (!isForecastingModeEnabled) {
							return null;
						}
						//return null //@todo
						const getPriceArea = () => {
							const blocksDiff = addressDetails.blockNumber - addressLock.lastMintBlockNumber;
							if (forecastSettings.enabled) {
								return (
									<>
										<Box
											sx={{
												display: 'flex',
											}}
										>
											<TextField
												label={`Price (${currencyConfig.baseCurrencyCode})`}
												variant="outlined"
												size="small"
												value={forecastSettings.forecastFluxPrice}
												onChange={(e) =>
													dispatch({ type: commonLanguage.commands.Forecasting.SetFluxPrice, payload: e.target.value })
												}
											/>
										</Box>
									</>
								);
							}
							return <>x {blocksDiff}</>;
						};
						return (
							<TableRow>
								<TableCell align="left">
									<Typography component="div" color="textSecondary" variant="body1">
										Forecasted {mintableTokenShortName} Price
									</Typography>
								</TableCell>
								<TableCell align="left">
									<AttachMoneyIcon style={{ color: appPalette.highlight }} />
								</TableCell>
								<TableCell component="th" scope="row" align="left">
									{getPriceArea()}
								</TableCell>
							</TableRow>
						);
					};
					const getUnmintedBlocksText = () => {
						if (forecastSettings.enabled) {
							return (
								<>
									Forecasted {forecastSettings.blocks.toFixed(0)} Unminted Blocks{' '}
									<LightTooltip title="This estimated time is based on assumption that 1 Ethereum Block is genereated every 12 seconds">
										<Box
											sx={{
												display: 'inline',
											}}
										>
											({getUnmintedBlocksDuration()})
										</Box>
									</LightTooltip>
								</>
							);
						}
						return (
							<>
								Unminted Blocks{' '}
								<LightTooltip title="This estimated time is based on assumption that 1 Ethereum Block is genereated every 12 seconds">
									<Box
										sx={{
											display: 'inline',
										}}
									>
										({getUnmintedBlocksDuration()})
									</Box>
								</LightTooltip>
							</>
						);
					};
					const getDamLockedUsdc = () => {
						const lockedAmount = forecastSettings.enabled
							? new Big(forecastSettings.forecastAmount).mul(new Big(10).pow(18))
							: new Big(addressLock?.amount.toString());
						if (lockedAmount.toString() === '0') {
							return null;
						}
						const lockedUsdAmount = getUsdAmount(BigInt(lockedAmount.toFixed(0)), Token.Lockable, balances);
						return `(${usdFormatter.format(lockedUsdAmount)})`;
					};

					const getBottomRightText = () => {
						/*if (forecastSettings.enabled) {
							return;
						}*/
						return (
							<>
								<Typography component="div" variant="h4">
									{getUsdcMint()}
								</Typography>
							</>
						);
					};
					return {
						disabledText: getDisabledText(),
						title: liquidityDashboardTitle,
						// In forecasting mode this is the forecasted mint amount. Without forecasting mode
						// it is the balance that grows in real time, the only place that shows it.
						bottomRightItem: !isForecastingModeEnabled ? (
							<Grid>
								<Box
									sx={{
										mb: 2,
									}}
								>
									<LiveBalanceTicker />
								</Box>
							</Grid>
						) : (
							<Grid>
								<Box
									sx={{
										textAlign: 'right',
									}}
								>
									<Box
										sx={{
											display: 'inline-block',
											mb: 1,
										}}
									>
										<Box
											sx={{
												mb: 1,
											}}
										>
											<Typography component="div" color="textSecondary">
												= {`${formatBigInt(getMintAmount(), true)} ${mintableTokenShortName}`}
											</Typography>
										</Box>
										{getBottomRightText()}
									</Box>
								</Box>
							</Grid>
						),
						// The body is the live (real time) view of the validator. The table is the
						// forecasting calculator, so it replaces the live view in forecasting mode.
						body: isForecastingModeEnabled ? (
							<>
								<Box>
									<TableContainer className={classes.tableContainer}>
										<Table aria-label={`${mintableTokenShortName} Token Breakdown`} style={{ minWidth: 450 }}>
											<TableBody>
												<TableRow>
													<TableCell align="left">
														<Typography component="div" color="textSecondary" variant="body1">
															{lockableTokenShortName} Tokens Powering Validator {getDamLockedUsdc()}
														</Typography>
													</TableCell>
													<TableCell align="left" style={{ width: 25 }}>
														<LockIcon style={{ color: `${colors.GREEN_MUTED}`, verticalAlign: 'middle' }} />
													</TableCell>
													<TableCell
														className={classes.formCell}
														component="th"
														scope="row"
														align="left"
														style={{ width: 175 }}
													>
														{getLockedInAmountArea()}
													</TableCell>
												</TableRow>
												<TableRow>
													<TableCell align="left">
														<Typography component="div" color="textSecondary" variant="body1">
															{mintableTokenShortName} mintable every new block
														</Typography>
													</TableCell>
													<TableCell align="left">
														<AddIcon style={{ color: appPalette.highlight, verticalAlign: 'middle' }} />
													</TableCell>
													<TableCell component="th" scope="row" align="left">
														x {(1 / 10 ** mintableTokenMintPerBlockDivisor).toFixed(mintableTokenMintPerBlockDivisor)}
													</TableCell>
												</TableRow>
												{getStartDateArea()}
												<TableRow>
													<TableCell align="left">
														<Typography component="div" color="textSecondary" variant="body1">
															{getUnmintedBlocksText()}
														</Typography>
													</TableCell>
													<TableCell align="left">
														<AppsIcon style={{ color: appPalette.highlight, verticalAlign: 'middle' }} />
													</TableCell>
													<TableCell component="th" scope="row" align="left">
														{getUnmintedBlocksArea()}
													</TableCell>
												</TableRow>
												<TableRow>
													<TableCell align="left">
														<Typography component="div" color="textSecondary" variant="body1">
															{mintableTokenShortName} Burn Multiplier{' '}
															<Typography
																component="div"
																variant="body2"
																sx={{
																	display: 'inline',
																}}
															>
																{getBurnBonusDescription()}
															</Typography>
															{getBurnButton()}
														</Typography>
														{getBurnSlider()}
													</TableCell>
													<TableCell align="left">
														<WhatshotIcon style={{ color: appPalette.warning, verticalAlign: 'middle' }} />
													</TableCell>
													<TableCell component="th" scope="row" align="left">
														{getBurnMultiplierText()}
													</TableCell>
												</TableRow>
												<TableRow>
													<TableCell align="left">
														<Typography component="div" color="textSecondary" variant="body1">
															Mint Age Multiplier{' '}
															<Typography
																component="div"
																variant="body2"
																sx={{
																	display: 'inline',
																}}
															>
																(Applied at time of mint, x3 max)
															</Typography>
														</Typography>
														{getTimeSlider()}
													</TableCell>
													<TableCell align="left">
														<AlarmIcon style={{ color: appPalette.highlight, verticalAlign: 'middle' }} />
													</TableCell>
													<TableCell component="th" scope="row" align="left">
														{getTimeMultiplierText()}
													</TableCell>
												</TableRow>
												{getFluxPriceRow()}
											</TableBody>
										</Table>
									</TableContainer>
								</Box>
							</>
						) : (
							<LiveDashboardContent />
						),
						// The activity feed is below the Mint button. Forecasting mode does not show it.
						footer: isForecastingModeEnabled ? undefined : <LiveEventFeed />,
						action: <>Mint {mintableTokenShortName}</>,
						actionIcon: <RedeemIcon />,
						onClick: () => {
							dispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog: DialogType.Mint } });
						},
					};
				}
			}
			return {
				title: getTitleWithForecastToggle('Start Validator'),
				body: (
					<>
						<Box
							sx={{
								mx: 2,
								mt: 3,
							}}
						>
							{mintableTokenShortName} minting is enabled! You can now begin by clicking &quot;Start Validator&quot;
							button below. After starting your validator you will instantly start generating {mintableTokenShortName}{' '}
							tokens!
						</Box>
					</>
				),
				action: <>Start Validator</>,
				actionIcon: <LockIcon />,
				onClick: () => {
					dispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog: DialogType.LockIn } });
				},
			};
		}
		const getMintingText = () => {
			if (isArbitrumMainnet) {
				return `To run your own ${mintableTokenShortName} validator you must first enable minting on Arbitrum L2. Click the "Enable" button below to continue.`;
			}
			return `To run your own validator you must first enable ${mintableTokenShortName} minting. Click the "Enable" button below to continue.`;
		};
		return {
			title: liquidityDashboardTitle,
			body: (
				<>
					<Box
						sx={{
							mx: 2,
							mt: 3,
						}}
					>
						{getMintingText()}
					</Box>
				</>
			),
			action: <>Enable</>,
			actionIcon: <PowerSettingsNewIcon />,
			onClick: () => {
				dispatch({ type: commonLanguage.commands.Flux.AuthorizeOperator });
			},
		};
	};
	const ctaDetails = getCtaDetails();
	if (!ctaDetails) {
		return null;
	}
	const { disabledText } = ctaDetails;
	const isCurrentAddress = isSameAddress(selectedAddress, displayedAddress);
	const isRecompoundingNow =
		isAutomaticRecompounding &&
		addressLock.amount !== 0n &&
		!isAutomaticRecompoundingPaused &&
		!forecastSettings.enabled;
	const showPauseResumeRecompoundingDialog = () => {
		dispatch({ type: commonLanguage.commands.Dialog.Show, payload: { dialog: DialogType.PauseResumeGame } });
	};
	const getResumeRecompoundingButton = () => {
		if (!isAutomaticRecompounding || !isAutomaticRecompoundingPaused || !isCurrentAddress) {
			return null;
		}
		return (
			<Box sx={{ display: 'inline-block', ml: 2 }}>
				<Button
					size="large"
					onClick={showPauseResumeRecompoundingDialog}
					startIcon={<LockIcon style={{ color: appPalette.highlight }} />}
				>
					Resume Recompounding
				</Button>
			</Box>
		);
	};
	const getButton = () => {
		// While Automatic Recompounding is on there is nothing to mint manually.
		// Show that it works, with a Pause button, in place of the Mint button.
		if (isRecompoundingNow) {
			return (
				<RecompoundingStatus
					mintableTokenShortName={mintableTokenShortName}
					pauseDisabledText={
						isCurrentAddress
							? undefined
							: `You must select ${displayedAddress} in your wallet to pause Automatic Recompounding for this address.`
					}
					onPause={showPauseResumeRecompoundingDialog}
				/>
			);
		}
		const button = (
			<Button
				color="secondary"
				disabled={!!disabledText}
				size="large"
				variant="outlined"
				onClick={() => ctaDetails.onClick()}
				startIcon={
					<Box
						style={{ color: appPalette.highlight }}
						sx={{
							display: 'flex',
						}}
					>
						{ctaDetails.actionIcon}
					</Box>
				}
			>
				{ctaDetails.action}
			</Button>
		);
		if (disabledText) {
			return (
				<LightTooltip title={disabledText}>
					<Box
						sx={{
							display: 'inline-block',
						}}
					>
						{button}
					</Box>
				</LightTooltip>
			);
		}
		return button;
	};
	return (
		<>
			<Card elevation={5}>
				<CardContent>
					<Typography variant="h5" component="h2">
						{ctaDetails.title}
					</Typography>
					<Box
						sx={{
							mt: 1,
							mb: 1,
						}}
					>
						<Divider />
					</Box>
					<Box
						sx={{
							mt: 1,
						}}
					>
						{ctaDetails.body}
					</Box>
				</CardContent>
				<CardActions>
					<Box
						sx={{
							mx: 2,
							width: '100%',
						}}
					>
						<Grid container sx={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
							<Grid>
								{/* The buttons go to a new line on a small screen */}
								<Box
									sx={{
										mb: 2,
										display: 'flex',
										flexWrap: 'wrap',
										alignItems: 'center',
										rowGap: 1,
									}}
								>
									{getButton()}
									{getResumeRecompoundingButton()}
								</Box>
							</Grid>
							{ctaDetails.bottomRightItem}
						</Grid>
					</Box>
				</CardActions>
				{ctaDetails.footer}
			</Card>
		</>
	);
};

export default CallToActionCard;
