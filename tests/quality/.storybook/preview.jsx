import React from 'react';
import {Box, ThemeProvider} from '../../../src/ui/components.mjs';
import {heroesReferenceTheme} from '../../../src/ui/heroes-kit.mjs';
import '../../../src/ui/heroes-kit.css';

export default {
  decorators: [
    (Story) => <ThemeProvider theme={heroesReferenceTheme}>
      <Box className="hk-root" sx={{padding: 2}}>
        <Story />
      </Box>
    </ThemeProvider>,
  ],
  parameters: {
    a11y: {test: 'error'},
    layout: 'fullscreen',
  },
};
