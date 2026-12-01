import React, { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Divider, Grid,
  Paper, Stack, Typography, Chip, LinearProgress
} from '@mui/material';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ShieldIcon from '@mui/icons-material/Shield';
import Layout from '../components/Layout/Navbar';
import { simulationApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const money = (val: number | null | undefined) =>
  val == null ? '—' : `₹${Math.round(val).toLocaleString('en-IN')}`;

const ScenarioColumn: React.FC<{
  title: string;
  badge: string;
  color: 'default' | 'primary' | 'error' | 'success';
  data: any;
}> = ({ title, badge, color, data }) => {
  if (!data) return null;
  const secPct = data.security_percentage || 0;

  return (
    <Card variant="outlined" sx={{ height: '100%', borderRadius: 3, borderColor: color === 'primary' ? 'primary.main' : 'divider', borderWidth: color === 'primary' ? 2 : 1 }}>
      <CardContent sx={{ p: 2.5 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
          <Typography variant="h6" fontWeight={700}>{title}</Typography>
          <Chip label={badge} color={color} size="small" sx={{ fontWeight: 600 }} />
        </Box>
        <Typography variant="h5" fontWeight={800} color={color === 'primary' ? 'primary.main' : 'text.primary'}>
          {money(data.total_coverage)}
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block" mb={2}>
          Total Family Cover Limit
        </Typography>

        <Box sx={{ mb: 2 }}>
          <Box display="flex" justifyContent="space-between" mb={0.5}>
            <Typography variant="caption" fontWeight={600}>Family Security Index</Typography>
            <Typography variant="caption" fontWeight={700}>{secPct}%</Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={secPct}
            color={secPct >= 80 ? 'success' : secPct >= 40 ? 'warning' : 'error'}
            sx={{ height: 8, borderRadius: 4 }}
          />
        </Box>

        <Divider sx={{ my: 1.5 }} />

        <Stack spacing={1.5}>
          <Box>
            <Typography variant="caption" color="text.secondary">Remaining Coverage Gap</Typography>
            <Typography variant="body2" fontWeight={700} color={data.coverage_gap > 0 ? 'error.main' : 'success.main'}>
              {data.coverage_gap > 0 ? money(data.coverage_gap) : 'Zero Gap (Fully Shielded)'}
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">Outstanding Loans Protection</Typography>
            <Typography variant="body2" fontWeight={600}>
              Funded: {money(data.outstanding_loans?.funded)} / {money(data.outstanding_loans?.total_liability)}
            </Typography>
            {data.outstanding_loans?.shortfall > 0 ? (
              <Typography variant="caption" color="error.main" display="block">
                Shortfall: {money(data.outstanding_loans?.shortfall)}
              </Typography>
            ) : (
              <Chip icon={<CheckCircleOutlineIcon sx={{ fontSize: 14 }} />} label="100% Protected" size="small" color="success" variant="outlined" sx={{ mt: 0.5, height: 20 }} />
            )}
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">Income Replacement Horizon</Typography>
            <Typography variant="body2" fontWeight={600}>
              {data.income_replacement?.years_sustained ?? 0} Years of Household Living Sustained
            </Typography>
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">Children Education Security</Typography>
            <Typography variant="body2" fontWeight={600}>
              Funded: {money(data.education_funding?.funded)} / {money(data.education_funding?.total_need)}
            </Typography>
            {data.education_funding?.shortfall > 0 && (
              <Typography variant="caption" color="error.main" display="block">
                Deficit: {money(data.education_funding?.shortfall)}
              </Typography>
            )}
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary">Emergency Reserve Buffer</Typography>
            <Typography variant="body2" fontWeight={600}>
              Funded: {money(data.emergency_reserve?.funded)} / {money(data.emergency_reserve?.total_need)}
            </Typography>
          </Box>

          <Box sx={{ p: 1.25, bgcolor: 'action.hover', borderRadius: 1.5 }}>
            <Typography variant="caption" color="text.secondary" display="block">Retirement Impact</Typography>
            <Typography variant="caption" fontWeight={600} color={secPct >= 80 ? 'success.main' : secPct >= 40 ? 'warning.main' : 'error.main'}>
              {data.retirement_impact}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
};

const FamilyImpactPage: React.FC = () => {
  const { t } = useAuth();
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSimulation = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await simulationApi.familyImpact();
      setResult(data);
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail || 'Failed to run family impact simulation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 1, md: 2 } }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
            color: 'white',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <FamilyRestroomIcon sx={{ fontSize: 36, color: '#ffd54f' }} />
            <Box>
              <Typography variant="h5" fontWeight={800}>Family Financial Impact Simulator</Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Compare your family financial stability across 3 real-world scenarios: Current Coverage, Recommended Plan, and Zero Insurance.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Box display="flex" gap={2} mb={3}>
          <Button variant="contained" size="large" disabled={loading} onClick={runSimulation} startIcon={<ShieldIcon />}>
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Run 3-Scenario Impact Simulation'}
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {result && (
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={4}>
              <ScenarioColumn
                title="Scenario 1: Current Coverage"
                badge="Your Status Quo"
                color="default"
                data={result.scenario_1 || result.scenario_a}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <ScenarioColumn
                title="Scenario 2: Recommended Plan"
                badge="Optimal Shield"
                color="primary"
                data={result.scenario_2 || result.scenario_b}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <ScenarioColumn
                title="Scenario 3: No Insurance"
                badge="Unprotected Risk"
                color="error"
                data={result.scenario_3 || {
                  total_coverage: 0,
                  coverage_gap: result.required_hlv,
                  security_percentage: 0,
                  outstanding_loans: { funded: 0, total_liability: result.loan_need, shortfall: result.loan_need },
                  income_replacement: { years_sustained: 0 },
                  education_funding: { funded: 0, total_need: result.education_need, shortfall: result.education_need },
                  emergency_reserve: { funded: 0, total_need: result.emergency_need, shortfall: result.emergency_need },
                  retirement_impact: "Severe Risk - Inadequate protection threatens entire retirement corpus",
                }}
              />
            </Grid>
          </Grid>
        )}
      </Box>
    </Layout>
  );
};

export default FamilyImpactPage;
