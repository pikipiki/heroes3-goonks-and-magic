import { expect, fn, screen } from 'storybook/test'
import { SelectField } from './SelectField'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Liste seule',
  component: SelectField,
  args: {
    label: 'Niveau de magie',
    value: '1',
    choices: [
      { value: '1', label: 'Niveau 1' },
      { value: '2', label: 'Niveau 2' },
    ],
    onChange: fn(),
  },
} satisfies Meta<typeof SelectField>

export default meta

type Story = StoryObj<typeof meta>

const chooseLevel: Story['play'] = async ({
  args: { label, onChange },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: 'Niveau 2' }))

  await expect(onChange).toHaveBeenCalledWith('2')
}

export const Niveaux: Story = { play: chooseLevel }
