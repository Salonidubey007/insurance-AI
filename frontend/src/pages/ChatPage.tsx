import React, { useState, useRef, useEffect } from 'react';
import {
  Box, Card, Typography, TextField, IconButton,
  CircularProgress, Chip, Divider, Paper, Avatar
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import Layout from '../components/Layout/Navbar';
import { chatApi } from '../api/client';
import { ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';

const ChatPage: React.FC = () => {
  const { t, language } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: t.chatWelcome,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState<string | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await chatApi.send(text, convId, language);
      setConvId(data.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.response,
          recommended_policies: data.recommended_policies,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: t.chatError },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Typography variant="h5" fontWeight={700} mb={1}>{t.insuranceAdvisor}</Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        {t.chatAdvisorDescription}
      </Typography>

      {/* Quick prompts */}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        {[t.chatPromptHealth, t.chatPromptLife, t.chatPromptTravel, t.chatPromptBusiness, t.chatPromptCoverage].map((p) => (
          <Chip key={p} label={p} onClick={() => send(p)} variant="outlined" size="small"
            sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'primary.light', color: 'white' } }} />
        ))}
      </Box>

      {/* Chat window */}
      <Card sx={{ height: 'calc(100vh - 300px)', display: 'flex', flexDirection: 'column' }}>
        {/* Messages */}
        <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2 }}>
          {messages.map((msg, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 2,
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
              <Avatar sx={{ width: 32, height: 32, flexShrink: 0,
                bgcolor: msg.role === 'user' ? 'primary.main' : 'secondary.main' }}>
                {msg.role === 'user' ? <PersonIcon fontSize="small" /> : <SmartToyIcon fontSize="small" />}
              </Avatar>
              <Box sx={{ maxWidth: '75%' }}>
                <Paper elevation={0} sx={{
                  p: 2, borderRadius: 2,
                  bgcolor: msg.role === 'user' ? 'primary.main' : 'grey.100',
                  color: msg.role === 'user' ? 'white' : 'text.primary',
                }}>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{msg.content}</Typography>
                </Paper>
                {/* Policy cards if returned */}
                {msg.recommended_policies && msg.recommended_policies.length > 0 && (
                  <Box mt={1} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {msg.recommended_policies.slice(0, 3).map((p) => (
                      <Paper key={p.policy_id} elevation={1} sx={{ p: 1.5, minWidth: 200, borderRadius: 2, flex: 1 }}>
                        <Chip label={p.category} size="small" color="primary" variant="outlined" sx={{ mb: 0.5 }} />
                        <Typography variant="caption" fontWeight={700} display="block">{p.policy_name}</Typography>
                        <Typography variant="caption" color="text.secondary">{p.provider}</Typography>
                        <Typography variant="body2" mt={0.5}>₹{p.premium.toLocaleString()}/{t.yearShort}</Typography>
                      </Paper>
                    ))}
                  </Box>
                )}
              </Box>
            </Box>
          ))}
          {loading && (
            <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
                <SmartToyIcon fontSize="small" />
              </Avatar>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: 'grey.100' }}>
                <CircularProgress size={18} />
              </Paper>
            </Box>
          )}
          <div ref={bottomRef} />
        </Box>

        <Divider />

        {/* Input */}
        <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
          <TextField fullWidth placeholder={t.chatPlaceholder} value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            multiline maxRows={3} size="small" />
          <IconButton color="primary" onClick={() => send(input)} disabled={loading || !input.trim()}
            sx={{ bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' },
              '&:disabled': { bgcolor: 'grey.300' } }}>
            <SendIcon fontSize="small" />
          </IconButton>
        </Box>
      </Card>
    </Layout>
  );
};

export default ChatPage;
