import type { UserConfig } from 'vite'

interface StorybookConfig {
  framework: '@storybook/react-vite'
  stories: string[]
  addons: string[]
  staticDirs: { from: string; to: string }[]
  viteFinal<Options extends UserConfig>(
    options: Options,
  ): Options & { resolve: { dedupe: string[] } }
}

declare const config: StorybookConfig

export default config
