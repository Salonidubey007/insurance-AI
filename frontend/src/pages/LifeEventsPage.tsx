import React, { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Divider, Grid,
  MenuItem, Paper, Select, Stack, TextField, Typography, Chip, List, ListItem, ListItemIcon, ListItemText
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Layout from '../components/Layout/Navbar';
import { simulationApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EVENTS = [
  { key: 'marriage', label: '💍 Marriage' },
  { key: 'child_birth', label: '👶 Child Birth' },
  { key: 'home_purchase', label: '🏠 Home Purchase' },
  { key: 'retirement', label: '🏖️ Retirement' },
  { key: 'business_startup', label: '🚀 Business Startup' },
  { key: 'job_change', label: '💼 Job Change' },
  { key: 'relocation', label: '📍 Relocation' },
];

const money = (val: number | null | undefined) =>
  val == null ? '—' : `₹${Math.round(val).toLocaleString('en-IN')}`;

const LifeEventsPage: React.FC = () => {
  const { t } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState('marriage');
  const [loanAmount, setLoanAmount] = useState('5000000');
  const [salaryHike, setSalaryHike] = useState('30');
  const [locationTier, setLocationTier] = useState('Metro');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSimulate = async () => {
    setLoading(true);
    setError('');
    try {
      const params: any = {};
      if (selectedEvent === 'home_purchase') params.new_loan_amount = Number(loanAmount);
      if (selectedEvent === 'job_change') params.salary_increase_pct = Number(salaryHike);
      if (selectedEvent === 'relocation') params.new_location_tier = locationTier;

      const { data } = await simulationApi.lifeEvents(selectedEvent, params);
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to simulate life event.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1100, mx: 'auto', p: { xs: 1, md: 2 } }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
            color: 'white',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <EventIcon sx={{ fontSize: 36, color: '#ffd54f' }} />
            <Box>
              <Typography variant="h5" fontWeight={800}>Life Event Protection Planning Engine</Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Simulate how key milestones (marriage, child birth, home loans, retirement) alter your Human Life Value, healthcare limits, and coverage gaps.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Card variant="outlined" sx={{ p: 2.5, mb: 3, borderRadius: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>Select Milestone Event</Typography>
              <Select
                fullWidth
                size="small"
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
              >
                {EVENTS.map((e) => (
                  <MenuItem key={e.key} value={e.key}>{e.label}</MenuItem>
                ))}
              </Select>
            </Grid>

            {selectedEvent === 'home_purchase' && (
              <Grid item xs={12} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>New Home Loan Amount (₹)</Typography>
                <TextField fullWidth size="small" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} />
              </Grid>
            )}

            {selectedEvent === 'job_change' && (
              <Grid item xs={12} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>Salary Increase (%)</Typography>
                <TextField fullWidth size="small" value={salaryHike} onChange={(e) => setSalaryHike(e.target.value)} />
              </Grid>
            )}

            {selectedEvent === 'relocation' && (
              <Grid item xs={12} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>New City Tier</Typography>
                <Select fullWidth size="small" value={locationTier} onChange={(e) => setLocationTier(e.target.value)}>
                  <MenuItem value="Metro">Metro</MenuItem>
                  <MenuItem value="Urban">Urban</MenuItem>
                  <MenuItem value="Semi Urban">Semi Urban</MenuItem>
                  <MenuItem value="Rural">Rural</MenuItem>
                </Select>
              </Grid>
            )}

            <Grid item xs={12} sm={selectedEvent === 'marriage' || selectedEvent === 'child_birth' || selectedEvent === 'retirement' || selectedEvent === 'business_startup' ? 8 : 4}>
              <Box display="flex" justifyContent={{ xs: 'flex-start', sm: 'flex-end' }} pt={{ sm: 2.5 }}>
                <Button variant="contained" size="large" onClick={handleSimulate} disabled={loading} startIcon={<TrendingUpIcon />}>
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Simulate Event Impact'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Card>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {result && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={7}>
              <Card variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: '100%' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Actuarial Impact Summary: {result.event_title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {result.impact_summary}
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="caption" color="text.secondary">Pre-Event Required HLV</Typography>
                      <Typography variant="h6" fontWeight={700}>{money(result.baseline.required_hlv)}</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: 'primary.main', bgcolor: 'primary.50' }}>
                      <Typography variant="caption" color="primary.main" fontWeight={600}>Post-Event Required HLV</Typography>
                      <Typography variant="h6" fontWeight={800} color="primary.main">{money(result.post_event.required_hlv)}</Typography>
                      <Typography variant="caption" color="error.main" fontWeight={600}>
                        +{money(result.delta.hlv_change)} increase
                      </Typography>
                    </Paper>
                  </Grid>

                  <Grid item xs={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="caption" color="text.secondary">Current Coverage Gap</Typography>
                      <Typography variant="h6" fontWeight={700} color="error.main">{money(result.baseline.coverage_gap)}</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={6}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: 'error.main' }}>
                      <Typography variant="caption" color="error.main">New Coverage Gap Deficit</Typography>
                      <Typography variant="h6" fontWeight={800} color="error.main">{money(result.post_event.coverage_gap)}</Typography>
                      <Typography variant="caption" color="error.dark">
                        +{money(result.delta.gap_change)} gap expansion
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </Card>
            </Grid>

            <Grid item xs={12} md={5}>
              <Card variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: '100%', bgcolor: 'background.default' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Personalized Action Plan
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                  Recommended adjustments to preserve family financial resilience:
                </Typography>
                <List disablePadding>
                  {result.actionable_recommendations.map((action: string, i: number) => (
                    <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', mb: 1.5 }}>
                      <ListItemIcon sx={{ minWidth: 28, mt: 0.5 }}>
                        <CheckCircleOutlineIcon color="primary" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={action} primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }} />
                    </ListItem>
                  ))}
                </List>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>
    </Layout>
  );
};

export default LifeEventsPage;
