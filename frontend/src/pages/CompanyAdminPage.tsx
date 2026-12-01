import React, { useCallback, useEffect, useState } from 'react';
import {
  Box, Typography, Button, TextField, Dialog, DialogTitle,
  DialogContent, DialogActions, Table, TableHead, TableRow,
  TableCell, TableBody, Chip, IconButton, Alert, CircularProgress,
  MenuItem, Grid, Paper,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import Layout from '../components/Layout/Navbar';
import { insurerApi, policyApi } from '../api/client';
import { Policy } from '../types';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  'Life Insurance', 'Health Insurance', 'Motor Insurance', 'Travel Insurance',
  'Property Insurance', 'Corporate Insurance', 'SME Insurance',
];

const emptyForm = {
  policy_name: '', provider: '', category: 'Health Insurance',
  subcategory: '', premium: '', coverage: '', claim_settlement_ratio: '',
  network_hospitals: '', waiting_period_days: '', copay_percentage: '',
  room_rent_limit_percentage: '', restoration_benefit: '', no_claim_bonus: '',
  customer_service_score: '', premium_paying_term_years: '', policy_term_years: '',
  maturity_benefit: '', death_benefit: '', tax_benefit: '', policy_definition: '',
  target_audience: '', benefits: '', eligibility_criteria: '', description: '',
  exclusions: '', coverage_details: '', covered_conditions: '', riders: '',
  min_entry_age: '', max_entry_age: '', family_coverage: '',
};

interface Submission {
  id: number;
  policy_id?: number;
  policy_data: { policy_name?: string };
  status: 'pending' | 'approved' | 'rejected';
  review_notes?: string;
  created_at: string;
}

interface ProviderInsights {
  company_name: string;
  total_policies: number;
  active_policies: number;
  pending_submissions: number;
  approved_submissions: number;
  rejected_submissions: number;
  category_distribution: Record<string, number>;
  average_premium: number;
  average_csr: number;
}

