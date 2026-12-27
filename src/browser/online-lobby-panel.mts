import { translate } from './online-lobby-state.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  renderMarkup,
  restoreMovedActions,
} from './ui/material-components.mjs'
import { clearRenderedNodes, renderExistingChildren } from './ui/render.mjs'
import {
  disposeMaterialRoot,
  showOnlineLobbyNotice,
} from './ui/mui-runtime.mjs'

import type { OnlineLobbyNoticeProps } from '../components/online/OnlineLobbyNotice/OnlineLobbyNotice.types.js'

const NOTICE_SELECTORS = {
  players: '[data-no-players]',
  scenarios: '[data-online-scenario-loading]',
}

export const elementIn = <Kind extends Element = HTMLElement>(
  parent: Element,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `online ${selector}`)

function mountParts(panel: Element) {
  const headerNode = document.createElement('header')
  const labels = document.createElement('div')
  const heading = document.createElement('h2')
  const accountLine = document.createElement('p')
  const bodyNode = document.createElement('div')
  const footerNode = document.createElement('footer')
  heading.id = 'online-lobby-title'
  accountLine.dataset['onlineAccount'] = ''
  bodyNode.className = 'online-lobby-body'
  footerNode.className = 'online-lobby-actions'
  labels.append(heading, accountLine)
  headerNode.append(labels)
  panel.append(headerNode, bodyNode, footerNode)
  renderExistingChildren(panel)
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

function replaceRoomContent(
  element: HTMLElement,
  signature: string,
  parts: PanelParts | undefined,
  restoreClassic: (parts: PanelParts) => void,
): boolean {
  if (element.dataset['markup'] === signature) {
    return false
  }

  if (parts && element === parts.footer) {
    restoreClassic(parts)
  }

  element.dataset['markup'] = signature

  return true
}

export function createLobbyPanel(root: Element) {
  const panel = document.createElement('section')
  panel.className = 'online-lobby'
  panel.setAttribute('translate', 'no')
  panel.setAttribute('aria-labelledby', 'online-lobby-title')
  const play = root.querySelector('.mobile-play')
  const actions = createHeaderActions()
  let parts: PanelParts | undefined

  function write(element: HTMLElement, markup: string): void {
    if (replaceRoomContent(element, markup, parts, actions.restoreClassic)) {
      renderMarkup(element, markup)
    }
  }

  function paint<Props>(
    element: HTMLElement,
    props: Props,
    display: (host: Element, props: Props) => void,
  ): void {
    const signature = JSON.stringify(props)
    if (replaceRoomContent(element, signature, parts, actions.restoreClassic)) {
      display(element, props)
    }
  }

  return {
    panel,
    actions,
    write,
    paint,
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
      clearRenderedNodes(panel)
      panel.remove()
      actions.forgetClassic()
      parts = undefined
    },
    updateNotice(
      parent: Element,
      kind: OnlineLobbyNoticeProps['kind'],
      message: string,
    ): void {
      const current = parent.querySelector<HTMLElement>(
        ':scope > .online-lobby__notice',
      )
      if (!message) {
        if (current) {
          disposeMaterialRoot(current, false)
          current.remove()
        }

        return
      }

      const matchesKind = current?.firstElementChild?.matches(
        NOTICE_SELECTORS[kind],
      )
      if (matchesKind && current?.textContent === message) {
        return
      }

      const slot = current ?? document.createElement('div')
      if (!current) {
        slot.className = 'online-lobby__notice'
        parent.append(slot)
      }

      showOnlineLobbyNotice(slot, { kind, message })
    },
  }
}

export type LobbyPanel = ReturnType<typeof createLobbyPanel>
