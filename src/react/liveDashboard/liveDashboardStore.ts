import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { detectLiveEvents, getBaselinesFromSnapshot } from '@/react/liveDashboard/helpers/eventDetection';
import { hasSnapshotChanged } from '@/react/liveDashboard/helpers/snapshot';
import { liveDashboardConfig } from '@/react/liveDashboard/liveDashboard.config';
import { LiveBaselines, LiveEvent, LiveSnapshot, LiveTokenNames } from '@/react/liveDashboard/liveDashboard.types';

const { events: eventConfig, storage: storageConfig } = liveDashboardConfig;

interface LiveDashboardState {
	/** Key of the address that the dashboard shows now. Not persisted. */
	activeKey: string | null;
	/** Wall-clock time when the dashboard received the current block of the active address. Not persisted. */
	blockObservedAtMs: number;

	/** Last snapshot of each address. Persisted, so the next visit can show what changed. */
	snapshotsByKey: Record<string, LiveSnapshot>;
	/** Last reported values of each address. Persisted. */
	baselinesByKey: Record<string, LiveBaselines>;
	/** Activity feed of each address, newest first. Persisted. */
	eventsByKey: Record<string, LiveEvent[]>;

	/** True when the feed shows all stored events. */
	isEventFeedExpanded: boolean;

	recordSnapshot: (snapshot: LiveSnapshot, tokenNames: LiveTokenNames) => void;
	clearEvents: (key: string) => void;
	toggleEventFeed: () => void;
}

/** The part of the state that is saved in the browser. */
type PersistedLiveDashboardState = Pick<LiveDashboardState, 'snapshotsByKey' | 'baselinesByKey' | 'eventsByKey'>;

/**
 * Keeps the most recently seen addresses and removes the others, so the browser storage stays small.
 */
const getKeysToKeep = (snapshotsByKey: Record<string, LiveSnapshot>) =>
	Object.values(snapshotsByKey)
		.sort((leftSnapshot, rightSnapshot) => rightSnapshot.timestampMs - leftSnapshot.timestampMs)
		.slice(0, eventConfig.maxStoredAddresses)
		.map((snapshot) => snapshot.key);

const pickKeys = <RecordValue>(record: Record<string, RecordValue>, keys: string[]) =>
	Object.fromEntries(keys.filter((key) => key in record).map((key) => [key, record[key]]));

/**
 * Applies a new snapshot: finds what changed since the last snapshot of the same address,
 * adds the changes to the activity feed and starts the block clock when a new block arrived.
 */
const applySnapshot = (
	state: LiveDashboardState,
	snapshot: LiveSnapshot,
	tokenNames: LiveTokenNames
): Partial<LiveDashboardState> => {
	const { key } = snapshot;
	const previousSnapshot = state.snapshotsByKey[key];
	const isActiveKeyChanged = state.activeKey !== key;

	if (previousSnapshot && !isActiveKeyChanged) {
		// The dashboard can load an older or identical block again. That is not new data.
		if (snapshot.blockNumber < previousSnapshot.blockNumber || !hasSnapshotChanged(previousSnapshot, snapshot)) {
			return {};
		}
	}

	const isNewBlock = !previousSnapshot || snapshot.blockNumber > previousSnapshot.blockNumber;
	const blockClock =
		isNewBlock || isActiveKeyChanged ? { activeKey: key, blockObservedAtMs: snapshot.timestampMs } : { activeKey: key };

	const snapshotsByKey = { ...state.snapshotsByKey, [key]: snapshot };
	const keysToKeep = getKeysToKeep(snapshotsByKey);

	if (!previousSnapshot) {
		return {
			...blockClock,
			snapshotsByKey: pickKeys(snapshotsByKey, keysToKeep),
			baselinesByKey: pickKeys({ ...state.baselinesByKey, [key]: getBaselinesFromSnapshot(snapshot) }, keysToKeep),
			eventsByKey: pickKeys(state.eventsByKey, keysToKeep),
		};
	}

	const { events: newEvents, baselines } = detectLiveEvents({
		previousSnapshot,
		currentSnapshot: snapshot,
		baselines: state.baselinesByKey[key] ?? getBaselinesFromSnapshot(previousSnapshot),
		tokenNames,
	});
	const storedEvents = [...newEvents, ...(state.eventsByKey[key] ?? [])].slice(0, eventConfig.maxStoredEvents);

	return {
		...blockClock,
		snapshotsByKey: pickKeys(snapshotsByKey, keysToKeep),
		baselinesByKey: pickKeys({ ...state.baselinesByKey, [key]: baselines }, keysToKeep),
		eventsByKey: pickKeys({ ...state.eventsByKey, [key]: storedEvents }, keysToKeep),
	};
};

/**
 * State of the live (real time) layer of the Liquidity Dashboard.
 * Snapshots, baselines and the activity feed are saved in localStorage, so a later visit can show
 * what changed while the browser was closed.
 */
export const useLiveDashboardStore = create<LiveDashboardState>()(
	persist(
		(set) => ({
			activeKey: null,
			blockObservedAtMs: 0,
			snapshotsByKey: {},
			baselinesByKey: {},
			eventsByKey: {},
			isEventFeedExpanded: false,

			recordSnapshot: (snapshot, tokenNames) => set((state) => applySnapshot(state, snapshot, tokenNames)),
			clearEvents: (key) => set((state) => ({ eventsByKey: { ...state.eventsByKey, [key]: [] } })),
			toggleEventFeed: () => set((state) => ({ isEventFeedExpanded: !state.isEventFeedExpanded })),
		}),
		{
			name: storageConfig.key,
			version: storageConfig.version,
			// Stored event texts of an older version come from an older text format. Keep the snapshots
			// and baselines (so "while you were away" still works) and remove the old events.
			// A browser that has a newer version (a later build was open in it) keeps its events:
			// their texts have the format of this version.
			migrate: (persistedState, persistedVersion) => {
				const state = persistedState as PersistedLiveDashboardState;
				return persistedVersion > storageConfig.version ? state : { ...state, eventsByKey: {} };
			},
			storage: createJSONStorage(() => localStorage),
			partialize: (state) => ({
				snapshotsByKey: state.snapshotsByKey,
				baselinesByKey: state.baselinesByKey,
				eventsByKey: state.eventsByKey,
			}),
		}
	)
);

/** Stable empty list, so selectors do not create a new array on each call. */
const noEvents: LiveEvent[] = [];

/** Selects the snapshot of the address that the dashboard shows now. */
export const selectActiveSnapshot = (state: LiveDashboardState) =>
	state.activeKey ? (state.snapshotsByKey[state.activeKey] ?? null) : null;

/** Selects the activity feed of the address that the dashboard shows now. */
export const selectActiveEvents = (state: LiveDashboardState) =>
	state.activeKey ? (state.eventsByKey[state.activeKey] ?? noEvents) : noEvents;
