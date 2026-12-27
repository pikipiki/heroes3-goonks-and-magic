import { CommanderDockArt } from './CommanderDockArt'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { CommanderDockArtFallbackProps } from './CommanderDockArt.types'

const meta: Meta<CommanderDockArtFallbackProps> = {
  component: CommanderDockArt,
}

export default meta

export const Fallback: StoryObj<CommanderDockArtFallbackProps> = {
  args: {
    kind: 'fallback',
    source: '/commander.svg',
  },
}
