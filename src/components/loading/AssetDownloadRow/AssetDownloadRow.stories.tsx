import { Box } from '../../../components/material/components.mjs'
import { AssetDownloadRow } from './AssetDownloadRow'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { AssetDownloadRowProps } from './AssetDownloadRow.types'

function renderDownloadRow({
  filename,
  fullPath,
  progressLabel,
}: AssetDownloadRowProps): ReactElement {
  return (
    <Box component="ul">
      <AssetDownloadRow
        filename={filename}
        fullPath={fullPath}
        progressLabel={progressLabel}
      />
    </Box>
  )
}

const META = {
  title: 'Chargement/Ligne de téléchargement',
  component: AssetDownloadRow,
  render: renderDownloadRow,
  args: {
    filename: 'game.pak',
    fullPath: 'data/game.pak',
    progressLabel: '42 % · 4,2 Mo / 10 Mo',
  },
} satisfies Meta<typeof AssetDownloadRow>

export default META

type Story = StoryObj<typeof META>

export const Ligne: Story = {}
