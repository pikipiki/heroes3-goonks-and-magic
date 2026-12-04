import {mergeConfig} from 'vite';

export default {
  framework: '@storybook/react-vite',
  stories: ['../stories/*.stories.jsx'],
  addons: ['@storybook/addon-vitest', '@storybook/addon-a11y', '@storybook/addon-docs'],
  staticDirs: [{from: '../../../web/h3-theme', to: '/web/h3-theme'}],
  viteFinal(config) {
    return mergeConfig(config, {resolve: {dedupe: ['react', 'react-dom']}});
  },
};
