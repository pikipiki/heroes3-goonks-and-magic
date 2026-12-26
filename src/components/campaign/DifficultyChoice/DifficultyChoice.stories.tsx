import { expect, fn, screen } from 'storybook/test'
import { DifficultyChoice } from './DifficultyChoice'
import type { Meta, StoryObj } from '@storybook/react-vite'

const NORMAL = { value: '1', label: 'Normale' }
const HARD = { value: '2', label: 'Difficile' }
const FIXED = 'Difficulté imposée : Difficile'

const meta = {
  title: 'Campagne/Difficulté',
  component: DifficultyChoice,
  args: {
    label: 'Difficulté',
    choices: [NORMAL, HARD],
    value: NORMAL.value,
    onChange: fn(),
  },
} satisfies Meta<typeof DifficultyChoice>

export default meta

type Story = StoryObj<typeof meta>

const chooseHard: Story['play'] = async ({
  args: { label, onChange },
  canvas,
  userEvent,
}) => {
  const difficulty = canvas.getByRole('combobox', { name: label })

  await userEvent.click(difficulty)
  await expect(
    await screen.findByRole('option', { name: NORMAL.label }),
  ).toBeVisible()
  await userEvent.click(await screen.findByRole('option', { name: HARD.label }))

  await expect(onChange).toHaveBeenCalledWith(HARD.value)
}

const readFixed: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(FIXED)).toBeVisible()
  await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
}

export const AuChoix: Story = { play: chooseHard }

export const Imposee: Story = {
  args: { fixedLevel: FIXED, value: HARD.value },
  play: readFixed,
}
