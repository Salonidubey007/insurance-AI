import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Divider, Grid,
  Paper, Stack, Typography, Chip, LinearProgress
} from '@mui/material';
import MemoryIcon from '@mui/icons-material/Memory';
import TimelineIcon from '@mui/icons-material/Timeline';
import InsightsIcon from '@mui/icons-material/Insights';
import Layout from '../components/Layout/Navbar';
import { simulationApi } from '../api/client';

const money = (val: number | null | undefined) =>
  val == null ? '—' : `₹${Math.round(val).toLocaleString('en-IN')}`;

const DigitalTwinPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    simulationApi.digitalTwin()
      .then((res: any) => setData(res.data))
      .catch((err: any) => setError(err.response?.data?.detail || 'Failed to generate Insurance Digital Twin simulation.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <Box sx={{ maxWidth: 1150, mx: 'auto', p: { xs: 1, md: 2 } }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #24243e 0%, #302b63 50%, #0f0c29 100%)',
            color: 'white',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <MemoryIcon sx={{ fontSize: 40, color: '#a8ff78' }} />
            <Box>
              <Typography variant="h5" fontWeight={800}>Insurance Digital Twin</Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Dynamic actuarial forward-projection of your future protection needs across 5, 10, 20 years and Retirement, compounding healthcare (10% p.a.) and education (8% p.a.) inflation.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        {loading && (
          <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
        )}

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {data && (
          <>
            <Grid container spacing={2.5} sx={{ mb: 4 }}>
              {data.simulations.map((sim: any, idx: number) => (
                <Grid item xs={12} sm={6} md={3} key={idx}>
                  <Card variant="outlined" sx={{ height: '100%', borderRadius: 3, p: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                        +{sim.horizon_years} Years
                      </Typography>
                      <Chip label={`Age ${sim.projected_age}`} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Status: <strong>{sim.status}</strong>
                    </Typography>

                    <Divider sx={{ my: 1.5 }} />

                    <Stack spacing={1.25}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Projected Living Cost / Year</Typography>
                        <Typography variant="body2" fontWeight={700}>{money(sim.projected_annual_living_cost)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Projected Healthcare Need</Typography>
                        <Typography variant="body2" fontWeight={700} color="secondary.main">{money(sim.projected_health_cover_need)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Required HLV Total Need</Typography>
                        <Typography variant="body2" fontWeight={700}>{money(sim.projected_hlv_requirement)}</Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Future Life Deficit Gap</Typography>
                        <Typography variant="body2" fontWeight={700} color="error.main">{money(sim.future_life_gap)}</Typography>
                      </Box>

                      <Box pt={0.5}>
                        <Box display="flex" justifyContent="space-between" mb={0.25}>
                          <Typography variant="caption">Life Adequacy</Typography>
                          <Typography variant="caption" fontWeight={700}>{sim.life_coverage_adequacy_pct}%</Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={sim.life_coverage_adequacy_pct}
                          color={sim.life_coverage_adequacy_pct >= 70 ? 'success' : sim.life_coverage_adequacy_pct >= 40 ? 'warning' : 'error'}
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                      </Box>
                    </Stack>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Card variant="outlined" sx={{ p: 2.5, borderRadius: 3, bgcolor: 'background.default' }}>
              <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                <InsightsIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>Digital Twin Forward Insights</Typography>
              </Box>
              <Stack spacing={1}>
                {data.twin_insights.map((insight: string, idx: number) => (
                  <Typography key={idx} variant="body2" color="text.secondary">
                    • {insight}
                  </Typography>
                ))}
              </Stack>
            </Card>
          </>
        )}
      </Box>
    </Layout>
  );
};

export default DigitalTwinPage;
