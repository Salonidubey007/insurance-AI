import { createTheme, Theme } from '@mui/material/styles';
import { ThemeMode } from './types';

// Plus Jakarta Sans for headings — warm, modern, used by Indian fintechs
// Inter for body — clean, highly legible at small sizes
const HEADING_FONT = '"Plus Jakarta Sans", "Inter", sans-serif';
const BODY_FONT    = '"Inter", "Plus Jakarta Sans", sans-serif';

const baseTypography = {
  fontFamily: BODY_FONT,
  h1: { fontFamily: HEADING_FONT, fontWeight: 800, letterSpacing: '-0.02em' },
  h2: { fontFamily: HEADING_FONT, fontWeight: 800, letterSpacing: '-0.02em' },
  h3: { fontFamily: HEADING_FONT, fontWeight: 700, letterSpacing: '-0.01em' },
  h4: { fontFamily: HEADING_FONT, fontWeight: 700, letterSpacing: '-0.01em' },
  h5: { fontFamily: HEADING_FONT, fontWeight: 700 },
  h6: { fontFamily: HEADING_FONT, fontWeight: 600 },
  subtitle1: { fontFamily: HEADING_FONT, fontWeight: 600 },
  subtitle2: { fontFamily: HEADING_FONT, fontWeight: 600 },
  body1: { fontFamily: BODY_FONT, fontWeight: 400, lineHeight: 1.7 },
  body2: { fontFamily: BODY_FONT, fontWeight: 400, lineHeight: 1.65, fontSize: '0.875rem' },
  button: { fontFamily: HEADING_FONT, fontWeight: 600, letterSpacing: '0.01em' },
  caption: { fontFamily: BODY_FONT, fontWeight: 400, fontSize: '0.75rem' },
  overline: { fontFamily: HEADING_FONT, fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.7rem' },
};

const baseComponents = {
  MuiButton: {
    styleOverrides: {
      root: {
        textTransform: 'none' as const,
        fontWeight: 600,
        borderRadius: 10,
        fontFamily: HEADING_FONT,
        fontSize: '0.875rem',
        padding: '8px 18px',
      },
      sizeSmall: {
        padding: '5px 12px',
        fontSize: '0.8125rem',
      },
      containedPrimary: {
        boxShadow: '0 2px 8px rgba(37,99,235,0.2)',
        '&:hover': { boxShadow: '0 4px 14px rgba(37,99,235,0.28)' },
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 14,
        boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 6px 16px rgba(15,23,42,0.03)',
        border: '1px solid rgba(15,23,42,0.08)',
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: { fontFamily: HEADING_FONT, fontWeight: 600, fontSize: '0.75rem', borderRadius: 8 },
    },
  },
  MuiTextField: {
    styleOverrides: {
      root: { '& .MuiOutlinedInput-root': { borderRadius: 10 } },
    },
  },
  MuiPaper: {
    styleOverrides: {
      rounded: { borderRadius: 14 },
    },
  },
  MuiTab: {
    styleOverrides: {
      root: { fontFamily: HEADING_FONT, fontWeight: 600, textTransform: 'none' as const, fontSize: '0.9rem' },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      head: { fontFamily: HEADING_FONT, fontWeight: 700 },
    },
  },
  MuiCssBaseline: {
    styleOverrides: {
      body: {
        fontFamily: BODY_FONT,
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
      },
      '::selection': { background: 'rgba(21,101,192,0.15)' },
    },
  },
};

export const THEMES: Record<ThemeMode, { label: string; theme: Theme }> = {
  light: {
    label: '☀️ Light',
    theme: createTheme({
      palette: {
        mode: 'light',
        primary:    { main: '#2563EB', light: '#60A5FA', dark: '#1D4ED8' },
        secondary:  { main: '#0F766E', light: '#2DD4BF', dark: '#115E59' },
        error:      { main: '#DC2626' },
        warning:    { main: '#F59E0B' },
        success:    { main: '#16A34A' },
        background: { default: '#F8FAFC', paper: '#FFFFFF' },
        text:       { primary: '#0F172A', secondary: '#64748B' },
        divider:    'rgba(15,23,42,0.09)',
      },
      typography: baseTypography,
      shape: { borderRadius: 12 },
      components: baseComponents,
    }),
  },
  dark: {
    label: '🌙 Dark',
    theme: createTheme({
      palette: {
        mode: 'dark',
        primary:    { main: '#60A5FA', light: '#93C5FD', dark: '#3B82F6' },
        secondary:  { main: '#2DD4BF', light: '#5EEAD4', dark: '#14B8A6' },
        error:      { main: '#F87171' },
        warning:    { main: '#FBBF24' },
        success:    { main: '#4ADE80' },
        background: { default: '#0B1220', paper: '#111C2E' },
        text:       { primary: '#F1F5F9', secondary: '#94A3B8' },
        divider:    'rgba(255,255,255,0.08)',
      },
      typography: baseTypography,
      shape: { borderRadius: 12 },
      components: {
        ...baseComponents,
        MuiCard: {
          styleOverrides: {
            root: {
              borderRadius: 16,
              boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
              border: '1px solid rgba(255,255,255,0.08)',
            },
          },
        },
      },
    }),
  },
  ocean: {
    label: '🌊 Ocean',
    theme: createTheme({
      palette: {
        mode: 'light',
        primary:    { main: '#0369a1', light: '#38bdf8', dark: '#075985' },
        secondary:  { main: '#0891b2', light: '#67e8f9', dark: '#0e7490' },
        background: { default: '#f0f9ff', paper: '#ffffff' },
        text:       { primary: '#0c4a6e', secondary: '#0369a1' },
      },
      typography: baseTypography,
      shape: { borderRadius: 12 },
      components: baseComponents,
    }),
  },
  saffron: {
    label: '🪔 Saffron',
    theme: createTheme({
      palette: {
        mode: 'light',
        primary:    { main: '#c2410c', light: '#fb923c', dark: '#9a3412' },
        secondary:  { main: '#15803d', light: '#4ade80', dark: '#166534' },
        background: { default: '#fffbf5', paper: '#ffffff' },
        text:       { primary: '#1c1917', secondary: '#78716c' },
      },
      typography: baseTypography,
      shape: { borderRadius: 12 },
      components: baseComponents,
    }),
  },
};

export default THEMES.light.theme;
