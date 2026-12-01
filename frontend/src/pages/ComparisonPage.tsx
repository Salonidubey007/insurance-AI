import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel,
  Grid, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography,
} from '@mui/material';
import {
  Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip,
} from 'recharts';
import Layout from '../components/Layout/Navbar';
import { compareApi, policyApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Policy } from '../types';

interface ComparisonItem {
  id: number;
  policy_name: string;
  provider: string;
  category: string;
  subcategory?: string | null;
  premium: number;
  coverage: number;
  claim_settlement_ratio?: number | null;
  network_hospitals?: number | null;
  waiting_period_days?: number | null;
  copay_percentage?: number | null;
  room_rent_limit_percentage?: number | null;
  restoration_benefit?: boolean | null;
  no_claim_bonus?: boolean | null;
  customer_service_score?: number | null;
  premium_paying_term_years?: number | null;
  policy_term_years?: number | null;
  maturity_benefit?: string | null;
  death_benefit?: string | null;
  tax_benefit?: string | null;
  policy_definition?: string | null;
  target_audience?: string | null;
  benefits?: string | null;
  eligibility_criteria?: string | null;
  description?: string | null;
  exclusions?: string | null;
  coverage_details?: string | null;
  covered_conditions?: string | null;
  riders?: string | null;
  min_entry_age?: number | null;
  max_entry_age?: number | null;
  family_coverage?: boolean | null;
  affordability_score?: number | null;
  risk_match_score?: number | null;
  benefit_count?: number | null;
  cheapest_premium: boolean;
  highest_coverage: boolean;
  best_csr: boolean;
}

