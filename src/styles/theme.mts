import { createTheme } from '@mui/material/styles'
import { heroesControlFinish, heroesTypography } from './control-finish.mts'
import { NAVIGATION_OVERRIDES } from './theme-navigation.mts'
import { ACTION_OVERRIDES } from './theme-actions.mts'
import { SURFACE_OVERRIDES } from './theme-surfaces.mts'

import type { FontRole } from './theme.types.mjs'

const DEFAULT_FONT_WEIGHT = 400
const HEROES_THEME = createTheme({
  spacing: 8,
  shape: { borderRadius: 0 },
  palette: {
    mode: 'dark',
    primary: { main: '#edca84', contrastText: '#302007' },
    secondary: { main: '#dec8a4' },
    error: { main: '#ffb4ab' },
    success: { main: '#b5f07a' },
    background: { default: '#241a10', paper: '#302318' },
    text: { primary: '#fff0cc', secondary: '#dec8a4' },
    divider: '#a88c63',
  },
  typography: heroesTypography,
  zIndex: { modal: 2147483000, tooltip: 2147483001 },
  components: {
    ...NAVIGATION_OVERRIDES,
    ...ACTION_OVERRIDES,
    ...SURFACE_OVERRIDES,
  },
})

function font(role: FontRole): string {
  const value = HEROES_THEME.typography[role]
  const weight = value.fontWeight || DEFAULT_FONT_WEIGHT
  const family = value.fontFamily || HEROES_THEME.typography.fontFamily

  return `${weight} ${value.fontSize}px/${value.lineHeight} ${family}`
}

const TYPOGRAPHY_TOKENS: Record<string, string> = {}
const VARIANTS: readonly [string, unknown][] = Object.entries(
  HEROES_THEME.typography,
)
for (const [role, value] of VARIANTS) {
  const isRecord = typeof value === 'object' && value !== null
  const hasSize = isRecord && 'fontSize' in value
  if (hasSize && typeof value.fontSize === 'number') {
    TYPOGRAPHY_TOKENS['type-' + role] = value.fontSize + 'px'
  }
}

const HEROES_TOKENS = {
  'control-shadow': heroesControlFinish.boxShadow,
  'control-shadow-hover': heroesControlFinish['&:hover'].boxShadow,
  ...TYPOGRAPHY_TOKENS,
  'space-1': HEROES_THEME.spacing(0.5),
  'space-2': HEROES_THEME.spacing(1),
  'space-3': HEROES_THEME.spacing(1.5),
  'space-4': HEROES_THEME.spacing(2),
  'space-6': HEROES_THEME.spacing(3),
  touch: '48px',
  field: '56px',
  appbar: '64px',
  icon: '24px',
  'radius-field': '0px',
  'radius-control': '0px',
  'radius-panel': '0px',
  surface: HEROES_THEME.palette.background.default,
  'surface-container': HEROES_THEME.palette.background.paper,
  'surface-high': '#423323',
  'on-surface': HEROES_THEME.palette.text.primary,
  'on-surface-variant': HEROES_THEME.palette.text.secondary,
  outline: HEROES_THEME.palette.divider,
  primary: HEROES_THEME.palette.primary.main,
  'primary-container': '#651c10',
  'on-primary-container': HEROES_THEME.palette.text.primary,
  'on-primary': HEROES_THEME.palette.primary.contrastText,
  'secondary-container': '#57452d',
  'on-secondary': '#ffedc8',
  success: HEROES_THEME.palette.success.main,
  error: HEROES_THEME.palette.error.main,
  'on-error': '#690005',
  focus: '#fff0b1',
  'font-resource': font('resource'),
  'font-resource-value': font('resourceValue'),
  'font-title': font('h2'),
  'font-title-compact': font('h3'),
  'font-tab': font('caption'),
  'font-label': font('button'),
  'font-label-medium': '500 12px/16px ' + HEROES_THEME.typography.fontFamily,
  'font-body': font('body1'),
  'font-body-medium': font('body2'),
  'font-body-small': font('caption'),
  'motion-fast': '120ms',
  'elevation-menu': HEROES_THEME.shadows[8],
}

export { HEROES_THEME as heroesTheme, HEROES_TOKENS as heroesTokens }
