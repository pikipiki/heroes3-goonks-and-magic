import { elementIn } from './hosted-match-form.mjs'
import { createUIElement } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showHostedLibraryEmpty,
  showHostedLibraryStructure,
} from './ui/mui-runtime.mjs'
function createModeButton(label) {
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset.nativeClick = ''
  button.append(label)
  return button
}
function createCreation(modes, translate) {
  const button = createModeButton(
    translate('Create new game', 'Créer une partie'),
  )
  const panel = document.createElement('div')
  panel.id = 'hosted-create-panel'
  button.setAttribute('aria-controls', panel.id)
  modes.append(button)
  return { button, panel }
}
export function createModes(translate, canCreate) {
  const modes = document.createElement('div')
  modes.className = 'hosted-match-actions'
  const libraryTitle = translate('My games', 'Mes parties')
  const libraryLabel = document.createTextNode(libraryTitle)
  const libraryMode = createModeButton(libraryLabel)
  libraryMode.className = 'primary'
  const joinMode = createModeButton(
    translate('Join with a code', 'Rejoindre avec un code'),
  )
  joinMode.setAttribute('aria-controls', 'hosted-join-panel')
  modes.append(libraryMode, joinMode)
  const creation = canCreate ? createCreation(modes, translate) : null
  return { modes, libraryTitle, libraryLabel, libraryMode, joinMode, creation }
}
export function createLibrary(translate, title) {
  const library = document.createElement('section')
  library.className = 'hosted-game-library'
  showHostedLibraryStructure(library, title)
  const heading = elementIn(library, 'h3')
  const emptySlot = document.createElement('div')
  emptySlot.className = 'hosted-status-slot'
  return {
    library,
    heading,
    gameList: elementIn(library, '.hosted-game-list'),
    showEmpty(empty) {
      if (!empty) {
        disposeMaterialRoot(emptySlot, false)
        emptySlot.remove()
        return
      }
      if (emptySlot.parentNode) return
      library.append(emptySlot)
      const notice = translate(
        'No games saved on this device.',
        'Aucune partie mémorisée sur cet appareil.',
      )
      showHostedLibraryEmpty(emptySlot, notice)
    },
  }
}
