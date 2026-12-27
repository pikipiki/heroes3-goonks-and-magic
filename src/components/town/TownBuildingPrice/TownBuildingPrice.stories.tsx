import type { Meta, StoryObj } from '@storybook/react-vite'
import TownBuildingPrice from './TownBuildingPrice'
import type { TownBuildingCostRow } from '../TownBuildingCost/TownBuildingCost.types'
import type { TownBuildingImprovementProps } from './TownBuildingPrice.types'

const SAMPLE_ROWS: readonly TownBuildingCostRow[] = [
  { resourceKey: 'wood', amount: '10', label: 'Bois' },
]

const meta: Meta<typeof TownBuildingPrice> = {
  component: TownBuildingPrice,
  title: 'Town/TownBuildingPrice',
}

export default meta

type ImprovementStory = StoryObj<TownBuildingImprovementProps>

export const DisabledImprovement: ImprovementStory = {
  args: {
    kind: 'improvement',
    label: 'Maison de ville',
    rows: SAMPLE_ROWS,
    resultLabel: 'Niveau suivant',
    actionLabel: 'Améliorer',
    disabled: true,
  },
}
