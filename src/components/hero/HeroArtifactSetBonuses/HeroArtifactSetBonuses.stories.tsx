import { HeroArtifactSetBonuses } from './HeroArtifactSetBonuses'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META: Meta<typeof HeroArtifactSetBonuses> = {
  title: 'Hero/HeroArtifactSetBonuses',
  component: HeroArtifactSetBonuses,
}

export default META

export const Default: StoryObj<typeof HeroArtifactSetBonuses> = {
  args: {
    currentTitle: 'Current bonuses',
    emptyLabel: 'No current bonus',
    current: [
      { key: 'current-two-pieces', label: 'Two pieces: attack increased' },
    ],
    next: {
      title: 'Next bonuses',
      effects: [
        { key: 'next-four-pieces', label: 'Four pieces: critical increased' },
      ],
    },
  },
}
