"use client";

import { useEffect } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // Log the error to an error reporting service if needed
    // eslint-disable-next-line no-console
    console.error('UI crashed with error:', error);
  }, [error]);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
      <Stack spacing={2} alignItems="center" textAlign="center">
        <Typography variant="h4">Something went wrong</Typography>
        <Typography variant="body2" color="text.secondary">
          The page failed to load due to an unexpected error. You can try again.
        </Typography>
        <Button variant="contained" color="primary" onClick={() => reset?.()}>
          Retry
        </Button>
      </Stack>
    </Box>
  );
}


