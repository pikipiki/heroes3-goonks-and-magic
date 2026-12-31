export const reference: typeof import('./h3-animation-reference.json')

type Profiles = typeof reference.creatures
type Motion = Profiles[keyof Profiles]

interface FrameSequence {
  group: number
  frames: string[]
}

interface CreatureGraphics {
  animation: string
  missile?: Record<string, unknown>
  timeBetweenFidgets?: number
  animationTime?: { walk: number; attack: number; idle: number }
}

export function motionProfile(
  key: string,
  royal?: boolean,
): { movement: Motion; shot: Motion }
export function actionTimeline<Frame>(
  frames: readonly Frame[],
  count: number,
  impact?: number,
): (Frame | undefined)[]
export function applyMotionProfile(
  config: { sequences: FrameSequence[] },
  stem: string,
  key: string,
  royal?: boolean,
): { sequences: FrameSequence[] }
export function applyCreatureTiming(
  creature: { graphics: CreatureGraphics },
  key: string,
  royal?: boolean,
): void
export function rebuildMotionProfiles(imageDir: string): unknown
