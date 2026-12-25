import { expect, waitFor } from 'storybook/test'
import { GamePicture } from './GamePicture'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

const meta = {
  title: 'Images/Image du jeu',
  component: GamePicture,
  args: { source: PIXEL },
} satisfies Meta<typeof GamePicture>

export default meta

type Story = StoryObj<typeof meta>

const findPicture: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByAltText('')).toBeInTheDocument()
}

const findNoPicture: Story['play'] = async ({ canvas }) => {
  await waitFor(() => expect(canvas.queryByAltText('')).not.toBeInTheDocument())
}

export const Chargee: Story = { play: findPicture }

export const Absente: Story = {
  args: { source: 'data:image/png;base64,AAAA' },
  play: findNoPicture,
}
