import React from 'react';
import { Alert, Box, Button, Card, CardContent, Divider, Grid, Stack, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Layout from '../components/Layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const PaymentPage: React.FC = () => {
  const { cart, t } = useAuth();
  const navigate = useNavigate();
  const total = cart.reduce((sum, item) => sum + item.policy.premium, 0);

  return (
    <Layout>
      <Box sx={{ maxWidth: 720, mx: 'auto', py: { xs: 4, md: 8 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <InfoOutlinedIcon color="primary" />
          <Typography variant="h5" fontWeight={700}>{t.paymentInformationTitle}</Typography>
        </Box>
        <Alert severity="info" sx={{ mb: 2 }}>{t.paymentUnavailable}</Alert>
        <Typography color="text.secondary" mb={3}>{t.paymentInformationDescription}</Typography>
        {cart.length === 0 ? (
          <Button variant="contained" onClick={() => navigate('/policies')}>{t.browsePolicies}</Button>
        ) : (
          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2}>{t.orderSummary}</Typography>
              <Stack spacing={1.5}>
                {cart.map(({ policy }) => (
                  <Box key={policy.id}>
                    <Grid container spacing={1} alignItems="center">
                      <Grid item xs>
                        <Typography fontWeight={600}>{policy.policy_name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {policy.provider} · {policy.category}
                        </Typography>
                      </Grid>
                      <Grid item>
                        <Typography fontWeight={700}>₹{policy.premium.toLocaleString('en-IN')}</Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Button size="small" onClick={() => navigate(`/policies/${policy.id}`)}>
                          {t.reviewPolicyTerms}
                        </Button>
                      </Grid>
                    </Grid>
                    <Divider sx={{ mt: 1 }} />
                  </Box>
                ))}
              </Stack>
              <Box display="flex" justifyContent="space-between" sx={{ mt: 2 }}>
                <Typography fontWeight={700}>{t.totalAnnualPremium}</Typography>
                <Typography variant="h6" color="primary.main" fontWeight={800}>
                  ₹{total.toLocaleString('en-IN')}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                {t.catalogDisclaimer}
              </Typography>
              <Button variant="outlined" sx={{ mt: 2 }} onClick={() => navigate('/cart')}>
                {t.backToSavedPolicies}
              </Button>
            </CardContent>
          </Card>
        )}
      </Box>
    </Layout>
  );
};

export default PaymentPage;
