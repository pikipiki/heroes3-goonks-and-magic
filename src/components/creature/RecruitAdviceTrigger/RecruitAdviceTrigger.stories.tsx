import { RecruitAdviceTrigger } from './RecruitAdviceTrigger'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  component: RecruitAdviceTrigger,
  args: {
    label: 'Conseil de recrutement',
    title: 'Voir le conseil',
    verdict: 'positive',
  },
} satisfies Meta<typeof RecruitAdviceTrigger>

export default meta

export const Default: StoryObj<typeof meta> = {}
