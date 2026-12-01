import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  Grid, LinearProgress, List, ListItem, ListItemIcon, ListItemText, Paper,
  Stack, Typography, alpha,
} from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import HealthAndSafetyOutlinedIcon from '@mui/icons-material/HealthAndSafetyOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout/Navbar';
import { simulationApi } from '../api/client';

const money = (val: number | null | undefined) =>
  val == null ? '—' : `₹${Math.round(val).toLocaleString('en-IN')}`;

const RoadmapPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    simulationApi.roadmap()
      .then((res: any) => setData(res.data))
      .catch((err: any) => setError(err.response?.data?.detail || 'Failed to generate Protection Roadmap.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <Box sx={{ maxWidth: 1150, mx: 'auto' }}>
        {/* Hero Banner */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, md: 4 },
            mb: 3.5,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #0F766E 100%)',
            color: 'white',
          }}
        >
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={8}>
              <Chip
                label="LIFELONG PROTECTION PLANNING"
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: 'white', fontWeight: 700, mb: 1.5 }}
              />
              <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1.2 }}>
                Personalized Protection Roadmap
              </Typography>
              <Typography variant="body1" sx={{ mt: 1, opacity: 0.9, maxWidth: 640, lineHeight: 1.6 }}>
                A step-by-step financial protection roadmap structured around your life stages. Learn what to buy now, what to add next year, and how to avoid being underinsured as your family grows.
              </Typography>
            </Grid>

            {data && (
              <Grid item xs={12} md={4}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 2.5,
                    bgcolor: 'rgba(255,255,255,0.1)',
                    borderColor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  <Typography variant="caption" sx={{ opacity: 0.85, fontWeight: 700 }}>
                    ROADMAP PROGRESS
                  </Typography>
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ my: 0.5 }}>
                    <Typography variant="h4" fontWeight={800}>
                      {data.completion_pct}%
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.85 }}>
                      Age {data.current_age}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={data.completion_pct}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      bgcolor: 'rgba(255,255,255,0.2)',
                      '& .MuiLinearProgress-bar': { bgcolor: '#34D399' },
                    }}
                  />
                  <Typography variant="caption" sx={{ display: 'block', mt: 1, opacity: 0.85 }}>
                    Target Life: <strong>{money(data.total_recommended_life)}</strong> · Health: <strong>{money(data.total_recommended_health)}</strong>
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </Paper>

        {loading && (
          <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
        )}

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {data && (
          <Stack spacing={4}>
            {/* Cost of Delay Notice */}
            <Alert
              severity="info"
              icon={<LightbulbOutlinedIcon />}
              variant="outlined"
              sx={{ borderRadius: 2.5, bgcolor: (theme) => alpha(theme.palette.info.main, 0.04) }}
            >
              <Typography variant="subtitle2" fontWeight={800}>Why Timing Matters in Insurance Planning</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {data.cost_of_delay_note} Term insurance premiums lock in at your entry age for the entire 30–40 year policy term. Delaying leaves you vulnerable to sudden medical diagnoses that can make getting covered impossible or prohibitively expensive.
              </Typography>
            </Alert>

            {/* Stage-by-Stage Roadmap Cards */}
            <Box>
              <Typography variant="h5" fontWeight={800} gutterBottom>
                Your 4-Stage Lifelong Protection Journey
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Each stage addresses a specific financial vulnerability — from replacing lost salary to ringfencing retirement savings.
              </Typography>

              <Stack spacing={3}>
                {data.milestones.map((m: any) => {
                  const isActionRequired = m.status === 'Action Required' || m.status === 'Pending Action';
                  const isCompleted = m.status === 'Completed';

                  return (
                    <Card
                      key={m.stage_id}
                      variant="outlined"
                      sx={{
                        borderRadius: 3,
                        borderColor: isActionRequired ? 'warning.main' : isCompleted ? 'success.main' : 'divider',
                        borderWidth: isActionRequired ? 2 : 1,
                        transition: 'box-shadow 180ms ease',
                        '&:hover': { boxShadow: 3 },
                      }}
                    >
                      <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
                        {/* Milestone Top Row */}
                        <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={1.5} mb={2}>
                          <Box display="flex" alignItems="center" gap={1.5}>
                            <Box
                              sx={{
                                width: 44,
                                height: 44,
                                borderRadius: 2,
                                bgcolor: isActionRequired
                                  ? (theme) => alpha(theme.palette.warning.main, 0.12)
                                  : isCompleted
                                  ? (theme) => alpha(theme.palette.success.main, 0.12)
                                  : (theme) => alpha(theme.palette.primary.main, 0.1),
                                color: isActionRequired ? 'warning.main' : isCompleted ? 'success.main' : 'primary.main',
                                display: 'grid',
                                placeItems: 'center',
                                fontWeight: 800,
                              }}
                            >
                              {m.stage_id}
                            </Box>
                            <Box>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Typography variant="h6" fontWeight={800}>
                                  {m.phase}
                                </Typography>
                                <Chip label={`Year ${m.year} · Age ${m.target_age}`} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                              </Stack>
                              <Typography variant="body2" color="text.secondary">
                                {m.tagline}
                              </Typography>
                            </Box>
                          </Box>

                          <Chip
                            label={m.status}
                            color={isActionRequired ? 'warning' : isCompleted ? 'success' : 'default'}
                            variant={isActionRequired ? 'filled' : 'outlined'}
                            sx={{ fontWeight: 700 }}
                          />
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        {/* Milestone Targets Row */}
                        <Grid container spacing={2} sx={{ mb: 2.5 }}>
                          {m.target_life_cover > 0 && (
                            <Grid item xs={12} sm={4}>
                              <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                                <Typography variant="caption" color="text.secondary">Target Life Cover</Typography>
                                <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                                  {money(m.target_life_cover)}
                                </Typography>
                              </Box>
                            </Grid>
                          )}
                          {m.target_health_cover > 0 && (
                            <Grid item xs={12} sm={4}>
                              <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                                <Typography variant="caption" color="text.secondary">Target Health Cover</Typography>
                                <Typography variant="subtitle1" fontWeight={800} color="secondary.main">
                                  {money(m.target_health_cover)}
                                </Typography>
                              </Box>
                            </Grid>
                          )}
                          {m.estimated_monthly_budget && (
                            <Grid item xs={12} sm={4}>
                              <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
                                <Typography variant="caption" color="text.secondary">Estimated Budget</Typography>
                                <Typography variant="subtitle1" fontWeight={800}>
                                  {m.estimated_monthly_budget}
                                </Typography>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        {/* Why Now & Risk */}
                        <Grid container spacing={2} sx={{ mb: 2.5 }}>
                          {m.why_now && (
                            <Grid item xs={12} md={6}>
                              <Box sx={{ p: 2, borderRadius: 2, bgcolor: (theme) => alpha(theme.palette.success.main, 0.05), height: '100%' }}>
                                <Typography variant="caption" fontWeight={700} color="success.main" display="block">
                                  WHY THIS STAGE IS CRITICAL NOW:
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.6 }}>
                                  {m.why_now}
                                </Typography>
                              </Box>
                            </Grid>
                          )}
                          {m.consequence_of_delay && (
                            <Grid item xs={12} md={6}>
                              <Box sx={{ p: 2, borderRadius: 2, bgcolor: (theme) => alpha(theme.palette.error.main, 0.05), height: '100%' }}>
                                <Typography variant="caption" fontWeight={700} color="error.main" display="block">
                                  CONSEQUENCE OF IGNORING / DELAYING:
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.6 }}>
                                  {m.consequence_of_delay}
                                </Typography>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        {/* Action Steps */}
                        <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={{ mb: 1 }}>
                          RECOMMENDED ACTION STEPS:
                        </Typography>
                        <List disablePadding sx={{ mb: 2 }}>
                          {m.actions.map((act: string, idx: number) => (
                            <ListItem key={idx} disableGutters sx={{ alignItems: 'flex-start', py: 0.5 }}>
                              <ListItemIcon sx={{ minWidth: 28, mt: 0.3 }}>
                                {isCompleted ? (
                                  <CheckCircleOutlineIcon color="success" fontSize="small" />
                                ) : (
                                  <RadioButtonUncheckedIcon color="action" fontSize="small" />
                                )}
                              </ListItemIcon>
                              <ListItemText primary={act} primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }} />
                            </ListItem>
                          ))}
                        </List>

                        {/* CTA */}
                        {m.cta_label && m.cta_path && (
                          <Box display="flex" justifyContent="flex-end" sx={{ mt: 1 }}>
                            <Button
                              variant={isActionRequired ? 'contained' : 'outlined'}
                              size="small"
                              endIcon={<ArrowForwardIcon />}
                              onClick={() => navigate(m.cta_path)}
                            >
                              {m.cta_label}
                            </Button>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </Stack>
            </Box>

            {/* Life Milestone Simulation Callout */}
            <Card variant="outlined" sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.03) }}>
              <CardContent sx={{ p: 3 }}>
                <Grid container spacing={2.5} alignItems="center">
                  <Grid item xs={12} md={8}>
                    <Typography variant="h6" fontWeight={800}>
                      Planning a Major Life Event Soon?
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.6 }}>
                      Marriage, childbirth, taking a home loan, or changing jobs will instantly change your Human Life Value and required insurance corpus. Simulate any milestone in seconds.
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={4} sx={{ textAlign: { md: 'right' } }}>
                    <Button variant="contained" onClick={() => navigate('/life-events')}>
                      Open Life Event Planner
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Stack>
        )}
      </Box>
    </Layout>
  );
};

export default RoadmapPage;
