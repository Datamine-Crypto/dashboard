import { useEffect } from 'react';
import { getEcosystemConfig } from '@/app/configs/config';
import { AppState } from '@/app/state/initialState';
import { buildLiveSnapshot } from '@/react/liveDashboard/helpers/snapshot';
import { useLiveDashboardStore } from '@/react/liveDashboard/liveDashboardStore';
import { useAppStore } from '@/react/utils/appStore';
import { devLog } from '@/utils/devLog';

/**
 * Converts the application state to a snapshot and sends it to the live dashboard store.
 */
const recordAppState = (appState: AppState) => {
	// This function runs inside the application store subscription.
	// An error here must not stop the dashboard, so it is logged and the block is skipped.
	try {
		const snapshot = buildLiveSnapshot(appState, Date.now());
		if (!snapshot) {
			return;
		}
		const { mintableTokenShortName, lockableTokenShortName } = getEcosystemConfig(appState.ecosystem);
		useLiveDashboardStore.getState().recordSnapshot(snapshot, { mintableTokenShortName, lockableTokenShortName });
	} catch (err) {
		devLog('Live dashboard snapshot error:', err);
	}
};

/**
 * Watches the application state while the Liquidity Dashboard is open.
 * Each time new account data arrives (one time per block) it records a snapshot,
 * which starts the block clock again and adds changes to the activity feed.
 */
export const useLiveDashboardRecorder = () => {
	useEffect(() => {
		recordAppState(useAppStore.getState());
		return useAppStore.subscribe((appState, previousAppState) => {
			const hasNewAccountData =
				appState.addressDetails !== previousAppState.addressDetails ||
				appState.addressLock !== previousAppState.addressLock ||
				appState.balances !== previousAppState.balances ||
				appState.currentAddressHodlClickerAddressLock !== previousAppState.currentAddressHodlClickerAddressLock;
			if (hasNewAccountData) {
				recordAppState(appState);
			}
		});
	}, []);
};
