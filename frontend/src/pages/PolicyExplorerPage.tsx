import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Chip, Button,
  CircularProgress, Divider, Tab, Tabs, Alert,
  InputAdornment, TextField,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import FavoriteIcon from '@mui/icons-material/Favorite';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import FlightIcon from '@mui/icons-material/Flight';
import HomeIcon from '@mui/icons-material/Home';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import Layout from '../components/Layout/Navbar';
import { policyApi } from '../api/client';
import { Policy } from '../types';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// ── Category config ───────────────────────────────────────────────────────────
const CATS = [
  { id: 'Health Insurance', labelKey: 'categoryHealth', icon: <LocalHospitalIcon />, color: '#1565c0', bg: 'linear-gradient(135deg,#1565c0 0%,#0d47a1 100%)' },
  { id: 'Life Insurance', labelKey: 'categoryLife', icon: <FavoriteIcon />, color: '#00897b', bg: 'linear-gradient(135deg,#00897b 0%,#004d40 100%)' },
  { id: 'Motor Insurance', labelKey: 'categoryMotor', icon: <DirectionsCarIcon />, color: '#2e7d32', bg: 'linear-gradient(135deg,#2e7d32 0%,#1b5e20 100%)' },
  { id: 'Travel Insurance', labelKey: 'categoryTravel', icon: <FlightIcon />, color: '#6a1b9a', bg: 'linear-gradient(135deg,#6a1b9a 0%,#4a148c 100%)' },
  { id: 'Property Insurance', labelKey: 'categoryProperty', icon: <HomeIcon />, color: '#e65100', bg: 'linear-gradient(135deg,#e65100 0%,#bf360c 100%)' },
  { id: 'Corporate Insurance', labelKey: 'categoryCorporate', icon: <AccountBalanceIcon />, color: '#3949ab', bg: 'linear-gradient(135deg,#3949ab 0%,#1a237e 100%)' },
  { id: 'SME Insurance', labelKey: 'categorySME', icon: <TrendingUpIcon />, color: '#5d4037', bg: 'linear-gradient(135deg,#5d4037 0%,#3e2723 100%)' },
] as const;

