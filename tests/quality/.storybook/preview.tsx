import React from 'react'
import { configure } from 'storybook/test'
import {
  Box,
  ThemeProvider,
} from '../../../src/components/material/components.mjs'
import { heroesReferenceTheme } from '../../../src/components/game/heroes-kit.mts'
import '../../../src/styles/heroes-kit.css'

import type { Preview } from '@storybook/react-vite'

const VISIBLE_LIMIT_MS = 10_000

configure({ asyncUtilTimeout: VISIBLE_LIMIT_MS })

export default {
  decorators: [
    (Story) => (
      <ThemeProvider theme={heroesReferenceTheme}>
        <Box className="hk-root" sx={{ padding: 2 }}>
          <Story />
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    a11y: { test: 'error' },
    layout: 'fullscreen',
  },
} satisfies Preview
