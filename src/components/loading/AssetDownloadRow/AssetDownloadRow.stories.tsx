import { AssetDownloadRow } from './AssetDownloadRow'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Chargement/Ligne de téléchargement',
  component: AssetDownloadRow,
  args: {
    filename: 'game.pak',
    fullPath: 'data/game.pak',
    progressLabel: '42 % · 4,2 Mo / 10 Mo',
  },
} satisfies Meta<typeof AssetDownloadRow>

export default META

type Story = StoryObj<typeof META>

export const Ligne: Story = {}
