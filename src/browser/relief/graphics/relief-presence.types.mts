import type {
  ReliefPainter,
  ReliefSession,
} from '../contracts/graphics.types.mjs'

export interface PresenceOptions {
  readonly show: (painter: ReliefPainter) => void
  readonly hide: () => void
}

export type ReliefPresence = Pick<
  ReliefSession,
  'isReady' | 'wake' | 'rest'
> & {
  readonly accept: (painter: ReliefPainter) => void
  readonly forget: () => void
  readonly isResting: () => boolean
}
