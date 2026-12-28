import { createElement } from 'react'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { heroesTheme } from '../../styles/theme.mts'
import type { ReactElement } from 'react'

export function themed(screen: ReactElement): ReactElement {
  return createElement(
    StyledEngineProvider,
    { enableCssLayer: true },
    createElement(ThemeProvider, { theme: heroesTheme }, screen),
  )
}
