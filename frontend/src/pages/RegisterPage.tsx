import React, { useState } from 'react';
import {
  Container, Box, Card, CardContent, TextField, Button, MenuItem,
  Typography, Alert, Link, Grid, CircularProgress,
  FormControlLabel, Checkbox, Divider
} from '@mui/material';
import ShieldIcon from '@mui/icons-material/Shield';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage: React.FC = () => {
  const { register, loading, giveConsent, language, setLanguage, t } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '', password: '', confirm: '', full_name: '', user_type: 'Individual Customer',
  });
  const [consent, setConsent] = useState(false);   // user must tick this
  const [error, setError] = useState('');

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!consent) { setError(t.consentRequired); return; }
    if (form.password !== form.confirm) { setError(t.passwordMismatch); return; }
    if (form.password.length < 8) { setError(t.passwordMinimum); return; }
    try {
      giveConsent();   // save consent before registering
      const otpRequired = await register(form.email, form.password, form.full_name, form.user_type);
      if (otpRequired) {
        navigate('/login', { state: { email: form.email, otpRequired: true } });
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || t.registrationError);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', bgcolor: 'background.default' }}>
      <Container maxWidth="sm">
        <Box display="flex" justifyContent="flex-end">
          <Button size="small" variant={language === 'en' ? 'contained' : 'text'} onClick={() => setLanguage('en')}>English</Button>
          <Button size="small" variant={language === 'hi' ? 'contained' : 'text'} onClick={() => setLanguage('hi')}>हिंदी</Button>
        </Box>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <ShieldIcon sx={{ fontSize: 56, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={700} color="primary.main">InsureAI</Typography>
          <Typography variant="body2" color="text.secondary">
            {t.registerSubtitle}
          </Typography>
        </Box>

        <Card elevation={4}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" fontWeight={600} mb={3}>{t.createAccount}</Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField fullWidth required label={t.fullName} value={form.full_name}
                    onChange={handleChange('full_name')} />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    select
                    label={t.customerType}
                    value={form.user_type}
                    onChange={handleChange('user_type')}
                  >
                    <MenuItem value="Individual Customer">{t.userTypeIndividual}</MenuItem>
                    <MenuItem value="Family Customer">{t.userTypeFamily}</MenuItem>
                    <MenuItem value="SME Customer">{t.userTypeSme}</MenuItem>
                    <MenuItem value="Corporate Customer">{t.userTypeCorporate}</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth required label={t.emailAddress} type="email" value={form.email}
                    onChange={handleChange('email')} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth required label={t.password} type="password" value={form.password}
                    onChange={handleChange('password')} helperText={t.passwordMinimum} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth required label={t.confirmPassword} type="password" value={form.confirm}
                    onChange={handleChange('confirm')} />
                </Grid>
              </Grid>

              {/* ── Consent Section ─────────────────────────────────────── */}
              <Divider sx={{ my: 3 }} />
              <Box sx={{ bgcolor: 'action.hover', borderRadius: 2, p: 2, mb: 2 }}>
                <Typography variant="subtitle2" fontWeight={600} mb={1}>
                  📋 {t.consentTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={2}>
                  {t.registerDataUse}
                </Typography>
                <Box component="ul" sx={{ pl: 2, m: 0 }}>
                  {[t.personalInfo, t.financialInfo, t.medicalInfo, t.insuranceGoal].map((item) => (
                    <Typography key={item} component="li" variant="body2" color="text.secondary">
                      {item}
                    </Typography>
                  ))}
                </Box>
                <Typography variant="body2" color="text.secondary" mt={2}>
                  {t.consentDescription}
                </Typography>
              </Box>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2">
                    {t.consentConfirmation}
                  </Typography>
                }
              />

              <Button
                fullWidth variant="contained" type="submit" size="large"
                disabled={loading || !consent}
                sx={{ mt: 3, mb: 2, py: 1.5 }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : t.createAccount}
              </Button>

              <Typography variant="body2" textAlign="center">
                {t.haveAccount}{' '}
                <Link component="button" onClick={() => navigate('/login')} fontWeight={600}>
                  {t.signIn}
                </Link>
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default RegisterPage;
