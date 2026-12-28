import { KIT_COLORS } from './reference-palette.mts'
import { heroesStone as stone } from '../../../styles/control-finish.mts'
import type { ThemeOptions } from '@mui/material/styles'

export const DIALOG_OVERRIDES: NonNullable<ThemeOptions['components']> = {
  MuiDialog: {
    styleOverrides: {
      paper: {
        color: KIT_COLORS.ink,
        backgroundColor: '#261b10',
        backgroundImage: `url(${stone})`,
        border: '12px solid transparent',
        borderImage: 'url(/web/h3-theme/recruit-frame.png) 18 18 28 18 stretch',
        borderRadius: 0,
      },
    },
  },
  MuiDialogTitle: {
    styleOverrides: {
      root: {
        fontSize: 22,
        lineHeight: '28px',
      },
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: {
        padding: 16,
        gap: 8,
        flexWrap: 'wrap',
      },
    },
  },
  MuiAlert: {
    styleOverrides: {
      root: {
        borderRadius: 0,
        color: KIT_COLORS.ink,
        background: '#332315',
        border: '1px solid #a5884b',
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        height: 'auto',
        minHeight: 32,
        borderRadius: 0,
        border: '1px solid #a5884b',
        background: '#382514',
        color: KIT_COLORS.ink,
      },
    },
  },
  MuiTooltip: {
    styleOverrides: {
      tooltip: {
        borderRadius: 0,
        border: '1px solid #a5884b',
        background: '#191109',
        color: KIT_COLORS.ink,
        fontSize: 12,
      },
    },
  },
}
