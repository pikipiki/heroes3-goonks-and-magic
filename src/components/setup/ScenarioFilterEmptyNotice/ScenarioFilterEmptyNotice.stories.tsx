import { ScenarioFilterEmptyNotice } from './ScenarioFilterEmptyNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Configuration/Avis de filtre vide',
  component: ScenarioFilterEmptyNotice,
  args: { message: 'Aucune carte ne correspond à ces filtres.' },
} satisfies Meta<typeof ScenarioFilterEmptyNotice>

export default META

type Story = StoryObj<typeof META>

export const AucunResultat: Story = {}
