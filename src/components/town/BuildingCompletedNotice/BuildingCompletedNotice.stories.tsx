import { readMessage } from '../../../i18n/messages'
import { BuildingCompletedNotice } from './BuildingCompletedNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Town/BuildingCompletedNotice',
  component: BuildingCompletedNotice,
} satisfies Meta<typeof BuildingCompletedNotice>

export default META

const STANDARD: StoryObj<typeof BuildingCompletedNotice> = {
  args: {
    label: readMessage('buildingCompletion.label', 'en'),
    creatureName: readMessage('creaturePortrait.fallback', 'en'),
  },
}

export { STANDARD }
