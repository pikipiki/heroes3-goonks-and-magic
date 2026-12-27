import { OnlineMatchRoster } from './OnlineMatchRoster'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: OnlineMatchRoster,
} satisfies Meta<typeof OnlineMatchRoster>

export default META

export const Default: StoryObj<typeof META> = {
  args: {
    heading: 'Match roster',
    names: ['Alice', 'Bob'],
    waitingLabel: 'Waiting for players',
    inviteLabel: 'Invite players',
  },
}
