import { heroesControlFinish, heroesSliderStyles } from './control-finish.mts'

import type { CSSObject, ThemeOptions } from '@mui/material/styles'
import type { ThemeStyleContext } from './theme.types.mjs'

const TAB_INLINE_SPACING = 1.5
const MENU_ITEM_TEXT_LINE_HEIGHT = 1.25
const MENU_ITEM_BLOCK_SPACING = 0.5
const TAB_LABEL_PADDING = 6
const TOUCH_ROW_HEIGHT = 48
const VERTICAL_STEP_GAP = 16
const STEP_TRANSITION_DURATION = 200
const RATING_SIZE = 16
const CHIP_HEIGHT = 24
const CHIP_TEXT_SIZE = 12
const NORMAL_FONT_WEIGHT = 400
const VERTICAL_CONNECTOR_STYLE = { lineVertical: { minHeight: 8 } }

function chipTone(
  theme: ThemeStyleContext['theme'],
  color: string | undefined,
): string | undefined {
  const entry: unknown = Reflect.get(theme.palette, String(color))
  const hasEntry = typeof entry === 'object' && entry !== null
  const hasTone = hasEntry && 'main' in entry

  if (!hasTone) {
    return undefined
  }

  return typeof entry.main === 'string' ? entry.main : undefined
}

function styleRatingRoot({ theme }: ThemeStyleContext): CSSObject {
  return {
    color: theme.palette.primary.main,
    fontSize: RATING_SIZE,
    gap: 2,
    lineHeight: MENU_ITEM_TEXT_LINE_HEIGHT,
  }
}

function styleRatingIconEmpty({ theme }: ThemeStyleContext): CSSObject {
  return { color: theme.palette.text.secondary }
}

function styleChipRoot({ theme, ownerState }: ThemeStyleContext): CSSObject {
  const tone = chipTone(theme, ownerState?.color)

  const chipTextColor = tone || theme.palette.primary.main
  const chipOutlineColor = tone || theme.palette.divider

  return {
    height: CHIP_HEIGHT,
    borderRadius: 2,
    fontFamily: theme.typography.fontFamily,
    fontSize: CHIP_TEXT_SIZE,
    color: chipTextColor,
    borderColor: chipOutlineColor,
  }
}

function styleTabRoot({ theme }: ThemeStyleContext): CSSObject {
  const menuItemPadding = theme.spacing(MENU_ITEM_BLOCK_SPACING, 1)
  const menuItemFontSize = theme.typography.button.fontSize + 'px'
  const focusedOutline = '2px solid ' + theme.palette.primary.main
  const tabPadding = theme.spacing(1, TAB_INLINE_SPACING)
  const groupPadding = theme.spacing(1, 2)

  return {
    '@layer mui': {
      minHeight: '40px',
      minWidth: '48px',
      maxWidth: 'none',
      padding: menuItemPadding,
      borderRadius: '0',
      fontFamily: theme.typography.fontFamily,
      fontSize: menuItemFontSize,
      lineHeight: '20px',
      fontWeight: '400',
      textTransform: 'none',
      letterSpacing: '0',
      outline: 'none',
      background: 'linear-gradient(#49331e,#2b1c10)',
      border: '0',
      borderBottom: '2px solid transparent',
      boxShadow: 'inset 0 1px #f1d58b22',
      color: theme.palette.text.primary,
      '&.Mui-focusVisible': {
        outline: focusedOutline,
        outlineOffset: '-3px',
      },
      '&.Mui-selected': {
        color: theme.palette.primary.main,
        background: 'linear-gradient(#7c2a1c,#48170e)',
        borderBottomColor: theme.palette.primary.main,
      },
      '.ui-vertical-tabs &': {
        minHeight: '44px',
        padding: tabPadding,
        background: 'transparent',
        backgroundImage: 'none',
        border: '0',
        borderImage: 'none',
        boxShadow: 'none',
        color: theme.palette.text.secondary,
      },
      '.ui-vertical-tabs &:hover': {
        background: 'rgba(237,202,132,0.08)',
        color: theme.palette.text.primary,
      },
      '.ui-vertical-tabs &.Mui-selected': {
        color: theme.palette.primary.main,
        background:
          'linear-gradient(180deg,rgba(116,28,23,0.72),rgba(65,13,11,0.28))',
        borderBottomColor: 'transparent',
      },
      '.MuiTabs-vertical &': {
        width: '100%',
        padding: groupPadding,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        textAlign: 'left',
      },
      '.MuiTabs-vertical &.Mui-selected': {
        background:
          'linear-gradient(90deg,rgba(116,28,23,0.72),rgba(65,13,11,0.28))',
      },
    },
  }
}

function styleStepButtonRoot({ theme }: ThemeStyleContext): CSSObject {
  const toolPadding = theme.spacing(MENU_ITEM_BLOCK_SPACING)

  return {
    '@layer mui': {
      minHeight: '48px',
      minWidth: '0',
      width: '100%',
      margin: '0',
      padding: toolPadding,
      borderRadius: '0',
      textAlign: 'left',
      boxSizing: 'border-box',
    },
  }
}

