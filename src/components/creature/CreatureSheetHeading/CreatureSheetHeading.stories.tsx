import { readMessage } from '../../../i18n/messages'
import { CreatureSheetHeading } from './CreatureSheetHeading'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Creature/CreatureSheetHeading',
  component: CreatureSheetHeading,
} satisfies Meta<typeof CreatureSheetHeading>

export default META

export const STANDARD: StoryObj<typeof CreatureSheetHeading> = {
  args: {
    name: readMessage('creaturePortrait.fallback', 'en'),
    stackCount: 2,
  },
}
