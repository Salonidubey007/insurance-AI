import React, { useRef, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  Grid, IconButton, InputAdornment, List, ListItem, ListItemIcon, ListItemText,
  Paper, Stack, Tab, Tabs, TextField, Typography, alpha,
} from '@mui/material';
import FindInPageIcon from '@mui/icons-material/FindInPage';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VerifiedIcon from '@mui/icons-material/Verified';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import SendIcon from '@mui/icons-material/Send';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import Layout from '../components/Layout/Navbar';
import { policyApi } from '../api/client';

const SAMPLE_POLICY_TEXT = `Care Health Insurance Plan Wording:
Coverage: Comprehensive in-patient hospitalization with sum insured restoration benefit up to 100% of base sum insured.
Benefits: Pre-hospitalization 60 days, post-hospitalization 90 days, organ donor expenses covered. Cumulative no-claim bonus increases sum insured by 10% per year up to 50%.
Room Rent Capping: Single private room limit applies. Overstepping room rent triggers proportionate deductions on associated surgeon and ICU charges.
Co-Payment: Mandatory 20% co-payment applicable for age 61 and above across all claims.
Waiting Period: Initial 30-day waiting period. Specific diseases (Cataract, Hernia, Joint Replacement) have a 24-month waiting period. Pre-existing diseases covered after 36 months of continuous coverage.
Exclusions: Cosmetic surgeries, dental treatments unless arising from accidental injury, and maternity expenses unless specifically endorsed.`;

