import { createElement } from 'react'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import { heroesTheme } from './theme.mjs'

export const Themed = ({ children }) =>
  createElement(
    StyledEngineProvider,
    { enableCssLayer: true },
    createElement(ThemeProvider, { theme: heroesTheme }, children),
  )
