import React from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Button,
  IconButton, Chip, Divider, Alert
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import Layout from '../components/Layout/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CartPage: React.FC = () => {
  const { cart, removeFromCart, t } = useAuth();
  const navigate = useNavigate();

  const total = cart.reduce((sum, item) => sum + item.policy.premium, 0);

  return (
    <Layout>
      <Typography variant="h5" fontWeight={700} mb={1}>My Cart</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {t.cartDescription}
      </Typography>

      {cart.length === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          {t.cartEmpty}
          <Button size="small" sx={{ ml: 2 }} onClick={() => navigate('/policies')}>
            {t.browsePolicies}
          </Button>
        </Alert>
      ) : (
        <Grid container spacing={3}>
          {/* Cart items */}
          <Grid item xs={12} md={8}>
            {cart.map((item) => (
              <Card key={item.policy.id} sx={{ mb: 2 }}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                    <Box flex={1}>
                      <Box display="flex" gap={1} mb={1} flexWrap="wrap">
                        <Chip label={item.policy.category} size="small" color="primary" variant="outlined" />
                        {item.policy.claim_settlement_ratio != null && (
                          <Chip
                            label={`CSR ${item.policy.claim_settlement_ratio}%`}
                            size="small"
                            color={item.policy.claim_settlement_ratio >= 95 ? 'success' : 'warning'}
                          />
                        )}
                      </Box>
                      <Typography variant="subtitle1" fontWeight={600}>
                        {item.policy.policy_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" mb={1}>
                        {item.policy.provider}
                      </Typography>

                      <Grid container spacing={2} mt={0.5}>
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">{t.annualPremium}</Typography>
                          <Typography variant="body1" fontWeight={700} color="primary.main">
                            ₹{item.policy.premium.toLocaleString()}
                          </Typography>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                          <Typography variant="caption" color="text.secondary">{t.coverageSumAssured}</Typography>
                          <Typography variant="body1" fontWeight={600}>
                            ₹{(item.policy.coverage / 100000).toFixed(1)}L
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="caption" color="text.secondary">{t.waitingPeriod}</Typography>
                          <Typography variant="body2">
                          {item.policy.waiting_period_days == null
                            ? t.notAvailable
                            : item.policy.waiting_period_days === 0
                              ? t.none
                              : `${item.policy.waiting_period_days} ${t.days}`}
                          </Typography>
                        </Grid>
                      </Grid>

                      {item.policy.benefits && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          ✓ {item.policy.benefits}
                        </Typography>
                      )}
                    </Box>

                    {/* Remove button */}
                    <IconButton
                      color="error"
                      onClick={() => removeFromCart(item.policy.id)}
                      sx={{ ml: 1 }}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Grid>

          {/* Order summary */}
          <Grid item xs={12} md={4}>
            <Card sx={{ position: { md: 'sticky' }, top: { md: 80 } }}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2}>{t.orderSummary}</Typography>

                {cart.map((item) => (
                  <Box key={item.policy.id} display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body2" color="text.secondary" sx={{ flex: 1, mr: 1 }}>
                      {item.policy.policy_name}
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      ₹{item.policy.premium.toLocaleString()}
                    </Typography>
                  </Box>
                ))}

                <Divider sx={{ my: 2 }} />

                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body1" fontWeight={600}>{t.totalAnnualPremium}</Typography>
                  <Typography variant="h6" fontWeight={700} color="primary.main">
                    ₹{total.toLocaleString()}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  ≈ ₹{Math.round(total / 12).toLocaleString()}/month
                </Typography>

                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  startIcon={<ShoppingCartCheckoutIcon />}
                  sx={{ mt: 3, py: 1.5 }}
                  onClick={() => navigate('/payment')}
                >
                  {t.paymentInfo}
                </Button>

                <Button
                  fullWidth variant="outlined" sx={{ mt: 1 }}
                  disabled={cart.length < 2}
                  onClick={() => navigate('/compare')}
                >
                  {t.compareTitle}
                </Button>

                <Button
                  fullWidth variant="outlined" sx={{ mt: 1 }}
                  onClick={() => navigate('/policies')}
                >
                  {t.addMorePolicies}
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Layout>
  );
};

export default CartPage;
