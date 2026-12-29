import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    primary: { main: '#5345bd', light: '#e8e4ff', contrastText: '#fff' },
    secondary: { main: '#256e52', light: '#d9f4e3' },
    background: { default: '#f3f4fa', paper: '#fff' },
    text: { primary: '#1e2030', secondary: '#575a72' },
    divider: '#dedfed',
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    h1: {
      fontSize: 'clamp(1.45rem, 3.8vw, 2.55rem)',
      fontWeight: 740,
      lineHeight: 1.08,
      letterSpacing: '-0.045em',
    },
    h2: { fontSize: '1.1rem', fontWeight: 690, letterSpacing: '-0.022em' },
    subtitle1: { fontSize: '0.95rem', fontWeight: 580, lineHeight: 1.4 },
    body2: { fontSize: '0.875rem', lineHeight: 1.55 },
    caption: { fontSize: '0.75rem', fontWeight: 590, lineHeight: 1.4 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 48,
          borderRadius: 0,
          textTransform: 'none',
          fontWeight: 400,
        },
      },
    },
    MuiSlider: {
      styleOverrides: { root: { minHeight: 48, boxSizing: 'border-box' } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { height: 7, borderRadius: 4 } },
    },
  },
})
