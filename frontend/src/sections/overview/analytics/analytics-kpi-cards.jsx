'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';

import { Iconify } from 'src/components/iconify';
import { useSettingsContext } from 'src/components/settings';

// ----------------------------------------------------------------------

const KPI_DATA = [
  {
    title: 'Customer Satisfaction',
    value: '0',
    percentage: 0,
    icon: 'eva:star-fill',
  },
  {
    title: 'Order Fulfillment Rate',
    value: '0',
    percentage: 0,
    icon: 'eva:checkmark-circle-2-fill',
  },
  {
    title: 'Customer Retention Rate',
    value: '0',
    percentage: 0,
    icon: 'eva:people-fill',
  },
];

export function AnalyticsKpiCards() {
  const theme = useTheme();
  const settings = useSettingsContext();

  // State for KPI values
  const [kpis, setKpis] = useState({
    onTimeFulfillmentRate: 0,
    repeatCustomerRate: 0,
  });
  const [fulfillmentRate, setFulfillmentRate] = useState(0);

  useEffect(() => {
    async function fetchKpis() {
      try {
        const res = await fetch('/api/orders/advanced-kpis');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) setKpis(json.data);
        }
      } catch (e) {}
    }
    async function fetchOrderStats() {
      try {
        const res = await fetch('/api/orders/stats');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const { totalOrders, completedOrders } = json.data;
            if (totalOrders > 0) {
              setFulfillmentRate((completedOrders / totalOrders) * 100);
            } else {
              setFulfillmentRate(0);
            }
          }
        }
      } catch (e) {}
    }
    fetchKpis();
    fetchOrderStats();
  }, []);

  const getChartColors = () => {
    if (settings.primaryColor === 'default') {
      return [
        theme.palette.primary.dark,
        theme.palette.primary.main,
        theme.palette.primary.light,
        theme.palette.primary.lighter,
      ];
    }
    
    const colorMap = {
      cyan: theme.palette.cyan?.main || '#078DEE',
      purple: theme.palette.purple?.main || '#7635dc',
      blue: theme.palette.blue?.main || '#0C68E9',
      orange: theme.palette.orange?.main || '#fda92d',
      red: theme.palette.red?.main || '#FF3030',
      pink: theme.palette.pink?.main || '#E91E63',
      green: theme.palette.green?.main || '#00A76F',
    };
    
    return [colorMap[settings.primaryColor]];
  };

  const chartColors = getChartColors();
  const progressColor = chartColors[0];

  // KPIs (Order matters)
  const displayedKPIs = [
    {
      title: 'On-Time Fulfillment Rate',
      value: `${kpis.onTimeFulfillmentRate.toFixed(1) ?? 0}%`,
      percentage: Math.round(kpis.onTimeFulfillmentRate ?? 0),
      icon: 'eva:clock-fill',
    },
    {
      title: 'Order Fulfillment Rate',
      value: `${fulfillmentRate.toFixed(1)}%`,
      percentage: Math.round(fulfillmentRate),
      icon: 'eva:checkmark-circle-2-fill',
    },
    {
      title: 'Repeat Customer Rate',
      value: `${kpis.repeatCustomerRate.toFixed(1) ?? 0}%`,
      percentage: Math.round(kpis.repeatCustomerRate ?? 0),
      icon: 'eva:people-fill',
    },
  ];

  return (
    <Stack spacing={2}>
      {displayedKPIs.map((kpi, index) => (
        <Card
          key={index}
          sx={{
            p: 3,
            bgcolor: '#1E293B', // Dark blue background
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Background Icon */}
          <Box
            sx={{
              position: 'absolute',
              top: -20,
              right: -20,
              opacity: 0.1,
              transform: 'rotate(15deg)',
            }}
          >
            <Iconify icon={kpi.icon} width={120} height={120} />
          </Box>

          <Stack direction="row" alignItems="center" spacing={3}>
            {/* Circular Progress */}
            <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  background: `conic-gradient(${progressColor} ${kpi.percentage * 3.6}deg, rgba(255,255,255,0.1) 0deg)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <Box
                  sx={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    bgcolor: '#1E293B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography variant="h6" sx={{ color: progressColor, fontWeight: 700 }}>
                    {kpi.percentage}%
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* Content */}
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h3" sx={{ color: 'white', fontWeight: 700, mb: 0.5 }}>
                {kpi.value}
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                {kpi.title}
              </Typography>
            </Box>
          </Stack>
        </Card>
      ))}
    </Stack>
  );
} 