import React, { useState } from 'react';
import {
  Box, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress, Divider, Link,
} from '@mui/material';
import EmailIcon from '@mui/icons-material/Email';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ShieldIcon from '@mui/icons-material/Shield';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage: React.FC = () => {
  const { login, verifyLoginOtp, loading, language, setLanguage, t } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialState = location.state as { email?: string; otpRequired?: boolean } | null;
  const [email, setEmail] = useState(initialState?.email || '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [otpRequired, setOtpRequired] = useState(Boolean(initialState?.otpRequired));
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (otpRequired) {
        await verifyLoginOtp(email, code);
      } else {
        const requiresOtp = await login(email, password);
        if (requiresOtp) {
          setOtpRequired(true);
          return;
        }
      }
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || t.loginError);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* ── Top contact bar ── */}
      <Box sx={{ bgcolor: 'primary.dark', py: 0.75, px: 3, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Button size="small" color="inherit" variant={language === 'en' ? 'contained' : 'text'} onClick={() => setLanguage('en')}>English</Button>
        <Button size="small" color="inherit" variant={language === 'hi' ? 'contained' : 'text'} onClick={() => setLanguage('hi')}>हिंदी</Button>
      </Box>

      {/* ── Main split layout ── */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

        {/* Left — Hero */}
        <Box sx={{
          flex: 1, position: 'relative', minHeight: { xs: 240, md: 'auto' },
          background: 'linear-gradient(145deg, #0F172A 0%, #1E3A8A 55%, #1D4ED8 100%)',
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          p: { xs: 4, md: 7 }, overflow: 'hidden',
        }}>
          {/* Subtle geometric accent */}
          <Box sx={{
            position: 'absolute',
            top: -120,
            right: -120,
            width: 360,
            height: 360,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(96,165,250,0.22) 0%, transparent 70%)',
          }} />

          <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 500 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3.5 }}>
              <Box sx={{
                width: 48,
                height: 48,
                borderRadius: 2.5,
                bgcolor: 'rgba(255,255,255,0.14)',
                border: '1px solid rgba(255,255,255,0.24)',
                display: 'grid',
                placeItems: 'center',
              }}>
                <ShieldIcon sx={{ fontSize: 28, color: 'white' }} />
              </Box>
              <Box>
                <Typography variant="h4" fontWeight={800} color="white" lineHeight={1.1}>InsureAI</Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)' }}>{t.tagline}</Typography>
              </Box>
            </Box>

            <Typography variant="h4" fontWeight={800} color="white" mb={1.5} sx={{ fontSize: { xs: '1.5rem', md: '2rem' }, lineHeight: 1.25 }}>
              {t.loginHeroTitle}
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.82)', mb: 4, lineHeight: 1.65 }}>
              {t.loginHeroDescription}
            </Typography>

            {[t.loginPointProfile, t.loginPointNeeds, t.loginPointTransparency].map((p) => (
              <Box key={p} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                <CheckCircleIcon sx={{ color: '#34D399', fontSize: 20, flexShrink: 0 }} />
                <Typography variant="body2" color="white" fontWeight={500}>{p}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Right — Login form */}
        <Box sx={{
          width: { xs: '100%', md: 460 }, display: 'flex', flexDirection: 'column',
          justifyContent: 'center', p: { xs: 3, md: 6 }, bgcolor: 'background.default',
        }}>
          <Typography variant="h5" fontWeight={700} mb={0.5}>{t.welcomeBack}</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            {t.signInSubtitle}
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth required label={t.emailAddress} type="email" value={email} disabled={otpRequired}
              onChange={(e) => setEmail(e.target.value)} sx={{ mb: 2 }}
              InputProps={{ startAdornment: <InputAdornment position="start"><EmailIcon fontSize="small" color="action" /></InputAdornment> }}
            />
            {otpRequired ? (
              <>
                <Alert severity="info" sx={{ mb: 2 }}>{t.emailOtpSent}</Alert>
                <TextField
                  fullWidth required label={t.emailOtpCode} value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoComplete="one-time-code"
                  inputProps={{ inputMode: 'numeric', maxLength: 6, pattern: '[0-9]{6}' }}
                  sx={{ mb: 3 }}
                />
                <Button type="button" size="small" onClick={() => { setOtpRequired(false); setCode(''); }}>
                  {t.changeEmailOrPassword}
                </Button>
              </>
            ) : (
              <TextField
                fullWidth required label={t.password} type={showPwd ? 'text' : 'password'}
                value={password} onChange={(e) => setPassword(e.target.value)} sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><LockIcon fontSize="small" color="action" /></InputAdornment>,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPwd(!showPwd)} edge="end" size="small">
                        {showPwd ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            )}
            <Button fullWidth variant="contained" type="submit" size="large" disabled={loading}
              sx={{ py: 1.5, fontWeight: 700, fontSize: 16, mb: 2 }}>
              {loading ? <CircularProgress size={24} color="inherit" /> : otpRequired ? t.verifyEmailOtp : t.signIn}
            </Button>
            <Typography variant="body2" textAlign="center">
              {t.noAccount}{' '}
              <Link component="button" onClick={() => navigate('/register')} fontWeight={600}>
                {t.createAccount}
              </Link>
            </Typography>
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* Company promise */}
          <Box sx={{ bgcolor: 'action.hover', borderRadius: 2, p: 2 }}>
            <Typography variant="subtitle2" fontWeight={700} mb={1}>🔒 {t.aboutAdvisory}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t.loginDisclaimer}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Bottom footer ── */}
      <Box sx={{ bgcolor: 'grey.900', py: 2, px: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="caption" color="grey.500">
          © InsureAI · Insurance information and advisory
        </Typography>
        <Typography variant="caption" color="grey.500">{t.advisoryDisclaimer}</Typography>
      </Box>
    </Box>
  );
};

export default LoginPage;
