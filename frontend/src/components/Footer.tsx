import React from 'react';
import { Box, Container, Divider, Link, Stack, Typography } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Footer: React.FC = () => {
  const { t } = useAuth();
  const navigate = useNavigate();

  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: 'text.secondary',
      }}
    >
      <Container maxWidth="xl" sx={{ py: 3.5, px: { xs: 2, md: 4 } }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2.5}
          justifyContent="space-between"
          alignItems={{ md: 'center' }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1.5,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ShieldOutlinedIcon sx={{ fontSize: 19 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={800} color="text.primary" lineHeight={1.1}>
                {t.brandName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t.tagline}
              </Typography>
            </Box>
          </Stack>

          <Typography variant="body2" sx={{ maxWidth: 620, lineHeight: 1.6 }}>
            {t.footerDescription}
          </Typography>

          <Stack direction="row" spacing={2.5} flexWrap="wrap">
            <Link component="button" variant="body2" underline="hover" color="text.primary" fontWeight={600} onClick={() => navigate('/guide')}>
              {t.insuranceGuide}
            </Link>
            <Link component="button" variant="body2" underline="hover" color="text.primary" fontWeight={600} onClick={() => navigate('/fraud-checker')}>
              {t.fraudChecker}
            </Link>
            <Link component="button" variant="body2" underline="hover" color="text.primary" fontWeight={600} onClick={() => navigate('/profile')}>
              {t.myProfile}
            </Link>
          </Stack>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.6 }}>
          {t.advisoryDisclaimer}
        </Typography>
      </Container>
    </Box>
  );
};

export default Footer;
