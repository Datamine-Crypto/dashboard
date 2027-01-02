import { ThemeProvider } from '@mui/material';
import React, { Suspense, lazy } from 'react';

// Error boundary and the red error card at the top of the page (see `src/errors/appErrors/`)
import { appErrorsConfig } from '@/errors/appErrors/appErrors.config';
import AppErrorCard from '@/errors/appErrors/components/AppErrorCard';
import ErrorBoundary from '@/errors/appErrors/components/ErrorBoundary';
// Application-wide Material-UI theme
import { theme } from '@/react/utils/theme';

// Font imports for Roboto typeface
import '@fontsource-variable/roboto';

// Lazy-loaded components for code splitting
const CssBaseline = lazy(() => import('@mui/material/CssBaseline'));
const PageFragment = lazy(() => import('@/react/pages/PageFragment'));
const CenteredLoading = lazy(() => import('@/react/elements/Fragments/CenteredLoading'));

/**
 * The main application component.
 * It sets up the Material-UI theme, ErrorBoundary, and renders the main PageFragment.
 * Uses React.lazy and Suspense for code splitting and loading indicators.
 */
function App() {
	return (
		<React.StrictMode>
			{/* CssBaseline provides a consistent baseline for Material-UI components */}
			<CssBaseline />
			{/* ThemeProvider applies the custom Material-UI theme to the application */}
			<ThemeProvider theme={theme.muiTheme}>
				{/* The red card that shows caught errors. It is outside the boundary, so it always shows */}
				<AppErrorCard />
				{/* Last line of defense. The parts of the page have their own boundaries (PageFragment, Web3Account) */}
				<ErrorBoundary sectionName={appErrorsConfig.sectionNames.page}>
					{/* Suspense displays a fallback UI while waiting for lazy-loaded components to load */}
					<Suspense fallback={<CenteredLoading />}>
						<PageFragment />
					</Suspense>
				</ErrorBoundary>
			</ThemeProvider>
		</React.StrictMode>
	);
}

export default App;