const PolicyAnalyzerPage: React.FC = () => {
  const [tab, setTab] = useState<'upload' | 'paste'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docText, setDocText] = useState(SAMPLE_POLICY_TEXT);
  const [policyName, setPolicyName] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // RAG Q&A state
  const [question, setQuestion] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string; citations?: any[] }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setError('Please select a valid PDF file.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('File size exceeds the 10 MB limit.');
        return;
      }
      setSelectedFile(file);
      setError('');
      if (!policyName) {
        setPolicyName(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setError('Please drop a valid .pdf policy document.');
        return;
      }
      setSelectedFile(file);
      setError('');
      if (!policyName) {
        setPolicyName(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'upload') {
        if (!selectedFile) {
          setError('Please select a PDF document first.');
          setLoading(false);
          return;
        }
        const { data } = await policyApi.analyzePdf(selectedFile, policyName || selectedFile.name);
        setResult(data);
        if (data.extracted_text) {
          setDocText(data.extracted_text);
        }
      } else {
        if (!docText.trim()) {
          setError('Please paste policy wording or brochure terms.');
          setLoading(false);
          return;
        }
        const { data } = await policyApi.analyzeDocument(docText, policyName || 'Uploaded Policy Document');
        setResult(data);
      }
      setQaHistory([]);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to analyze policy document.');
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = question.trim();
    const textToQuery = result?.extracted_text || docText;
    if (!query || !textToQuery || qaLoading) return;

    setQaLoading(true);
    try {
      const { data } = await policyApi.askDocument(textToQuery, query);
      setQaHistory((prev) => [
        { q: query, a: data.answer, citations: data.citations },
        ...prev,
      ]);
      setQuestion('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to query policy document.');
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1150, mx: 'auto' }}>
        {/* Header Banner */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, md: 3.5 },
            mb: 3.5,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 60%, #0F766E 100%)',
            color: 'white',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2.5,
                bgcolor: 'rgba(255,255,255,0.12)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <FindInPageIcon sx={{ fontSize: 28, color: '#34D399' }} />
            </Box>
            <Box>
              <Typography variant="h5" fontWeight={800}>
                AI Policy PDF & Clause Analyzer (RAG)
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5, lineHeight: 1.6 }}>
                Upload any health or term insurance policy PDF, brochure, or terms sheet. Our actuarial scanner extracts clauses, flags hidden room-rent sub-limits and co-pays, and lets you ask questions directly about the contract.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        {/* Input Card with Tabs */}
        <Card variant="outlined" sx={{ mb: 3.5 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2.5, pt: 1 }}>
            <Tabs value={tab} onChange={(_, val) => setTab(val)}>
              <Tab icon={<CloudUploadIcon />} iconPosition="start" label="Upload Policy PDF" value="upload" />
              <Tab icon={<ArticleOutlinedIcon />} iconPosition="start" label="Paste Text / Brochure" value="paste" />
            </Tabs>
          </Box>

          <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Stack spacing={2.5}>
              <TextField
                size="small"
                fullWidth
                label="Policy Name or Insurer (Optional)"
                placeholder="e.g. Care Supreme, HDFC ERGO Optima Secure"
                value={policyName}
                onChange={(e) => setPolicyName(e.target.value)}
              />

              {tab === 'upload' ? (
                <Box
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  sx={{
                    border: '2px dashed',
                    borderColor: selectedFile ? 'primary.main' : 'divider',
                    borderRadius: 2.5,
                    p: { xs: 3, md: 4.5 },
                    textAlign: 'center',
                    bgcolor: (theme) => alpha(theme.palette.primary.main, selectedFile ? 0.05 : 0.015),
                    cursor: 'pointer',
                    transition: 'all 180ms ease',
                    '&:hover': {
                      borderColor: 'primary.main',
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
                    },
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    hidden
                    onChange={handleFileChange}
                  />

                  {selectedFile ? (
                    <Stack spacing={1} alignItems="center">
                      <PictureAsPdfIcon sx={{ fontSize: 48, color: 'error.main' }} />
                      <Typography variant="subtitle1" fontWeight={700}>
                        {selectedFile.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready to analyze
                      </Typography>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteOutlineIcon />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        sx={{ mt: 1 }}
                      >
                        Remove & Choose Another
                      </Button>
                    </Stack>
                  ) : (
                    <Stack spacing={1} alignItems="center">
                      <CloudUploadIcon sx={{ fontSize: 50, color: 'primary.main', opacity: 0.8 }} />
                      <Typography variant="subtitle1" fontWeight={700}>
                        Click to upload or drag & drop your Policy PDF
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Supports policy wordings, prospectuses, quotes, and claim sheets up to 10 MB.
                      </Typography>
                    </Stack>
                  )}
                </Box>
              ) : (
                <TextField
                  multiline
                  rows={6}
                  fullWidth
                  label="Paste Policy Document Text, Brochure Summary, or Terms"
                  value={docText}
                  onChange={(e) => setDocText(e.target.value)}
                  helperText="Paste contract clauses, room rent limits, waiting periods, or exclusions text to scan."
                />
              )}

              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                <Typography variant="caption" color="text.secondary">
                  🔒 All document scans are processed locally & confidentially for actuarial advisory.
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleAnalyze}
                  disabled={loading || (tab === 'upload' && !selectedFile) || (tab === 'paste' && !docText.trim())}
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <FindInPageIcon />}
                >
                  {loading ? 'Analyzing Clauses...' : 'Analyze Policy Document'}
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

        {/* Results Section */}
        {result && (
          <Stack spacing={3}>
            {/* Top Scorecard */}
            <Card variant="outlined">
              <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
                <Grid container spacing={3} alignItems="center">
                  <Grid item xs={12} sm={4} md={3} sx={{ textAlign: 'center' }}>
                    <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                      <CircularProgress
                        variant="determinate"
                        value={100}
                        size={92}
                        thickness={5}
                        sx={{ color: 'action.hover', position: 'absolute' }}
                      />
                      <CircularProgress
                        variant="determinate"
                        value={result.safety_score}
                        size={92}
                        thickness={5}
                        color={result.safety_score >= 80 ? 'success' : result.safety_score >= 60 ? 'warning' : 'error'}
                      />
                      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                        <Typography variant="h5" fontWeight={800}>
                          {result.safety_score}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1, fontWeight: 700 }}>
                      SAFETY SCORE / 100
                    </Typography>
                  </Grid>

                  <Grid item xs={12} sm={8} md={9}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 1 }}>
                      <Typography variant="h6" fontWeight={800}>
                        {result.policy_name}
                      </Typography>
                      <Chip
                        label={`${result.transparency_rating} Transparency`}
                        color={result.safety_score >= 80 ? 'success' : result.safety_score >= 60 ? 'warning' : 'error'}
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                      {result.summary}
                    </Typography>

                    {result.document_stats && (
                      <Stack direction="row" spacing={2} sx={{ mt: 1.5 }} flexWrap="wrap">
                        {result.document_stats.page_count && (
                          <Typography variant="caption" color="text.secondary">
                            📄 <strong>{result.document_stats.page_count}</strong> Pages
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          📝 <strong>{result.document_stats.word_count}</strong> Words Analyzed
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          🔍 <strong>{result.document_stats.chunk_count}</strong> RAG Index Chunks
                        </Typography>
                      </Stack>
                    )}
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Red Flags & Key Clauses */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderColor: 'error.light' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                      <WarningAmberIcon color="error" />
                      <Typography variant="subtitle1" fontWeight={800} color="error.main">
                        Critical Red Flags & Covenants
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                      Hidden conditions that can lead to large claim deductions:
                    </Typography>
                    <List disablePadding>
                      {result.red_flags.map((flag: string, i: number) => (
                        <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', py: 0.6 }}>
                          <ListItemIcon sx={{ minWidth: 26, mt: 0.4 }}>
                            <CancelOutlinedIcon color="error" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={flag} primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }} />
                        </ListItem>
                      ))}
                    </List>

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" gutterBottom>
                      OTHER RESTRICTIONS & WAITING PERIODS:
                    </Typography>
                    <List disablePadding>
                      {result.cons.map((con: string, i: number) => (
                        <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', py: 0.4 }}>
                          <ListItemIcon sx={{ minWidth: 26, mt: 0.4 }}>
                            <WarningAmberIcon color="warning" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={con} primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: '100%', borderColor: 'success.light' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                      <CheckCircleOutlineIcon color="success" />
                      <Typography variant="subtitle1" fontWeight={800} color="success.main">
                        Key Advantages & Verified Coverages
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                      Positive protections detected in your policy wording:
                    </Typography>
                    <List disablePadding>
                      {result.pros.map((pro: string, i: number) => (
                        <ListItem key={i} disableGutters sx={{ alignItems: 'flex-start', py: 0.6 }}>
                          <ListItemIcon sx={{ minWidth: 26, mt: 0.4 }}>
                            <CheckCircleOutlineIcon color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={pro} primaryTypographyProps={{ variant: 'body2' }} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* RAG-Retrieved Clause Citations */}
            {result.retrieved_evidence && result.retrieved_evidence.length > 0 && (
              <Card variant="outlined">
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                    RAG-Extracted Policy Clauses & Citations
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                    Exact excerpt sections matched from your uploaded document:
                  </Typography>

                  <Grid container spacing={2}>
                    {result.retrieved_evidence.map((ev: any, idx: number) => (
                      <Grid item xs={12} sm={6} key={idx}>
                        <Box sx={{ p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default', height: '100%' }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                            <Typography variant="caption" fontWeight={700} color="primary.main">
                              {ev.topic}
                            </Typography>
                            <Chip size="small" label={`Section ${ev.chunk_index}`} sx={{ fontSize: '0.65rem', height: 18 }} />
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.55 }}>
                            "{ev.excerpt}"
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </CardContent>
              </Card>
            )}

            {/* Interactive Policy Q&A (RAG Ask) */}
            <Card variant="outlined" sx={{ bgcolor: (theme) => alpha(theme.palette.primary.main, 0.02) }}>
              <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                  <HelpOutlineIcon color="primary" />
                  <Typography variant="subtitle1" fontWeight={800}>
                    Ask AI Anything About This Policy
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Type any query (e.g. "What is the cataract waiting period?", "Is robotic surgery covered?", "What are the ICU room limits?"). The AI retrieves evidence directly from the uploaded text.
                </Typography>

                <Box component="form" onSubmit={handleAskQuestion}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Ask a question about this policy..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton type="submit" color="primary" disabled={qaLoading || !question.trim()}>
                            {qaLoading ? <CircularProgress size={18} /> : <SendIcon fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>

                {qaHistory.length > 0 && (
                  <Stack spacing={2} sx={{ mt: 2.5 }}>
                    {qaHistory.map((qa, i) => (
                      <Paper key={i} variant="outlined" sx={{ p: 2, borderRadius: 2.5, bgcolor: 'background.paper' }}>
                        <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                          Q: {qa.q}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                          {qa.a}
                        </Typography>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Stack>
        )}
      </Box>
    </Layout>
  );
};

export default PolicyAnalyzerPage;
