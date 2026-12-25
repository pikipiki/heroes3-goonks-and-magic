import { expect, fn } from 'storybook/test'
import { TavernHeroCard } from './TavernHeroCard'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Ville/Héros de la taverne',
  component: TavernHeroCard,
  args: {
    guest: {
      place: 0,
      heroId: 8,
      name: 'Melodia',
      description: 'Druide · Niv. 2',
    },
    canRecruit: true,
    equipmentLabel: 'Équipement',
    equipmentOfLabel: 'Équipement de',
    recruitLabel: 'Recruter',
    onInspect: fn(),
    onRecruit: fn(),
  },
} satisfies Meta<typeof TavernHeroCard>

export default meta

type Story = StoryObj<typeof meta>

const pressBothButtons: Story['play'] = async ({
  args: { onInspect, onRecruit },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: 'Équipement de Melodia' }),
  )

  await expect(onInspect).toHaveBeenCalledOnce()

  await userEvent.click(
    canvas.getByRole('button', { name: 'Recruter Melodia' }),
  )

  await expect(onRecruit).toHaveBeenCalledOnce()
}

export const Disponible: Story = { play: pressBothButtons }

export const Indisponible: Story = { args: { canRecruit: false } }
