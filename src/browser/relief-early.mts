import { watchState } from './engine/engine-state.mjs'
import { battleRelief } from './shown-battle-relief.mjs'
import { mapRelief } from './shown-map-relief.mjs'
import type { EngineState } from './engine/engine-state.mjs'

const MODES_BEFORE_PLAY: ReadonlySet<string> = new Set([
  'menu',
  'lobby',
  'loading',
  'campaign-loading',
])

const NO_MODE = ''

export function openReliefsBeforePlay(warmTown: () => void): () => void {
  function follow(state: EngineState): void {
    const mode = state?.mode ?? NO_MODE

    if (!MODES_BEFORE_PLAY.has(mode) || !mapRelief.openEarly()) {
      return
    }

    if (battleRelief.openBeforePlay()) {
      warmTown()
    }
  }

  return watchState(follow)
}
