import { updateChoiceField, updateMapCard } from './lobby-choice-fields.mjs'
import { createChoicePicker } from './lobby-choice-picker.mjs'
import {
  choiceTitle,
  isFaction,
  labelOf,
  optionsOf,
  type LobbyChoiceState,
  type LobbyControls,
} from './lobby-choice-source.mjs'
import {
  createFactionArtwork,
  createFactionCards,
} from './lobby-faction-cards.mjs'
import { warmSetupChoiceIcons } from './setup-choice-icons.mjs'
import { detachUIPanel } from './ui/material-components.mjs'

interface LobbyChoiceOptions {
  readonly menu: Element
  readonly getState: () => LobbyChoiceState
  readonly isScenarioPending?: () => boolean
}

const choiceModes = new Set<unknown>(['lobby', 'load'])

function settingName(select: HTMLSelectElement) {
  const { playerIncome, playerCastle } = select.dataset
  if (select.id) return select.id

  if (playerIncome !== undefined) return `income-${playerIncome}`

  if (playerCastle !== undefined) return `player-${playerCastle}`

  if (select.hasAttribute('data-custom-players')) return 'players'

  return select.hasAttribute('data-custom-humans') ? 'humans' : 'size'
}

function mountControl(select: HTMLSelectElement) {
  const host = document.createElement('section')
  host.className = 'lobby-setting'
  host.tabIndex = -1
  host.dataset.setting = settingName(select)
  labelOf(select).classList.add('lobby-native-label')

  return { host }
}

function placeControl(host: Element, select: HTMLSelectElement) {
  const label = labelOf(select)
  if (label.hidden) detachUIPanel(host, label)
  else if (!host.isConnected) label.after(host)

  host.setAttribute('aria-busy', String(select.dataset.updating === 'true'))
}

function focusChoice(
  host: HTMLElement | undefined,
  value: string,
  counter: string | undefined,
) {
  const focus = counter
    ? host?.querySelector<HTMLButtonElement>(`[data-counter="${counter}"]`)
    : (host?.querySelector<HTMLInputElement>(
        `[data-setup-choice][value="${CSS.escape(value)}"]`,
      ) ?? host?.querySelector('button'))
  const target = focus && !focus.disabled ? focus : host
  target?.focus({ preventScroll: true })
}

export function createLobbyChoices({
  menu,
  getState,
  isScenarioPending = () => false,
}: LobbyChoiceOptions) {
  const controls: LobbyControls = new Map()
  const artwork = createFactionArtwork(getState)
  const picker = createChoicePicker({
    menu,
    controls,
    artwork,
    getState,
    change,
  })
  const { open } = picker
  const cards = createFactionCards({
    controls,
    artwork,
    getState,
    isScenarioPending,
    open,
  })
  void warmSetupChoiceIcons()

  function change(select: HTMLSelectElement, value: string) {
    if (select.disabled || select.value === value) return

    const counter =
      document.activeElement?.closest<HTMLElement>('[data-counter]')?.dataset
        .counter
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
    update(getState())
    focusChoice(controls.get(select)?.host, value, counter)
  }

  function removeLeftControls(forget: (select: HTMLSelectElement) => void) {
    for (const [select, { host }] of controls) {
      if (select.isConnected) continue

      host.remove()
      controls.delete(select)
      forget(select)
    }
  }

  function updateControl(select: HTMLSelectElement, state: LobbyChoiceState) {
    const control = controls.get(select) ?? mountControl(select)
    controls.set(select, control)
    placeControl(control.host, select)
    const title = choiceTitle(select, getState().mode)
    if (select.id === 'mobile-map-select')
      updateMapCard(control.host, select, state, title, open)
    else if (isFaction(select)) {
      const options = optionsOf(select)
      artwork.preload(select, options)
      cards.update(select, control, options)
    } else updateChoiceField(control, select, title, change)
  }

  function update(state: LobbyChoiceState) {
    if (!choiceModes.has(state.mode)) {
      picker.cancelOpening()
      if (picker.isOpen) picker.close()

      removeLeftControls(() => {})

      return
    }

    removeLeftControls(picker.forget)
    for (const select of menu.querySelectorAll<HTMLSelectElement>(
      'select:not(.lobby-picker select)',
    ))
      updateControl(select, state)
  }

  menu.addEventListener('change', () =>
    queueMicrotask(() => update(getState())),
  )

  return { update }
}
