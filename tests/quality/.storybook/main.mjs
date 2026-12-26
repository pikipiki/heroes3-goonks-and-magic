import {fileURLToPath} from 'node:url';
import {mergeConfig} from 'vite';

const browserMessages = fileURLToPath(new URL('../../../src/i18n/messages.ts', import.meta.url));

const portraitMessagesPlugin = {
  name: 'goonk-portrait-messages',
  enforce: 'pre',
  resolveId(source, importer) {
    if (source !== './ui/mui-runtime.mjs') return null;
    if (!importer?.endsWith('/src/browser/creature-portraits.mts')) return null;
    return browserMessages;
  },
};

export default {
  framework: '@storybook/react-vite',
  stories: [
    '../stories/*.stories.jsx',
    '../../../src/{components,containers}/**/*.stories.tsx',
    '../../../src/pages/**/*.stories.tsx',
  ],
  addons: ['@storybook/addon-vitest', '@storybook/addon-a11y', '@storybook/addon-docs'],
  staticDirs: [{from: '../../../web/h3-theme', to: '/web/h3-theme'}],
  viteFinal(config) {
    return mergeConfig(config, {
      plugins: [portraitMessagesPlugin],
      resolve: {dedupe: ['react', 'react-dom', 'storybook']},
    });
  },
};
