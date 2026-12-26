import { CommanderSkillIcon } from './CommanderSkillIcon'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Hero/CommanderSkillIcon',
  component: CommanderSkillIcon,
  args: { artworkUrl: '/assets/commander-skill.svg' },
} satisfies Meta<typeof CommanderSkillIcon>

export default META

type Story = StoryObj<typeof META>

export const Default: Story = {}
