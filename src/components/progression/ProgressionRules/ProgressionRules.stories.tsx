import { expect } from 'storybook/test'
import { ProgressionRules } from './ProgressionRules'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Progression/Règles et coût',
  component: ProgressionRules,
  args: {
    title: 'Règles et coût',
    rules: 'Choisis une amélioration.\nElle coûte 3 000 pièces d’or.',
  },
} satisfies Meta<typeof ProgressionRules>

export default meta

type Story = StoryObj<typeof meta>

const openRules: Story['play'] = async ({
  args: { title },
  canvas,
  userEvent,
}) => {
  const summary = canvas.getByRole('button', { name: title })

  await userEvent.click(summary)

  await expect(summary).toHaveAttribute('aria-expanded', 'true')
}

export const Regles: Story = { play: openRules }
