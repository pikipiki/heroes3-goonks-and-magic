import { expect, fn, screen } from 'storybook/test'
import { KingdomField } from './KingdomField'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Guilde/Choix du royaume',
  component: KingdomField,
  args: {
    label: 'Comparer avec',
    kingdoms: [
      { color: 0, name: 'Rouge', code: 'Rg' },
      { color: 1, name: 'Bleu', code: 'Bl' },
    ],
    color: null,
    emptyChoice: 'Sans comparaison',
    onChoose: fn(),
  },
} satisfies Meta<typeof KingdomField>

export default meta

type Story = StoryObj<typeof meta>

const chooseBlue: Story['play'] = async ({
  args: { label, onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: 'Bleu' }))

  await expect(onChoose).toHaveBeenCalledWith(1)
}

const findDisabled: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('combobox', { name: label })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
}

export const Royaumes: Story = { play: chooseBlue }

export const SansRoyaume: Story = {
  args: { kingdoms: [] },
  play: findDisabled,
}
