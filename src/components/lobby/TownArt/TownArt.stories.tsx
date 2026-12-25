import { expect } from 'storybook/test'
import { TownArt } from './TownArt'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Salon/Illustration du château',
  component: TownArt,
  args: {
    town: {
      id: 0,
      name: 'Château',
      backdrop: '/web/h3-theme/lobby/castle.webp',
      crest: '/web/h3-theme/random-castle.svg',
    },
  },
} satisfies Meta<typeof TownArt>

export default meta

type Story = StoryObj<typeof meta>

const checkDecorativeArt: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByAltText('')).toHaveLength(2)
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

const checkEmptyArt: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('figure')).toBeInTheDocument()
  await expect(canvas.queryByAltText('')).not.toBeInTheDocument()
}

export const IllustrationDecorative: Story = { play: checkDecorativeArt }

export const AucunChateau: Story = {
  args: { town: null },
  play: checkEmptyArt,
}
