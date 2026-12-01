import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Divider, Grid,
  LinearProgress, Paper, Stack, TextField, Typography, Chip, alpha,
} from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import FlightTakeoffIcon from '@mui/icons-material/FlightTakeoff';
import BusinessIcon from '@mui/icons-material/Business';
import StorefrontIcon from '@mui/icons-material/Storefront';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { insuranceHealthApi, recommendationApi } from '../api/client';
import { InsuranceHealthResult } from '../types';

const categories = [
  {
    title: 'lifeInsurance',
    description: 'lifeInsuranceDescription',
    fact: 'Recommended: 10–15x annual income',
    icon: <FavoriteBorderIcon />,
    path: 'life',
    color: '#0F766E',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&q=80',
  },
  {
    title: 'healthInsurance',
    description: 'healthInsuranceDescription',
    fact: 'Medical costs rise ~14% every year',
    icon: <HealthAndSafetyIcon />,
    path: 'health',
    color: '#2563EB',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',
  },
  {
    title: 'motorInsurance',
    description: 'motorInsuranceDescription',
    fact: 'Third-party cover is mandatory by law',
    icon: <DirectionsCarIcon />,
    path: 'motor',
    color: '#D97706',
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80',
  },
  {
    title: 'travelInsurance',
    description: 'travelInsuranceDescription',
    fact: 'Covers overseas medical & trip delays',
    icon: <FlightTakeoffIcon />,
    path: 'travel',
    color: '#0891B2',
    image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80',
  },
  {
    title: 'propertyInsurance',
    description: 'propertyInsuranceDescription',
    fact: 'Protects structure & home contents',
    icon: <HomeWorkIcon />,
    path: 'property',
    color: '#DC2626',
    image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80',
  },
  {
    title: 'smeInsurance',
    description: 'smeInsuranceDescription',
    fact: 'Shields stock, office & liability risks',
    icon: <StorefrontIcon />,
    path: 'sme',
    color: '#7C3AED',
    image: 'https://images.unsplash.com/photo-150767979998c-c73779587ccf?w=800&q=80',
  },
  {
    title: 'corporateInsurance',
    description: 'corporateInsuranceDescription',
    fact: 'Group health, life & cyber protection',
    icon: <BusinessIcon />,
    path: 'corporate',
    color: '#475569',
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800&q=80',
  },
] as const;

type Estimate = {
  required_cover: number;
  coverage_gap: number;
  existing_cover: number;
  estimated_annual_budget: number;
};

const amount = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;

