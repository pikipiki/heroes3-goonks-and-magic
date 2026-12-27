import { VerticalTabs } from './VerticalTabs'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: VerticalTabs,
  args: {
    value: 'army',
    label: 'Hero panels',
    items: [
      { value: 'army', label: 'Army' },
      { value: 'artifacts', label: 'Artifacts' },
    ],
  },
} satisfies Meta<typeof VerticalTabs>

export default META

type Story = StoryObj<typeof META>

export const Vertical: Story = {}

export const Horizontal: Story = {
  args: { orientation: 'horizontal' },
}
