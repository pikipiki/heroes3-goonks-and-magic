import { expect, fn, screen } from 'storybook/test'
import { TownChoice } from './TownChoice'
import type { Meta, StoryObj } from '@storybook/react-vite'

const GOONKBOURG = { id: 1, name: 'Goonkbourg' }
const BRUMES = { id: 2, name: 'Château des Brumes' }

const meta = {
  title: 'Recrutement/Choix de la ville',
  component: TownChoice,
  args: {
    town: GOONKBOURG,
    towns: [GOONKBOURG, BRUMES],
    label: 'Ville',
    onChoose: fn(),
  },
} satisfies Meta<typeof TownChoice>

export default meta

type Story = StoryObj<typeof meta>

const chooseTown: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('combobox', { name: 'Ville' }))
  await userEvent.click(
    await screen.findByRole('option', { name: BRUMES.name }),
  )

  await expect(onChoose).toHaveBeenCalledWith(BRUMES.id)
}

const readTown: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('heading', { name: GOONKBOURG.name }),
  ).toBeInTheDocument()
  await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
}

export const DeuxVilles: Story = { play: chooseTown }

export const UneVille: Story = {
  args: { towns: [GOONKBOURG] },
  play: readTown,
}