const DashboardPage: React.FC = () => {
  const { t, user } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    age: '', annual_income: '', monthly_expenses: '', monthly_emi: '',
    outstanding_loans: '', spouse_count: '0', children_count: '0',
    parent_dependents: '0', existing_life_cover: '',
  });
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [healthSummary, setHealthSummary] = useState<InsuranceHealthResult | null>(null);
  const [healthSummaryError, setHealthSummaryError] = useState('');
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    insuranceHealthApi.get()
      .then(({ data }) => {
        setHealthSummary(data);
        setHealthSummaryError('');
      })
      .catch((requestError: any) => {
        setHealthSummary(null);
        setHealthSummaryError(requestError.response?.data?.detail || t.insuranceHealthError);
      });
  }, [userId, t.insuranceHealthError]);

  useEffect(() => {
    if (!user) return;
    setValues({
      age: user.age == null ? '' : String(user.age),
      annual_income: user.annual_income == null ? '' : String(user.annual_income),
      monthly_expenses: user.monthly_expenses == null ? '' : String(user.monthly_expenses),
      monthly_emi: user.monthly_emi == null ? '' : String(user.monthly_emi),
      outstanding_loans: user.outstanding_loans == null ? '' : String(user.outstanding_loans),
      spouse_count: String(user.spouse_count || 0),
      children_count: String(user.children_count || 0),
      parent_dependents: String(user.parent_dependents || 0),
      existing_life_cover: user.existing_life_cover == null ? '' : String(user.existing_life_cover),
    });
  }, [user]);

  const updateValue = (field: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const estimateCover = async (event: React.FormEvent) => {
    event.preventDefault();
    if (Number(values.annual_income || 0) <= 0 && Number(values.monthly_expenses || 0) <= 0) {
      setError(t.calculatorIncomplete);
      setEstimate(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await recommendationApi.estimateLife({
        age: Number(values.age || 30),
        annual_income: Number(values.annual_income || 0),
        monthly_expenses: Number(values.monthly_expenses || 0),
        monthly_emi: Number(values.monthly_emi || 0),
        outstanding_loans: Number(values.outstanding_loans || 0),
        spouse_count: Number(values.spouse_count || 0),
        children_count: Number(values.children_count || 0),
        parent_dependents: Number(values.parent_dependents || 0),
        existing_life_cover: Number(values.existing_life_cover || 0),
        location_tier: user?.location_tier || 'Urban',
      });
      setEstimate(data);
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail || t.calculatorError);
    } finally {
      setLoading(false);
    }
  };

  const lifeCoveredPercent = healthSummary && healthSummary.required_hlv > 0
    ? Math.max(0, Math.min(100, ((healthSummary.required_hlv - healthSummary.coverage_gaps.life) / healthSummary.required_hlv) * 100))
    : 0;

  const firstName = user?.full_name?.split(' ')[0];

  const advisoryTools = [
    {
      title: 'Personalized Protection Roadmap',
      badge: 'Milestone Journey',
      description: 'Follow a phased 4-stage protection journey tailored to your age, income, and liabilities with actionable milestones and cost-of-delay calculations.',
      icon: <TimelineOutlinedIcon />,
      color: '#2563EB',
      cta: 'Explore My Roadmap',
      path: '/roadmap',
    },
    {
      title: 'Upload & Scan Policy PDF (RAG)',
      badge: 'PDF Policy Analyzer',
      description: 'Upload any insurance brochure or policy PDF to automatically spot hidden room-rent caps, mandatory co-pays, waiting periods, and ask questions.',
      icon: <FindInPageOutlinedIcon />,
      color: '#0891B2',
      cta: 'Upload & Analyze PDF',
      path: '/policy-analyzer',
    },
    {
      title: 'Check Scam Calls & Mis-Selling',
      badge: 'Fraud & Safety Center',
      description: 'Verify suspicious renewal messages, OTP requests, or agent promises with Azure OpenAI before paying a single rupee.',
      icon: <ShieldOutlinedIcon />,
      color: '#16A34A',
      cta: t.fraudChecker,
      path: '/fraud-checker',
    },
    {
      title: 'Personal AI Insurance Assistant',
      badge: 'AI Copilot',
      description: 'Ask plain-language questions like "Do I need critical illness cover?" or "Why was this plan suggested?" grounded in your exact profile.',
      icon: <SmartToyOutlinedIcon />,
      color: '#0F766E',
      cta: t.openCopilot,
      path: '/copilot',
    },
    {
      title: 'Future Cost Simulator (5–20 Years)',
      badge: 'Digital Twin',
      description: 'See how rising medical (10%/yr) and education (8%/yr) costs will shrink your current policy value over the next 5, 10, and 20 years.',
      icon: <MemoryOutlinedIcon />,
      color: '#7C3AED',
      cta: 'See Future Costs',
      path: '/digital-twin',
    },
    {
      title: 'Major Life Event Calculator',
      badge: 'Life Event Planner',
      description: 'Getting married, having a baby, or taking a home loan? Calculate exactly how much extra protection your family needs.',
      icon: <EventOutlinedIcon />,
      color: '#D97706',
      cta: 'Calculate Milestone',
      path: '/life-events',
    },
  ];

  return (
    <Layout>
      {/* ── 1. Visual Hero Banner ── */}
      <Box
        sx={{
          position: 'relative',
          borderRadius: 3.5,
          mb: 3.5,
          overflow: 'hidden',
          color: 'white',
          minHeight: { xs: 250, md: 290 },
          display: 'flex',
          alignItems: 'center',
          background:
            'linear-gradient(100deg, rgba(15,23,42,0.92) 0%, rgba(30,58,138,0.82) 55%, rgba(15,118,110,0.52) 100%), url(https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1400&q=85) center 42%/cover',
          boxShadow: '0 10px 30px rgba(15,23,42,0.12)',
        }}
      >
        <Box sx={{ p: { xs: 3, md: 5 }, maxWidth: 760, position: 'relative', zIndex: 1 }}>
          <Chip
            label="Unbiased Insurance Advisory & Protection Intelligence"
            size="small"
            sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: 'white', fontWeight: 700, mb: 1.5, backdropFilter: 'blur(4px)' }}
          />
          <Typography variant="h3" fontWeight={800} sx={{ fontSize: { xs: '1.75rem', md: '2.5rem' }, lineHeight: 1.18 }}>
            {firstName ? `${t.welcomeBack}, ${firstName} — Protect What Matters Most` : t.dashboardGreeting}
          </Typography>
          <Typography variant="body1" sx={{ mt: 1.25, color: 'rgba(255,255,255,0.88)', maxWidth: 620, lineHeight: 1.65 }}>
            {t.dashboardIntroduction}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
            <Button
              variant="contained"
              color="secondary"
              size="large"
              startIcon={<AutoAwesomeOutlinedIcon />}
              onClick={() => navigate('/recommendations')}
            >
              {t.recommendations}
            </Button>
            <Button
              variant="outlined"
              size="large"
              sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.65)', '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
              startIcon={<DescriptionOutlinedIcon />}
              onClick={() => navigate('/insurance-dna')}
            >
              {t.openDnaReport}
            </Button>
            <Button
              variant="text"
              size="large"
              sx={{ color: '#A7F3D0' }}
              startIcon={<TimelineOutlinedIcon />}
              onClick={() => navigate('/roadmap')}
            >
              {t.roadmapTitle}
            </Button>
          </Stack>
        </Box>
      </Box>

      {/* ── 2. Real Insurance Facts Strip (Helps First-Time Users Understand Why) ── */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          {
            stat: '14% p.a.',
            title: 'Medical Inflation in India',
            detail: 'A ₹5 Lakh hospital bill today can double in ~5–6 years — inadequate health cover drains life savings.',
          },
          {
            stat: '10–15x Income',
            title: 'Ideal Life Cover Rule (HLV)',
            detail: 'Your term life cover should replace family income, pay off loans, and fund children’s education.',
          },
          {
            stat: 'Check Before Buying',
            title: 'Avoid Hidden Room-Rent Caps',
            detail: 'A small room-rent sub-limit or 20% co-pay can cut your hospital claim payout by 30–50%.',
          },
        ].map((fact) => (
          <Grid item xs={12} md={4} key={fact.title}>
            <Card variant="outlined" sx={{ height: '100%', bgcolor: 'background.paper' }}>
              <CardContent sx={{ p: 2, display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 2,
                    bgcolor: (muiTheme) => alpha(muiTheme.palette.primary.main, 0.1),
                    color: 'primary.main',
                    display: 'flex',
                  }}
                >
                  <LightbulbOutlinedIcon fontSize="small" />
                </Box>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle2" fontWeight={800} color="primary.main">{fact.stat}</Typography>
                    <Typography variant="caption" fontWeight={700} color="text.primary">· {fact.title}</Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.4, lineHeight: 1.5 }}>
                    {fact.detail}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* ── 3. Your Live Protection Snapshot ── */}
      <Box sx={{ mb: 4.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'baseline' }} sx={{ mb: 2 }}>
          <Typography variant="h5" fontWeight={800}>{t.protectionSnapshot}</Typography>
          <Typography variant="caption" color="text.secondary">{t.healthScoreDisclaimer}</Typography>
        </Stack>

        <Grid container spacing={2.5}>
          <Grid item xs={12} md={4}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2.25 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                  <CircularProgress
                    variant="determinate"
                    value={100}
                    size={80}
                    thickness={5}
                    sx={{ color: 'action.hover', position: 'absolute' }}
                  />
                  <CircularProgress
                    variant="determinate"
                    value={healthSummary?.overall_score == null ? 0 : Math.max(0, Math.min(100, healthSummary.overall_score))}
                    size={80}
                    thickness={5}
                    sx={{ color: 'primary.main' }}
                  />
                  <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                    <Typography variant="h6" fontWeight={800}>
                      {healthSummary?.overall_score == null ? '—' : Math.round(healthSummary.overall_score)}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="overline" color="text.secondary">{t.overallInsuranceHealth}</Typography>
                  <Typography variant="subtitle1" fontWeight={800}>
                    {healthSummary?.overall_score == null ? t.dataUnavailable : t.overallReadiness}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {healthSummary
                      ? `${healthSummary.available_component_count}/${healthSummary.component_count} ${t.scoreInputsAvailable}`
                      : t.healthScoreError}
                  </Typography>
                  <Button size="small" endIcon={<ArrowForwardIcon />} sx={{ mt: 0.75, px: 0 }} onClick={() => navigate('/insurance-health')}>
                    {t.viewInsuranceHealth}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="overline" color="text.secondary">{t.lifeProtectionNeed}</Typography>
                    <Chip
                      size="small"
                      label={`${Math.round(lifeCoveredPercent)}% Covered`}
                      color={lifeCoveredPercent >= 80 ? 'success' : lifeCoveredPercent >= 40 ? 'warning' : 'error'}
                      variant="outlined"
                    />
                  </Stack>
                  <Typography variant="h5" fontWeight={800} color={healthSummary?.coverage_gaps.life ? 'error.main' : 'success.main'}>
                    {healthSummary ? amount(healthSummary.coverage_gaps.life) : t.dataUnavailable}
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={lifeCoveredPercent}
                    color={lifeCoveredPercent >= 80 ? 'success' : lifeCoveredPercent >= 40 ? 'warning' : 'error'}
                    sx={{ mt: 1.5, mb: 0.75, height: 7, borderRadius: 4 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    How much extra life cover your family needs to stay financially secure (HLV Gap).
                  </Typography>
                </Box>
                <Button size="small" endIcon={<ArrowForwardIcon />} sx={{ mt: 1, px: 0, alignSelf: 'flex-start' }} onClick={() => navigate('/insurance/life')}>
                  {t.findLifeCover}
                </Button>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                <Box>
                  <Typography variant="overline" color="text.secondary">{t.healthProtectionNeed}</Typography>
                  <Typography variant="h5" fontWeight={800} sx={{ mt: 0.25 }}>
                    {healthSummary ? amount(healthSummary.coverage_gaps.health) : t.dataUnavailable}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {t.healthProtectionScore}:{' '}
                    <strong>{healthSummary?.health_protection_score != null ? `${Math.round(healthSummary.health_protection_score)}/100` : t.dataUnavailable}</strong>
                  </Typography>
                </Box>
                <Stack direction="row" spacing={2} sx={{ mt: 1.5 }}>
                  <Button size="small" endIcon={<ArrowForwardIcon />} sx={{ px: 0 }} onClick={() => navigate('/insurance/health')}>
                    {t.startCategoryJourney}
                  </Button>
                  <Button size="small" sx={{ px: 0 }} onClick={() => navigate('/profile')}>
                    {t.myProfile}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        {healthSummaryError && <Alert severity="warning" sx={{ mt: 2 }}>{healthSummaryError}</Alert>}
      </Box>

      {/* ── Visual Graph: Household Financial Protection & HLV Breakdown ── */}
      {(() => {
        const userIncome = user?.annual_income || 1200000;
        const userLoans = user?.outstanding_loans || 2500000;
        const userExpenses = user?.monthly_expenses || 45000;
        const existingLife = user?.existing_life_cover || 5000000;
        const existingHealth = user?.existing_health_cover || 500000;

        const targetHLV = healthSummary?.required_hlv || (userIncome * 12);
        const incomeCorpus = Math.round(targetHLV * 0.55);
        const loanShield = userLoans;
        const milestoneCorpus = Math.round(targetHLV * 0.25);
        const healthCorpus = Math.max(1000000, userExpenses * 12 * 2);

        const totalShieldNeeded = incomeCorpus + loanShield + milestoneCorpus + healthCorpus;
        const totalCurrentShield = existingLife + existingHealth;
        const overallShieldPercent = totalShieldNeeded > 0 ? Math.min(100, Math.round((totalCurrentShield / totalShieldNeeded) * 100)) : 0;
        const totalGap = Math.max(0, totalShieldNeeded - totalCurrentShield);

        const pillars = [
          {
            title: 'Living Cost Replacement',
            subtitle: '10–15 Years Household Survival',
            needed: incomeCorpus,
            covered: Math.min(incomeCorpus, existingLife * 0.6),
            color: '#0F766E',
            actionPath: '/insurance/life',
          },
          {
            title: 'Debt & Loan Shield',
            subtitle: 'Home, Auto & Personal Liabilities',
            needed: loanShield,
            covered: Math.min(loanShield, Math.max(0, existingLife * 0.3)),
            color: '#D97706',
            actionPath: '/insurance/life',
          },
          {
            title: 'Children & Future Goals',
            subtitle: 'Higher Education & Milestones',
            needed: milestoneCorpus,
            covered: Math.min(milestoneCorpus, Math.max(0, existingLife * 0.1)),
            color: '#2563EB',
            actionPath: '/roadmap',
          },
          {
            title: 'Emergency Medical Shield',
            subtitle: 'Hospitalization & Critical Care',
            needed: healthCorpus,
            covered: Math.min(healthCorpus, existingHealth),
            color: '#DC2626',
            actionPath: '/insurance/health',
          },
        ];

        return (
          <Card
            variant="outlined"
            sx={{
              p: { xs: 2.5, md: 3 },
              mb: 4.5,
              borderRadius: 3,
              background: 'linear-gradient(180deg, rgba(248,250,252,0.9) 0%, rgba(255,255,255,1) 100%)',
              borderColor: 'divider',
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} sx={{ mb: 2.5 }}>
              <Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Typography variant="h6" fontWeight={800}>Household Protection & Coverage Split</Typography>
                  <Chip
                    label={`${overallShieldPercent}% Protected`}
                    size="small"
                    color={overallShieldPercent >= 75 ? 'success' : overallShieldPercent >= 40 ? 'warning' : 'error'}
                    sx={{ fontWeight: 800 }}
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Actuarial allocation of your required financial shield across survival expenses, debt liabilities, and health emergencies.
                </Typography>
              </Box>
              <Button
                variant="outlined"
                size="small"
                onClick={() => navigate('/roadmap')}
                endIcon={<ArrowForwardIcon />}
                sx={{ mt: { xs: 1.5, md: 0 }, alignSelf: { xs: 'flex-start', md: 'center' } }}
              >
                View Phased Roadmap
              </Button>
            </Stack>

            <Grid container spacing={3} alignItems="center">
              {/* Left Column: Visual Circular Gauge & Aggregate Metrics */}
              <Grid item xs={12} md={4}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 3,
                    borderRadius: 2.5,
                    textAlign: 'center',
                    bgcolor: 'background.paper',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <Box sx={{ position: 'relative', width: 140, height: 140, my: 1 }}>
                    <svg width="140" height="140" viewBox="0 0 140 140">
                      <circle cx="70" cy="70" r="56" fill="none" stroke="#E2E8F0" strokeWidth="12" />
                      <circle
                        cx="70"
                        cy="70"
                        r="56"
                        fill="none"
                        stroke={overallShieldPercent >= 75 ? '#10B981' : overallShieldPercent >= 40 ? '#F59E0B' : '#EF4444'}
                        strokeWidth="12"
                        strokeDasharray={351.85}
                        strokeDashoffset={351.85 - (351.85 * overallShieldPercent) / 100}
                        strokeLinecap="round"
                        transform="rotate(-90 70 70)"
                        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                      />
                    </svg>
                    <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                      <Box>
                        <Typography variant="h5" fontWeight={900}>
                          {overallShieldPercent}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Shielded
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Divider sx={{ width: '100%', my: 2 }} />

                  <Stack spacing={1} sx={{ width: '100%', textAlign: 'left' }}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="caption" color="text.secondary">Total Shield Needed:</Typography>
                      <Typography variant="caption" fontWeight={700}>{amount(totalShieldNeeded)}</Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="caption" color="text.secondary">Current Active Protection:</Typography>
                      <Typography variant="caption" fontWeight={700} color="success.main">{amount(totalCurrentShield)}</Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="caption" color="text.secondary">Unprotected Exposure (Gap):</Typography>
                      <Typography variant="caption" fontWeight={800} color={totalGap > 0 ? 'error.main' : 'success.main'}>
                        {totalGap > 0 ? amount(totalGap) : 'Zero Gap (Fully Covered)'}
                      </Typography>
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>

              {/* Right Column: 4 Pillar Distribution Bars */}
              <Grid item xs={12} md={8}>
                <Stack spacing={2}>
                  {pillars.map((pillar, idx) => {
                    const pillarPct = pillar.needed > 0 ? Math.min(100, Math.round((pillar.covered / pillar.needed) * 100)) : 100;
                    const pillarGap = Math.max(0, pillar.needed - pillar.covered);
                    return (
                      <Paper
                        key={idx}
                        variant="outlined"
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          transition: 'border-color 0.2s',
                          '&:hover': { borderColor: pillar.color },
                        }}
                      >
                        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 1 }}>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={800}>
                              {pillar.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {pillar.subtitle}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: { xs: 0.5, sm: 0 } }}>
                            <Chip
                              size="small"
                              label={`${pillarPct}% Covered`}
                              sx={{
                                fontWeight: 700,
                                bgcolor: alpha(pillar.color, 0.12),
                                color: pillar.color,
                              }}
                            />
                            <Button
                              size="small"
                              variant="text"
                              onClick={() => navigate(pillar.actionPath)}
                              sx={{ fontSize: '0.75rem', py: 0.25 }}
                            >
                              {pillarGap > 0 ? 'Fix Gap' : 'Review'}
                            </Button>
                          </Stack>
                        </Stack>

                        <LinearProgress
                          variant="determinate"
                          value={pillarPct}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            bgcolor: alpha(pillar.color, 0.15),
                            '& .MuiLinearProgress-bar': { bgcolor: pillar.color, borderRadius: 4 },
                          }}
                        />

                        <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.75 }}>
                          <Typography variant="caption" color="text.secondary">
                            Covered: <strong>{amount(pillar.covered)}</strong> of {amount(pillar.needed)}
                          </Typography>
                          <Typography variant="caption" color={pillarGap > 0 ? 'error.main' : 'success.main'} fontWeight={700}>
                            {pillarGap > 0 ? `Gap: ${amount(pillarGap)}` : 'Fully Protected ✅'}
                          </Typography>
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              </Grid>
            </Grid>
          </Card>
        );
      })()}

      {/* ── 4. Insurance Categories (With Visual Photography & Quick Facts) ── */}
      <Box sx={{ mb: 4.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h5" fontWeight={800}>{t.chooseInsuranceCategory}</Typography>
            <Typography variant="body2" color="text.secondary">
              Pick any insurance type to learn what it covers, risks of skipping it, and get tailored policy matches.
            </Typography>
          </Box>
          <Button size="small" variant="outlined" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/policies')} sx={{ mt: { xs: 1, sm: 0 }, alignSelf: 'flex-start' }}>
            {t.exploreInsuranceTypes}
          </Button>
        </Stack>

        <Grid container spacing={2.5}>
          {categories.map((category) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={category.path}>
              <Card
                variant="outlined"
                onClick={() => navigate(`/insurance/${category.path}`)}
                sx={{
                  height: '100%',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: 4,
                    borderColor: 'primary.main',
                  },
                }}
              >
                <Box sx={{ position: 'relative', height: 135, overflow: 'hidden' }}>
                  <Box
                    component="img"
                    src={category.image}
                    alt={t[category.title]}
                    loading="lazy"
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(15,23,42,0.05) 35%, rgba(15,23,42,0.72) 100%)',
                    }}
                  />
                  <Chip
                    label={category.fact}
                    size="small"
                    sx={{
                      position: 'absolute',
                      bottom: 10,
                      left: 10,
                      bgcolor: 'rgba(15,23,42,0.78)',
                      color: '#FFFFFF',
                      fontSize: '0.68rem',
                      backdropFilter: 'blur(4px)',
                    }}
                  />
                </Box>
                <CardContent sx={{ p: 2.25, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: 1.75,
                        bgcolor: alpha(category.color, 0.12),
                        color: category.color,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {category.icon}
                    </Box>
                    <Typography variant="subtitle1" fontWeight={750} lineHeight={1.2}>
                      {t[category.title]}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1, lineHeight: 1.55, mb: 1.5 }}>
                    {t[category.description]}
                  </Typography>
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'primary.main' }}>
                    <Typography variant="caption" fontWeight={700}>{t.startCategoryJourney}</Typography>
                    <ArrowForwardIcon sx={{ fontSize: 15 }} />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* ── 5. Understand & Plan Tools (Plain-Language Titles) ── */}
      <Box sx={{ mb: 4.5 }}>
        <Typography variant="h5" fontWeight={800} sx={{ mb: 0.5 }}>Interactive Advisory & Protection Tools</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Easy-to-understand calculators and scanners built to protect your family from under-insurance and hidden policy traps.
        </Typography>
        <Grid container spacing={2.5}>
          {advisoryTools.map((tool) => (
            <Grid item xs={12} sm={6} md={4} key={tool.path}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        bgcolor: alpha(tool.color, 0.12),
                        color: tool.color,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {tool.icon}
                    </Box>
                    <Chip label={tool.badge} size="small" variant="outlined" sx={{ fontSize: '0.7rem' }} />
                  </Stack>
                  <Typography variant="subtitle1" fontWeight={800}>{tool.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2, flexGrow: 1, lineHeight: 1.6 }}>
                    {tool.description}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => navigate(tool.path)}
                    sx={{ alignSelf: 'flex-start' }}
                  >
                    {tool.cta}
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* ── 6. Quick HLV Protection Estimator ── */}
      <Card id="life-cover-estimator" variant="outlined" sx={{ mb: 4 }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.75 }}>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: (muiTheme) => alpha(muiTheme.palette.primary.main, 0.12),
                color: 'primary.main',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <CalculateOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={800}>{t.lifeCoverCalculator}</Typography>
              <Typography variant="body2" color="text.secondary">{t.lifeCoverCalculatorDescription}</Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2.5 }} />

          <Box component="form" onSubmit={estimateCover}>
            <Grid container spacing={2}>
              {([
                ['age', t.age],
                ['annual_income', t.annualIncome],
                ['monthly_expenses', t.monthlyExpenses],
                ['monthly_emi', t.monthlyEmi],
                ['outstanding_loans', t.outstandingLoans],
                ['existing_life_cover', t.existingLifeCover],
                ['spouse_count', t.spouseCount],
                ['children_count', t.childrenCount],
                ['parent_dependents', t.parentDependents],
              ] as Array<[keyof typeof values, string]>).map(([field, label]) => (
                <Grid item xs={12} sm={6} md={4} key={field}>
                  <TextField
                    fullWidth
                    size="small"
                    label={label}
                    type="number"
                    value={values[field]}
                    onChange={updateValue(field)}
                    inputProps={{ min: field === 'age' ? 18 : 0, step: field === 'age' ? 1 : 'any' }}
                    required={field === 'age'}
                  />
                </Grid>
              ))}
            </Grid>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 2.5 }}>
              <Button type="submit" variant="contained" disabled={loading}>
                {loading ? <CircularProgress size={20} color="inherit" /> : t.calculateProtectionNeed}
              </Button>
              <Button variant="text" onClick={() => navigate('/profile')}>
                {t.myProfile}
              </Button>
            </Stack>
          </Box>

          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

          {estimate && (
            <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid', borderColor: 'divider' }}>
              <Grid container spacing={2}>
                {[
                  [t.estimatedLifeCover, amount(estimate.required_cover), 'primary.main'],
                  [t.existingLifeCover, amount(estimate.existing_cover), 'text.primary'],
                  [t.uncoveredLifeNeed, amount(estimate.coverage_gap), estimate.coverage_gap > 0 ? 'error.main' : 'success.main'],
                  [t.suggestedAnnualBudget, amount(estimate.estimated_annual_budget), 'secondary.main'],
                ].map(([label, value, color]) => (
                  <Grid item xs={12} sm={6} md={3} key={label}>
                    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2.5, p: 2, bgcolor: 'background.default' }}>
                      <Typography variant="caption" color="text.secondary">{label}</Typography>
                      <Typography variant="h6" fontWeight={800} sx={{ color, mt: 0.25 }}>{value}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
              <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1.5 }}>
                {t.calculatorEstimateDisclaimer}
              </Typography>
              <Button
                variant="outlined"
                size="small"
                endIcon={<ArrowForwardIcon />}
                sx={{ mt: 1.5 }}
                onClick={() => navigate('/insurance/life', {
                  state: {
                    initialValues: {
                      annual_income: Number(values.annual_income || 0),
                      dependents: Number(values.spouse_count || 0) + Number(values.children_count || 0) + Number(values.parent_dependents || 0),
                      outstanding_loans: Number(values.outstanding_loans || 0),
                      existing_life_cover: Number(values.existing_life_cover || 0),
                    },
                  },
                })}
              >
                {t.findLifeCover}
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* ── 7. Compact Catalog & Methodology Note ── */}
      <Alert severity="info" icon={<InfoOutlinedIcon />} variant="outlined" sx={{ borderRadius: 2.5 }}>
        <Typography variant="subtitle2" fontWeight={700}>{t.catalogDisclaimerTitle}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {t.catalogDisclaimer}
        </Typography>
      </Alert>
    </Layout>
  );
};

export default DashboardPage;
