import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Chip, Button,
  CircularProgress, Alert, Accordion, AccordionSummary, AccordionDetails,
  Divider, Paper
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SecurityIcon from '@mui/icons-material/Security';
import Layout from '../components/Layout/Navbar';
import { recommendationApi, feedbackApi, policyApi } from '../api/client';
import { RecommendationScore, RecommendationResponse } from '../types';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CATEGORY_COLORS: Record<string, string> = {
  'Life Insurance': '#00897b',
  'Health Insurance': '#1565c0',
  'Motor Insurance': '#f57c00',
  'Travel Insurance': '#00838f',
  'Property Insurance': '#c62828',
  'Corporate Insurance': '#4527a0',
  'SME Insurance': '#5d4037',
  'Term Life': '#00897b',
  'Health': '#1565c0',
  'ULIP': '#00695c',
  'Pension': '#6a1b9a',
};
const CONFIDENCE_LABEL_KEY: Record<string, 'highConfidence' | 'mediumConfidence' | 'lowConfidence'> = {
  'High Confidence': 'highConfidence',
  'Medium Confidence': 'mediumConfidence',
  'Low Confidence': 'lowConfidence',
};
const AFFORDABILITY_BAND_KEY: Record<string, keyof typeof import('../locales/en.json')> = {
  Affordable: 'affordabilityAffordable',
  'Very comfortable': 'affordabilityVeryComfortable',
  Comfortable: 'affordabilityComfortable',
  Manageable: 'affordabilityManageable',
  Stretching: 'affordabilityStretching',
  'At budget limit': 'affordabilityAtLimit',
  'Within budget': 'affordabilityWithinBudget',
  'Over budget': 'affordabilityOverBudget',
  'High Burden': 'affordabilityHighBurden',
  'Very High Burden': 'affordabilityVeryHighBurden',
};
const RISK_LABEL_KEY: Record<string, 'riskLowLabel' | 'riskMediumLabel' | 'riskHighLabel'> = {
  'Low Risk': 'riskLowLabel',
  'Medium Risk': 'riskMediumLabel',
  'High Risk': 'riskHighLabel',
};

const RISK_COLOR: Record<string, 'success' | 'warning' | 'error'> = {
  'Low Risk': 'success',
  'Medium Risk': 'warning',
  'High Risk': 'error',
};

