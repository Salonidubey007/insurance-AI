import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  Grid, LinearProgress, Tab, Tabs, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import Layout from '../components/Layout/Navbar';
import { policyApi, riskApi } from '../api/client';
import { Policy, ProfileRiskResult } from '../types';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';

interface PolicyRisk {
  overall_score: number;
  overall_label: string;
  risk_factors: Array<{ factor: string; detail: string; severity: string }>;
  verdict: string;
}

const PROFILE_RISK_LABELS: Record<string, 'riskAgeFactor' | 'riskDiseaseFactor' | 'riskLifestyleFactor' | 'riskFamilyFactor' | 'riskOccupationFactor'> = {
  age: 'riskAgeFactor',
  disease_history: 'riskDiseaseFactor',
  lifestyle: 'riskLifestyleFactor',
  family_history: 'riskFamilyFactor',
  occupation: 'riskOccupationFactor',
};

const PROFILE_RISK_LEVELS: Record<string, 'riskLowLabel' | 'riskModerateLabel' | 'riskHighLabel' | 'riskCriticalLabel' | 'riskInsufficientData'> = {
  'Low Risk': 'riskLowLabel',
  'Moderate Risk': 'riskModerateLabel',
  'High Risk': 'riskHighLabel',
  'Critical Risk': 'riskCriticalLabel',
  'Insufficient Data': 'riskInsufficientData',
};

interface Affordability {
  annual_premium: number;
  annual_income: number | null;
  premium_ratio: number | null;
  score: number | null;
  category: string;
}

const splitItems = (value?: string | null) =>
  value ? value.split(/[;\n]+/).map((item) => item.trim()).filter(Boolean) : [];

const PolicyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, cart, t } = useAuth();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [risk, setRisk] = useState<PolicyRisk | null>(null);
  const [profileRisk, setProfileRisk] = useState<ProfileRiskResult | null>(null);
  const [affordability, setAffordability] = useState<Affordability | null>(null);
  const [loading, setLoading] = useState(true);
  const [riskError, setRiskError] = useState('');
  const [profileRiskError, setProfileRiskError] = useState('');
  const [affordabilityError, setAffordabilityError] = useState('');
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) {
      setLoading(false);
      return;
    }
    let active = true;
    policyApi.getById(Number(id))
      .then(({ data }) => {
        if (active) setPolicy(data);
      })
      .catch(() => {
        if (active) setPolicy(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    riskApi.assess(Number(id))
      .then(({ data }) => {
        if (active) setRisk(data);
      })
      .catch(() => {
        if (active) setRiskError(t.riskAssessmentUnavailable);
      });
    riskApi.assessProfile()
      .then(({ data }) => {
        if (active) setProfileRisk(data);
      })
      .catch(() => {
        if (active) setProfileRiskError(t.riskAssessmentUnavailable);
      });
    riskApi.assessAffordability(Number(id))
      .then(({ data }) => {
        if (active) setAffordability(data);
      })
      .catch(() => {
        if (active) setAffordabilityError(t.affordabilityUnavailable);
      });
    return () => { active = false; };
  }, [id, t.affordabilityUnavailable, t.riskAssessmentUnavailable]);

  const benefits = useMemo(() => splitItems(policy?.benefits), [policy?.benefits]);
  const coverageItems = useMemo(() => splitItems(policy?.coverage_details), [policy?.coverage_details]);
  const exclusions = useMemo(() => splitItems(policy?.exclusions), [policy?.exclusions]);
  const riders = useMemo(() => splitItems(policy?.riders), [policy?.riders]);
  const inCart = Boolean(policy && cart.some((item) => item.policy.id === policy.id));
  const eligibilityAgeRange = policy?.eligibility_criteria?.match(
    /\bage(?:\s+range)?\s*:?\s*(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\b/i,
  );
  const entryAge = policy?.min_entry_age != null || policy?.max_entry_age != null
    ? `${policy.min_entry_age ?? '—'}–${policy.max_entry_age ?? '—'}`
    : eligibilityAgeRange
      ? `${eligibilityAgeRange[1]}–${eligibilityAgeRange[2]}`
      : t.notAvailable;
  const journeyCategory = policy ? (
    policy.category.toLowerCase().startsWith('health') ? 'health'
      : policy.category.toLowerCase().startsWith('life') ? 'life'
        : policy.category.toLowerCase().startsWith('motor') ? 'motor'
          : policy.category.toLowerCase().startsWith('travel') ? 'travel'
            : policy.category.toLowerCase().startsWith('property') ? 'property'
              : policy.category.toLowerCase().startsWith('sme') ? 'sme'
                : 'corporate'
  ) : 'health';

  const summary = (label: string, value: React.ReactNode) => (
    <Grid item xs={6} sm={3} key={label}>
      <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
      <Typography variant="subtitle1" fontWeight={700}>{value}</Typography>
    </Grid>
  );

  return (
    <Layout>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/policies')} sx={{ mb: 2 }}>
        {t.policyExplorer}
      </Button>
      {loading ? (
        <Box display="flex" justifyContent="center" py={8}><CircularProgress /></Box>
      ) : !policy ? (
        <Alert severity="error">{t.policyLoadError}</Alert>
      ) : (
        <>
          <Card variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Box display="flex" justifyContent="space-between" gap={2} flexWrap="wrap">
                <Box>
                  <Chip label={policy.subcategory || policy.category} color="primary" size="small" sx={{ mb: 1 }} />
                  <Typography variant="h4" fontWeight={800}>{policy.policy_name}</Typography>
                  <Typography color="text.secondary">{policy.provider}</Typography>
                </Box>
                <Box display="flex" gap={1} flexWrap="wrap">
                  <Button
                    variant="outlined"
                    startIcon={<AutoAwesomeOutlinedIcon />}
                    onClick={() => navigate(`/insurance/${journeyCategory}?policyId=${policy.id}`)}
                  >
                    {t.personalizeForPolicy}
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<ShoppingCartIcon />}
                    color={inCart ? 'success' : 'primary'}
                    onClick={() => addToCart(policy)}
                  >
                    {inCart ? t.addedToCart : t.addToCart}
                  </Button>
                </Box>
              </Box>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                {summary(t.annualPremium, `₹${policy.premium.toLocaleString('en-IN')}`)}
                {summary(t.coverageSumAssured, `₹${policy.coverage.toLocaleString('en-IN')}`)}
                {summary(t.csrLabel, policy.claim_settlement_ratio == null ? t.notAvailable : `${policy.claim_settlement_ratio}%`)}
                {summary(t.waitingPeriod, policy.waiting_period_days == null ? t.notAvailable : `${policy.waiting_period_days} ${t.days}`)}
              </Grid>
            </CardContent>
          </Card>

          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
              <Tab label={t.overview} />
              <Tab label={t.coverageLabel} />
              <Tab label={t.benefitsLabel} />
              <Tab label={t.exclusions} />
              <Tab label={t.riskAssessment} />
              <Tab label={t.affordabilityTab} />
            </Tabs>
            <CardContent sx={{ p: { xs: 2, md: 3 }, minHeight: 280 }}>
              {tab === 0 && (
                <Box>
                  <Typography variant="body1" mb={2}>{policy.description || t.notAvailable}</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">{t.eligibilityCriteria}</Typography>
                      <Typography>{policy.eligibility_criteria || t.notAvailable}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">{t.entryAge}</Typography>
                      <Typography>
                        {entryAge}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">{t.policyDefinitionTitle}</Typography>
                      <Typography>{policy.policy_definition || t.notAvailable}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">{t.targetAudienceTitle}</Typography>
                      <Typography>{policy.target_audience || t.notAvailable}</Typography>
                    </Grid>
                  </Grid>
                </Box>
              )}
              {tab === 1 && (
                <Box>
                  <Typography variant="body2" color="text.secondary" mb={2}>
                    {policy.coverage_details || t.notAvailable}
                  </Typography>
                  {coverageItems.map((item) => <Typography key={item} sx={{ mb: 1 }}>• {item}</Typography>)}
                </Box>
              )}
              {tab === 2 && (
                <Box>
                  {benefits.length ? benefits.map((item) => <Typography key={item} sx={{ mb: 1 }}>• {item}</Typography>) : <Typography color="text.secondary">{t.notAvailable}</Typography>}
                  {riders.length > 0 && (
                    <Box mt={3}>
                      <Typography variant="subtitle2" fontWeight={700}>{t.riders}</Typography>
                      {riders.map((item) => <Typography key={item} sx={{ mt: 1 }}>• {item}</Typography>)}
                    </Box>
                  )}
                </Box>
              )}
              {tab === 3 && (
                <Box>
                  {exclusions.length ? exclusions.map((item) => <Typography key={item} sx={{ mb: 1 }}>• {item}</Typography>) : <Typography color="text.secondary">{t.notAvailable}</Typography>}
                </Box>
              )}
              {tab === 4 && (
                <Box>
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" fontWeight={700} mb={1}>{t.riskProfileScore}</Typography>
                    {profileRiskError ? (
                      <Alert severity="warning">{profileRiskError}</Alert>
                    ) : profileRisk ? (
                      <>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} sm={4}>
                            <Typography variant="h4" fontWeight={800}>
                              {profileRisk.score == null ? t.notAvailable : `${Math.round(profileRisk.score)}/100`}
                            </Typography>
                            <Typography color="text.secondary">
                              {t[PROFILE_RISK_LEVELS[profileRisk.level] || 'riskInsufficientData']}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={8}>
                            <Typography variant="body2" color="text.secondary" mb={1}>
                              {t.riskProfileCompleteness}: {Math.round(profileRisk.data_completeness * 100)}%
                            </Typography>
                            <LinearProgress
                              variant="determinate"
                              value={Math.max(0, Math.min(100, profileRisk.data_completeness * 100))}
                            />
                          </Grid>
                        </Grid>
                        {profileRisk.top_risks.length > 0 && (
                          <Box mt={2}>
                            <Typography variant="subtitle2" fontWeight={700} mb={1}>{t.topRiskFactors}</Typography>
                            <Grid container spacing={1}>
                              {profileRisk.top_risks.map((factor) => (
                                <Grid item xs={12} sm={6} key={factor.factor}>
                                  <Box sx={{ p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                                    <Typography fontWeight={700}>
                                      {t[PROFILE_RISK_LABELS[factor.factor] || 'riskAssessment']}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {factor.score.toFixed(0)}/100
                                    </Typography>
                                  </Box>
                                </Grid>
                              ))}
                            </Grid>
                          </Box>
                        )}
                        <Button size="small" sx={{ mt: 1 }} onClick={() => navigate('/risk-assessment')}>
                          {t.viewFullRiskAssessment}
                        </Button>
                      </>
                    ) : (
                      <CircularProgress size={24} />
                    )}
                  </Box>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" fontWeight={700} mb={1}>{t.policyRiskScore}</Typography>
                  {riskError && <Alert severity="warning" sx={{ mb: 2 }}>{riskError}</Alert>}
                  {risk ? (
                    <>
                      <Typography variant="h6" fontWeight={700} mb={1}>{t.policyRiskScore}: {risk.overall_score}/100 · {risk.overall_label}</Typography>
                      <Typography color="text.secondary" mb={2}>{risk.verdict}</Typography>
                      {risk.risk_factors.map((factor) => (
                        <Box key={factor.factor} sx={{ p: 1.5, mb: 1, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                          <Typography fontWeight={700}>{factor.factor}</Typography>
                          <Typography variant="body2" color="text.secondary">{factor.detail}</Typography>
                        </Box>
                      ))}
                    </>
                  ) : !riskError ? <CircularProgress size={24} /> : null}
                </Box>
              )}
              {tab === 5 && (
                <Box>
                  {affordabilityError && <Alert severity="warning" sx={{ mb: 2 }}>{affordabilityError}</Alert>}
                  {affordability ? (
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="caption" color="text.secondary">{t.annualPremium}</Typography>
                        <Typography variant="h6" fontWeight={700}>₹{affordability.annual_premium.toLocaleString('en-IN')}</Typography>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="caption" color="text.secondary">{t.annualIncome}</Typography>
                        <Typography variant="h6" fontWeight={700}>
                          {affordability.annual_income == null ? t.notAvailable : `₹${affordability.annual_income.toLocaleString('en-IN')}`}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="caption" color="text.secondary">{t.affordabilityFit}</Typography>
                        <Typography variant="h6" fontWeight={700}>
                          {affordability.score == null ? t.notAvailable : `${affordability.score.toFixed(0)}/100 · ${t[affordability.category === 'Affordable' ? 'affordabilityAffordable' : affordability.category === 'Comfortable' ? 'affordabilityComfortable' : affordability.category === 'Manageable' ? 'affordabilityManageable' : affordability.category === 'Stretching' ? 'affordabilityStretching' : affordability.category === 'High Burden' ? 'affordabilityHighBurden' : 'affordabilityVeryHighBurden']}`}
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" color="text.secondary">
                          {affordability.premium_ratio == null ? t.affordabilityNeedsIncome : `${(affordability.premium_ratio * 100).toFixed(2)}% ${t.incomeUsedForPremium}`}
                        </Typography>
                      </Grid>
                    </Grid>
                  ) : !affordabilityError ? <CircularProgress size={24} /> : null}
                </Box>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Layout>
  );
};

export default PolicyDetailPage;
