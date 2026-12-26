import { expect } from 'storybook/test'
import { CalendarRecruitCue } from './CalendarRecruitCue'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Calendrier/Annonce de recrutement',
  component: CalendarRecruitCue,
  args: { label: 'Recrues', daysLabel: '2 j' },
} satisfies Meta<typeof CalendarRecruitCue>

export default META

type Story = StoryObj<typeof META>

const showCue: Story['play'] = async ({
  args: { label, daysLabel },
  canvas,
}) => {
  const labelPart = canvas.getByText(label)
  const daysPart = canvas.getByText(daysLabel)

  await expect(labelPart.textContent).toBe(label)
  await expect(daysPart.textContent).toBe(daysLabel)
}

export const Annonce: Story = { play: showCue }
