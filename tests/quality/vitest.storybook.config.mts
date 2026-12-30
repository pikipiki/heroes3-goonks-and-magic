import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import { required } from '../../src/browser/required-value.mts'

const sharedComponents = readFileSync(
  new URL('../../src/components/material/components.mts', import.meta.url),
  'utf8',
)
const sharedMuiImports = sharedComponents.matchAll(
  /\bfrom ['"](@mui\/[^'"]+)['"]/gu,
)
const sharedMuiDependencies = Array.from(sharedMuiImports, ([, dependency]) =>
  required(dependency, 'MUI module specifier'),
)

export default defineConfig({
  optimizeDeps: {
    include: [
      '@mui/material',
      '@mui/material/Select',
      '@mui/material/utils',
      'react-dom',
      ...sharedMuiDependencies,
    ],
  },
  plugins: [
    storybookTest({
      configDir: fileURLToPath(new URL('./.storybook', import.meta.url)),
    }),
  ],
  resolve: { dedupe: ['react', 'react-dom'] },
  server: {
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../../src', import.meta.url)),
        fileURLToPath(new URL('../../web/h3-theme', import.meta.url)),
        fileURLToPath(new URL('../../web/ui', import.meta.url)),
        fileURLToPath(new URL('../../node_modules', import.meta.url)),
      ],
    },
  },
  test: {
    name: 'storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }, { browser: 'webkit' }],
    },
  },
})
