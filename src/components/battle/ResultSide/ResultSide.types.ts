import type { BattleSide } from '../../../browser/engine/battle-result-schema.mjs'

export interface ResultSideLabels {
  readonly outcome: string
  readonly losses: string
  readonly noLosses: string
}

export interface ResultSideProps {
  readonly place: number
  readonly side: BattleSide
  readonly labels: ResultSideLabels
}
