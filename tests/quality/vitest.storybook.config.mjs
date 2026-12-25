import {fileURLToPath} from 'node:url';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {playwright} from '@vitest/browser-playwright';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  plugins: [storybookTest({configDir: fileURLToPath(new URL('./.storybook', import.meta.url))})],
  resolve: {dedupe: ['react', 'react-dom', 'storybook']},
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
      instances: [{browser: 'chromium'}, {browser: 'webkit'}],
    },
  },
});
