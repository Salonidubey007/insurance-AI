import React from 'react';
import { Box, Stack, Typography, Chip } from '@mui/material';

interface BrandLogoProps {
  brandName?: string;
  tagline?: string;
  showTagline?: boolean;
  onClick?: () => void;
  size?: number;
}

const BrandLogo: React.FC<BrandLogoProps> = ({
  brandName = 'InsureAI',
  tagline,
  showTagline = false,
  onClick,
  size = 38,
}) => (
  <Box
    onClick={onClick}
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1.25,
      cursor: onClick ? 'pointer' : 'default',
      userSelect: 'none',
    }}
  >
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="InsureAI Logo"
    >
      <defs>
        <linearGradient id="insureai_shield_grad" x1="4" y1="2" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <path
        d="M22 3L6 9.5V20.5C6 30.8 12.8 39.2 22 42C31.2 39.2 38 30.8 38 20.5V9.5L22 3Z"
        fill="url(#insureai_shield_grad)"
      />
      <path
        d="M22 6.5L9.5 11.6V20.4C9.5 28.8 14.8 35.8 22 38.3C29.2 35.8 34.5 28.8 34.5 20.4V11.6L22 6.5Z"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.2"
      />
      {/* Protective pulse / check */}
      <path
        d="M14.5 22.5H18.2L20.5 17L23.8 27L26.2 21.5H29.8"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="31.5" cy="14" r="2.2" fill="#34D399" />
    </svg>
    <Box>
      <Stack direction="row" spacing={0.75} alignItems="center">
        <Typography
          variant="h6"
          fontWeight={800}
          color="text.primary"
          lineHeight={1.05}
          sx={{ fontSize: '1.15rem', letterSpacing: '-0.02em' }}
        >
          {brandName}
        </Typography>
        <Chip
          label="Advisory"
          size="small"
          color="primary"
          variant="outlined"
          sx={{
            height: 18,
            fontSize: '0.62rem',
            fontWeight: 700,
            display: { xs: 'none', sm: 'inline-flex' },
            '& .MuiChip-label': { px: 0.75 },
          }}
        />
      </Stack>
      {showTagline && tagline && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.1, mt: 0.2 }}>
          {tagline}
        </Typography>
      )}
    </Box>
  </Box>
);

export default BrandLogo;
