import { expect, fn } from 'storybook/test'
import { Box, Typography } from '../../../components/material/components.mjs'
import { NativeSurface } from './NativeSurface'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { NativeSurfaceProps } from './NativeSurface.types'

const SURFACE_LABEL = 'Aperçu de la carte'

function MapSurface({ className, attach }: NativeSurfaceProps): ReactElement {
  return (
    <Box component="section" aria-label={SURFACE_LABEL}>
      <Typography component="p">{SURFACE_LABEL}</Typography>
      <NativeSurface className={className} attach={attach} />
    </Box>
  )
}

const detach = fn()
const attach = fn(() => detach)

const meta = {
  title: 'Mise en page/Surface native',
  component: NativeSurface,
  render: MapSurface,
  args: { className: 'native-surface', attach },
} satisfies Meta<typeof NativeSurface>

export default meta

type Story = StoryObj<typeof meta>

const checkAttachment: Story['play'] = async ({ args: { attach }, canvas }) => {
  await expect(
    canvas.getByRole('region', { name: SURFACE_LABEL }),
  ).toBeVisible()
  await expect(attach).toHaveBeenCalled()
}

export const ApercuCarte: Story = { play: checkAttachment }
