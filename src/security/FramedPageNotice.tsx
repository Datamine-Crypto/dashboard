import React from 'react';
import { framedPageNoticeStyles } from '@/theme/appTheme';

/**
 * Shown in place of the dashboard when another page shows it in a frame (see `frameGuard.ts`).
 * It has no theme provider and no buttons, so a hidden frame contains nothing to click.
 */
const FramedPageNotice: React.FC = React.memo(function FramedPageNotice() {
	return (
		<div style={framedPageNoticeStyles.notice}>
			<p>For your security, the Datamine Network dashboard does not operate inside another page.</p>
			<p>
				<a href={window.location.href} target="_blank" rel="noopener noreferrer" style={framedPageNoticeStyles.link}>
					Open the dashboard in a new tab
				</a>
			</p>
		</div>
	);
});

export default FramedPageNotice;
