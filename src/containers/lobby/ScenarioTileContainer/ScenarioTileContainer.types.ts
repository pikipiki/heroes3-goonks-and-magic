import type { ScenarioTileProps } from '../../../components/lobby/ScenarioTile/ScenarioTile.types'

export type ScenarioTileContainerProps = Pick<
  ScenarioTileProps,
  'onChoose' | 'scenario'
>
