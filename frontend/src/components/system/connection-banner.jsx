"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';

import RefreshIcon from '@mui/icons-material/Refresh';

import { storefrontApi } from 'src/utils/api/storefront';

export default function ConnectionBanner() {
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const [lastError, setLastError] = useState('');
  const intervalRef = useRef(null);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const result = await storefrontApi.testConnection();
      if (result?.success) {
        setVisible(false);
        setLastError('');
      } else {
        setVisible(true);
        setLastError(result?.error || 'Cannot reach backend');
      }
    } catch (e) {
      setVisible(true);
      setLastError(e?.message || 'Network error');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    // Initial check shortly after mount to allow Next.js rewrites to be ready
    const t = setTimeout(check, 250);
    // Re-check periodically to auto-recover when backend restarts
    intervalRef.current = setInterval(check, 15000);
    return () => {
      clearTimeout(t);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [check]);

  const action = useMemo(() => (
    <Tooltip title={checking ? 'Checking…' : 'Retry now'}>
      <span>
        <IconButton size="small" onClick={check} disabled={checking} aria-label="retry-backend-connection">
          <RefreshIcon fontSize="inherit" />
        </IconButton>
      </span>
    </Tooltip>
  ), [check, checking]);

  return (
    <Stack sx={{ position: 'fixed', top: 8, left: 0, right: 0, zIndex: 2000, px: 2 }} spacing={1} alignItems="center">
      <Collapse in={visible} unmountOnExit>
        <Alert
          severity="warning"
          variant="filled"
          icon={false}
          action={action}
          sx={{ maxWidth: 900, width: '100%' }}
        >
          Were having trouble connecting to the server. Some features may be limited.
          {lastError ? ` (${lastError})` : ''}
        </Alert>
      </Collapse>
    </Stack>
  );
}


