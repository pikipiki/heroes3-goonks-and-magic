import type { HostTranslate } from './hosted-match-answer.mjs'
import { elementIn } from './hosted-match-form.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'

function createModeButton(label: string | Text) {
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset.nativeClick = ''
  button.append(label)

  return button
}

function createCreation(modes: Element, translate: HostTranslate) {
  const button = createModeButton(
    translate('Create new game', 'Créer une partie'),
  )
  const panel = document.createElement('div')
  panel.id = 'hosted-create-panel'
  button.setAttribute('aria-controls', panel.id)
  modes.append(button)

  return { button, panel }
}

export function createModes(translate: HostTranslate, canCreate: boolean) {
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

export function createLibrary(translate: HostTranslate, title: string) {
  const library = document.createElement('section')
  library.className = 'hosted-game-library'
  renderMarkup(library, '<h3></h3><div class="hosted-game-list"></div>')
  const heading = elementIn(library, 'h3')
  heading.tabIndex = -1
  heading.textContent = title
  const emptySlot = document.createElement('div')
  emptySlot.className = 'hosted-status-slot'

  return {
    library,
    heading,
    gameList: elementIn(library, '.hosted-game-list'),
    showEmpty(empty: boolean) {
      if (!empty) {
        emptySlot.remove()

        return
      }

      if (emptySlot.parentNode) return

      library.append(emptySlot)
      renderMarkup(emptySlot, '<p data-library-empty></p>')
      elementIn(emptySlot, 'p').textContent = translate(
        'No games saved on this device.',
        'Aucune partie mémorisée sur cet appareil.',
      )
    },
  }
}
