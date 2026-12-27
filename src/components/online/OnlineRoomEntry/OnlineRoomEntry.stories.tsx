import { OnlineRoomEntry } from './OnlineRoomEntry'

import type { Meta, StoryObj } from '@storybook/react-vite'
import type { OnlineRoomEntryProps } from './OnlineRoomEntry.types'

const META = {
  component: OnlineRoomEntry,
} satisfies Meta<typeof OnlineRoomEntry>

export default META

const DEFAULT_ARGS: OnlineRoomEntryProps = {
  sections: [
    {
      heading: 'Choix de salle',
      layout: 'room-entry__actions',
      actions: [{ label: 'Entrer', action: 'enter' }],
    },
  ],
  preview: null,
}

export const DEFAULT_STORY = {
  args: DEFAULT_ARGS,
} satisfies StoryObj<typeof OnlineRoomEntry>
