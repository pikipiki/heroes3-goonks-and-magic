import { OnlineScenarioRow } from './OnlineScenarioRow'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Components/Online/OnlineScenarioRow',
  component: OnlineScenarioRow,
  args: {
    identifier: 42,
    name: 'Online scenario',
    details: 'Four players',
    selected: true,
    disabled: false,
  },
} satisfies Meta<typeof OnlineScenarioRow>

export default meta

type Story = StoryObj<typeof meta>

export const Selected: Story = {}
