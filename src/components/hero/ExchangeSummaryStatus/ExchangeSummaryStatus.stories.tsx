import { ExchangeSummaryStatus } from './ExchangeSummaryStatus'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Résumé d’échange',
  component: ExchangeSummaryStatus,
  args: {
    titleLabel: 'Épée longue × 1',
    descriptionLabel: 'Une lame fiable.',
    route: 'Héros A → Héros B',
    statusLabel: 'Sélectionnez une cible.',
  },
} satisfies Meta<typeof ExchangeSummaryStatus>

export default META

type Story = StoryObj<typeof META>

export const Complet: Story = {}

export const SansTitreNiDescription: Story = {
  args: { titleLabel: undefined, descriptionLabel: undefined },
}