const RecommendationPage: React.FC = () => {
  const { addToCart, cart, language, t } = useAuth();
  const navigate = useNavigate();
  const [recData, setRecData] = useState<RecommendationResponse | null>(null);
  const [recs, setRecs] = useState<RecommendationScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackSent, setFeedbackSent] = useState<Record<number, string>>({});
  const [error, setError] = useState('');

  const fetchRecs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await recommendationApi.get({
        top_k: 10,
      });
      setRecData(data);
      setRecs(data.recommendations || []);
    } catch {
      setError(t.recommendationError);
    } finally {
      setLoading(false);
    }
  }, [t.recommendationError]);

  useEffect(() => {
    fetchRecs();
  }, [fetchRecs]);

  const sendFeedback = async (policyId: number, type: string) => {
    try {
      await feedbackApi.submit({ policy_id: policyId, feedback_type: type });
      setFeedbackSent((prev) => ({ ...prev, [policyId]: type }));
      if (type === 'purchase') {
        const { data } = await policyApi.getById(policyId);
        addToCart(data);
      }
    } catch {}
  };

  const inCart = (id: number) => cart.some((item) => item.policy.id === id);
  const scoreRows = (rec: RecommendationScore) => [
    ['goalAlignmentScore', rec.score_breakdown?.goal_alignment, 'goal_alignment'],
    ['profileSuitabilityScore', rec.score_breakdown?.profile_suitability, 'profile_suitability'],
    ['hlvAdequacyScore', rec.score_breakdown?.hlv_adequacy, 'hlv_adequacy'],
    ['coverageGapScore', rec.score_breakdown?.coverage_gap_closure, 'coverage_gap_closure'],
    ['affordabilityFit', rec.score_breakdown?.affordability, 'affordability'],
    ['financialResilienceScore', rec.score_breakdown?.financial_resilience, 'financial_resilience'],
    ['medicalSeverityScore', rec.score_breakdown?.medical_alignment, 'medical_alignment'],
    ['dependencyScore', rec.score_breakdown?.dependency_impact, 'dependency_impact'],
    ['providerQualityScore', rec.score_breakdown?.provider_quality, 'provider_quality'],
    ['productSafetyScore', rec.score_breakdown?.product_safety, 'product_safety'],
  ] as const;
  const scoreValue = (rec: RecommendationScore, fieldValue: number | null | undefined, key: string) => {
    const component = rec.explanation_factors?.[key];
    if (typeof component === 'number' && Number.isFinite(component)) return component;
    return typeof fieldValue === 'number' && Number.isFinite(fieldValue) ? fieldValue : null;
  };
  const hasUnavailableScores = recs.some((rec) =>
    scoreRows(rec).some(([, value, key]) => scoreValue(rec, value, key) === null)
  );
  const hasAllZeroScores = recs.some((rec) =>
    scoreRows(rec).every(([, value, key]) => scoreValue(rec, value, key) === 0)
  );

  return (
    <Layout>
      {/* ── Assurance Header Banner ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3.5 },
          mb: 3,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #0d47a1 0%, #1976d2 100%)',
          color: 'white',
        }}
      >
        <Box display="flex" alignItems="flex-start" gap={2}>
          <SecurityIcon sx={{ fontSize: 40, color: '#ffd54f', mt: 0.5 }} />
          <Box>
            <Typography variant="h5" fontWeight={800} gutterBottom>
              {t.adviceBannerTitle}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.95, maxWidth: 950, lineHeight: 1.6 }}>
              {t.adviceBannerSub}
            </Typography>
          </Box>
        </Box>

        {/* ── Financial Portfolio & HLV Gap Cards ── */}
        {recData && (
          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.12)', borderRadius: 2, backdropFilter: 'blur(4px)' }}>
                <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                  <FamilyRestroomIcon sx={{ fontSize: 20, color: '#ffe082' }} />
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                    {t.calculatedHlv}
                  </Typography>
                </Box>
                <Typography variant="h6" fontWeight={800}>
                  ₹{((recData.hlv || 0) / 100000).toFixed(1)} Lakhs
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: 11 }}>
                  {t.lifeNeedCaption}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.12)', borderRadius: 2, backdropFilter: 'blur(4px)' }}>
                <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                  <AccountBalanceWalletIcon sx={{ fontSize: 20, color: '#a5d6a7' }} />
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                    {t.disposableSurplus}
                  </Typography>
                </Box>
                <Typography variant="h6" fontWeight={800}>
                  ₹{((recData.disposable_surplus || 0) / 12).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/mo
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: 11 }}>
                  {t.surplusCaption}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.12)', borderRadius: 2, backdropFilter: 'blur(4px)' }}>
                <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                  <VerifiedUserIcon sx={{ fontSize: 20, color: '#90caf9' }} />
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                    {t.insuranceBudget}
                  </Typography>
                </Box>
                <Typography variant="h6" fontWeight={800}>
                  ₹{(recData.insurance_budget || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/yr
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: 11 }}>
                  {t.budgetCaption}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.12)', borderRadius: 2, backdropFilter: 'blur(4px)' }}>
                <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                  <HealthAndSafetyIcon sx={{ fontSize: 20, color: '#ffab91' }} />
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                    {t.lifeCoverGap}
                  </Typography>
                </Box>
                <Typography variant="h6" fontWeight={800} color="#ffcc80">
                  ₹{((recData.existing_life_gap || 0) / 100000).toFixed(1)} Lakhs
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8, fontSize: 11 }}>
                  {t.gapCaption}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        )}
        {recData?.hlv_breakdown && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1.5, opacity: 0.9 }}>
            {t.currentCost}: ₹{((recData.hlv_breakdown.current_education_cost_per_child || 0) / 100000).toFixed(1)}{' '}
            {t.lakh} · {t.projectedCost}: ₹
            {((recData.hlv_breakdown.projected_education_cost_per_child || 0) / 100000).toFixed(1)}{' '}
            {t.lakh} {t.afterYears.replace('{{years}}', String(recData.hlv_breakdown.education_years || 0))}.
          </Typography>
        )}
      </Paper>

      {/* Scoring weights are fixed in the advisory methodology. */}
      <Card sx={{ mb: 3, borderRadius: 2 }}>
        <CardContent sx={{ py: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
            <Typography variant="subtitle2" fontWeight={700}>{t.weightsTitle}</Typography>
            <Button variant="outlined" size="small" onClick={fetchRecs} disabled={loading}>
              {t.recalculate}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t.recommendationsHowWorkDescription}
          </Typography>
          {recData?.inflation_assumptions && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              {t.livingInflationAssumption}: {(recData.inflation_assumptions.living_inflation_rate * 100).toFixed(0)}% ·{' '}
              {t.educationInflationAssumption}: {(recData.inflation_assumptions.education_inflation_rate * 100).toFixed(0)}% ·{' '}
              {t.medicalInflationAssumption}: {(recData.inflation_assumptions.medical_inflation_rate * 100).toFixed(0)}%
            </Typography>
          )}
        </CardContent>
      </Card>

      {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
      {hasUnavailableScores && (
        <Alert severity="warning" sx={{ mb: 2 }}>{t.scoreDataUnavailable}</Alert>
      )}
      {hasAllZeroScores && (
        <Alert severity="warning" sx={{ mb: 2 }}>{t.allScoresZeroWarning}</Alert>
      )}

      {/* ── Recommendation Cards ── */}
      {loading ? (
        <Box textAlign="center" mt={6} py={6}>
          <CircularProgress size={50} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            {t.recommendationLoading}
          </Typography>
        </Box>
      ) : (
        recs.length === 0 ? (
          <Alert
            severity="info"
            action={<Button color="inherit" size="small" onClick={() => navigate('/profile')}>{t.completeProfile}</Button>}
          >
            {t.noEligibleRecommendations}
          </Alert>
        ) : <Grid container spacing={3}>
          {recs.map((rec, idx) => {
            const explanationText = language === 'hi' && rec.explanation_hindi ? rec.explanation_hindi : rec.explanation;
            const categoryBadgeColor = CATEGORY_COLORS[rec.category] || CATEGORY_COLORS[rec.subcategory || ''] || '#607d8b';
            const affordabilityScore = scoreValue(rec, rec.affordability_score, 'affordability');
            const finalScore = Number.isFinite(rec.final_score) ? rec.final_score : null;
            const confidenceLabel = CONFIDENCE_LABEL_KEY[rec.confidence_label] || 'lowConfidence';
            const affordabilityBand = rec.affordability_band
              ? AFFORDABILITY_BAND_KEY[rec.affordability_band]
              : undefined;

            return (
              <Grid item xs={12} key={rec.policy_id}>
                <Card
                  elevation={idx === 0 ? 3 : 1}
                  sx={{
                    borderRadius: 3,
                    border: idx === 0 ? '2px solid #1976d2' : '1px solid #e0e0e0',
                    transition: 'all 0.2s ease',
                    '&:hover': { boxShadow: 4 },
                  }}
                >
                  <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                    {/* Top Row: Ranks, Badges & Header */}
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2} mb={2}>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Box
                          sx={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            bgcolor: idx === 0 ? 'primary.main' : 'grey.200',
                            color: idx === 0 ? 'white' : 'text.primary',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 16,
                          }}
                        >
                          #{idx + 1}
                        </Box>
                        <Box>
                          <Box display="flex" alignItems="center" gap={1} mb={0.5} flexWrap="wrap">
                            <Chip
                              label={rec.subcategory || rec.category}
                              size="small"
                              sx={{
                                bgcolor: categoryBadgeColor + '20',
                                color: categoryBadgeColor,
                                fontWeight: 700,
                                fontSize: 11,
                              }}
                            />
                            {idx === 0 && <Chip label={t.bestMatch} size="small" color="primary" sx={{ fontWeight: 700 }} />}
                            {rec.claim_settlement_ratio != null && (
                              <Chip
                                icon={<VerifiedUserIcon sx={{ fontSize: 14 }} />}
                                label={`${rec.claim_settlement_ratio}% ${t.csrLabel}`}
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ fontWeight: 600, fontSize: 11 }}
                              />
                            )}
                            <Chip
                              label={t[RISK_LABEL_KEY[rec.policy_risk_label] || 'riskMediumLabel']}
                              size="small"
                              color={RISK_COLOR[rec.policy_risk_label] || 'default'}
                              variant="outlined"
                              sx={{ fontSize: 11 }}
                            />
                          </Box>
                          <Typography variant="h6" fontWeight={700} color="text.primary">
                            {rec.policy_name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" fontWeight={500}>
                            {rec.provider}
                          </Typography>
                          <Chip
                            size="small"
                            variant="outlined"
                            color="info"
                            label={`${t[confidenceLabel]} · ${Number.isFinite(rec.confidence_score) ? `${(rec.confidence_score * 100).toFixed(0)}%` : t.notAvailable}`}
                            sx={{ mt: 0.75 }}
                          />
                        </Box>
                      </Box>

                      {/* Score Metrics */}
                      <Box display="flex" gap={2} textAlign="right">
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {t.affordabilityFit}
                          </Typography>
                          <Typography variant="body2" fontWeight={700} color="success.main">
                            {affordabilityScore === null ? t.notAvailable : `${(affordabilityScore * 100).toFixed(0)}%`}
                          </Typography>
                          {affordabilityBand && (
                            <Typography variant="caption" color="text.secondary">
                              {t.affordabilityBand}: {t[affordabilityBand]}
                            </Typography>
                          )}
                        </Box>
                        <Box>
                          <Typography variant="caption" color="primary.main" fontWeight={700} display="block">{t.finalScore}</Typography>
                          <Typography variant="body2" fontWeight={800} color="primary.main">
                            {finalScore === null ? t.notAvailable : `${(finalScore * 100).toFixed(1)}%`}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>

                    <Grid container spacing={1} sx={{ mb: 2 }}>
                      {scoreRows(rec).map(([label, fieldValue, key]) => {
                        const value = scoreValue(rec, fieldValue, key);
                        return (
                        <Grid item xs={6} sm={3} md key={label}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {t[label]}
                            {recData?.scoring_weights[key] != null
                              ? ` · ${(recData.scoring_weights[key] * 100).toFixed(0)}%`
                              : ''}
                          </Typography>
                          <Typography variant="body2" fontWeight={700}>
                            {value === null ? t.notAvailable : `${(value * 100).toFixed(0)}%`}
                          </Typography>
                        </Grid>
                      );})}
                    </Grid>

                    {/* Quotation & Payment Structure Table */}
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        mb: 2.5,
                        borderRadius: 2,
                        bgcolor: 'background.default',
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase" display="block" mb={1.5}>
                        {t.quoteBreakdown}
                      </Typography>
                      <Grid container spacing={2}>
                        {/* 1. Premium */}
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">
                            {t.payAmount}
                          </Typography>
                          <Typography variant="h6" fontWeight={800} color="primary.main">
                            ₹{rec.premium.toLocaleString('en-IN')}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.annual}
                          </Typography>
                        </Grid>

                        {/* 2. Premium Paying Term */}
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">
                            {t.premiumPayingTerm}
                          </Typography>
                          <Typography variant="subtitle1" fontWeight={700}>
                          {rec.premium_paying_term_years == null ? t.notAvailable : `${rec.premium_paying_term_years} ${t.years}`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.premiumPayingTerm}
                          </Typography>
                        </Grid>

                        {/* 3. Total Policy Term */}
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">
                            {t.policyTenure}
                          </Typography>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {rec.policy_term_years == null ? t.notAvailable : `${rec.policy_term_years} ${t.years}`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.policyTenure}
                          </Typography>
                        </Grid>

                        {/* 4. Sum Assured / Coverage */}
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">
                            {t.guaranteedProtectionAmount}
                          </Typography>
                          <Typography variant="h6" fontWeight={800} color="success.dark">
                            ₹{(rec.coverage / 100000).toFixed(1)} {t.lakh}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.coverageSumAssured}
                          </Typography>
                        </Grid>
                      </Grid>

                      {/* Benefits & Deductions Breakdown */}
                      <Divider sx={{ my: 1.5 }} />
                      <Grid container spacing={1.5}>
                        {rec.maturity_benefit && (
                          <Grid item xs={12} md={6}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              <strong>{t.maturityBenefit}:</strong> {rec.maturity_benefit}
                            </Typography>
                          </Grid>
                        )}
                        {rec.death_benefit && (
                          <Grid item xs={12} md={6}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              <strong>{t.deathBenefit}:</strong> {rec.death_benefit}
                            </Typography>
                          </Grid>
                        )}
                        {rec.tax_benefit && (
                          <Grid item xs={12}>
                            <Typography variant="caption" color="primary.dark" display="block" sx={{ fontWeight: 600 }}>
                              <strong>{t.taxBenefit}:</strong> {rec.tax_benefit}
                            </Typography>
                          </Grid>
                        )}
                      </Grid>
                    </Paper>

                    {/* Policy Definition: What Does This Policy Actually Do? */}
                    {rec.policy_definition && (
                      <Box sx={{ mb: 2, p: 1.5, bgcolor: 'action.hover', borderRadius: 1.5, display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                        <InfoOutlinedIcon color="primary" sx={{ fontSize: 20, mt: 0.2 }} />
                        <Box>
                          <Typography variant="subtitle2" fontWeight={700} color="primary.dark" mb={0.2}>
                            {t.policyDefinitionTitle}
                          </Typography>
                          <Typography variant="body2" color="text.primary">
                            {rec.policy_definition}
                          </Typography>
                          {rec.target_audience && (
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                              <strong>{t.targetAudienceTitle}</strong> {rec.target_audience}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    )}

                    {/* Explanations Accordion (English / Hindi) */}
                    <Accordion elevation={0} sx={{ bgcolor: 'grey.50', borderRadius: 2, '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <HelpOutlineIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                            {t.whyRecommended}
                          </Typography>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails sx={{ pt: 0 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                          {explanationText}
                        </Typography>
                      </AccordionDetails>
                    </Accordion>

                    {/* Bottom Action Buttons */}
                    <Box display="flex" justifyContent="flex-end" alignItems="center" gap={1.5} sx={{ mt: 2.5 }}>
                      <Button
                        size="small"
                        startIcon={<ThumbUpIcon />}
                        variant={feedbackSent[rec.policy_id] === 'like' ? 'contained' : 'outlined'}
                        color="success"
                        onClick={() => sendFeedback(rec.policy_id, 'like')}
                      >
                        {t.like}
                      </Button>
                      <Button
                        size="small"
                        startIcon={<ThumbDownIcon />}
                        variant={feedbackSent[rec.policy_id] === 'dislike' ? 'contained' : 'outlined'}
                        color="error"
                        onClick={() => sendFeedback(rec.policy_id, 'dislike')}
                      >
                        {t.dislike}
                      </Button>
                      <Button
                        size="medium"
                        startIcon={inCart(rec.policy_id) ? <CheckCircleOutlineIcon /> : <ShoppingCartIcon />}
                        variant="contained"
                        color={inCart(rec.policy_id) ? 'success' : 'primary'}
                        onClick={() => sendFeedback(rec.policy_id, 'purchase')}
                        sx={{ px: 3, fontWeight: 700, borderRadius: 2 }}
                      >
                        {inCart(rec.policy_id) ? t.added : t.addToCart}
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Layout>
  );
};

export default RecommendationPage;
