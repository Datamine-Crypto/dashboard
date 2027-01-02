import { Alert, Box } from '@mui/material';
import React from 'react';
import { useAppStore } from '@/react/utils/appStore';
import { isSmartAccountMigrationNecessary } from '@/smartAccountMigration/helpers/migrationStatus';
import { smartAccountMigrationConfig } from '@/smartAccountMigration/smartAccountMigration.config';

/**
 * Warning in the Start Validator dialog for a connected account that needs the smart account
 * migration. The start of a validator works for such an account, but the direct mint to the
 * account and the stop of the validator fail until the account is migrated.
 *
 * It shows nothing for a plain account, for a migrated account, and when the feature is off.
 * The component reads the app store, so it is not wrapped in `React.memo`.
 */
const SmartAccountStartValidatorWarning: React.FC = () => {
	const isMigrationNecessary = useAppStore((state) => isSmartAccountMigrationNecessary(state.smartAccountMigration));

	if (!isMigrationNecessary) {
		return null;
	}

	return (
		<Box sx={{ mb: 2 }}>
			<Alert severity="warning">{smartAccountMigrationConfig.text.startValidatorWarning}</Alert>
		</Box>
	);
};

export default SmartAccountStartValidatorWarning;