function styleStepLabelLabel({ theme }: ThemeStyleContext): CSSObject {
  return {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: '16px',
    fontWeight: NORMAL_FONT_WEIGHT,
    overflowWrap: 'normal',
    wordBreak: 'normal',
    '&.Mui-active,&.Mui-completed': { fontWeight: NORMAL_FONT_WEIGHT },
  }
}

function styleAccordionRoot({ theme }: ThemeStyleContext): CSSObject {
  const activeBorder = '1px solid ' + theme.palette.primary.main

  return {
    '@layer mui': {
      minWidth: '0',
      margin: '0',
      border: activeBorder,
      borderImage: 'none',
      borderRadius: '0',
      backgroundColor: theme.palette.background.default,
      backgroundImage: 'none',
      boxShadow: heroesControlFinish.boxShadow,
      '&::before': { display: 'none' },
    },
  }
}

function styleAccordionSummaryRoot({ theme }: ThemeStyleContext): CSSObject {
  const selectorPadding = theme.spacing(
    MENU_ITEM_BLOCK_SPACING,
    TAB_INLINE_SPACING,
  )
  const selectorFontSize = theme.typography.button.fontSize + 'px'

  return {
    '@layer mui': {
      minHeight: '36px',
      padding: selectorPadding,
      fontFamily: theme.typography.fontFamily,
      fontSize: selectorFontSize,
      lineHeight: theme.typography.button.lineHeight,
      fontWeight: '400',
      border: '0',
      borderRadius: '0',
      color: theme.palette.text.primary,
      backgroundImage: 'linear-gradient(#76291d,#49180f)',
      boxSizing: 'border-box',
      '&.Mui-focusVisible': {
        outline: '2px solid #fff0b1',
        outlineOffset: '-3px',
      },
    },
  }
}

function styleAccordionDetailsRoot({ theme }: ThemeStyleContext): CSSObject {
  const arrowPadding = theme.spacing(TAB_INLINE_SPACING)

  return {
    padding: arrowPadding,
    minWidth: 0,
    '&:has(>.lobby-panel-body),&:has(>.scenario-filter-fields)': {
      padding: 0,
    },
  }
}

export const NAVIGATION_OVERRIDES: NonNullable<ThemeOptions['components']> = {
  MuiRating: {
    styleOverrides: {
      root: styleRatingRoot,
      iconEmpty: styleRatingIconEmpty,
      iconFilled: { filter: 'drop-shadow(0 1px 1px #000)' },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: styleChipRoot,
      label: {
        paddingLeft: TAB_LABEL_PADDING,
        paddingRight: TAB_LABEL_PADDING,
      },
    },
  },
  MuiTabs: {
    styleOverrides: {
      root: {
        minHeight: TOUCH_ROW_HEIGHT,
        boxSizing: 'border-box',
        minWidth: 0,
        maxWidth: '100%',
        '&.ui-vertical-tabs:not(.MuiTabs-vertical)': {
          borderBottom: '1px solid rgba(237,202,132,0.28)',
          '& .MuiTabs-indicator': {
            height: '1.5px',
            bottom: 0,
            backgroundColor: '#edca84',
          },
        },
      },
      vertical: {
        borderLeft: '1px solid rgba(237,202,132,0.28)',
        '&[data-indicator-side=right]': {
          borderLeft: 0,
          borderRight: '1px solid rgba(237,202,132,0.28)',
        },
        '& .MuiTabs-indicator': {
          width: '1.5px',
          left: 0,
          right: 'auto',
          backgroundColor: '#edca84',
        },
        '&[data-indicator-side=right] .MuiTabs-indicator': {
          left: 'auto',
          right: 0,
        },
      },
      indicator: { backgroundColor: '#edca84' },
    },
  },
  MuiTab: {
    styleOverrides: {
      root: styleTabRoot,
    },
  },
  MuiStepButton: {
    styleOverrides: {
      root: styleStepButtonRoot,
    },
  },
  MuiStepLabel: {
    styleOverrides: {
      root: { padding: 0 },
      label: styleStepLabelLabel,
    },
  },
  MuiStepConnector: {
    styleOverrides: {
      vertical: { marginLeft: VERTICAL_STEP_GAP, padding: 0 },
      line: { borderColor: '#a88c63' },
      ...VERTICAL_CONNECTOR_STYLE,
    },
  },
  MuiAccordion: {
    defaultProps: {
      disableGutters: true,
      square: true,
      elevation: 0,
      slotProps: {
        transition: { timeout: STEP_TRANSITION_DURATION, unmountOnExit: false },
      },
    },
    styleOverrides: {
      root: styleAccordionRoot,
    },
  },
  MuiAccordionSummary: {
    styleOverrides: {
      root: styleAccordionSummaryRoot,
      content: { '@layer mui': { margin: '0', minWidth: '0' } },
      expandIconWrapper: { color: '#edca84' },
    },
  },
  MuiAccordionDetails: {
    styleOverrides: {
      root: styleAccordionDetailsRoot,
    },
  },
  MuiSlider: { styleOverrides: heroesSliderStyles },
}