const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n/10000000).toFixed(1)}Cr`;
  if (n >= 100000)   return `₹${(n/100000).toFixed(1)}L`;
  return `₹${n.toLocaleString()}`;
};

// ── Policy Card ───────────────────────────────────────────────────────────────
const PolicyCard: React.FC<{ policy: Policy; cat: typeof CATS[number]; onClick: () => void }> = ({ policy, cat, onClick }) => {
  const { addToCart, cart, t } = useAuth();
  const inCart = cart.some(i => i.policy.id === policy.id);
  const perDay = Math.round(policy.premium / 365);

  return (
    <Card sx={{
      height: '100%', display: 'flex', flexDirection: 'column', cursor: 'pointer',
      transition: 'all 0.2s', borderTop: `3px solid ${cat.color}`,
      '&:hover': { transform: 'translateY(-4px)', boxShadow: 8 },
    }} onClick={onClick}>
      <CardContent sx={{ flex: 1, p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.3}>{policy.policy_name}</Typography>
            <Typography variant="caption" color="text.secondary">{policy.provider}</Typography>
          </Box>
          {policy.claim_settlement_ratio != null && (
            <Chip label={`${policy.claim_settlement_ratio}% ${t.csrLabel}`} size="small"
              color={policy.claim_settlement_ratio >= 97 ? 'success' : policy.claim_settlement_ratio >= 94 ? 'warning' : 'error'}
              sx={{ ml: 1, flexShrink: 0 }} />
          )}
        </Box>

        <Divider sx={{ my: 1.5 }} />

        <Grid container spacing={1} mb={1.5}>
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary" display="block">{t.annualPremium}</Typography>
            <Typography variant="h6" fontWeight={800} color="primary.main">₹{policy.premium.toLocaleString()}</Typography>
            <Typography variant="caption" color="text.secondary">₹{perDay}/{t.day}</Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant="caption" color="text.secondary" display="block">{t.coverageSumAssured}</Typography>
            <Typography variant="h6" fontWeight={800}>{fmt(policy.coverage)}</Typography>
            <Typography variant="caption" color="text.secondary">
              {policy.waiting_period_days == null
                ? t.notAvailable
                : policy.waiting_period_days === 0
                  ? t.noWaitingPeriod
                  : `${policy.waiting_period_days} ${t.days}`}
            </Typography>
          </Grid>
        </Grid>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {(policy.benefits || '').split(';').slice(0, 3).map(b => (
            <Typography key={b} variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: 'text.secondary' }}>
              <CheckCircleIcon sx={{ fontSize: 12, color: 'success.main' }} />{b.trim()}
            </Typography>
          ))}
        </Box>
      </CardContent>

      <Box sx={{ p: 2, pt: 0, display: 'flex', gap: 1 }}>
        <Button size="small" variant="outlined" fullWidth onClick={e => { e.stopPropagation(); onClick(); }}>{t.viewDetails}</Button>
        <Button size="small" variant={inCart ? 'contained' : 'outlined'} color="success" fullWidth
          startIcon={<ShoppingCartIcon sx={{ fontSize: 14 }} />}
          onClick={e => { e.stopPropagation(); addToCart(policy); }}>
          {inCart ? t.added : t.add}
        </Button>
      </Box>
    </Card>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const PolicyExplorerPage: React.FC = () => {
  const { t } = useAuth();
  const navigate = useNavigate();
  const [catIdx, setCatIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const cat = CATS[catIdx];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setLoadError('');
      if (search.trim()) {
        const { data } = await policyApi.search(search, 50);
        setPolicies(data);
      } else {
        const { data } = await policyApi.list({ limit: 100 });
        setPolicies(data);
      }
    } catch {
      setPolicies([]);
      setLoadError(t.policyLoadError);
    } finally {
      setLoading(false);
    }
  }, [search, t.policyLoadError]);

  useEffect(() => { load(); }, [load]);
  const filtered = policies.filter(p => {
    const pCat = p.category || '';
    const matchCat = search.trim() ? true : (
      pCat === cat.id ||
      pCat.startsWith(cat.id.split(' ')[0]) ||
      (cat.id === 'Life Insurance' && ['Life Insurance', 'Term Life', 'Whole Life', 'ULIP', 'Pension Plan', 'Retirement Plan', 'Child Plan', 'Endowment Plan'].includes(p.subcategory || p.category)) ||
      (cat.id === 'Health Insurance' && ['Health Insurance', 'Individual Health', 'Family Floater', 'Senior Citizen Health', 'Critical Illness', 'Super Top-Up', 'Personal Accident', 'Maternity Cover', 'Cancer Cover', 'Heart Care Cover'].includes(p.subcategory || p.category))
    );
    return matchCat;
  });

  return (
    <Layout>
      <Typography variant="h5" fontWeight={700} mb={2}>{t.policyExplorer}</Typography>
      <Alert severity="info" sx={{ mb: 2 }}>{t.catalogDisclaimer}</Alert>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="outlined" onClick={() => navigate('/recommendations')}>
          {t.recommendationsForProfile}
        </Button>
      </Box>
      {/* Category tabs */}
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 3, mb: 3, overflow: 'hidden', boxShadow: 1 }}>
        <Tabs
          value={catIdx}
          onChange={(_, v) => { setCatIdx(v); setSearch(''); }}
          variant="scrollable" scrollButtons="auto"
          sx={{ '& .MuiTab-root': { minHeight: 64, px: 3 }, '& .MuiTabs-indicator': { height: 3 } }}
        >
          {CATS.map((c, i) => (
            <Tab key={c.id} label={
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ color: catIdx === i ? c.color : 'text.secondary' }}>{c.icon}</Box>
                <Typography variant="caption" fontWeight={700}>{t[c.labelKey]}</Typography>
              </Box>
            } />
          ))}
        </Tabs>
      </Box>

      {/* Hero banner */}
      <Box sx={{
        borderRadius: 3, mb: 3, overflow: 'hidden', position: 'relative', minHeight: 180,
        background: cat.bg, display: 'flex', alignItems: 'center',
      }}>
        <Box sx={{ position: 'relative', p: { xs: 3, md: 5 }, flex: 1 }}>
          <Typography variant="h4" fontWeight={800} color="white" mb={1}>{t.policyCatalogTitle}</Typography>
          <Typography variant="body2" color="white">{t.policyCatalogIntro}</Typography>
        </Box>
        {/* Search */}
        <Box sx={{ position: 'relative', p: 3, display: { xs: 'none', md: 'block' } }}>
          <TextField
            placeholder={t.searchPolicies}
            value={search} onChange={e => setSearch(e.target.value)}
            size="small" sx={{ width: 260, bgcolor: 'white', borderRadius: 2 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
          />
        </Box>
      </Box>

      {/* Mobile search */}
      <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }}>
        <TextField fullWidth placeholder={t.searchPolicies}
          value={search} onChange={e => setSearch(e.target.value)} size="small"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
        />
      </Box>

      {/* Policy grid */}
      {loading ? (
        <Box textAlign="center" py={8}><CircularProgress /></Box>
      ) : loadError ? (
        <Alert severity="error">{loadError}</Alert>
      ) : filtered.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" color="text.secondary">{t.noPoliciesFound}</Typography>
          <Typography variant="body2" color="text.secondary" mt={1}>{t.tryDifferentSearch}</Typography>
        </Box>
      ) : (
        <Grid container spacing={2.5}>
          {filtered.map(p => (
            <Grid item xs={12} sm={6} md={4} key={p.id}>
              <PolicyCard
                policy={p}
                cat={CATS.find(c => c.id === p.category || p.category.startsWith(c.id.split(' ')[0])) || cat}
                onClick={() => navigate(`/policies/${p.id}`)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Layout>
  );
};

export default PolicyExplorerPage;
