import { canSendOrders, sendOrder } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import type { installAudioRecovery } from './audio-recovery.mjs'
import { cheatCodes } from './cheat-codes.mjs'
import { newGameMarkup } from './game-menu-markup.mjs'
import { turnAlertsMessage } from './game-menu-messages.mjs'
import { blocksStorage } from './game-menu-model.mjs'
import type { MenuPage, MenuSound, MenuState } from './game-menu-model.mjs'
import type { MenuPages } from './game-menu-pages.mjs'
import type { createTurnNotifications } from './turn-notifications.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { uiText } from './ui/primitives.mjs'

export const mutedKey = 'heroes-goonk.audio-muted'

export interface MenuProgress {
  newGame: boolean
  saving: boolean
}

export interface ActionParts {
  readonly dialog: HTMLDialogElement
  readonly content: HTMLElement
  readonly status: HTMLElement
  readonly pages: MenuPages
  readonly sound: MenuSound
  readonly audio: ReturnType<typeof installAudioRecovery>
  readonly alerts: ReturnType<typeof createTurnNotifications>
  readonly progress: MenuProgress
  readonly getState: () => MenuState
  readonly openHosted: () => void
  readonly close: () => void
}

function applyCheat({ status }: ActionParts, cheatId: number) {
  const cheat = cheatCodes.find((entry) => entry.id === cheatId)
  if (!cheat) return

  gameOrders.useCheat(sendOrder, cheat.id)
  status.textContent = `Code envoyé au moteur : ${cheat.code}`
}

function goBack({ dialog, content, pages }: ActionParts) {
  const { page } = pages
  if (page === 'hosted-match') {
    if (pages.hosted?.back()) return

    if (window.goonkMobileActive) {
      dialog.close()

      return
    }
  }

  pages.page = page === 'storage-help' ? 'storage' : 'home'
  delete content.dataset['view']
  pages.render()
  dialog
    .querySelector<HTMLElement>(`[data-menu="${page}"]`)
    ?.focus({ preventScroll: true })
}

function saveGame({ status, progress }: ActionParts) {
  progress.saving = true
  status.textContent = uiText('Saving…', 'Sauvegarde en cours…')
  window.dispatchEvent(new Event('goonk-save-now'))
}

function askNewGame({ content, pages, progress }: ActionParts) {
  pages.page = 'new-game'
  pages.render()
  content.dataset['view'] = 'new-game'
  renderMarkup(content, newGameMarkup(progress.newGame))
}

function startNewGame(
  { progress, getState }: ActionParts,
  button: HTMLButtonElement,
) {
  if (progress.newGame || !getState().day) return

  if (!canSendOrders()) return

  progress.newGame = true
  button.disabled = true
  button.setAttribute('aria-busy', 'true')
  gameOrders.leaveGame(sendOrder)
}

function toggleAlerts({ status, pages, alerts }: ActionParts) {
  const change = alerts.toggle()
  pages.render()
  void change.then((enabled) => {
    status.textContent = turnAlertsMessage(enabled)
    pages.render()
  })
}

function rememberMuted(muted: boolean) {
  try {
    localStorage.setItem(mutedKey, String(muted))
  } catch {}
}

async function resumeSound({ status, sound, audio }: ActionParts) {
  const running = await audio.resume({ repair: true })
  if (sound.muted) return

  if (running) gameOrders.playSoundSample(sendOrder)

  status.textContent = running
    ? 'Son réactivé.'
    : 'Coupe puis réactive le son pour relancer l’audio.'
}

function toggleSound(parts: ActionParts) {
  const { status, pages, sound, audio } = parts
  const muted = !sound.muted
  sound.muted = muted
  sound.pending = muted
  rememberMuted(muted)
  gameOrders.setSoundMuted(sendOrder, muted)
  if (!muted) void resumeSound(parts)

  audio.observe()
  pages.render()
  status.textContent = muted
    ? 'Musique et effets coupés.'
    : 'Son demandé : reprise de l’audio…'
}

export function createMenuActions(
  parts: ActionParts,
): (button: HTMLButtonElement) => void {
  const { status, pages } = parts

  const show = (page: MenuPage) => () => {
    pages.page = page
    status.textContent = ''
    pages.render()
  }

  const actions = new Map<
    string | undefined,
    (button: HTMLButtonElement) => void
  >([
    ['hosted-match', parts.openHosted],
    ['back', () => goBack(parts)],
    [
      'storage-help',
      () => {
        pages.page = 'storage-help'
        pages.render()
      },
    ],
    ['save', () => saveGame(parts)],
    ['new-game', () => askNewGame(parts)],
    ['confirm-new-game', (button) => startNewGame(parts, button)],
    ['close', parts.close],
    [
      'manage-storage',
      () => {
        if (!blocksStorage(parts.getState()))
          location.assign(new URL('../storage.html', import.meta.url))
      },
    ],
    ['settings', show('settings')],
    ['cheats', show('cheats')],
    ['storage', show('storage')],
    ['turn-notifications', () => toggleAlerts(parts)],
    ['sound', () => toggleSound(parts)],
  ])

  return (button) => {
    if (pages.hosted?.activate(button)) return

    const { cheat, menu } = button.dataset
    if (cheat === undefined) actions.get(menu)?.(button)
    else applyCheat(parts, Number(cheat))
  }
}
