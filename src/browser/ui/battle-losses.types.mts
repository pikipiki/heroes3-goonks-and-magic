import type { BattleState, BattleUnit } from '../battle-state.mjs'

export type LossUnit = Pick<
  BattleUnit,
  | 'stackId'
  | 'name'
  | 'count'
  | 'countBounds'
  | 'enemy'
  | 'canShootAt'
  | 'canMeleeAt'
  | 'attackLosses'
  | 'spellEstimate'
>

export interface LossBattle extends Omit<BattleState, 'battleUnits'> {
  readonly battleUnits?: readonly LossUnit[]
  readonly turn?: boolean
  readonly animating?: boolean
}

type LabelDrawing = Pick<
  CanvasRenderingContext2D,
  | 'save'
  | 'restore'
  | 'beginPath'
  | 'rect'
  | 'clip'
  | 'fillRect'
  | 'fillText'
  | 'font'
> &
  Partial<
    Pick<
      CanvasRenderingContext2D,
      'direction' | 'textAlign' | 'textBaseline' | 'globalAlpha' | 'fillStyle'
    >
  > & {
    measureText(text: string): Pick<TextMetrics, 'width'>
  }

interface TransformReader {
  getTransform?(): Pick<DOMMatrix, 'a' | 'b' | 'c' | 'd'>
}

type TransformDrawing = Pick<
  CanvasRenderingContext2D,
  'setTransform' | 'canvas'
>

interface HeadlessDrawing {
  readonly canvas?: undefined
}

export type LossDrawing = LabelDrawing &
  TransformReader &
  (TransformDrawing | HeadlessDrawing)
