import React, { useState, useRef, useEffect } from 'react';
import {
  Box, Paper, Typography, TextField, IconButton, Avatar,
  Fab, Tooltip, Divider, Chip,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { chatApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Msg { role: 'user' | 'bot'; text: string; }

const ChatbotWidget: React.FC = () => {
  const { token, t } = useAuth();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'bot', text: t.chatWidgetWelcome },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState<string | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, open]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setMsgs((p) => [...p, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      if (token) {
        const { data } = await chatApi.send(text, convId);
        setConvId(data.conversation_id);
        setMsgs((p) => [...p, { role: 'bot', text: data.response }]);
      } else {
        // Offline semantic fallback when not logged in
        setMsgs((p) => [...p, { role: 'bot', text: t.chatOfflineResponse }]);
      }
    } catch {
      setMsgs((p) => [...p, { role: 'bot', text: t.chatError }]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <Tooltip title={t.chatWidgetTooltip} placement="left">
        <Fab
          color="primary"
          sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300, boxShadow: 6 }}
          onClick={() => setOpen(true)}
        >
          <SmartToyIcon />
        </Fab>
      </Tooltip>
    );
  }

  return (
    <Paper elevation={12} sx={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 1300,
      width: { xs: 'calc(100vw - 48px)', sm: 360 },
      height: 500, borderRadius: 3, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <Box sx={{ bgcolor: 'primary.main', px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ bgcolor: 'primary.dark', width: 36, height: 36 }}>
          <SmartToyIcon fontSize="small" />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2" fontWeight={700} color="white">{t.insuranceAdvisor}</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>{t.chatbotAssistantDescription}</Typography>
        </Box>
        <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: 'white' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* Messages */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2, bgcolor: 'grey.50' }}>
        {msgs.map((m, i) => (
          <Box key={i} sx={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', mb: 1.5 }}>
            <Box sx={{
              maxWidth: '80%', px: 2, py: 1, borderRadius: 2,
              bgcolor: m.role === 'user' ? 'primary.main' : 'white',
              color: m.role === 'user' ? 'white' : 'text.primary',
              boxShadow: 1,
            }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{m.text}</Typography>
            </Box>
          </Box>
        ))}
        {loading && (
          <Box sx={{ display: 'flex', gap: 0.5, p: 1 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} sx={{
                width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main',
                animation: 'bounce 1.2s infinite', animationDelay: `${i * 0.2}s`,
                '@keyframes bounce': { '0%,80%,100%': { transform: 'scale(0)' }, '40%': { transform: 'scale(1)' } },
              }} />
            ))}
          </Box>
        )}
        <div ref={bottomRef} />
      </Box>

      {/* Quick prompts */}
      <Box sx={{ px: 1.5, py: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap', bgcolor: 'white' }}>
        {[t.chatPromptLife, t.chatPromptHealth, t.chatPromptTravel, t.chatPromptCoverage].map((q) => (
          <Chip key={q} label={q} size="small" variant="outlined" onClick={() => send(q)}
            sx={{ cursor: 'pointer', fontSize: 11 }} />
        ))}
      </Box>

      <Divider />

      {/* Input */}
      <Box sx={{ p: 1.5, display: 'flex', gap: 1, bgcolor: 'white' }}>
        <TextField
          fullWidth size="small" placeholder={t.chatWidgetPlaceholder}
          value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
        />
        <IconButton color="primary" onClick={() => send(input)} disabled={loading || !input.trim()}
          sx={{ bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' }, '&:disabled': { bgcolor: 'grey.300' } }}>
          <SendIcon fontSize="small" />
        </IconButton>
      </Box>
    </Paper>
  );
};

export default ChatbotWidget;
