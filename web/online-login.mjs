import { onlineOrders } from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents, renderMarkup } from './ui/material-components.mjs'
import { getLanguage } from './locale-state.mjs'
import { notifyProtectedKeyboardActivation } from './mobile-press.mjs'
import { releasePopupClickShield } from './ui/menu.mjs'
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
function loginMarkup(asksName) {
  const nameMarkup = asksName
    ? '<label><span></span><input name="player-name" data-online-name type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="online-name-help" minlength="4" maxlength="20" pattern="[A-Za-z0-9]+" required><small id="online-name-help"></small></label>'
    : ''
  return `<form class="ui-screen-layout"><header><h2>Connexion</h2><button type="button" data-close aria-label="Back">✕</button></header>
    <div class="ui-screen-content online-login-content"><p>L’hôte doit garder le jeu ouvert pendant la partie.</p>
    ${nameMarkup}<p role="status" aria-live="polite"></p></div><footer class="ui-action-dock"><button type="submit" class="primary"></button></footer></form>`
}
const elementIn = (panel, selector) =>
  required(panel.querySelector(selector), `online ${selector}`)
function writeText(element, text) {
  if (element.textContent !== text) element.textContent = text
}
function renderNameField(panel, french, pending) {
  const input = panel.querySelector('[data-online-name]')
  if (!input) return
  const label = required(input.closest('label'), 'player name label')
  writeText(elementIn(label, 'span'), french ? 'Nom de joueur' : 'Player name')
  writeText(
    elementIn(panel, '#online-name-help'),
    french
      ? '4 à 20 lettres (A–Z) ou chiffres, sans espaces.'
      : '4–20 letters (A–Z) or digits, no spaces.',
  )
  input.disabled = pending
}
function renderOnlineLogin(panel, state, submitting) {
  const french = getLanguage() === 'fr'
  const pending = Boolean(submitting || state.onlinePending)
  const submit = elementIn(panel, '[type=submit]')
  const waiting = french ? 'Connexion…' : 'Connecting…'
  const ready = french ? 'Se connecter' : 'Connect'
  elementIn(panel, 'h2').textContent = french ? 'Connexion' : 'Sign in'
  renderNameField(panel, french, pending)
  elementIn(panel, '[data-close]').disabled = pending
  submit.disabled = pending
  submit.textContent = pending ? waiting : ready
  submit.setAttribute('aria-busy', String(pending))
  elementIn(panel, '[role=status]').textContent = state.onlineStatus || ''
}
export function createOnlineLogin(root, command) {
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'online-login'
  let state = {}
  let submitting = false
  let draft = ''
  const nameInput = () => panel.querySelector('[data-online-name]')
  const render = () => renderOnlineLogin(panel, state, submitting)
  const rememberDraft = () => {
    const input = nameInput()
    if (input) draft = input.value
  }
  panel.addEventListener('click', (event) => {
    if (closestTarget(event, '[data-close]')) onlineOrders.closeLogin(command)
  })
  panel.addEventListener('submit', (event) => {
    event.preventDefault()
    if (submitting || state.onlinePending) return
    const name = state.onlineHasAccount
      ? ''
      : required(nameInput(), 'player name').value.trim()
    if (!state.onlineHasAccount && !/^[A-Za-z0-9]{4,20}$/u.test(name)) return
    const bytes = new TextEncoder().encode(name)
    const module = window.Module
    if (bytes.length > 80 || !module?._vcmiOnlineLogin) return
    const pointer = module._malloc(bytes.length + 1)
    if (!pointer) return
    submitting = true
    try {
      module.HEAPU8.set(bytes, pointer)
      module._vcmiOnlineLogin(pointer, bytes.length)
    } finally {
      module._free(pointer)
    }
    render()
  })
  window.addEventListener('goonk-language', () => {
    if (panel.isConnected) render()
  })
  return {
    get active() {
      return panel.isConnected
    },
    update(next) {
      const accountChanged =
        Boolean(next.onlineHasAccount) !== Boolean(state.onlineHasAccount)
      if (
        next.mode !== 'online-login' ||
        (next !== state && typeof next.onlinePending === 'boolean')
      ) {
        submitting = false
      }
      state = next
      if (next.mode !== 'online-login') {
        if (panel.isConnected) {
          rememberDraft()
          renderMarkup(panel, '')
          panel.remove()
        }
        return
      }
      if (!panel.isConnected || accountChanged) {
        rememberDraft()
        if (!panel.isConnected)
          required(playArea, 'online play area').append(panel)
        renderMarkup(panel, loginMarkup(!state.onlineHasAccount))
        const input = nameInput()
        if (input) input.value = draft
        useScreenComponents(panel)
      }
      render()
    },
  }
}
