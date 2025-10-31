'use client';

import { m } from 'framer-motion';
import { useState, useCallback, useEffect } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import SvgIcon from '@mui/material/SvgIcon';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { varHover } from 'src/components/animate';
import { Scrollbar } from 'src/components/scrollbar';
import { CustomTabs } from 'src/components/custom-tabs';
import { usePopover, CustomPopover } from 'src/components/custom-popover';

import { NotificationItem } from './notifications-drawer/notification-item';
import announcementsApi from 'src/services/announcements';

// ----------------------------------------------------------------------

const TABS = [
  {
    value: 'all',
    label: 'All',
    count: 0,
  },
  {
    value: 'unread',
    label: 'Unread',
    count: 0,
  },
  {
    value: 'archived',
    label: 'Archived',
    count: 0,
  },
];

// Empty notifications data - will be populated from database
const MOCK_NOTIFICATIONS = [];

const TYPE_ICONS = {
  info: 'eva:info-fill',
  warning: 'eva:alert-triangle-fill',
  maintenance: 'eva:settings-fill',
  security: 'eva:shield-fill',
};

export function NotificationsPopover({ sx, ...other }) {
  const theme = useTheme();
  const popover = usePopover();

  const [currentTab, setCurrentTab] = useState('unread');
  const [announcements, setAnnouncements] = useState([]);
  // Track ids of read announcements in localStorage
  const [readIds, setReadIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('ann_read') || '[]'));
    } catch { return new Set(); }
  });

  // Modal state
  const [viewing, setViewing] = useState(null); // current notification opened

  const openModal = (notification) => {
    // Mark as read immediately
    markOneRead(notification.id);
    setViewing(notification);
  };
  const closeModal = () => setViewing(null);

  useEffect(() => {
    (async () => {
      const data = await announcementsApi.listSystemAnnouncements();
      setAnnouncements(Array.isArray(data) ? data : []);
    })();
  }, []);

  // announcements mapped to notification-items
  const notifications = announcements.map(a => ({
    id: a.id,
    title: a.title,
    createdAt: a.created_at,
    isUnRead: !readIds.has(a.id),
    type: 'announcement',
  }));

  // Tabs: all, unread computed from notifications
  const tabValue = currentTab;
  const filtered =
    tabValue === 'unread' ? notifications.filter(n => n.isUnRead) :
    tabValue === 'archived' ? notifications.filter(n => readIds.has(n.id)) :
    notifications;

  const totalUnRead = notifications.filter(n => n.isUnRead).length;

  // Mark all as read
  const handleMarkAllAsRead = () => {
    const allIds = announcements.map(a => a.id);
    const newRead = new Set([...readIds, ...allIds]);
    setReadIds(newRead);
    localStorage.setItem('ann_read', JSON.stringify(Array.from(newRead)));
  };
  // Mark single as read (unused, but helpful for future per-item click)
  const markOneRead = (id) => {
    if (!readIds.has(id)) {
      const newRead = new Set([...readIds, id]);
      setReadIds(newRead);
      localStorage.setItem('ann_read', JSON.stringify(Array.from(newRead)));
    }
  };

  const handleChangeTab = useCallback((event, newValue) => {
    setCurrentTab(newValue);
  }, []);

  const renderHead = (
    <Stack direction="row" alignItems="center" sx={{ py: 2, px: 2, minHeight: 68 }}>
      <Typography variant="h6" sx={{ flexGrow: 1 }}>
        Announcements
      </Typography>
      {!!totalUnRead && (
        <Tooltip title="Mark all as read">
          <IconButton color="primary" onClick={handleMarkAllAsRead}>
            <Iconify icon="eva:done-all-fill" />
          </IconButton>
        </Tooltip>
      )}
      {/* No settings for now */}
    </Stack>
  );

  const renderTabs = (
    <CustomTabs variant="fullWidth" value={currentTab} onChange={handleChangeTab}>
      <Tab value="all" label={`All`} />
      <Tab value="unread" label={`Unread`} />
      <Tab value="archived" label={`Read`} />
    </CustomTabs>
  );

  const renderList = (
    <Scrollbar sx={{ height: 400 }}>
      <Box component="ul" sx={{ p: 0, m: 0, listStyle: 'none' }}>
        {filtered.length === 0 ? (
          <Box sx={{ textAlign: 'center', color: 'text.secondary', p: 5 }}>
            <Typography variant="body2">No announcements found.</Typography>
          </Box>
        ) : (
          filtered.map(notification => (
            <Box component="li" key={notification.id} sx={{ display: 'flex' }}>
              <NotificationItem notification={notification} onClick={() => openModal(notification)} />
            </Box>
          ))
        )}
      </Box>
    </Scrollbar>
  );

  // Modal to view an announcement
  const renderModal = (
    <Dialog open={!!viewing} onClose={closeModal} maxWidth="xs" fullWidth>
      {viewing && (
        <>
          <DialogTitle>
            <Box display="flex" alignItems="center" gap={1}>
              <Iconify icon={TYPE_ICONS[viewing.type||'info']|| TYPE_ICONS.info} width={24} />
              <span>{viewing.title}</span>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{color:'text.secondary'}} gutterBottom>
              {viewing.createdAt ? new Date(viewing.createdAt).toLocaleString() : ''}
            </Typography>
            {viewing.message && viewing.message !== viewing.title && (
              <Typography variant="body1" sx={{ mt: 2 }}>
                {viewing.message}
              </Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={closeModal} variant="contained" fullWidth autoFocus>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );

  return (
    <>
      <IconButton
        component={m.button}
        whileTap="tap"
        whileHover="hover"
        variants={varHover(1.05)}
        onClick={popover.onOpen}
        sx={sx}
        {...other}
      >
        <Badge badgeContent={totalUnRead} color="error">
          <SvgIcon>
            {/* https://icon-sets.iconify.design/solar/bell-bing-bold-duotone/ */}
            <path
              fill="currentColor"
              d="M18.75 9v.704c0 .845.24 1.671.692 2.374l1.108 1.723c1.011 1.574.239 3.713-1.52 4.21a25.794 25.794 0 0 1-14.06 0c-1.759-.497-2.531-2.636-1.52-4.21l1.108-1.723a4.393 4.393 0 0 0 .693-2.374V9c0-3.866 3.022-7 6.749-7s6.75 3.134 6.75 7"
              opacity="0.5"
            />
            <path
              fill="currentColor"
              d="M12.75 6a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0zM7.243 18.545a5.002 5.002 0 0 0 9.513 0c-3.145.59-6.367.59-9.513 0"
            />
          </SvgIcon>
        </Badge>
      </IconButton>

      <CustomPopover
        open={popover.open}
        anchorEl={popover.anchorEl}
        onClose={popover.onClose}
        slotProps={{
          paper: {
            sx: {
              mt: 1.5,
              ml: 0.75,
              width: 400,
              maxHeight: 600,
            },
          },
        }}
      >
        {renderHead}
        {renderTabs}
        {renderList}
        <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
          <Button fullWidth size="large" disabled>
            View all
          </Button>
        </Box>
      </CustomPopover>
      {renderModal}
    </>
  );
} 