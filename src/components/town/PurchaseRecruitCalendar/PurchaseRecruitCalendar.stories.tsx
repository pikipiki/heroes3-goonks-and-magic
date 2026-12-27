import { PurchaseRecruitCalendar } from './PurchaseRecruitCalendar'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Calendrier des recrues',
  component: PurchaseRecruitCalendar,
  args: {
    recruitsLabel: 'Recrues',
    daysLabel: '12 j',
  },
} satisfies Meta<typeof PurchaseRecruitCalendar>

export default META

type Story = StoryObj<typeof META>

export const Calendrier: Story = {}
