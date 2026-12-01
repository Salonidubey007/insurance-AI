import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Grid, Stack, TextField, Typography,
} from '@mui/material';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import Layout from '../components/Layout/Navbar';
import { insuranceHealthApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { InsuranceHealthResult } from '../types';

const scoreLabel = (score: number | null, unavailable: string) =>
  score == null ? unavailable : `${Math.round(score)} / 100`;

const InsuranceHealthPage: React.FC = () => {
  const { t } = useAuth();
  const [result, setResult] = useState<InsuranceHealthResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retirementGap, setRetirementGap] = useState('');

  useEffect(() => {
    insuranceHealthApi.get()
      .then(({ data }) => setResult(data))
      .catch((requestError: any) => {
        setError(requestError.response?.data?.detail || t.insuranceHealthError);
      })
      .finally(() => setLoading(false));
  }, [t.insuranceHealthError]);

  const updateRetirementScore = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await insuranceHealthApi.get(Number(retirementGap));
      setResult(data);
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail || t.insuranceHealthError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
          <HealthAndSafetyIcon color="primary" />
          <Typography variant="h4" fontWeight={700}>{t.insuranceHealthTitle}</Typography>
        </Stack>
        <Typography color="text.secondary" sx={{ mb: 3 }}>{t.insuranceHealthDescription}</Typography>
        {loading && <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {result && (
          <>
            <Card variant="outlined" sx={{ mb: 2.5, borderRadius: 2.5 }}>
              <CardContent>
                <Typography variant="overline" color="text.secondary">{t.overallInsuranceHealth}</Typography>
                <Typography variant="h2" fontWeight={800} color="primary.main">
                  {scoreLabel(result.overall_score, t.dataUnavailable)}
                </Typography>
                <Typography color="text.secondary">
                  {t.healthScoreComponents}: {result.available_component_count}/{result.component_count}
                </Typography>
              </CardContent>
            </Card>
            <Grid container spacing={2}>
              {([
                [t.lifeProtectionScore, result.life_protection_score],
                [t.healthProtectionScore, result.health_protection_score],
                [t.retirementScore, result.retirement_score],
                [t.emergencyFundScore, result.emergency_fund_score],
              ] as Array<[string, number | null]>).map(([label, score]) => (
                <Grid item xs={12} sm={6} key={label}>
                  <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }}>
                    <CardContent>
                      <Typography variant="subtitle1" fontWeight={700}>{label}</Typography>
                      <Typography variant="h5" color="primary.main" fontWeight={700}>
                        {scoreLabel(score, t.dataUnavailable)}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
            <Box component="form" onSubmit={updateRetirementScore} sx={{ mt: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
                <TextField
                  type="number"
                  label={t.retirementGapInput}
                  helperText={t.retirementGapHelper}
                  value={retirementGap}
                  onChange={(event) => setRetirementGap(event.target.value)}
                  inputProps={{ min: 0, step: 'any' }}
                  required
                  sx={{ minWidth: { sm: 340 } }}
                />
                <Button type="submit" variant="outlined" disabled={loading} sx={{ mt: { sm: 0.5 } }}>
                  {t.updateRetirementScore}
                </Button>
              </Stack>
            </Box>
            <Alert severity="info" sx={{ mt: 2.5 }}>
              {t.healthScoreDisclaimer}
            </Alert>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              {t.healthScoreMethod}
            </Typography>
          </>
        )}
      </Box>
    </Layout>
  );
};

export default InsuranceHealthPage;
