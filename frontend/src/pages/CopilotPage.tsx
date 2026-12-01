import React, { useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Chip,
  Divider, Paper, Stack, TextField, Typography, Avatar
} from '@mui/material';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import SendIcon from '@mui/icons-material/Send';
import PersonIcon from '@mui/icons-material/Person';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import Layout from '../components/Layout/Navbar';
import { chatApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EXAMPLE_PROMPTS = [
  'Why was this recommended for me?',
  'Do I need critical illness cover?',
  'Can I reduce my premium without losing safety?',
  'How much cover is enough for my family?',
  "What happens if I don't buy any insurance?",
];

interface ChatMessage {
  sender: 'user' | 'copilot';
  text: string;
  tags?: string[];
  grounding?: any;
}

const CopilotPage: React.FC = () => {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'copilot',
      text: `Hello ${user?.full_name || 'there'}! I am your **Personal Insurance Copilot**. Unlike generic chatbots, every recommendation and answer I provide is mathematically grounded in your actual profile, living expenses, Human Life Value (HLV), medical declarations, and calculated coverage gaps. How can I assist your financial protection planning today?`,
      tags: ['Profile-Grounded', 'HLV Engine', 'Actuarial Advisory'],
    },
  ]);

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { sender: 'user', text: textToSend }]);
    setLoading(true);

    try {
      const { data } = await chatApi.copilot(textToSend);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'copilot',
          text: data.response,
          tags: data.context_tags,
          grounding: data.grounding_data,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'copilot',
          text: 'Unable to connect to the advisory engine. Please verify your connection or try asking again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1000, mx: 'auto', p: { xs: 1, md: 2 } }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
            color: 'white',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <SmartToyIcon sx={{ fontSize: 40, color: '#64ffda' }} />
            <Box>
              <Typography variant="h5" fontWeight={800}>Personal Insurance Copilot</Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Hyper-personalized, actuarially grounded answers referencing your specific HLV, liabilities, medical conditions, and surplus budget.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" mb={1}>
            Suggested Inquiries:
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {EXAMPLE_PROMPTS.map((prompt, i) => (
              <Chip
                key={i}
                icon={<HelpOutlineIcon sx={{ fontSize: 14 }} />}
                label={prompt}
                onClick={() => handleSend(prompt)}
                clickable
                variant="outlined"
                sx={{ borderRadius: 2, fontSize: 12 }}
              />
            ))}
          </Box>
        </Box>

        <Card variant="outlined" sx={{ borderRadius: 3, mb: 3, minHeight: 450, display: 'flex', flexDirection: 'column' }}>
          <CardContent sx={{ flex: 1, p: 2.5, overflowY: 'auto', maxHeight: 520 }}>
            <Stack spacing={2.5}>
              {messages.map((m, i) => (
                <Box
                  key={i}
                  sx={{
                    display: 'flex',
                    flexDirection: m.sender === 'user' ? 'row-reverse' : 'row',
                    gap: 1.5,
                    alignItems: 'flex-start',
                  }}
                >
                  <Avatar sx={{ bgcolor: m.sender === 'user' ? 'primary.main' : 'secondary.main', width: 36, height: 36 }}>
                    {m.sender === 'user' ? <PersonIcon fontSize="small" /> : <SmartToyIcon fontSize="small" />}
                  </Avatar>
                  <Box sx={{ maxWidth: '82%' }}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        bgcolor: m.sender === 'user' ? 'primary.main' : 'action.hover',
                        color: m.sender === 'user' ? 'white' : 'text.primary',
                        whiteSpace: 'pre-line',
                        lineHeight: 1.6,
                      }}
                    >
                      <Typography variant="body2">{m.text}</Typography>
                    </Paper>
                    {m.tags && m.tags.length > 0 && (
                      <Box display="flex" gap={0.75} mt={0.75} flexWrap="wrap">
                        {m.tags.map((tag, tIdx) => (
                          <Chip key={tIdx} label={tag} size="small" variant="outlined" sx={{ height: 18, fontSize: 10 }} />
                        ))}
                      </Box>
                    )}
                  </Box>
                </Box>
              ))}
              {loading && (
                <Box display="flex" gap={1.5} alignItems="center">
                  <Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36 }}>
                    <SmartToyIcon fontSize="small" />
                  </Avatar>
                  <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                    <CircularProgress size={18} />
                  </Paper>
                </Box>
              )}
            </Stack>
          </CardContent>
          <Divider />
          <Box sx={{ p: 2, bgcolor: 'background.default' }}>
            <Stack direction="row" spacing={1.5}>
              <TextField
                fullWidth
                size="small"
                placeholder="Ask your insurance copilot anything regarding your family protection, budget, or policy terms..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                disabled={loading}
              />
              <Button variant="contained" onClick={() => handleSend()} disabled={loading || !input.trim()} endIcon={<SendIcon />}>
                Send
              </Button>
            </Stack>
          </Box>
        </Card>
      </Box>
    </Layout>
  );
};

export default CopilotPage;
