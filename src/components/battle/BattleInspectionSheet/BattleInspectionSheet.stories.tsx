import { BattleInspectionSheet } from './BattleInspectionSheet'

import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Battle/BattleInspectionSheet',
  component: BattleInspectionSheet,
  args: {
    helpText: 'Choose a stack to inspect.',
    inspectLabel: 'Inspect',
    canInspect: true,
    groups: [
      {
        title: 'Forward party',
        entries: [
          {
            stackId: 7,
            name: 'Centaure',
            summary: 'Hors-la-loi',
            portrait: <span aria-hidden="true" />,
          },
        ],
      },
    ],
  },
} satisfies Meta<typeof BattleInspectionSheet>

export default meta

type Story = StoryObj<typeof meta>

export const Ready: Story = {}
