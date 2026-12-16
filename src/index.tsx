import '@fontsource-variable/roboto';
import ReactDOM from 'react-dom/client';
import FramedPageNotice from '@/security/FramedPageNotice';
import { isPageFramed } from '@/security/frameGuard';

/**
 * Entry point of the React application.
 * Renders the main App component into the 'root' DOM element.
 *
 * Inside a frame of another page it renders only a notice (clickjacking protection). The
 * application code is then not loaded at all, so no store, wallet or `localStorage` code runs
 * inside the frame.
 */
const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

const renderApplication = async () => {
	try {
		const { default: App } = await import('@/react/App');
		root.render(<App />);
	} catch (error) {
		// The application files of an old page version are gone after a new deploy. The notice
		// in index.html then shows the reload button.
		console.error('Failed to load the application:', error);
	}
};

if (isPageFramed()) {
	root.render(<FramedPageNotice />);
} else {
	renderApplication();
}
