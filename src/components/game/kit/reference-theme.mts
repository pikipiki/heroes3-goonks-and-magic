import { KIT_COLORS } from './reference-palette.mts'
import { DIALOG_OVERRIDES } from './reference-theme-surfaces.mts'
import { createTheme } from '@mui/material/styles'
import { heroesTheme } from '../../../components/material/components.mjs'
import { heroesControlFinish as buttonFinish } from '../../../styles/control-finish.mts'
import { heroesSliderStyles } from '../../../styles/control-finish.mts'
import { heroesStone } from '../../../styles/control-finish.mts'

const stone = heroesStone

export const heroesReferenceTheme = createTheme({
  palette: heroesTheme.palette,
  typography: heroesTheme.typography,
  spacing: 8,
  shape: {
    borderRadius: 0,
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          minHeight: 48,
          minWidth: 48,
          padding: '10px 16px',
          borderRadius: 0,
          color: KIT_COLORS.ink,
          textTransform: 'none',
          fontSize: 14,
          lineHeight: '20px',
          fontWeight: 400,
          '&.MuiButton-root': buttonFinish,
          '&.MuiButton-contained': {
            ...buttonFinish,
            backgroundColor: '#751c0e',
            backgroundImage: `linear-gradient(#a73a23c9,#64150bec),url(${stone})`,
            '&:hover': {
              backgroundColor: '#962b12',
              backgroundImage: `linear-gradient(#c74a29c9,#7d1c0ced),url(${stone})`,
              boxShadow: buttonFinish['&:hover'].boxShadow,
              borderColor: '#ffe9a8',
            },
          },
          '&.MuiButton-root[aria-pressed=true]': {
            backgroundImage: `linear-gradient(#a73a23c9,#64150bec),url(${stone})`,
          },
          '&.MuiButton-root[aria-pressed=true]:hover': {
            backgroundImage: `linear-gradient(#c74a29c9,#7d1c0ced),url(${stone})`,
          },
          '&:focus-visible': {
            outline: '3px solid #fff0ab',
            outlineOffset: 3,
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          width: 48,
          height: 48,
          color: KIT_COLORS.ink,
          borderRadius: 0,
          '&.MuiIconButton-root': buttonFinish,
          '&:focus-visible': {
            outline: '3px solid #fff0ab',
            outlineOffset: 3,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: 56,
          borderRadius: 0,
          color: KIT_COLORS.ink,
          background: '#191109',
          boxShadow: 'inset 0 2px 5px #000a, 0 1px 0 #f7d58a33',
          fontSize: 16,
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#edca84',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#ffe59a',
            borderWidth: 2,
          },
        },
        notchedOutline: {
          borderColor: '#c8a560',
        },
        input: {
          padding: '16px 12px',
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: KIT_COLORS.muted,
        },
      },
    },
    MuiMenu: {
      defaultProps: {
        transitionDuration: 0,
      },
      styleOverrides: {
        paper: {
          background: '#2b1b0e',
          border: '2px solid #d7b369',
          borderRadius: 0,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 48,
          whiteSpace: 'normal',
          '&:hover': {
            background: '#72501d',
          },
          '&.Mui-selected': {
            background: '#791e12',
            '&:hover': {
              background: '#9a321c',
            },
          },
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          padding: 12,
          color: '#d8b56e',
          '&:hover': {
            backgroundColor: '#edca841f',
          },
          '&.Mui-checked': {
            color: '#ffe19a',
          },
        },
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: {
          padding: 12,
          color: '#d8b56e',
          '&:hover': {
            backgroundColor: '#edca841f',
          },
          '&.Mui-checked': {
            color: '#ffe19a',
          },
        },
      },
    },
    MuiSlider: {
      styleOverrides: heroesSliderStyles,
    },
    MuiAccordion: {
      defaultProps: {
        disableGutters: true,
      },
      styleOverrides: {
        root: {
          border: '1px solid #c8a560',
          background: '#21170e',
          backgroundImage: `linear-gradient(#24180ee0,#1c120beb),url(${stone})`,
          boxShadow: buttonFinish.boxShadow,
          '&::before': {
            display: 'none',
          },
          '&.Mui-expanded': {
            margin: 0,
          },
        },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: {
          minHeight: 56,
          color: KIT_COLORS.ink,
          '&:hover': {
            backgroundColor: '#edca841a',
          },
        },
        content: {
          gap: 12,
          alignItems: 'center',
        },
        expandIconWrapper: {
          color: '#ffe4a0',
          textShadow: '0 2px 2px #000',
        },
      },
    },
    MuiAccordionDetails: {
      styleOverrides: {
        root: {
          padding: '8px 16px 16px',
          color: KIT_COLORS.muted,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 48,
          color: KIT_COLORS.ink,
          textTransform: 'none',
          fontSize: 14,
          '&:hover': {
            background: '#edca841c',
          },
          '&.Mui-selected': {
            color: '#fff0c2',
            background: '#691b12',
          },
        },
      },
    },
    ...DIALOG_OVERRIDES,
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid #a5884b',
          fontSize: 14,
          padding: '12px 8px',
          color: KIT_COLORS.ink,
        },
        head: {
          background: '#382514',
          fontWeight: 600,
        },
      },
    },
  },
})
