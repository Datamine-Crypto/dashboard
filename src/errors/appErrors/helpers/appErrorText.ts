import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';

const { text } = appErrorsConfig;

/**
 * Gets the message of a thrown value. Code can throw an `Error`, a string or any other value.
 */
export const getAppErrorMessage = (thrownValue: unknown): string => {
	if (thrownValue instanceof Error && thrownValue.message) {
		return thrownValue.message;
	}
	if (typeof thrownValue === 'string' && thrownValue) {
		return thrownValue;
	}
	return text.unknownErrorMessage;
};

/**
 * Builds the technical details of an error for the "Show details" area: the stack of the error
 * and the stack of React components. A part that is not available is left out.
 */
export const getAppErrorDetails = (thrownValue: unknown, componentStack: string | null | undefined): string => {
	const errorStack = thrownValue instanceof Error ? thrownValue.stack : undefined;
	const detailParts = [
		errorStack ? `${text.errorStackTitle}:\n${errorStack.trim()}` : null,
		componentStack ? `${text.componentStackTitle}:\n${componentStack.trim()}` : null,
	];
	return detailParts.filter((detailPart) => detailPart !== null).join('\n\n');
};
