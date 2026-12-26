import { fn } from 'storybook/test'
import { CommanderTreeView } from './CommanderTreeView'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Arbre du commandant/Spécialisation',
  component: CommanderTreeView,
  args: {
    toolbarHost: undefined,
    toolbar: {
      title: 'Capacités',
      filterLabel: 'Filtrer les capacités',
      selected: 'all',
      summary: '0/1 acquises',
      options: [
        { value: 'all', label: 'Toutes les capacités', artworkUrl: undefined },
      ],
      onFilter: fn(),
    },
    introduction: 'Deux compétences Maître débloquent leur capacité commune.',
    masteryTitle: '0/2 compétences Maître',
    masteryOpen: false,
    skills: [],
    requirementsLabel: 'Rangs Maître requis',
    abilities: [
      {
        abilityId: 10,
        title: 'Coup puissant',
        effect: 'Augmente les dégâts.',
        state: 'locked',
        status: 'Verrouillée',
        prerequisites: [],
        choice: undefined,
      },
    ],
    expanded: [10],
    onSelect: fn(),
  },
} satisfies Meta<typeof CommanderTreeView>

export default META

type Story = StoryObj<typeof META>

export const Specialisation: Story = {}
