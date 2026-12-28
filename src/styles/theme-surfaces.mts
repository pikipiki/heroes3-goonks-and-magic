import { heroesControlFinish } from './control-finish.mts'
import { STONE_TEXTURE } from './theme-textures.mts'

import type { CSSObject, ThemeOptions } from '@mui/material/styles'
import type { ThemeStyleContext } from './theme.types.mjs'

function styleOutlinedInputRoot({ theme }: ThemeStyleContext): CSSObject {
  return {
    '@layer mui': {
      minHeight: '56px',
      borderRadius: '0',
      fontSize: '16px',
      fontFamily: theme.typography.fontFamily,
      color: theme.palette.text.primary,
      background: theme.palette.background.default,
      padding: '0',
    },
  }
}

function styleStackRoot({ theme }: ThemeStyleContext): CSSObject {
  const dialogActionGap = theme.spacing(2)
  const sidebarButtonGap = theme.spacing(1)

  return {
    '@layer mui': {
      '&.ui-form-stack': {
        display: 'flex',
        flexDirection: 'column',
        gap: dialogActionGap,
      },
      '&.ui-form-section': {
        display: 'flex',
        flexDirection: 'column',
        gap: sidebarButtonGap,
      },
      '&.ui-form-stack p,&.ui-form-section p': { margin: '0' },
    },
  }
}

export const SURFACE_OVERRIDES: NonNullable<ThemeOptions['components']> = {
  MuiOutlinedInput: {
    styleOverrides: {
      root: styleOutlinedInputRoot,
      input: { padding: '16px', fontSize: 16, lineHeight: '24px' },
    },
  },
  MuiMenuItem: {
    styleOverrides: {
      root: {
        minHeight: 48,
        whiteSpace: 'normal',
        overflowWrap: 'normal',
        wordBreak: 'normal',
        padding: '12px 16px',
        fontSize: 14,
        lineHeight: '20px',
      },
    },
  },
  MuiModal: {
    styleOverrides: {
      root: {
        '@layer mui': {
          '&:not(.MuiModal-hidden):not([aria-hidden=true])': {
            display: 'block',
          },
          '&[data-ui-menu-open=false]': {
            display: 'none',
            pointerEvents: 'none',
          },
          '&.MuiModal-hidden': {
            display: 'none',
            visibility: 'hidden',
            pointerEvents: 'none',
          },
        },
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        '@layer mui': {
          backgroundColor: '#24160b',
          backgroundImage:
            'linear-gradient(180deg,rgba(84,52,26,0.65),rgba(46,26,12,0.75)),url("' +
            STONE_TEXTURE +
            '")',
        },
      },
    },
  },
  MuiMenu: {
    defaultProps: { transitionDuration: 0 },
    styleOverrides: {
      paper: {
        border: '1px solid #a88c63',
        background: '#423323',
        borderRadius: 0,
      },
    },
  },
  MuiStack: {
    styleOverrides: {
      root: styleStackRoot,
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { backgroundImage: 'none', borderRadius: 0 },
      outlined: {
        '@layer mui': {
          border: '1px solid #edca84',
          borderImage: 'none',
          boxShadow: heroesControlFinish.boxShadow,
        },
      },
    },
  },
  MuiTooltip: { defaultProps: { enterTouchDelay: 500 } },
  MuiTypography: {
    styleOverrides: {
      root: {
        overflowWrap: 'normal',
        wordBreak: 'normal',
        hyphens: 'none',
      },
    },
  },
}
