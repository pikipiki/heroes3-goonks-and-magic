import { createWideField } from './battle-wide-field.mjs'
import { watchState } from './engine/engine-state.mjs'

export const wideField = createWideField()

function leaveUnlessWide(): void {
  if (innerWidth <= innerHeight) {
    wideField.leave()
  }
}

if (globalThis.window) {
  watchState((state) => {
    if (state?.mode !== 'battle') {
      wideField.leave()
    }
  })
  addEventListener('resize', leaveUnlessWide)
}
