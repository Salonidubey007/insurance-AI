import React, { useEffect, useState } from 'react';
import {
  Alert, Box, Chip, CircularProgress, Paper, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import Layout from '../components/Layout/Navbar';
import { feedbackApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FeedbackItem } from '../types';

const FeedbackPage: React.FC = () => {
  const { t } = useAuth();
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    feedbackApi.getAll()
      .then((response) => setFeedbacks(response.data || []))
      .catch(() => setError(t.feedbackLoadError))
      .finally(() => setLoading(false));
  }, [t.feedbackLoadError]);

  const getIcon = (type: string) => {
    if (type === 'like') return <ThumbUpIcon color="success" fontSize="small" />;
    if (type === 'dislike') return <ThumbDownIcon color="error" fontSize="small" />;
    if (type === 'purchase') return <ShoppingCartIcon color="primary" fontSize="small" />;
    return null;
  };

  const actionLabel = (type: string) => {
    if (type === 'like') return t.like;
    if (type === 'dislike') return t.dislike;
    if (type === 'purchase') return t.addToCart;
    return type;
  };

  return (
    <Layout>
      <Typography variant="h5" fontWeight={700} mb={1}>{t.feedbackTitle}</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>{t.feedbackDescription}</Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? (
        <Box textAlign="center" mt={6}><CircularProgress /></Box>
      ) : feedbacks.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">{t.noFeedback}</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell><strong>{t.interactionId}</strong></TableCell>
                <TableCell><strong>{t.policyId}</strong></TableCell>
                <TableCell><strong>{t.feedbackAction}</strong></TableCell>
                <TableCell><strong>{t.userComment}</strong></TableCell>
                <TableCell><strong>{t.recordedAt}</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {feedbacks.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>#{item.id}</TableCell>
                  <TableCell>#{item.policy_id}</TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={1}>
                      {getIcon(item.feedback_type)}
                      <Chip label={actionLabel(item.feedback_type)} size="small" />
                    </Box>
                  </TableCell>
                  <TableCell>{item.comment || '—'}</TableCell>
                  <TableCell>{new Date(item.created_at).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Layout>
  );
};

export default FeedbackPage;
