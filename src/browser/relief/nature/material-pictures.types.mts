import type { Chance } from './nature.types.mjs'

export type DrawMaterial = (
  paper: CanvasRenderingContext2D,
  chance: Chance,
) => void

export interface Leaf {
  readonly across: number
  readonly down: number
  readonly turn: number
  readonly length: number
  readonly breadth: number
  readonly level: number
}

export interface Specks {
  readonly least: number
  readonly most: number
  readonly opacity: number
  readonly darkest: number
}
