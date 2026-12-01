import React, { useCallback, useEffect, useState } from 'react';
import {
  Box, Typography, Button, TextField, Dialog, DialogTitle,
  DialogContent, DialogActions, Table, TableHead, TableRow,
  TableCell, TableBody, Chip, IconButton, Alert, CircularProgress,
  Grid, Paper, MenuItem,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import Layout from '../components/Layout/Navbar';
import { adminApi, companiesApi, insurerApi } from '../api/client';
import { Company } from '../types';
import { useAuth } from '../context/AuthContext';

const empty = { name: '', email: '', website: '', description: '' };
type AdminUser = { id: number; email: string; full_name?: string; role: string; company_id?: number };
type Submission = { id: number; company_id: number; policy_id?: number; policy_data: { policy_name?: string }; status: string; review_notes?: string };
type AdminAnalytics = {
  users_total: number;
  users_active: number;
  policies_total: number;
  policies_active: number;
  companies_active: number;
  pending_policy_submissions: number;
  category_distribution?: Record<string, number>;
  average_csr?: number;
  average_hlv?: number;
  average_coverage_gap?: number;
};

const SuperAdminPage: React.FC = () => {
  const { t } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [roles, setRoles] = useState<Record<number, string>>({});
  const [userCompanies, setUserCompanies] = useState<Record<number, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [uploading, setUploading] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [companyResponse, userResponse, submissionResponse, analyticsResponse] = await Promise.all([
        companiesApi.list(),
        adminApi.users(),
        insurerApi.submissions(),
        adminApi.analytics(),
      ]);
      setCompanies(companyResponse.data);
      setUsers(userResponse.data);
      setSubmissions(submissionResponse.data);
      setAnalytics(analyticsResponse.data);
      setRoles(Object.fromEntries(userResponse.data.map((item: AdminUser) => [item.id, item.role])));
      setUserCompanies(Object.fromEntries(userResponse.data.map((item: AdminUser) => [item.id, item.company_id ? String(item.company_id) : ''])));
    } catch {
      setError(t.companyLoadError);
    } finally {
      setLoading(false);
    }
  }, [t.companyLoadError]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm(empty); setDialogOpen(true); };
  const openEdit = (c: Company) => {
    setEditing(c);
    setForm({ name: c.name, email: c.email || '', website: c.website || '', description: c.description || '' });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        await companiesApi.update(editing.id, form);
      } else {
        await companiesApi.create(form);
      }
      setDialogOpen(false);
      load();
    } catch (e: any) {
      setError(e.response?.data?.detail || t.saveError);
    } finally {
      setSaving(false);
    }
  };

  const saveUserRole = async (item: AdminUser) => {
    setBusyAction(`user-${item.id}`);
    setError('');
    try {
      const role = roles[item.id] || item.role;
      const companyId = userCompanies[item.id];
      await adminApi.updateUserRole(
        item.id,
        role,
        role === 'company_admin' && companyId ? Number(companyId) : undefined,
      );
      setSuccess(t.userRoleUpdated);
      await load();
    } catch (e: any) {
      setError(e.response?.data?.detail || t.saveError);
    } finally {
      setBusyAction('');
    }
  };

  const review = async (submissionId: number, status: 'approved' | 'rejected') => {
    setBusyAction(`submission-${submissionId}`);
    setError('');
    try {
      await insurerApi.reviewSubmission(submissionId, status, reviewNotes[submissionId]);
      setSuccess(status === 'approved' ? t.submissionApproved : t.submissionRejected);
      await load();
    } catch (e: any) {
      setError(e.response?.data?.detail || t.reviewError);
    } finally {
      setBusyAction('');
    }
  };

  const uploadCsv = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      setError(t.csvLimitError);
      return;
    }
    setUploading(true);
    setError('');
    try {
      const content = await file.text();
      const response = await adminApi.uploadPolicies(content);
      setSuccess(t.csvImportSuccess.replace('{{count}}', String(response.data.imported_count)));
      await load();
    } catch (e: any) {
      setError(e.response?.data?.detail || t.csvImportError);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" fontWeight={700}>{t.companyManagement}</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            {t.addCompany}
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

        {analytics && (
          <>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              {([
                ['adminUsersTotal', analytics.users_total],
                ['adminPoliciesTotal', analytics.policies_active],
                ['adminCompaniesTotal', analytics.companies_active],
                ['pendingSubmissions', analytics.pending_policy_submissions],
              ] as const).map(([label, value]) => (
                <Grid item xs={6} md={3} key={label}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">{t[label]}</Typography>
                    <Typography variant="h5" fontWeight={800}>{value}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>IRDAI Benchmark CSR Average</Typography>
                  <Typography variant="h4" color="primary.main" fontWeight={800}>
                    {analytics.average_csr ? `${analytics.average_csr}%` : 'N/A'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Mean claim settlement ratio across all active catalog policies
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>User Protection Gap Index</Typography>
                  <Typography variant="h4" color="warning.main" fontWeight={800}>
                    {analytics.average_coverage_gap ? `₹${(analytics.average_coverage_gap / 100000).toFixed(1)}L` : '₹0'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Average uninsured mortality & health liability across registered users
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>Catalog Category Breakdown</Typography>
                  <Box display="flex" flexWrap="wrap" gap={1} mt={1}>
                    {analytics.category_distribution && Object.entries(analytics.category_distribution).map(([cat, cnt]) => (
                      <Chip key={cat} size="small" label={`${cat}: ${cnt}`} variant="outlined" />
                    ))}
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </>
        )}

        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} mb={3}>
          <Box>
            <Typography variant="h6" fontWeight={700}>{t.policyCatalogImport}</Typography>
            <Typography variant="caption" color="text.secondary">{t.csvImportHelp}</Typography>
          </Box>
          <Button component="label" variant="outlined" disabled={uploading}>
            {uploading ? t.uploading : t.uploadPoliciesCsv}
            <input hidden type="file" accept=".csv,text/csv" onChange={uploadCsv} />
          </Button>
        </Box>

        {loading ? (
          <CircularProgress />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>{t.companyName}</TableCell>
                <TableCell>{t.emailAddress}</TableCell>
                <TableCell>{t.website}</TableCell>
                <TableCell>{t.status}</TableCell>
                <TableCell>{t.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.id}</TableCell>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.email || '—'}</TableCell>
                  <TableCell>
                    {c.website
                      ? <a href={c.website} target="_blank" rel="noreferrer">{c.website}</a>
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={c.is_active ? t.active : t.inactive}
                      color={c.is_active ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => openEdit(c)}><EditIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {companies.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">{t.noCompaniesYet}</TableCell>
                </TableRow>
              )}

              <Typography variant="h6" fontWeight={700} mt={4} mb={1}>{t.userManagement}</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t.emailAddress}</TableCell>
                    <TableCell>{t.fullName}</TableCell>
                    <TableCell>{t.role}</TableCell>
                    <TableCell>{t.companyName}</TableCell>
                    <TableCell>{t.actions}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.email}</TableCell>
                      <TableCell>{item.full_name || '—'}</TableCell>
                      <TableCell>
                        <TextField select size="small" value={roles[item.id] || item.role} onChange={(event) => setRoles((prev) => ({ ...prev, [item.id]: event.target.value }))}>
                          {['user', 'company_admin', 'admin', 'superadmin'].map((role) => <MenuItem key={role} value={role}>{role}</MenuItem>)}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={userCompanies[item.id] || ''}
                          disabled={(roles[item.id] || item.role) !== 'company_admin'}
                          onChange={(event) => setUserCompanies((prev) => ({ ...prev, [item.id]: event.target.value }))}
                        >
                          <MenuItem value="">{t.selectCompany}</MenuItem>
                          {companies.map((company) => <MenuItem key={company.id} value={String(company.id)}>{company.name}</MenuItem>)}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <Button size="small" onClick={() => saveUserRole(item)} disabled={busyAction === `user-${item.id}`}>
                          {busyAction === `user-${item.id}` ? <CircularProgress size={18} /> : t.save}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {users.length === 0 && <TableRow><TableCell colSpan={5} align="center">{t.noUsers}</TableCell></TableRow>}
                </TableBody>
              </Table>

              <Typography variant="h6" fontWeight={700} mt={4} mb={1}>{t.policySubmissions}</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t.policyName}</TableCell>
                    <TableCell>{t.companyName}</TableCell>
                    <TableCell>{t.status}</TableCell>
                    <TableCell>{t.reviewNotes}</TableCell>
                    <TableCell>{t.actions}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {submissions.map((submission) => (
                    <TableRow key={submission.id}>
                      <TableCell>{submission.policy_data.policy_name || t.notAvailable}</TableCell>
                      <TableCell>{companies.find((company) => company.id === submission.company_id)?.name || t.notAvailable}</TableCell>
                      <TableCell><Chip size="small" label={t[submission.status as 'pending' | 'approved' | 'rejected']} /></TableCell>
                      <TableCell>
                        {submission.status === 'pending'
                          ? <TextField size="small" value={reviewNotes[submission.id] || ''} onChange={(event) => setReviewNotes((prev) => ({ ...prev, [submission.id]: event.target.value }))} />
                          : submission.review_notes || t.notAvailable}
                      </TableCell>
                      <TableCell>
                        {submission.status === 'pending' && (
                          <Box display="flex" gap={1}>
                            <Button size="small" color="success" onClick={() => review(submission.id, 'approved')} disabled={busyAction === `submission-${submission.id}`}>{t.approve}</Button>
                            <Button size="small" color="error" onClick={() => review(submission.id, 'rejected')} disabled={busyAction === `submission-${submission.id}`}>{t.reject}</Button>
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {submissions.length === 0 && <TableRow><TableCell colSpan={5} align="center">{t.noSubmissions}</TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableBody>
          </Table>
        )}

        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{editing ? t.editCompany : t.addCompany}</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <TextField label={t.companyName} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <TextField label={t.emailAddress} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <TextField label={t.website} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            <TextField label={t.description} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} multiline rows={3} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>{t.cancel}</Button>
            <Button variant="contained" onClick={handleSave} disabled={saving || !form.name}>
              {saving ? t.saving : t.save}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default SuperAdminPage;
