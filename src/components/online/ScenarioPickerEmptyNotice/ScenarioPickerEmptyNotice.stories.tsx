import { ScenarioPickerEmptyNotice } from './ScenarioPickerEmptyNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Avis de sélection vide',
  component: ScenarioPickerEmptyNotice,
  args: { message: 'No matching choices.' },
} satisfies Meta<typeof ScenarioPickerEmptyNotice>

export default META

type Story = StoryObj<typeof META>

export const EMPTY_NOTICE: Story = {}
