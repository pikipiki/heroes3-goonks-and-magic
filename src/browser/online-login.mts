import { onlineOrders } from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents, renderMarkup } from './ui/material-components.mjs'
import { getLanguage } from './locale-state.mjs'
import { notifyProtectedKeyboardActivation } from './mobile-press.mjs'
import { releasePopupClickShield } from './ui/menu.mjs'

interface OnlineState {
  readonly mode?: string
  readonly onlineHasAccount?: boolean
  readonly onlinePending?: boolean
  readonly onlineStatus?: string
}

const keyboardEvents: readonly ('keydown' | 'keypress' | 'keyup')[] = [
  'keydown',
  'keypress',
  'keyup',
]

type KeyboardWindow = Pick<Window, 'addEventListener' | 'document'>

export function guardOnlineNameKeyboard(window: KeyboardWindow) {
  const intercept = (event: KeyboardEvent) => {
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
          deployment.querySelector<HTMLElement>('[data-deploy-back]')?.click()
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

function loginMarkup(asksName: boolean) {
  const nameMarkup = asksName
    ? '<label><span></span><input name="player-name" data-online-name type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="online-name-help" minlength="4" maxlength="20" pattern="[A-Za-z0-9]+" required><small id="online-name-help"></small></label>'
    : ''
  return `<form class="ui-screen-layout"><header><h2>Connexion</h2><button type="button" data-close aria-label="Back">✕</button></header>
    <div class="ui-screen-content online-login-content"><p>L’hôte doit garder le jeu ouvert pendant la partie.</p>
    ${nameMarkup}<p role="status" aria-live="polite"></p></div><footer class="ui-action-dock"><button type="submit" class="primary"></button></footer></form>`
}

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `online ${selector}`)

function writeText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

function renderNameField(panel: Element, french: boolean, pending: boolean) {
  const input = panel.querySelector<HTMLInputElement>('[data-online-name]')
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

function renderOnlineLogin(
  panel: Element,
  state: OnlineState,
  submitting: boolean,
) {
  const french = getLanguage() === 'fr'
  const pending = Boolean(submitting || state.onlinePending)
  const submit = elementIn<HTMLButtonElement>(panel, '[type=submit]')
  const waiting = french ? 'Connexion…' : 'Connecting…'
  const ready = french ? 'Se connecter' : 'Connect'
  elementIn(panel, 'h2').textContent = french ? 'Connexion' : 'Sign in'
  renderNameField(panel, french, pending)
  elementIn<HTMLButtonElement>(panel, '[data-close]').disabled = pending
  submit.disabled = pending
  submit.textContent = pending ? waiting : ready
  submit.setAttribute('aria-busy', String(pending))
  elementIn(panel, '[role=status]').textContent = state.onlineStatus || ''
}

export function createOnlineLogin(
  root: Element,
  command: (action: number) => void,
) {
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'online-login'
  let state: OnlineState = {}
  let submitting = false
  let draft = ''

  const nameInput = () =>
    panel.querySelector<HTMLInputElement>('[data-online-name]')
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
    update(next: OnlineState) {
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
