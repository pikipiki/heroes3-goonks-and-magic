import { expect, fn } from 'storybook/test'
import { MithrilPrices } from './MithrilPrices'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mithril/Tarifs',
  component: MithrilPrices,
  args: {
    prices: {
      title: 'Tarifs du mithril',
      help: 'Les prix dépendent du site.',
      rows: ['Mine : 1 mithril', 'Ville : 3 mithril'],
    },
    isOpen: true,
    onToggle: fn(),
  },
} satisfies Meta<typeof MithrilPrices>

export default meta

type Story = StoryObj<typeof meta>

const closePrices: Story['play'] = async ({
  args: { onToggle },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getAllByRole('listitem')).toHaveLength(2)

  await userEvent.click(
    canvas.getByRole('button', { name: 'Tarifs du mithril' }),
  )

  await expect(onToggle).toHaveBeenCalledOnce()
}

export const Ouverts: Story = { play: closePrices }

export const Fermes: Story = { args: { isOpen: false } }
