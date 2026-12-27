import { RecruitStockSummary } from './RecruitStockSummary'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Créatures/Résumé du stock',
  component: RecruitStockSummary,
  args: { stockLabel: 'Stock restant', availableCount: 0 },
} satisfies Meta<typeof RecruitStockSummary>

export default META

type Story = StoryObj<typeof META>

export const StockVide: Story = {}

export const StockPositif: Story = {
  args: { stockLabel: 'Créatures disponibles', availableCount: 6 },
}
