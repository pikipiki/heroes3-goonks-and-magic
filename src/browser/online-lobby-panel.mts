import { translate } from './online-lobby-state.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  escapeUI,
  renderMarkup,
  restoreMovedActions,
} from './ui/material-components.mjs'

const panelMarkup =
  '<header><div><h2 id="online-lobby-title"></h2><p data-online-account></p></div></header><div class="online-lobby-body"></div><footer class="online-lobby-actions"></footer>'

export const elementIn = <Kind extends Element = HTMLElement>(
  parent: Element,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `online ${selector}`)

function mountParts(panel: Element) {
  renderMarkup(panel, panelMarkup)
  const header = elementIn(panel, 'header')
  const body = elementIn(panel, '.online-lobby-body')
  const footer = document.createElement('div')
  footer.className = 'ui-action-group'
  elementIn(panel, 'footer').append(footer)

  return {
    header,
    body,
    footer,
    title: elementIn(header, 'h2'),
    account: elementIn(header, '[data-online-account]'),
  }
}

export type PanelParts = ReturnType<typeof mountParts>

function createHeaderActions() {
  let closeButton: HTMLButtonElement | undefined
  let classic: HTMLButtonElement | undefined

  function removeClassic() {
    classic?.remove()
    classic = undefined
  }

  function removeClose() {
    closeButton?.remove()
    closeButton = undefined
  }

  return {
    removeClassic,
    removeClose,
    forgetClassic() {
      classic = undefined
    },
    restoreClassic({ footer }: PanelParts) {
      if (!classic) return

      restoreMovedActions(footer)
      required(closeButton, 'online close button').before(classic)
    },
    showClose({ header }: PanelParts, disabled: boolean) {
      if (!closeButton) {
        closeButton = createUIElement('button')
        closeButton.type = 'button'
        closeButton.dataset.roomAction = 'back'
        closeButton.dataset.uiHeaderClose = 'true'
        closeButton.textContent = '✕'
        header.append(closeButton)
      }

      closeButton.setAttribute('aria-label', translate('Close', 'Fermer'))
      closeButton.disabled = disabled
    },
    showClassic() {
      if (!classic) {
        classic = createUIElement('button')
        classic.type = 'button'
        classic.dataset.roomAction = 'classic'
        required(closeButton, 'online close button').before(classic)
      }

      classic.textContent = translate('Classic view', 'Vue classique')
    },
  }
}

export function createLobbyPanel(root: Element) {
  const panel = document.createElement('section')
  panel.className = 'online-lobby'
  panel.setAttribute('translate', 'no')
  panel.setAttribute('aria-labelledby', 'online-lobby-title')
  const play = root.querySelector('.mobile-play')
  const actions = createHeaderActions()
  let parts: PanelParts | undefined

  function write(element: HTMLElement, markup: string) {
    if (element.dataset.markup === markup) return

    if (parts && element === parts.footer) actions.restoreClassic(parts)

    element.dataset.markup = markup
    renderMarkup(element, markup)
  }

  return {
    panel,
    actions,
    write,
    get mounted() {
      return panel.parentElement === play
    },
    get body() {
      return parts?.body
    },
    mount() {
      required(play, 'mobile play area').append(panel)
      parts = mountParts(panel)
    },
    get parts() {
      return required(parts, 'online lobby panel')
    },
    unmount() {
      actions.removeClose()
      renderMarkup(panel, '')
      panel.remove()
      actions.forgetClassic()
      parts = undefined
    },
    updateNotice(parent: Element, attribute: string, message: string) {
      const current = parent.querySelector<HTMLElement>(
        ':scope > .online-lobby__notice',
      )
      if (!message) {
        current?.remove()

        return
      }

      const slot = current ?? document.createElement('div')
      if (!current) {
        slot.className = 'online-lobby__notice'
        parent.append(slot)
      }

      write(slot, `<p ${attribute}>${escapeUI(message)}</p>`)
    },
  }
}

export type LobbyPanel = ReturnType<typeof createLobbyPanel>
