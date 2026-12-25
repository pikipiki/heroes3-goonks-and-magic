import { sendPlayerName } from './engine/engine-texts.mjs'
import { onlineOrders } from './engine/game-orders.mjs'
import { readOnlineLogin } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { notifyProtectedKeyboardActivation } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { releasePopupClickShield } from './ui/menu.mjs'
import { disposeMaterialRoot, showOnlineLogin } from './ui/mui-runtime.mjs'
const LOGIN_MODE = 'online-login'
const PLAYER_NAME = /^[A-Za-z0-9]{4,20}$/u
const FIRST_STATE = {
  login: { onlineHasAccount: false },
  playerName: '',
  submitting: false,
}
const keyboardEvents = ['keydown', 'keypress', 'keyup']
export function guardOnlineNameKeyboard(window) {
  const intercept = (event) => {
    const deployment = window.document.querySelector(
      '.troop-deployment-page:not([hidden])',
    )
    const activation = event.key === 'Enter' || event.key === ' '
    const armyAction =
      activation &&
      window.document.activeElement?.matches('.hero-army-dock-tools button')
    if (deployment || armyAction) {
      if (event.type === 'keydown' && activation) {
        notifyProtectedKeyboardActivation(
          required(
            window.document.getElementById('mobile-app'),
            'mobile application',
          ),
          event,
        )
        releasePopupClickShield()
      }
      event.stopImmediatePropagation()
      if (deployment && event.key === 'Escape') {
        event.preventDefault()
        if (event.type === 'keydown')
          deployment.querySelector('[data-deploy-back]')?.click()
      }
      return
    }
    if (
      window.document.querySelector('.campaign-media-viewer[open]') ||
      window.document.activeElement?.matches(
        '.online-login:not([hidden]) input[data-online-name], .online-lobby:not([hidden]) input[data-online-player-search], #game-menu[open] input[data-hosted-seat-code], .dialog-presentation:not([hidden]) .campaign-dialog-form input, .dialog-presentation:not([hidden]) .campaign-media-thumbnail',
      )
    ) {
      event.stopImmediatePropagation()
    }
  }
  for (const type of keyboardEvents) {
    window.addEventListener(type, intercept, { capture: true })
  }
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'online-login'
  return panel
}
export function createOnlineLogin(root, command) {
  const panel = createPanel()
  const state = createStateStore(FIRST_STATE)
  let lastFrame = null
  function change(changes) {
    state.publish({ ...state.read(), ...changes })
  }
  function rename(playerName) {
    change({ playerName })
  }
  function leave() {
    onlineOrders.closeLogin(command)
  }
  function lockForm() {
    change({ submitting: true })
  }
  function connect() {
    const { login, playerName, submitting } = state.read()
    if (submitting || login.onlinePending) {
      return
    }
    const sentName = login.onlineHasAccount ? '' : playerName.trim()
    if (login.onlineHasAccount || PLAYER_NAME.test(sentName)) {
      sendPlayerName(sentName, lockForm)
    }
  }
  function open() {
    required(root.querySelector('.mobile-play'), 'online play area').append(
      panel,
    )
    showOnlineLogin(panel, { state, rename, connect, leave })
    useScreenComponents(panel)
  }
  function close() {
    if (panel.isConnected) {
      disposeMaterialRoot(panel, false)
      panel.remove()
      change({ submitting: false })
    }
    lastFrame = null
  }
  function receive(frame) {
    const login = readOnlineLogin(frame)
    if (!login) {
      return
    }
    const isWaiting = login.onlinePending === undefined
    change({ login, submitting: state.read().submitting && isWaiting })
  }
  function update(frame) {
    if (frame.mode !== LOGIN_MODE) {
      close()
      return
    }
    if (frame !== lastFrame) {
      receive(frame)
    }
    lastFrame = frame
    if (!panel.isConnected) {
      open()
    }
  }
  return {
    get active() {
      return panel.isConnected
    },
    update,
  }
}
