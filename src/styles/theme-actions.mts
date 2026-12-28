import { heroesControlFinish } from './control-finish.mts'
import { BUTTON_FRAME, STONE_TEXTURE } from './theme-textures.mts'

import type { CSSObject, ThemeOptions } from '@mui/material/styles'
import type { ThemeStyleContext } from './theme.types.mjs'

const BUTTON_TRANSITION_DURATION = 120
const CONTROL_FINISH_STYLES: CSSObject = heroesControlFinish

function styleButtonRoot({ theme }: ThemeStyleContext): CSSObject {
  return {
    '@layer mui': {
      minHeight: '48px',
      minWidth: '48px',
      '&:not(.ui-choice-tile)': { padding: theme.spacing(1, 1.5) },
      borderRadius: '0',
      fontFamily: theme.typography.fontFamily,
      fontSize: '14px',
      letterSpacing: '0',
      fontWeight: '400',
      lineHeight: '20px',
      textTransform: 'none',
      whiteSpace: 'normal',
      wordBreak: 'normal',
      overflowWrap: 'normal',
      hyphens: 'none',
      boxSizing: 'border-box',
      border: '4px solid transparent',
      borderImage: 'url("' + BUTTON_FRAME + '") 5 fill stretch',
      backgroundImage: 'url("' + STONE_TEXTURE + '")',
      color: theme.palette.text.primary,
      backgroundColor: theme.palette.background.paper,
      transition: theme.transitions.create(
        ['background-color', 'box-shadow', 'color'],
        { duration: BUTTON_TRANSITION_DURATION },
      ),
      '&.MuiButton-contained': {
        backgroundColor: '#651c10',
        borderColor: theme.palette.primary.main,
      },
      '&.Mui-disabled': { opacity: '.38' },
      '&.Mui-focusVisible': {
        outline: '3px solid #fff0b1',
        outlineOffset: '2px',
      },
      '&:hover': { backgroundColor: '#423323' },
      '& .town-action-icon': { width: '24px', height: '24px' },
      '&.ui-icon-button': {
        width: '48px',
        height: '48px',
        minHeight: '48px',
        padding: '0',
        fontSize: '24px',
      },
      '&[data-ui=move]': { padding: theme.spacing(1) },
      '&.army-upgrade-all': {
        padding: '0',
        fontSize: '12px',
        lineHeight: '16px',
      },
      '&[data-ui-variant=danger]': {
        background: '#ffb4ab',
        color: '#690005',
      },
      ...CONTROL_FINISH_STYLES,
      borderWidth: '1px',
      '&.ui-choice-tile': { borderWidth: '1px' },
      '&.ui-choice-tile:is([aria-pressed=true],.selected,[aria-selected=true]),&.ui-choice-tile:is([aria-pressed=true],.selected,[aria-selected=true]):hover':
        {
          backgroundColor: '#651c10',
          backgroundImage: 'linear-gradient(180deg,#741c17,#410d0b)',
          borderColor: '#edca84',
          outline: 'none',
          boxShadow: 'inset 0 0 0 1px #edca84,0 0 10px rgba(237,202,132,0.65)',
        },
      '&.hall-form': {
        fontSize: theme.typography.creatureCard.fontSize + 'px',
        lineHeight: theme.typography.creatureCard.lineHeight,
      },
      '&.MuiButton-contained,&[data-ui-variant=filled]': {
        backgroundImage:
          'linear-gradient(#a73a23c9,#64150bec),url("' + STONE_TEXTURE + '")',
      },
    },
  }
}

function styleIconButtonRoot({ theme }: ThemeStyleContext): CSSObject {
  return {
    '@layer mui': {
      width: '48px',
      height: '48px',
      minWidth: '48px',
      minHeight: '48px',
      padding: '8px',
      borderRadius: '0',
      color: theme.palette.text.primary,
      border: '4px solid transparent',
      borderImage: 'url("' + BUTTON_FRAME + '") 5 fill stretch',
      backgroundImage: 'url("' + STONE_TEXTURE + '")',
      backgroundColor: theme.palette.background.paper,
      fontSize: '24px',
      '&.Mui-focusVisible': {
        outline: '3px solid #fff0b1',
        outlineOffset: '2px',
      },
      ...CONTROL_FINISH_STYLES,
      borderWidth: '1px',
    },
  }
}

export const ACTION_OVERRIDES: NonNullable<ThemeOptions['components']> = {
  MuiButton: {
    defaultProps: { variant: 'outlined', disableElevation: true },
    styleOverrides: {
      root: styleButtonRoot,
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: styleIconButtonRoot,
    },
  },
  MuiCheckbox: {
    styleOverrides: {
      root: {
        '@layer mui': {
          minWidth: '48px',
          minHeight: '48px',
          padding: '12px',
          borderRadius: '0',
          '& input': {
            width: '100%',
            height: '100%',
            margin: '0',
            padding: '0',
          },
        },
      },
    },
  },
  MuiRadio: {
    styleOverrides: {
      root: {
        '@layer mui': {
          minWidth: '48px',
          minHeight: '48px',
          padding: '12px',
          borderRadius: '0',
          '& input': {
            width: '100%',
            height: '100%',
            margin: '0',
            padding: '0',
          },
        },
      },
    },
  },
  MuiFormControlLabel: {
    styleOverrides: {
      root: {
        '@layer mui': {
          display: 'flex',
          alignItems: 'center',
          margin: '0',
          width: '100%',
          minWidth: '0',
          minHeight: '48px',
          gap: '8px',
        },
      },
      label: {
        '@layer mui': {
          flex: '1',
          minWidth: '0',
          fontSize: '14px',
          lineHeight: '20px',
          '&>span': { display: 'flex', alignItems: 'center', gap: '8px' },
          '& img': { width: '32px', height: '32px', flex: '0 0 32px' },
          '& img.ui-radio-choice-icon': {
            width: '60px',
            height: '24px',
            flex: '0 0 auto',
            objectFit: 'contain',
          },
        },
      },
    },
  },
}
