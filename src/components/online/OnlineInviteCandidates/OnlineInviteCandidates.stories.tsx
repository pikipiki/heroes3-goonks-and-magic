import { OnlineInviteCandidates } from './OnlineInviteCandidates'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  component: OnlineInviteCandidates,
} satisfies Meta<typeof OnlineInviteCandidates>

export default META

type Story = StoryObj<typeof OnlineInviteCandidates>

export const Default: Story = {
  args: {
    candidates: [
      {
        name: 'Aria',
        label: 'Inviter Aria',
        identifier: 'room-aria',
        disabled: false,
      },
    ],
  },
}