const ComparisonPage: React.FC = () => {
  const { t } = useAuth();
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [comparison, setComparison] = useState<ComparisonItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingPolicies, setLoadingPolicies] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    policyApi.list({ limit: 100 })
      .then(({ data }) => setPolicies(data))
      .catch(() => setError(t.compareLoadError))
      .finally(() => setLoadingPolicies(false));
  }, [t.compareLoadError]);

  const selectedPolicies = policies.filter((policy) => selectedIds.includes(policy.id));
  const selectedCategory = selectedPolicies[0]?.category;
  const selectablePolicies = policies.filter(
    (policy) => !selectedCategory || policy.category === selectedCategory
  );
  const radarData = useMemo(() => {
    const metrics: Array<{
      label: string;
      getValue: (item: ComparisonItem) => number | null | undefined;
      lowerIsBetter?: boolean;
    }> = [
      { label: t.coverageLabel, getValue: (item) => item.coverage },
      { label: t.affordabilityFit, getValue: (item) => item.affordability_score },
      { label: t.csrLabel, getValue: (item) => item.claim_settlement_ratio },
      { label: t.benefitsLabel, getValue: (item) => item.benefit_count },
      { label: t.networkHospitals, getValue: (item) => item.network_hospitals },
      { label: t.riskMatching, getValue: (item) => item.risk_match_score },
    ];
    return metrics.flatMap((metric) => {
      const values = comparison
        .map((item) => metric.getValue(item))
        .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
      if (values.length < 2) return [];
      const low = Math.min(...values);
      const high = Math.max(...values);
      const row: Record<string, string | number> = { metric: metric.label };
      comparison.forEach((item) => {
        const value = metric.getValue(item);
        if (typeof value !== 'number' || !Number.isFinite(value)) return;
        const normalized = high === low
          ? 100
          : metric.lowerIsBetter
            ? ((high - value) / (high - low)) * 100
            : ((value - low) / (high - low)) * 100;
        row[`policy_${item.id}`] = Math.round(normalized);
      });
      return [row];
    });
  }, [comparison, t]);

  const togglePolicy = (policy: Policy) => {
    setError('');
    setComparison([]);
    if (selectedIds.includes(policy.id)) {
      setSelectedIds(selectedIds.filter((id) => id !== policy.id));
      return;
    }
    if (selectedIds.length >= 4) {
      setError(t.compareLimitError);
      return;
    }
    if (selectedCategory && selectedCategory !== policy.category) {
      setError(t.compareSameCategoryError);
      return;
    }
    setSelectedIds([...selectedIds, policy.id]);
  };

  const compare = async () => {
    if (selectedIds.length < 2) {
      setError(t.compareMinimumError);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await compareApi.compare(selectedIds);
      setComparison(data.policies);
    } catch {
      setError(t.compareLoadError);
    } finally {
      setLoading(false);
    }
  };

  const comparisonRows = [
    { label: t.categoryLabel, getValue: (item: ComparisonItem) => item.category },
    { label: t.subcategory, getValue: (item: ComparisonItem) => item.subcategory || t.notAvailable },
    { label: t.annualPremium, getValue: (item: ComparisonItem) => `₹${item.premium.toLocaleString('en-IN')}`, winner: 'cheapest_premium' },
    { label: t.coverageLabel, getValue: (item: ComparisonItem) => `₹${item.coverage.toLocaleString('en-IN')}`, winner: 'highest_coverage' },
    { label: t.csrLabel, getValue: (item: ComparisonItem) => item.claim_settlement_ratio != null ? `${item.claim_settlement_ratio}%` : t.notAvailable, winner: 'best_csr' },
    { label: t.networkHospitals, getValue: (item: ComparisonItem) => item.network_hospitals != null ? item.network_hospitals.toLocaleString() : t.notAvailable },
    { label: t.waitingPeriod, getValue: (item: ComparisonItem) => item.waiting_period_days == null ? t.notAvailable : item.waiting_period_days === 0 ? t.none : `${item.waiting_period_days} ${t.days}` },
    { label: t.copayPercentage, getValue: (item: ComparisonItem) => item.copay_percentage != null ? `${item.copay_percentage}%` : t.notAvailable },
    { label: t.roomRentLimit, getValue: (item: ComparisonItem) => item.room_rent_limit_percentage != null ? `${item.room_rent_limit_percentage}%` : t.notAvailable },
    { label: t.restorationBenefit, getValue: (item: ComparisonItem) => item.restoration_benefit == null ? t.notAvailable : item.restoration_benefit ? t.yes : t.no },
    { label: t.noClaimBonus, getValue: (item: ComparisonItem) => item.no_claim_bonus == null ? t.notAvailable : item.no_claim_bonus ? t.yes : t.no },
    { label: t.customerServiceScore, getValue: (item: ComparisonItem) => item.customer_service_score != null ? `${item.customer_service_score}/5` : t.notAvailable },
    { label: t.premiumPayingTerm, getValue: (item: ComparisonItem) => item.premium_paying_term_years != null ? `${item.premium_paying_term_years} ${t.years}` : t.notAvailable },
    { label: t.policyTenure, getValue: (item: ComparisonItem) => item.policy_term_years != null ? `${item.policy_term_years} ${t.years}` : t.notAvailable },
    { label: t.maturityBenefit, getValue: (item: ComparisonItem) => item.maturity_benefit || t.notAvailable },
    { label: t.deathBenefit, getValue: (item: ComparisonItem) => item.death_benefit || t.notAvailable },
    { label: t.taxBenefit, getValue: (item: ComparisonItem) => item.tax_benefit || t.notAvailable },
    { label: t.policyDefinitionTitle, getValue: (item: ComparisonItem) => item.policy_definition || t.notAvailable },
    { label: t.targetAudienceTitle, getValue: (item: ComparisonItem) => item.target_audience || t.notAvailable },
    { label: t.benefitsLabel, getValue: (item: ComparisonItem) => item.benefits || t.notAvailable },
    { label: t.eligibilityCriteria, getValue: (item: ComparisonItem) => item.eligibility_criteria || t.notAvailable },
    {
      label: t.entryAge,
      getValue: (item: ComparisonItem) => {
        if (item.min_entry_age != null || item.max_entry_age != null) {
          return `${item.min_entry_age ?? '—'}–${item.max_entry_age ?? '—'}`;
        }
        const range = item.eligibility_criteria?.match(
          /\bage(?:\s+range)?\s*:?\s*(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\b/i,
        );
        return range ? `${range[1]}–${range[2]}` : t.notAvailable;
      },
    },
    { label: t.description, getValue: (item: ComparisonItem) => item.description || t.notAvailable },
    { label: t.coverageDetails, getValue: (item: ComparisonItem) => item.coverage_details || t.notAvailable },
    { label: t.coveredConditions, getValue: (item: ComparisonItem) => item.covered_conditions || t.notAvailable },
    { label: t.exclusions, getValue: (item: ComparisonItem) => item.exclusions || t.notAvailable },
    { label: t.riders, getValue: (item: ComparisonItem) => item.riders || t.notAvailable },
    { label: t.familyCoverage, getValue: (item: ComparisonItem) => item.family_coverage == null ? t.notAvailable : item.family_coverage ? t.yes : t.no },
    { label: t.affordabilityFit, getValue: (item: ComparisonItem) => item.affordability_score == null ? t.notAvailable : `${item.affordability_score}/100` },
    { label: t.riskMatching, getValue: (item: ComparisonItem) => item.risk_match_score == null ? t.notAvailable : `${item.risk_match_score}/100` },
    { label: t.benefitCount, getValue: (item: ComparisonItem) => item.benefit_count == null ? t.notAvailable : item.benefit_count.toString() },
  ];

  return (
    <Layout>
      <Typography variant="h5" fontWeight={700} mb={1}>{t.compareTitle}</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>{t.compareDescription}</Typography>

      <Typography variant="caption" color="text.secondary" display="block" mb={2}>
        {t.policyCompareDetail}
      </Typography>
      {loadingPolicies ? (
        <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
      ) : policies.length < 2 ? (
        <Alert severity="info">{t.compareNeedsTwoPolicies}</Alert>
      ) : (
        <>
          <Grid container spacing={1}>
            {selectablePolicies.map((policy) => (
              <Grid item xs={12} sm={6} md={4} key={policy.id}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedIds.includes(policy.id)}
                        onChange={() => togglePolicy(policy)}
                        disabled={!selectedIds.includes(policy.id) && selectedIds.length >= 4}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2" fontWeight={700}>{policy.policy_name}</Typography>
                        <Typography variant="caption" color="text.secondary">{policy.category}</Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mr: 0 }}
                  />
                </Paper>
              </Grid>
            ))}
          </Grid>
          <Button variant="contained" sx={{ mt: 2, mb: 3 }} onClick={compare} disabled={loading}>
            {loading ? <CircularProgress size={20} color="inherit" /> : t.compareAction}
          </Button>
        </>
      )}

      {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
      {comparison.length > 0 && (
        <>
        <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={700} mb={0.5}>{t.compareRadarTitle}</Typography>
          <Typography variant="caption" color="text.secondary">{t.compareRadarNote}</Typography>
          {radarData.length >= 3 ? (
            <Box sx={{ width: '100%', height: 380, mt: 2 }}>
              <ResponsiveContainer>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  {comparison.map((item, index) => (
                    <Radar
                      key={item.id}
                      name={`${item.policy_name} · ${item.provider}`}
                      dataKey={`policy_${item.id}`}
                      stroke={['#1565c0', '#00897b', '#ef6c00', '#6a1b9a'][index % 4]}
                      fill={['#1565c0', '#00897b', '#ef6c00', '#6a1b9a'][index % 4]}
                      fillOpacity={0.12}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </Box>
          ) : (
            <Alert severity="info" sx={{ mt: 2 }}>{t.compareRadarUnavailable}</Alert>
          )}
        </Paper>
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t.compareAttribute}</TableCell>
                {comparison.map((item) => (
                  <TableCell key={item.id} sx={{ minWidth: 180 }}>
                    <Typography fontWeight={700}>{item.policy_name}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.provider}</Typography>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {comparisonRows
                .filter((row) => comparison.some((item) => row.getValue(item) !== t.notAvailable))
                .map(({ label, getValue, winner }) => (
                <TableRow key={label}>
                  <TableCell sx={{ fontWeight: 700 }}>{label}</TableCell>
                  {comparison.map((item) => (
                    <TableCell key={item.id}>
                      <Box display="flex" flexDirection="column" alignItems="flex-start" gap={0.75}>
                        <Typography variant="body2">{getValue(item)}</Typography>
                        {((winner === 'cheapest_premium' && item.cheapest_premium) ||
                          (winner === 'highest_coverage' && item.highest_coverage) ||
                          (winner === 'best_csr' && item.best_csr)) && (
                          <Chip size="small" color="success" label={t.compareHighlight} />
                        )}
                      </Box>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        </>
      )}
    </Layout>
  );
};

export default ComparisonPage;
