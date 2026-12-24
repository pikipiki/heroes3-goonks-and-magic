import { requestedHostedMatch } from './hosted-turn-notifications.mjs'
import type { CustomGame, RecoveryInfo } from './recovery-progress.mjs'
import { listLocalSaves } from './recovery-saves.mjs'
import { createSessionRecovery } from './recovery-session.mjs'
import { required } from './required-value.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import {
  renderMarkup,
  setClickHandler,
  uiText,
  useScreenComponents,
} from './ui/material-components.mjs'

export { listLocalSaves } from './recovery-saves.mjs'
export { createSessionRecovery } from './recovery-session.mjs'

interface RecoveryEnvironment {
  readonly win?: Window & typeof globalThis
  readonly doc?: Document
}

const tickPeriod = 1000
const mapSizes = [36, 72, 108, 144]
const isWhole = (value: unknown): value is number => Number.isInteger(value)

function isCustomGame(value: unknown): value is CustomGame {
  if (!Array.isArray(value) || value.length !== 5 || !value.every(isWhole))
    return false
  const [players = 0, humans = 0, size = 0] = value
  return (
    players >= 2 &&
    players <= 8 &&
    humans >= 1 &&
    humans <= players &&
    mapSizes.includes(size)
  )
}

function parseCustomGame(text: string | null) {
  try {
    const value: unknown = JSON.parse(text ?? 'null')
    return isCustomGame(value) ? value : null
  } catch {
    return null
  }
}

function readRequest({ location, history }: Window) {
  const url = new URL(location.href)
  const { searchParams } = url
  const consume = (name: string, present: boolean) => {
    if (!present) return false
    searchParams.delete(name)
    history.replaceState(null, '', url.href)
    return true
  }
  const consumeFlag = (name: string) =>
    consume(name, searchParams.get(name) === '1')
  const campaign = consumeFlag('new-campaign')
  const newGame = consumeFlag('new-game')
  const manual = consumeFlag('choose-save')
  const custom = parseCustomGame(searchParams.get('custom-game'))
  consume('custom-game', custom !== null)
  const skipResume = consume(
    'skip-autoresume',
    searchParams.has('skip-autoresume'),
  )
  return { campaign, newGame, manual, custom, skipResume, search: url.search }
}

function recoveryMessage({ error, phase, scenario }: RecoveryInfo) {
  if (error) return error
  if (phase === 'returning')
    return uiText('Returning to the main menu…', 'Retour au menu principal…')
  if (phase === 'custom-opening' || phase === 'custom-configuring')
    return uiText(
      'Preparing game options…',
      'Préparation des options de la partie…',
    )
  if (phase === 'starting')
    return uiText(
      'Loading your latest save…',
      'Chargement de la dernière sauvegarde…',
    )
  if (phase === 'ready')
    return scenario
      ? scenarioTitle(scenario)
      : uiText(
          'Resuming your latest save…',
          'Reprise de la dernière sauvegarde…',
        )
  return uiText(
    'Looking for the latest save on this device…',
    'Recherche de la dernière sauvegarde enregistrée sur cet appareil…',
  )
}

function createDismissButton(dialog: HTMLElement, dismiss: () => void) {
  const footer = required(dialog.querySelector('footer'), 'recovery footer')
  let button: HTMLButtonElement | null = null

  function mount() {
    renderMarkup(footer, '<button type="button"><span></span></button>')
    const mounted = required(footer.querySelector('button'), 'recovery button')
    setClickHandler(mounted, dismiss)
    useScreenComponents(dialog)
    return mounted
  }

  return (visible: boolean, requiresReload: boolean) => {
    if (!visible) {
      if (button) {
        setClickHandler(button, null)
        renderMarkup(footer, '')
      }
      button = null
      return
    }
    button ??= mount()
    required(button.querySelector('span'), 'recovery label').textContent =
      requiresReload
        ? uiText(
            'Reload and return to menu',
            'Recharger le jeu et revenir au menu',
          )
        : uiText('Choose another game', 'Choisir une autre partie')
  }
}

function createRecoveryDialog(doc: Document, dismiss: () => void) {
  const dialog = doc.createElement('dialog')
  dialog.className = 'session-recovery'
  dialog.setAttribute('aria-labelledby', 'session-recovery-title')
  renderMarkup(
    dialog,
    '<header><h2 id="session-recovery-title"></h2></header><div class="session-recovery-content"><p class="session-recovery-message" role="status" aria-live="polite"></p></div><footer></footer>',
  )
  required(dialog.querySelector('h2'), 'recovery title').textContent = uiText(
    'Resume your game',
    'Reprise de ta partie',
  )
  doc.body.append(dialog)
  useScreenComponents(dialog)
  const message = required(dialog.querySelector('p'), 'recovery message')
  const paintDismiss = createDismissButton(dialog, dismiss)
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    dismiss()
  })
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') event.stopPropagation()
  })
  return {
    paint(info: RecoveryInfo) {
      const { busy, phase, scenario, canDismiss, requiresReload } = info
      const show = busy || phase === 'failed'
      const named = phase === 'ready' && scenario
      dialog.dataset['busy'] = String(busy)
      paintDismiss(show && canDismiss, requiresReload)
      message.setAttribute('translate', named ? 'no' : 'yes')
      message.textContent = recoveryMessage(info)
      if (show && !dialog.open) dialog.showModal()
      else if (!show && dialog.open) dialog.close()
    },
    dispose() {
      dialog.close()
      dialog.remove()
    },
  }
}

function restartWithoutResume({ location }: Window) {
  const next = new URL(location.href)
  next.searchParams.set('skip-autoresume', '1')
  location.replace(next.href)
}

export function installSessionRecovery({
  win = window,
  doc = document,
}: RecoveryEnvironment = {}) {
  const dialog = createRecoveryDialog(doc, () => recovery.dismiss())
  const { search, ...request } = readRequest(win)
  const recovery = createSessionRecovery({
    ...request,
    hosted: Boolean(win.goonkHostedAlerts && requestedHostedMatch(search)),
    onRestart: () => restartWithoutResume(win),
    onMenu: (state) =>
      win.dispatchEvent(new CustomEvent('goonk-state', { detail: state })),
    listSaves: () => listLocalSaves(win.Module?.FS),
    command: (
      action,
      ...[first = 0, second = 0, third = 0, fourth = 0, fifth = 0]
    ) =>
      win.Module?._vcmiMobileCommand?.(
        action,
        first,
        second,
        third,
        fourth,
        fifth,
      ),
    onStatus: (info) => {
      win.goonkSessionRecovery = info
      dialog.paint(info)
    },
  })
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  win.addEventListener(
    'goonk-state',
    (event) => {
      recovery.update(required(event.detail, 'native state'))
      if (recovery.intercept) event.stopImmediatePropagation()
    },
    { capture: true, signal },
  )
  const timer = win.setInterval(() => {
    if (!doc.hidden) recovery.tick()
  }, tickPeriod)
  doc.addEventListener(
    'visibilitychange',
    () => {
      if (!doc.hidden) recovery.wake()
    },
    { signal },
  )
  win.addEventListener('pageshow', () => recovery.wake(), { signal })
  return {
    recovery,
    dispose() {
      lifecycle.abort()
      win.clearInterval(timer)
      dialog.dispose()
    },
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () =>
      installSessionRecovery(),
    )
  else installSessionRecovery()
}
