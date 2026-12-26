import { expect, fn } from 'storybook/test'
import { CreatureAdviceContent } from './CreatureAdviceContent'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Créatures/Contenu du conseil',
  component: CreatureAdviceContent,
  args: {
    unit: { name: 'Archer', count: 8 },
    onClose: fn(),
    onSelect: fn(),
  },
} satisfies Meta<typeof CreatureAdviceContent>

export default meta

type Story = StoryObj<typeof meta>

const compareStacks: Story['play'] = async ({
  canvas,
  userEvent,
  args: { onSelect },
}) => {
  await expect(
    canvas.getByRole('heading', { name: 'Archer × 8' }),
  ).toBeVisible()
  await expect(
    canvas.getByRole('columnheader', { name: /Votre pile/ }),
  ).toBeVisible()
  await expect(
    canvas.getByRole('heading', { name: 'Compatibilité équipe' }),
  ).toBeVisible()
  await userEvent.click(
    canvas.getByRole('button', { name: 'Recruter les archers' }),
  )
  await expect(onSelect).toHaveBeenCalledOnce()
}

const readSingleStack: Story['play'] = async ({
  canvas,
  userEvent,
  args: { onClose },
}) => {
  await expect(canvas.getAllByRole('columnheader')).toHaveLength(2)
  await expect(
    canvas.queryByRole('heading', { name: 'Team synergy' }),
  ).not.toBeInTheDocument()
  await userEvent.click(canvas.getByRole('button', { name: 'Close' }))
  await expect(onClose).toHaveBeenCalledOnce()
}

export const AvecCible: Story = {
  args: {
    language: 'fr',
    selectionLabel: 'Recruter les archers',
    advice: {
      verdict: 'recommended',
      action: 'merge',
      headline: 'Cette troupe peut rejoindre votre pile.',
      why: 'La pile devient plus efficace en défense.',
      targetUnit: { name: 'Archer', count: 4 },
      comparison: [
        {
          key: 'damage',
          label: 'Dégâts',
          candidateDisplay: '32',
          targetDisplay: '16',
          diff: 'better',
          highlight: true,
        },
      ],
      teamNotes: [{ kind: 'good', text: 'Votre équipe conserve son moral.' }],
    },
  },
  play: compareStacks,
}

export const SansCible: Story = {
  args: {
    language: 'en',
    advice: {
      verdict: 'neutral',
      headline: 'There is room for a new stack.',
      targetUnit: null,
    },
  },
  play: readSingleStack,
}
