import type { ReliefLoop, ReliefPainter } from '../contracts/graphics.types.mjs'

export interface ActiveDisplay {
  readonly painter: ReliefPainter
  readonly loop: ReliefLoop
}
