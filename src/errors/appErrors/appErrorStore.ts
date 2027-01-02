import { create } from 'zustand';
import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';

/** One error that an error boundary caught. */
export interface AppError {
	/** The same part and the same message give the same id, so a repeated error is one entry. */
	id: string;
	/** Name of the page part that threw (see `appErrorsConfig.sectionNames`). */
	sectionName: string;
	message: string;
	/** Technical details: the error stack and the React component stack. Can be empty. */
	details: string;
	/** How many times the error occurred. */
	occurrenceCount: number;
}

interface ReportAppErrorParams {
	sectionName: string;
	message: string;
	details: string;
}

interface AppErrorState {
	/** Errors that the card shows, newest first. Empty when the card is closed. */
	appErrors: AppError[];
	/**
	 * Each "Try again" adds one. An error boundary that hides its part shows the part again when
	 * this number changes.
	 */
	retryVersion: number;
	/** True when the card shows the technical details. */
	areDetailsVisible: boolean;

	/** Adds an error to the card. An error boundary calls it. */
	reportAppError: (params: ReportAppErrorParams) => void;
	/** Closes the card. The hidden parts of the page stay hidden. */
	dismissAppErrors: () => void;
	/** Closes the card and makes all hidden parts render again. */
	retryFailedSections: () => void;
	toggleDetails: () => void;
}

const getAppErrorId = (sectionName: string, message: string) => `${sectionName}:${message}`;

/**
 * Adds an error to the list. A repeated error moves to the start and its count increases.
 */
const addAppError = (appErrors: AppError[], { sectionName, message, details }: ReportAppErrorParams): AppError[] => {
	const id = getAppErrorId(sectionName, message);
	const knownError = appErrors.find((appError) => appError.id === id);
	const otherErrors = appErrors.filter((appError) => appError.id !== id);
	const reportedError: AppError = {
		id,
		sectionName,
		message,
		details,
		occurrenceCount: (knownError?.occurrenceCount ?? 0) + 1,
	};
	return [reportedError, ...otherErrors].slice(0, appErrorsConfig.maxStoredErrors);
};

/**
 * State of the app error display: the errors that `AppErrorCard` shows.
 * It is not saved in the browser. A page reload starts with no errors.
 */
export const useAppErrorStore = create<AppErrorState>()((set) => ({
	appErrors: [],
	retryVersion: 0,
	areDetailsVisible: false,

	reportAppError: (params) => set((state) => ({ appErrors: addAppError(state.appErrors, params) })),
	dismissAppErrors: () => set({ appErrors: [], areDetailsVisible: false }),
	retryFailedSections: () =>
		set((state) => ({ appErrors: [], areDetailsVisible: false, retryVersion: state.retryVersion + 1 })),
	toggleDetails: () => set((state) => ({ areDetailsVisible: !state.areDetailsVisible })),
}));
