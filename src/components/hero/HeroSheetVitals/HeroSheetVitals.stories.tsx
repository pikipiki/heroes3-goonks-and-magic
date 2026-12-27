import type { Meta, StoryObj } from '@storybook/react-vite'

import { HeroSheetVitals } from './HeroSheetVitals'

const HERO_SHEET_VITALS_META = {
  component: HeroSheetVitals,
} satisfies Meta<typeof HeroSheetVitals>

export default HERO_SHEET_VITALS_META

export const Default: StoryObj<typeof HERO_SHEET_VITALS_META> = {
  args: {
    mana: { text: 'Mana', iconIndex: 0 },
    experience: { text: 'Experience' },
  },
}
