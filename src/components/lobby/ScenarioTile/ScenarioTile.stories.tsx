import { expect, fn } from 'storybook/test'
import { ScenarioTile } from './ScenarioTile'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ScenarioChoice } from '../../../utils/lobbyView.types'

const RIVER: ScenarioChoice = {
  index: 1,
  name: 'The River of Dreams',
  title: 'La rivière des songes',
  details: 'M · 2 joueurs · 1 humain · 1 ordinateur',
  seats: {},
}
const TILE_NAME = /La rivière des songes/

const meta = {
  title: 'Salon/Tuile de scénario',
  component: ScenarioTile,
  args: {
    scenario: RIVER,
    preview: null,
    onChoose: fn(),
  },
} satisfies Meta<typeof ScenarioTile>

export default meta

type Story = StoryObj<typeof meta>

const chooseUsingKeyboard: Story['play'] = async ({
  args: { onChoose, scenario },
  canvas,
  userEvent,
}) => {
  const tile = canvas.getByRole('button', { name: TILE_NAME })

  await userEvent.tab()
  await expect(tile).toHaveFocus()
  await userEvent.keyboard('{Enter}')

  await expect(onChoose).toHaveBeenCalledWith(scenario)
}

export const ChoixAuClavier: Story = { play: chooseUsingKeyboard }

export const ApercuIndisponible: Story = {
  args: {
    preview: { status: 'missing' },
    description: 'Aperçu indisponible',
  },
  play: chooseUsingKeyboard,
}
