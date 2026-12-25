import type { DrawRadar } from '../../../browser/thieves-guild-view.mjs'
import type { RadarModel } from '../../../browser/ui/radar-runtime.mjs'

export interface RankingRadarProps {
  readonly model: RadarModel
  readonly describedBy: string
  readonly draw: DrawRadar
}
