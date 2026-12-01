import React, { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Stack, Typography,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import Layout from '../components/Layout/Navbar';
import { reportsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const InsuranceDnaPage: React.FC = () => {
  const { t } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloaded, setDownloaded] = useState(false);

  const downloadReport = async () => {
    setLoading(true);
    setError('');
    setDownloaded(false);
    try {
      const { data } = await reportsApi.downloadInsuranceDna();
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'insurance-dna-report.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
    } catch (requestError: any) {
      setError(requestError.response?.data?.detail || t.dnaReportError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 900, mx: 'auto' }}>
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
            <Typography variant="h4" fontWeight={700}>{t.dnaReportTitle}</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, mb: 3, lineHeight: 1.7 }}>
              {t.dnaReportDescription}
            </Typography>
            <Stack spacing={1} sx={{ mb: 3 }}>
              {[t.dnaProfileSummary, t.dnaHlvAndGaps, t.dnaInflationProjection, t.dnaRecommendationsAndActions].map((item) => (
                <Typography key={item} color="text.secondary">• {item}</Typography>
              ))}
            </Stack>
            <Button
              variant="contained"
              size="large"
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <DownloadOutlinedIcon />}
              disabled={loading}
              onClick={downloadReport}
            >
              {loading ? t.generatingReport : t.downloadDnaReport}
            </Button>
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            {downloaded && <Alert severity="success" sx={{ mt: 2 }}>{t.dnaReportDownloaded}</Alert>}
            <Alert severity="info" sx={{ mt: 2 }}>
              {t.dnaReportDisclaimer}
            </Alert>
          </CardContent>
        </Card>
      </Box>
    </Layout>
  );
};

export default InsuranceDnaPage;
