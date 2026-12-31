import type { LandDrawing } from '../nature/land-graphics.types.mjs'
import type { SiegeReading } from '../contracts/siege.types.mjs'

export interface CastleDrawing {
  readonly follow: (siege: SiegeReading | undefined) => boolean
  readonly draw: () => void
}

export interface DrawnPart {
  readonly look: string
  readonly drawing: LandDrawing
}
