import {fileURLToPath} from 'node:url';
import {mergeConfig} from 'vite';

const portraitSources = new Map([
  ['creature-portraits.mts:./ui/mui-runtime.mjs', '../../../src/i18n/messages.ts'],
  ['goonk-hd-portraits.mts:./goonk-hd-portraits-data.mjs', '../../../web/goonk-hd-portraits-data.mjs'],
]);
const browserSourceDirectory = '/src/browser/';

const portraitSourcesPlugin = {
  name: 'goonk-portrait-sources',
  enforce: 'pre',
  resolveId(source, importer) {
    if (!importer?.includes(browserSourceDirectory)) return null;
    const relativeImporter = importer.split(browserSourceDirectory).at(-1);
    const location = portraitSources.get(relativeImporter + ':' + source);
    return location ? fileURLToPath(new URL(location, import.meta.url)) : null;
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
      plugins: [portraitSourcesPlugin],
      resolve: {dedupe: ['react', 'react-dom', 'storybook']},
    });
  },
};