const CompanyAdminPage: React.FC = () => {
  const { user, t } = useAuth();
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [insights, setInsights] = useState<ProviderInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const companyId = user?.company_id;

  const load = useCallback(async () => {
    if (!companyId) {
      setError(t.companyLinkRequired);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setError('');
      const [res, submissionsResponse, insightsResponse] = await Promise.all([
        policyApi.list({ company_id: companyId }),
        insurerApi.submissions(),
        insurerApi.insights().catch(() => ({ data: null })),
      ]);
      setPolicies(res.data);
      setSubmissions(submissionsResponse.data);
      if (insightsResponse && insightsResponse.data) {
        setInsights(insightsResponse.data);
      }
    } catch {
      setError(t.companyPortalLoadError);
    } finally {
      setLoading(false);
    }
  }, [companyId, t.companyLinkRequired, t.companyPortalLoadError]);

  useEffect(() => { void load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (p: Policy) => {
    setEditing(p);
    setForm({
      policy_name: p.policy_name,
      provider: p.provider,
      category: p.category,
      subcategory: p.subcategory || '',
      premium: String(p.premium),
      coverage: String(p.coverage),
      claim_settlement_ratio: String(p.claim_settlement_ratio ?? ''),
      network_hospitals: String(p.network_hospitals ?? ''),
      waiting_period_days: String(p.waiting_period_days ?? ''),
      copay_percentage: String(p.copay_percentage ?? ''),
      room_rent_limit_percentage: String(p.room_rent_limit_percentage ?? ''),
      restoration_benefit: p.restoration_benefit == null ? '' : String(p.restoration_benefit),
      no_claim_bonus: p.no_claim_bonus == null ? '' : String(p.no_claim_bonus),
      customer_service_score: String(p.customer_service_score ?? ''),
      premium_paying_term_years: String(p.premium_paying_term_years ?? ''),
      policy_term_years: String(p.policy_term_years ?? ''),
      maturity_benefit: p.maturity_benefit || '',
      death_benefit: p.death_benefit || '',
      tax_benefit: p.tax_benefit || '',
      policy_definition: p.policy_definition || '',
      target_audience: p.target_audience || '',
      benefits: p.benefits || '',
      eligibility_criteria: p.eligibility_criteria || '',
      description: p.description || '',
      exclusions: p.exclusions || '',
      coverage_details: p.coverage_details || '',
      covered_conditions: p.covered_conditions || '',
      riders: p.riders || '',
      min_entry_age: p.min_entry_age == null ? '' : String(p.min_entry_age),
      max_entry_age: p.max_entry_age == null ? '' : String(p.max_entry_age),
      family_coverage: p.family_coverage == null ? '' : String(p.family_coverage),
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        premium: parseFloat(form.premium),
        coverage: parseFloat(form.coverage),
        claim_settlement_ratio: form.claim_settlement_ratio ? parseFloat(form.claim_settlement_ratio) : null,
        network_hospitals: form.network_hospitals ? parseInt(form.network_hospitals, 10) : null,
        waiting_period_days: form.waiting_period_days ? parseInt(form.waiting_period_days, 10) : null,
        copay_percentage: form.copay_percentage ? parseFloat(form.copay_percentage) : null,
        room_rent_limit_percentage: form.room_rent_limit_percentage ? parseFloat(form.room_rent_limit_percentage) : null,
        restoration_benefit: form.restoration_benefit === '' ? null : form.restoration_benefit === 'true',
        no_claim_bonus: form.no_claim_bonus === '' ? null : form.no_claim_bonus === 'true',
        customer_service_score: form.customer_service_score ? parseFloat(form.customer_service_score) : null,
        premium_paying_term_years: form.premium_paying_term_years ? parseInt(form.premium_paying_term_years, 10) : null,
        policy_term_years: form.policy_term_years ? parseInt(form.policy_term_years, 10) : null,
        min_entry_age: form.min_entry_age ? parseInt(form.min_entry_age, 10) : null,
        max_entry_age: form.max_entry_age ? parseInt(form.max_entry_age, 10) : null,
        family_coverage: form.family_coverage === '' ? null : form.family_coverage === 'true',
      };
      await insurerApi.submitPolicy({
        ...payload,
        policy_id: editing?.id,
      });
      setSuccess(t.policySubmittedForReview);
      setDialogOpen(false);
      await load();
    } catch (e: any) {
      setError(e.response?.data?.detail || t.saveError);
    } finally {
      setSaving(false);
    }
  };

  const f = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" fontWeight={700}>{t.companyPoliciesTitle}</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            {t.addPolicy}
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>{t.insurerReviewNotice}</Alert>

        {insights && (
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Active Portfolio</Typography>
                <Typography variant="h5" fontWeight={800} color="primary.main">
                  {insights.active_policies} / {insights.total_policies}
                </Typography>
                <Typography variant="caption" color="text.secondary">Policies Published</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Under Review</Typography>
                <Typography variant="h5" fontWeight={800} color="warning.main">
                  {insights.pending_submissions}
                </Typography>
                <Typography variant="caption" color="text.secondary">IRDAI Compliance Queue</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Avg Portfolio CSR</Typography>
                <Typography variant="h5" fontWeight={800} color="success.main">
                  {insights.average_csr ? `${insights.average_csr}%` : 'N/A'}
                </Typography>
                <Typography variant="caption" color="text.secondary">Claim Settlement Benchmark</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} md={3}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Avg Annual Premium</Typography>
                <Typography variant="h5" fontWeight={800}>
                  {insights.average_premium ? `₹${insights.average_premium.toLocaleString()}` : '—'}
                </Typography>
                <Typography variant="caption" color="text.secondary">Across Catalog Lines</Typography>
              </Paper>
            </Grid>
          </Grid>
        )}

        {loading ? (
          <CircularProgress />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t.policyName}</TableCell>
                <TableCell>{t.categoryLabel}</TableCell>
                <TableCell>{t.annualPremium}</TableCell>
                <TableCell>{t.coverageSumAssured}</TableCell>
                <TableCell>{t.csrLabel}</TableCell>
                <TableCell>{t.status}</TableCell>
                <TableCell>{t.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {policies.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.policy_name}</TableCell>
                  <TableCell>{p.category}</TableCell>
                  <TableCell>₹{p.premium.toLocaleString()}</TableCell>
                  <TableCell>₹{p.coverage.toLocaleString()}</TableCell>
                  <TableCell>{p.claim_settlement_ratio ?? '—'}</TableCell>
                  <TableCell>
                    <Chip label={p.is_active ? t.active : t.inactive} color={p.is_active ? 'success' : 'default'} size="small" />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => openEdit(p)}><EditIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {policies.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">{t.noPoliciesYet}</TableCell>
                </TableRow>
              )}

              <Typography variant="h6" fontWeight={700} mt={4} mb={1}>{t.submittedPolicies}</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t.policyName}</TableCell>
                    <TableCell>{t.submissionDate}</TableCell>
                    <TableCell>{t.status}</TableCell>
                    <TableCell>{t.reviewNotes}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {submissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>{submission.policy_data.policy_name || t.notAvailable}</TableCell>
                      <TableCell>{new Date(submission.created_at).toLocaleDateString()}</TableCell>
                      <TableCell><Chip size="small" label={t[submission.status]} color={submission.status === 'approved' ? 'success' : submission.status === 'rejected' ? 'error' : 'warning'} /></TableCell>
                      <TableCell>{submission.review_notes || t.notAvailable}</TableCell>
                    </TableRow>
                  ))}
                  {submissions.length === 0 && <TableRow><TableCell colSpan={4} align="center">{t.noSubmissions}</TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableBody>
          </Table>
        )}

        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{editing ? t.editPolicy : t.addPolicy}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField label={t.policyName} value={form.policy_name} onChange={f('policy_name')} required />
            <TextField label={t.provider} value={form.provider} onChange={f('provider')} required />
            <TextField select label={t.categoryLabel} value={form.category} onChange={f('category')}>
              {CATEGORIES.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </TextField>
            <TextField label={t.subcategory} value={form.subcategory} onChange={f('subcategory')} />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.annualPremium} type="number" value={form.premium} onChange={f('premium')} required fullWidth />
              <TextField label={t.coverageSumAssured} type="number" value={form.coverage} onChange={f('coverage')} required fullWidth />
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.csrLabel} type="number" value={form.claim_settlement_ratio} onChange={f('claim_settlement_ratio')} fullWidth inputProps={{ min: 0, max: 100 }} />
              <TextField label={t.waitingPeriod} type="number" value={form.waiting_period_days} onChange={f('waiting_period_days')} fullWidth />
            </Box>
            <Typography variant="caption" color="text.secondary">{t.providerDataNote}</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.networkHospitals} type="number" value={form.network_hospitals} onChange={f('network_hospitals')} fullWidth />
              <TextField label={t.copayPercentage} type="number" value={form.copay_percentage} onChange={f('copay_percentage')} fullWidth inputProps={{ min: 0, max: 100 }} />
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.roomRentLimit} type="number" value={form.room_rent_limit_percentage} onChange={f('room_rent_limit_percentage')} fullWidth inputProps={{ min: 0, max: 100 }} />
              <TextField label={t.customerServiceScore} type="number" value={form.customer_service_score} onChange={f('customer_service_score')} fullWidth inputProps={{ min: 0, max: 5, step: 0.1 }} />
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField select label={t.restorationBenefit} value={form.restoration_benefit} onChange={f('restoration_benefit')} fullWidth>
                <MenuItem value="">{t.notAvailable}</MenuItem>
                <MenuItem value="true">{t.yes}</MenuItem>
                <MenuItem value="false">{t.no}</MenuItem>
              </TextField>
              <TextField select label={t.noClaimBonus} value={form.no_claim_bonus} onChange={f('no_claim_bonus')} fullWidth>
                <MenuItem value="">{t.notAvailable}</MenuItem>
                <MenuItem value="true">{t.yes}</MenuItem>
                <MenuItem value="false">{t.no}</MenuItem>
              </TextField>
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.premiumPayingTerm} type="number" value={form.premium_paying_term_years} onChange={f('premium_paying_term_years')} fullWidth />
              <TextField label={t.policyTenure} type="number" value={form.policy_term_years} onChange={f('policy_term_years')} fullWidth />
            </Box>
            <TextField label={t.maturityBenefit} value={form.maturity_benefit} onChange={f('maturity_benefit')} multiline />
            <TextField label={t.deathBenefit} value={form.death_benefit} onChange={f('death_benefit')} multiline />
            <TextField label={t.taxBenefit} value={form.tax_benefit} onChange={f('tax_benefit')} multiline />
            <TextField label={t.policyDefinitionTitle} value={form.policy_definition} onChange={f('policy_definition')} multiline rows={2} />
            <TextField label={t.targetAudienceTitle} value={form.target_audience} onChange={f('target_audience')} multiline />
            <TextField label={t.benefitsLabel} value={form.benefits} onChange={f('benefits')} multiline rows={2} />
            <TextField label={t.coverageDetails} value={form.coverage_details} onChange={f('coverage_details')} multiline rows={2} />
            <TextField label={t.exclusions} value={form.exclusions} onChange={f('exclusions')} multiline rows={2} />
            <TextField label={t.coveredConditions} value={form.covered_conditions} onChange={f('covered_conditions')} multiline rows={2} />
            <TextField label={t.riders} value={form.riders} onChange={f('riders')} multiline rows={2} />
            <TextField label={t.eligibilityCriteria} value={form.eligibility_criteria} onChange={f('eligibility_criteria')} multiline rows={2} />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label={t.minEntryAge} type="number" value={form.min_entry_age} onChange={f('min_entry_age')} fullWidth />
              <TextField label={t.maxEntryAge} type="number" value={form.max_entry_age} onChange={f('max_entry_age')} fullWidth />
            </Box>
            <TextField select label={t.familyCoverage} value={form.family_coverage} onChange={f('family_coverage')}>
              <MenuItem value="">{t.notAvailable}</MenuItem>
              <MenuItem value="true">{t.yes}</MenuItem>
              <MenuItem value="false">{t.no}</MenuItem>
            </TextField>
            <TextField label={t.description} value={form.description} onChange={f('description')} multiline rows={3} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>{t.cancel}</Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving || !form.policy_name || !form.provider || !form.premium || !form.coverage}
            >
              {saving ? t.saving : t.save}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default CompanyAdminPage;
