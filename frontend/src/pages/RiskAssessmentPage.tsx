import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Card, CardContent, CircularProgress, Grid, LinearProgress,
  Paper, Typography,
} from '@mui/material';
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import Layout from '../components/Layout/Navbar';
import { riskApi } from '../api/client';
import { ProfileRiskResult } from '../types';
import { useAuth } from '../context/AuthContext';

const FACTOR_LABELS: Record<string, 'riskAgeFactor' | 'riskDiseaseFactor' | 'riskLifestyleFactor' | 'riskFamilyFactor' | 'riskOccupationFactor'> = {
  age: 'riskAgeFactor',
  disease_history: 'riskDiseaseFactor',
  lifestyle: 'riskLifestyleFactor',
  family_history: 'riskFamilyFactor',
  occupation: 'riskOccupationFactor',
};

const RiskAssessmentPage: React.FC = () => {
  const { t } = useAuth();
  const [result, setResult] = useState<ProfileRiskResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    riskApi.assessProfile()
      .then(({ data }) => setResult(data))
      .catch(() => setError(t.riskProfileError))
      .finally(() => setLoading(false));
  }, [t.riskProfileError]);

  const chartData = useMemo(() => Object.entries(result?.factor_scores || {})
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
    .map(([key, score]) => ({
      name: t[FACTOR_LABELS[key] || 'riskAssessment'],
      score,
    })), [result, t]);

  const riskColor = result?.level === 'Critical Risk' || result?.level === 'High Risk'
    ? 'error.main'
    : result?.level === 'Moderate Risk' ? 'warning.main' : 'success.main';

  return (
    <Layout>
      <Typography variant="h5" fontWeight={800} mb={1}>{t.riskAssessment}</Typography>
      <Typography color="text.secondary" mb={3}>{t.riskAssessmentSubtitle}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? (
        <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
      ) : result ? (
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined" sx={{ height: '100%', borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" color="text.secondary">{t.riskProfileScore}</Typography>
                <Typography variant="h2" fontWeight={800} color={riskColor} sx={{ my: 1 }}>
                  {result.score == null ? t.notAvailable : Math.round(result.score)}
                </Typography>
                <Typography variant="h6" fontWeight={700}>{t[result.level === 'Low Risk' ? 'riskLowLabel' : result.level === 'Moderate Risk' ? 'riskModerateLabel' : result.level === 'High Risk' ? 'riskHighLabel' : result.level === 'Critical Risk' ? 'riskCriticalLabel' : 'riskInsufficientData']}</Typography>
                {result.score == null && <Alert severity="info" sx={{ mt: 2 }}>{t.riskAssessmentIncomplete}</Alert>}
                <Typography variant="caption" color="text.secondary" display="block" mt={3}>
                  {t.riskProfileCompleteness}: {Math.round(result.data_completeness * 100)}%
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={Math.max(0, Math.min(100, result.data_completeness * 100))}
                  sx={{ mt: 1, height: 8, borderRadius: 4 }}
                />
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={8}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: '100%' }}>
              <Typography variant="h6" fontWeight={700} mb={2}>{t.riskFactors}</Typography>
              {chartData.length ? (
                <Box sx={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <BarChart data={chartData} layout="vertical" margin={{ left: 16, right: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} />
                      <YAxis dataKey="name" type="category" width={150} />
                      <Tooltip formatter={(value: number) => [`${value.toFixed(0)}/100`, t.riskAssessment]} />
                      <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                        {chartData.map((item) => (
                          <Cell key={item.name} fill={item.score >= 81 ? '#c62828' : item.score >= 61 ? '#ef6c00' : item.score > 30 ? '#f9a825' : '#2e7d32'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Alert severity="info">{t.riskAssessmentIncomplete}</Alert>
              )}
              <Typography variant="caption" color="text.secondary">
                {t.profileGeneratedVisualization}
              </Typography>
            </Paper>
          </Grid>
          {result.top_risks.length > 0 && (
            <Grid item xs={12}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight={700} mb={1}>{t.topRiskFactors}</Typography>
                <Grid container spacing={2}>
                  {result.top_risks.map((item) => (
                    <Grid item xs={12} sm={6} md={4} key={item.factor}>
                      <Box>
                        <Box display="flex" justifyContent="space-between" mb={0.5}>
                          <Typography variant="body2">{t[FACTOR_LABELS[item.factor] || 'riskAssessment']}</Typography>
                          <Typography variant="body2" fontWeight={700}>{item.score.toFixed(0)}/100</Typography>
                        </Box>
                        <LinearProgress variant="determinate" value={item.score} color="error" />
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            </Grid>
          )}
        </Grid>
      ) : null}
    </Layout>
  );
};

export default RiskAssessmentPage;
