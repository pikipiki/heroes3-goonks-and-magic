import { HostedCastleChoiceCopy } from './HostedCastleChoiceCopy'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Copie du choix de château',
  component: HostedCastleChoiceCopy,
  args: { name: 'Château rouge', selectedMark: '✓' },
} satisfies Meta<typeof HostedCastleChoiceCopy>

export default META

type Story = StoryObj<typeof META>

export const Selectionne: Story = {}

export const SansSelection: Story = {
  args: { name: 'Château bleu', selectedMark: null },
}
