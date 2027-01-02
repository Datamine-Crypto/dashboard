import React, { ErrorInfo } from 'react';
import { useAppErrorStore } from '@/errors/appErrors/appErrorStore';
import SectionErrorPlaceholder from '@/errors/appErrors/components/SectionErrorPlaceholder';
import { getAppErrorDetails, getAppErrorMessage } from '@/errors/appErrors/helpers/appErrorText';
import { devLog } from '@/utils/devLog';

interface ErrorBoundaryProps {
	/** Name of the page part, from `appErrorsConfig.sectionNames`. The error card shows it. */
	sectionName: string;
	/**
	 * When this value changes, a hidden part renders again. Use a value that tells that the
	 * content is different now, for example the page, the ecosystem or the open dialog.
	 */
	resetKey?: string | number | null;
	/**
	 * True for a part that has no fixed place in the page (a dialog). Nothing shows in its place.
	 * The default shows `SectionErrorPlaceholder` in place of the part.
	 */
	isPlaceholderHidden?: boolean;
	/** Called one time for each caught error, for example to close the dialog that threw. */
	onError?: () => void;
	children: React.ReactNode;
}

interface SectionErrorBoundaryProps extends ErrorBoundaryProps {
	/** From the error store. A change makes a hidden part render again ("Try again"). */
	retryVersion: number;
}

interface SectionErrorBoundaryState {
	hasError: boolean;
}

/**
 * The class part of the error boundary. React supports error boundaries only as class components.
 */
class SectionErrorBoundary extends React.Component<SectionErrorBoundaryProps, SectionErrorBoundaryState> {
	state: SectionErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): SectionErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(thrownValue: unknown, errorInfo: ErrorInfo) {
		const { sectionName, onError } = this.props;
		devLog('ErrorBoundary caught an error:', { sectionName, thrownValue, errorInfo });

		useAppErrorStore.getState().reportAppError({
			sectionName,
			message: getAppErrorMessage(thrownValue),
			details: getAppErrorDetails(thrownValue, errorInfo.componentStack),
		});
		onError?.();
	}

	componentDidUpdate(previousProps: SectionErrorBoundaryProps) {
		const { retryVersion, resetKey } = this.props;
		const isRetryRequested = previousProps.retryVersion !== retryVersion;
		const isContentChanged = previousProps.resetKey !== resetKey;
		if (this.state.hasError && (isRetryRequested || isContentChanged)) {
			this.setState({ hasError: false });
		}
	}

	render() {
		const { sectionName, isPlaceholderHidden, children } = this.props;
		if (!this.state.hasError) {
			return children;
		}
		if (isPlaceholderHidden) {
			return null;
		}
		return <SectionErrorPlaceholder sectionName={sectionName} />;
	}
}

/**
 * Catches an exception that a component of one page part throws during render.
 *
 * Only that part is hidden. The error goes to the app error store, and `AppErrorCard` shows it in
 * a red card at the top of the page. The other parts of the page continue to work.
 *
 * The part renders again when the user selects "Try again", or when `resetKey` changes.
 *
 * It does not catch errors of event handlers and of async code. Those go to the dialogs of the
 * query handlers (`handleQueryResponse.ts`).
 */
const ErrorBoundary: React.FC<ErrorBoundaryProps> = (props) => {
	const retryVersion = useAppErrorStore((state) => state.retryVersion);
	return <SectionErrorBoundary {...props} retryVersion={retryVersion} />;
};

export default ErrorBoundary;
