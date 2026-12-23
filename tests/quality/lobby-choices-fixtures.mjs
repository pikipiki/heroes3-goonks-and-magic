import { afterEach, beforeEach, vi } from 'vitest'
import { createLobbyChoices } from '../../web/lobby-choices.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { useStyleIterator } from './creature-presentation-fixtures.mjs'

useStyleIterator()
const initialLanguage = localeSession.language
export const initialChoice = { mode: 'lobby', maps: [] }
const initialDecode = HTMLImageElement.prototype.decode
const initialScrollIntoView = HTMLElement.prototype.scrollIntoView

beforeEach(() => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  vi.stubGlobal('CSS', { escape: String })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  HTMLImageElement.prototype.decode = initialDecode
  HTMLElement.prototype.scrollIntoView = initialScrollIntoView
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localeSession.language = initialLanguage
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

export function holdArtwork() {
  let release
  const decoded = new Promise((resolve) => {
    release = resolve
  })
  HTMLImageElement.prototype.decode = vi.fn(() => decoded)
  return { release }
}

export function mountLobby(
  markup,
  initialState = initialChoice,
  isScenarioPending,
) {
  const menu = document.createElement('section')
  menu.innerHTML = markup
  document.body.append(menu)
  let state = initialState
  const onChange = vi.fn()
  menu
    .querySelectorAll('select')
    .forEach((input) => input.addEventListener('change', onChange))
  const choices = createLobbyChoices({
    menu,
    getState: () => state,
    isScenarioPending,
  })
  const update = (snapshot) => {
    state = snapshot
    choices.update(snapshot)
  }
  update(state)
  return { menu, onChange, update }
}
