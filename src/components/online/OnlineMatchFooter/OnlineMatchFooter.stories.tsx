import { OnlineMatchFooter } from './OnlineMatchFooter'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { OnlineMatchFooterProps } from './OnlineMatchFooter.types'

const META = {
  component: OnlineMatchFooter,
} satisfies Meta<typeof OnlineMatchFooter>

export default META

type WaitingStory = StoryObj<
  Extract<OnlineMatchFooterProps, { kind: 'waiting' }>
>

export const Waiting: WaitingStory = {
  args: {
    kind: 'waiting',
    label: 'Waiting',
  },
}
