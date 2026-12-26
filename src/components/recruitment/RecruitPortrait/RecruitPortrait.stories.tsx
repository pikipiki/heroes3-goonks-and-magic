import { expect, waitFor } from 'storybook/test'
import { RecruitPortrait } from './RecruitPortrait'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Piquier', icon: '' }
const SOLDIERS = './web/h3-theme/castle-creatures/soldiers-v1.webp'
const BROKEN_IMAGE = 'data:image/png;base64,IA=='

const meta = {
  title: 'Recrutement/Portrait de la recrue',
  component: RecruitPortrait,
  args: { unit: PIKEMAN },
} satisfies Meta<typeof RecruitPortrait>

export default meta

type Story = StoryObj<typeof meta>

const readPicture: Story['play'] = async ({
  args: {
    unit: { name },
  },
  canvas,
}) => {
  await expect(canvas.getByRole('img', { name })).toHaveAttribute(
    'src',
    SOLDIERS,
  )
}

const readNativePortrait: Story['play'] = async ({
  args: {
    unit: { key: creatureKey, name },
  },
  canvas,
}) => {
  await waitFor(() =>
    expect(canvas.getByRole('img', { name })).toHaveAttribute(
      'data-creature-key',
      creatureKey,
    ),
  )
}

export const IllustrationFournie: Story = {
  args: { picture: SOLDIERS },
  play: readPicture,
}

export const PortraitNatif: Story = { play: readNativePortrait }

export const IllustrationIndisponible: Story = {
  args: { picture: BROKEN_IMAGE },
  play: readNativePortrait,
}
