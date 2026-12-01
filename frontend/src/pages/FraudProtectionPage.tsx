import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Grid,
  Paper, Stack, Tab, Tabs, TextField, Typography, List, ListItem, ListItemIcon, ListItemText,
  Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import ShieldIcon from '@mui/icons-material/Shield';
import PolicyIcon from '@mui/icons-material/Policy';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import Layout from '../components/Layout/Navbar';
import { fraudApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FraudCheckResult, PolicyAuthenticityResult } from '../types';
import { useLocation } from 'react-router-dom';

const FraudProtectionPage: React.FC = () => {
  const { t } = useAuth();
  const location = useLocation();

  const initialTab =
    location.pathname === '/verify-policy' || location.pathname === '/policy-verification' ? 2
    : location.pathname === '/insurance-safety' ? 1 : 0;

  const [activeTab, setActiveTab] = useState(initialTab);

  // 1. Scam message screening (Azure OpenAI LLM + Heuristic Check)
  const [fraudForm, setFraudForm] = useState({
    agent_name: '', phone: '', email: '', message: '', whatsapp_content: '', policy_information: '',
  });
  const [fraudResult, setFraudResult] = useState<FraudCheckResult | null>(null);

  // 2. Policy authenticity
  const [policyForm, setPolicyForm] = useState({
    policy_number: '', provider: '', coverage: '', premium: '', description: '',
  });
  const [policyResult, setPolicyResult] = useState<PolicyAuthenticityResult | null>(null);

  // Safety guidance
  const [guidance, setGuidance] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fraudApi.education()
      .then(({ data }) => setGuidance(data.guidance_keys))
      .catch(() => {});
  }, []);

  const submitFraudCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFraudResult(null);
    try {
      const { data } = await fraudApi.check(fraudForm);
      setFraudResult(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to screen message for fraud.');
    } finally {
      setLoading(false);
    }
  };

  const submitPolicyCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setPolicyResult(null);
    try {
      const { data } = await fraudApi.verifyPolicy({
        ...policyForm,
        coverage: policyForm.coverage === '' ? null : Number(policyForm.coverage),
        premium: policyForm.premium === '' ? null : Number(policyForm.premium),
      });
      setPolicyResult(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to verify policy.');
    } finally {
      setLoading(false);
    }
  };

  const sampleScams = [
    'Sir, congratulations! You have an unclaimed bonus of ₹2,85,000 from IRDAI on your lapsed policy. Share your OTP to release funds immediately.',
    'Urgent: Your health policy will expire tonight and all claim rights cancelled. Transfer ₹14,500 immediately to UPI id insurance.renew@upi or lose coverage.',
    'Invest ₹50,000 in this guaranteed double-return policy with zero risk and 25% annual payout guaranteed by government.',
  ];

  return (
    <Layout>
      <Box sx={{ maxWidth: 1050, mx: 'auto', p: { xs: 1.5, md: 3 } }}>
        {/* Header Banner */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, md: 3.5 },
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #1E293B 0%, #0F766E 100%)',
            color: 'white',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 2.5,
                bgcolor: 'rgba(255,255,255,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldIcon sx={{ fontSize: 36, color: '#38BDF8' }} />
            </Box>
            <Box>
              <Typography variant="h5" fontWeight={800}>Insurance Fraud Protection & Safety Guidelines</Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                Protect yourself from fake calls, bogus bonuses, OTP theft, and unauthorized agents using Azure AI detection and official IRDAI guidelines.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        {/* Tab Navigation */}
        <Paper variant="outlined" sx={{ borderRadius: 3, mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="AI Scam Detector (Azure OpenAI)" icon={<SmartToyOutlinedIcon />} iconPosition="start" />
            <Tab label="Official IRDAI Protection Guidelines" icon={<HealthAndSafetyIcon />} iconPosition="start" />
            <Tab label="Policy Consistency Check" icon={<PolicyIcon />} iconPosition="start" />
          </Tabs>
        </Paper>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        {/* ── Tab 0: AI Scam Detector ── */}
        {activeTab === 0 && (
          <Card variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <SmartToyOutlinedIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>Screen Suspicious Message, Call, or Claim</Typography>
              <Chip label="Azure OpenAI Copilot" size="small" color="primary" variant="outlined" />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Paste suspicious SMS text, WhatsApp messages, call transcripts, or agent promises to get an instant AI fraud assessment.
            </Typography>

            {/* Quick Sample Prompts */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" sx={{ mb: 1 }}>
                TRY COMMON SCAM EXAMPLES:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                {sampleScams.map((sample, idx) => (
                  <Chip
                    key={idx}
                    label={`Example ${idx + 1}: ${sample.slice(0, 48)}...`}
                    size="small"
                    onClick={() => setFraudForm({ ...fraudForm, whatsapp_content: sample, message: sample })}
                    sx={{ cursor: 'pointer', bgcolor: 'action.hover' }}
                  />
                ))}
              </Stack>
            </Box>

            <form onSubmit={submitFraudCheck}>
              <Stack spacing={2}>
                <TextField
                  multiline
                  rows={4}
                  label="Message, Call Transcript, or SMS Text"
                  value={fraudForm.whatsapp_content || fraudForm.message}
                  onChange={(e) => setFraudForm({ ...fraudForm, whatsapp_content: e.target.value, message: e.target.value })}
                  placeholder="e.g. Sir your policy has an unclaimed bonus of ₹3 Lakh. Share OTP or transfer processing fee to account..."
                  helperText="Never share confidential passwords or banking pins."
                />
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Caller / Agent Name (Optional)"
                      value={fraudForm.agent_name}
                      onChange={(e) => setFraudForm({ ...fraudForm, agent_name: e.target.value })}
                      placeholder="e.g. Ramesh Sharma"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Sender Phone / Email (Optional)"
                      value={fraudForm.phone || fraudForm.email}
                      onChange={(e) => setFraudForm({ ...fraudForm, phone: e.target.value, email: e.target.value })}
                      placeholder="e.g. +91 98765 43210"
                    />
                  </Grid>
                </Grid>
                <Box display="flex" justifyContent="flex-end">
                  <Button variant="contained" type="submit" disabled={loading} startIcon={<ShieldIcon />}>
                    {loading ? <CircularProgress size={22} color="inherit" /> : 'Analyze with AI'}
                  </Button>
                </Box>
              </Stack>
            </form>

            {/* Analysis Result */}
            {fraudResult && (
              <Box sx={{ mt: 3.5, p: 3, bgcolor: 'background.default', borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle1" fontWeight={800}>Threat Verdict:</Typography>
                    <Chip
                      label={fraudResult.risk_level.toUpperCase()}
                      color={fraudResult.risk_level === 'High' ? 'error' : fraudResult.risk_level === 'Medium' ? 'warning' : 'success'}
                      sx={{ fontWeight: 800 }}
                    />
                  </Stack>
                  <Chip
                    label={`Risk Score: ${fraudResult.risk_score}/100`}
                    variant="outlined"
                    color={fraudResult.risk_score > 60 ? 'error' : fraudResult.risk_score > 30 ? 'warning' : 'success'}
                    sx={{ fontWeight: 700 }}
                  />
                </Box>

                {/* Azure OpenAI LLM Deep Analysis */}
                {fraudResult.ai_investigation && (
                  <Box sx={{ my: 2, p: 2, bgcolor: 'primary.50', borderRadius: 2, border: '1px solid', borderColor: 'primary.200' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <SmartToyOutlinedIcon color="primary" fontSize="small" />
                      <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                        Azure OpenAI Security Investigation:
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                      {fraudResult.ai_investigation}
                    </Typography>
                  </Box>
                )}

                {fraudResult.detected_indicators?.length > 0 && (
                  <Box sx={{ my: 2 }}>
                    <Typography variant="caption" color="error.main" fontWeight={700} display="block" gutterBottom>
                      DETECTED RED FLAGS:
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                      {fraudResult.detected_indicators.map((ind: string, idx: number) => (
                        <Chip
                          key={idx}
                          label={ind.replace(/_/g, ' ').toUpperCase()}
                          size="small"
                          color="error"
                          variant="outlined"
                        />
                      ))}
                    </Stack>
                  </Box>
                )}

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Recommended Action:
                </Typography>
                <List disablePadding>
                  {fraudResult.safety_recommendations?.map((rec: string, i: number) => (
                    <ListItem key={i} disableGutters sx={{ py: 0.5, alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ minWidth: 26, mt: 0.3 }}>
                        <CheckCircleOutlineIcon color="primary" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={rec} primaryTypographyProps={{ variant: 'body2' }} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
          </Card>
        )}

        {/* ── Tab 1: Official IRDAI Protection Guidelines ── */}
        {activeTab === 1 && (
          <Box>
            <Card variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3, mb: 3 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <HealthAndSafetyIcon color="success" sx={{ fontSize: 28 }} />
                <Typography variant="h6" fontWeight={800}>Official IRDAI Consumer Protection Notice</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                The Insurance Regulatory and Development Authority of India (IRDAI) regularly issues public advisories to caution policyholders against spurious phone calls, fictitious offers, and fraudulent agents.
              </Typography>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ p: 2, height: '100%', borderColor: 'error.light', bgcolor: 'error.50' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <ReportProblemOutlinedIcon color="error" />
                      <Typography variant="subtitle2" fontWeight={800} color="error.dark">
                        Rule 1: IRDAI NEVER Sells Insurance or Offers Bonuses
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.5 }}>
                      IRDAI is a regulator, not an insurer or agent. Neither IRDAI nor its officials call the public to offer bonuses, policy refunds, or ask you to surrender your policy for quick payouts. Anyone claiming to call from "IRDAI Head Office" offering money is a scammer.
                    </Typography>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ p: 2, height: '100%', borderColor: 'warning.light', bgcolor: 'warning.50' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <LockOutlinedIcon color="warning" />
                      <Typography variant="subtitle2" fontWeight={800} color="warning.dark">
                        Rule 2: Never Share OTP or UPI PIN for Claims
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.5 }}>
                      No legitimate insurance company will ever ask for an OTP or ask you to enter your UPI PIN to "receive" claim money. Entering a UPI PIN always debits money from your bank account, never credits it.
                    </Typography>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ p: 2, height: '100%', borderColor: 'info.light', bgcolor: 'info.50' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <CheckCircleOutlineIcon color="info" />
                      <Typography variant="subtitle2" fontWeight={800} color="info.dark">
                        Rule 3: Always Pay to the Official Insurer Account
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.5 }}>
                      Never transfer money, cash, or UPI payments to an individual agent's personal bank account. All cheques and online transfers must be made strictly in the registered name of the insurance company.
                    </Typography>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ p: 2, height: '100%', borderColor: 'success.light', bgcolor: 'success.50' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <ShieldIcon color="success" />
                      <Typography variant="subtitle2" fontWeight={800} color="success.dark">
                        Rule 4: 15–30 Day Free-Look Cancellation Period
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.5 }}>
                      Under IRDAI regulations, you have a statutory Free-Look period of 15 to 30 days from the date you receive your policy document to review terms. If terms differ from what was promised, you can return the policy for a full refund minus stamp duty.
                    </Typography>
                  </Card>
                </Grid>
              </Grid>
            </Card>

            {/* Emergency Helplines & Reporting */}
            <Card variant="outlined" sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
                <PhoneInTalkIcon color="primary" />
                <Typography variant="h6" fontWeight={800}>Where to Report Insurance Fraud & Spurious Calls</Typography>
              </Stack>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700}>IRDAI Consumer Helpline</Typography>
                    <Typography variant="h6" color="primary.main" fontWeight={800} sx={{ mt: 0.5 }}>155255</Typography>
                    <Typography variant="caption" color="text.secondary">Toll-free / 1800 4254 732</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700}>National Cybercrime Portal</Typography>
                    <Typography variant="h6" color="primary.main" fontWeight={800} sx={{ mt: 0.5 }}>1930</Typography>
                    <Typography variant="caption" color="text.secondary">cybercrime.gov.in</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700}>Bima Bharosa Portal</Typography>
                    <Typography variant="subtitle1" color="primary.main" fontWeight={800} sx={{ mt: 0.5 }}>bimabharosa.irdai.gov.in</Typography>
                    <Typography variant="caption" color="text.secondary">Official Grievance Redressal</Typography>
                  </Paper>
                </Grid>
              </Grid>
            </Card>
          </Box>
        )}

        {/* ── Tab 2: Policy Consistency Check ── */}
        {activeTab === 2 && (
          <Card variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>Policy Authenticity & Parameter Verification</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Check whether your policy number formatting and coverage-to-premium ratio match standard actuarial benchmarks.
            </Typography>
            <form onSubmit={submitPolicyCheck}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Policy Number" value={policyForm.policy_number} onChange={(e) => setPolicyForm({ ...policyForm, policy_number: e.target.value })} placeholder="e.g. POL-849201" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Insurer / Provider Name" value={policyForm.provider} onChange={(e) => setPolicyForm({ ...policyForm, provider: e.target.value })} placeholder="e.g. InsureAI Shield Life" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Total Coverage / Sum Assured (₹)" value={policyForm.coverage} onChange={(e) => setPolicyForm({ ...policyForm, coverage: e.target.value })} placeholder="e.g. 10000000" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Annual Premium (₹)" value={policyForm.premium} onChange={(e) => setPolicyForm({ ...policyForm, premium: e.target.value })} placeholder="e.g. 12000" />
                </Grid>
                <Grid item xs={12}>
                  <Box display="flex" justifyContent="flex-end">
                    <Button variant="contained" type="submit" disabled={loading} startIcon={<PolicyIcon />}>
                      {loading ? <CircularProgress size={22} color="inherit" /> : 'Verify Parameters'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </form>

            {policyResult && (
              <Box sx={{ mt: 3, p: 2.5, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  Consistency Check: {policyResult.status} (Authenticity Score: {policyResult.authenticity_score}/100)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Verification Scope: <strong>{policyResult.verification_scope}</strong>
                </Typography>
                {policyResult.coverage_premium_ratio != null && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Coverage to Premium Ratio: <strong>{policyResult.coverage_premium_ratio.toFixed(1)}x</strong>
                  </Typography>
                )}
              </Box>
            )}
          </Card>
        )}
      </Box>
    </Layout>
  );
};

export default FraudProtectionPage;
