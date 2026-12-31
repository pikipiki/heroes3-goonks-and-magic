import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { createBattlePainter } from './battle-painter.mjs'
import { placeBattle } from './battle-placement.mjs'
import type {
  BattlePlacement,
  BattleTroop,
  ReliefBattle,
  ReliefBattleOptions,
} from '../contracts/battle.types.mjs'
import type {
  PixelSize,
  ReliefGraphics,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'

export function openReliefBattle({
  host,
  quality,
  read,
  onShown,
  onLeave,
}: ReliefBattleOptions): ReliefBattle | undefined {
  let shownCamera: CameraFrame | undefined

  function onCamera(next: CameraFrame): void {
    shownCamera = next
  }

  function place(
    troops: readonly BattleTroop[],
    size: PixelSize,
  ): BattlePlacement | undefined {
    return shownCamera && placeBattle(shownCamera, troops, size)
  }

  function prepare(graphics: ReliefGraphics): Promise<ReliefPainter> {
    return Promise.resolve(createBattlePainter(graphics, { read, onCamera }))
  }

  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave,
    prepare,
  })

  if (!session) {
    return undefined
  }

  const { isReady, wake, rest, close } = session

  return { place, isReady, wake, rest, close }
}
