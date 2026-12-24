import { gameOrders } from './engine/game-orders.mjs'
import {
  battleLossEstimates,
  battleOneClick,
  defaultBattleView,
  setBattleLossEstimates,
  setBattleOneClick,
  setDefaultBattleView,
  setSpellOneClick,
  spellOneClick,
} from './battle-preferences.mjs'
import { settingsMarkup } from './game-menu-markup.mjs'
import {
  enemyMovementMessage,
  lossHelp,
  mapSettingsMessage,
  soundMessage,
  turnHelp,
} from './game-menu-messages.mjs'
import { sendMenuCommand } from './game-menu-model.mjs'
import type { MenuSound, MenuState } from './game-menu-model.mjs'
import { getLanguage, setLanguage } from './i18n.mjs'
import { mapTwoClicks, setMapTwoClicks } from './map-click-preferences.mjs'
import { createMapSettings } from './map-settings.mjs'
import { required } from './required-value.mjs'
import type { createTurnNotifications } from './turn-notifications.mjs'
import {
  createMaterialSelects,
  renderMarkup,
} from './ui/material-components.mjs'
import { uiText } from './ui/primitives.mjs'

interface SettingsParts {
  readonly dialog: HTMLElement
  readonly content: HTMLElement
  readonly sound: MenuSound
  readonly alerts: ReturnType<typeof createTurnNotifications>
}

export interface MenuSettings {
  readonly observe: (state: MenuState) => void
  readonly render: (state: MenuState) => void
  readonly refreshSelects: () => void
  readonly change: (field: EventTarget | null) => boolean | null
}

const savedChoices: readonly {
  readonly selector: string
  readonly read: () => boolean
  readonly save: (checked: boolean) => void
}[] = [
  {
    selector: '[data-map-one-click]',
    read: () => !mapTwoClicks(),
    save: (checked) => setMapTwoClicks(!checked),
  },
  {
    selector: '[data-battle-one-click]',
    read: () => battleOneClick(),
    save: (checked) => setBattleOneClick(checked),
  },
  {
    selector: '[data-spell-one-click]',
    read: () => spellOneClick(),
    save: (checked) => setSpellOneClick(checked),
  },
  {
    selector: '[data-battle-loss-estimates]',
    read: () => battleLossEstimates(),
    save: (checked) => setBattleLossEstimates(checked),
  },
]

const find = <Found extends Element = HTMLElement>(
  root: Element,
  selector: string,
): Found => required(root.querySelector<Found>(selector), selector)

const setText = (root: Element, selector: string, text: string) => {
  find(root, selector).textContent = text
}

function showChoices(content: Element) {
  find<HTMLSelectElement>(content, '[data-language]').value = getLanguage()
  find<HTMLSelectElement>(content, '[data-default-battle-view]').value =
    defaultBattleView()
  for (const { selector, read } of savedChoices)
    find<HTMLInputElement>(content, selector).checked = read()
}

function showLossTexts(content: Element) {
  setText(
    content,
    '[data-loss-heading]',
    uiText('Battle predictions', 'Prévisions de combat'),
  )
  setText(
    content,
    '[data-loss-label]',
    uiText(
      'Casualty and healing estimates',
      'Estimation des pertes et des soins',
    ),
  )
  setText(content, '#battle-loss-help', lossHelp())
}

function showSound(content: Element, sound: MenuSound, state: MenuState) {
  const { muted, pending, ready } = sound
  const button = find<HTMLButtonElement>(content, '[data-menu=sound]')
  button.textContent = muted ? '🔇 Son coupé' : '🔊 Son activé'
  button.setAttribute('aria-checked', String(!muted))
  button.setAttribute('aria-busy', String(pending !== null))
  button.disabled = !ready || pending !== null
  setText(content, '.audio-health', soundMessage(sound, state))
}

function showAlerts(content: Element, alerts: SettingsParts['alerts']) {
  const button = find<HTMLButtonElement>(
    content,
    '[data-menu=turn-notifications]',
  )
  setText(
    content,
    '[data-turn-heading]',
    uiText('Turn notifications', 'Notifications de tour'),
  )
  button.textContent = alerts.enabled
    ? uiText('Notifications on', 'Notifications activées')
    : uiText('Enable notifications', 'Activer les notifications')
  button.setAttribute('aria-checked', String(alerts.enabled))
  button.disabled = !alerts.supported || alerts.pending
  setText(content, '[data-turn-help]', turnHelp())
}

function savePreference(field: EventTarget | null) {
  if (field instanceof HTMLInputElement) {
    const choice = savedChoices.find(({ selector }) => field.matches(selector))
    choice?.save(field.checked)
  }
  if (
    field instanceof HTMLSelectElement &&
    field.matches('[data-default-battle-view]')
  )
    setDefaultBattleView(field.value)
}

export function createMenuSettings({
  dialog,
  content,
  sound,
  alerts,
}: SettingsParts): MenuSettings {
  const movement = createMapSettings({
    send: ({ moveTime, hideEnemyMoves }) =>
      gameOrders.setMovementSpeed(sendMenuCommand, moveTime, hideEnemyMoves),
  })
  const selects = createMaterialSelects(dialog)
  const shownHelp = new WeakMap<Element, string>()
  content.addEventListener('change', ({ target }) => savePreference(target))

  function showMovement() {
    const { current } = movement
    const speed = find<HTMLSelectElement>(content, '[data-map-speed]')
    const hide = find<HTMLInputElement>(content, '[data-hide-enemy]')
    speed.disabled = !current.ready
    hide.disabled = !current.ready
    if (!speed.closest('label')?.contains(document.activeElement))
      speed.value = String(current.moveTime)
    hide.checked = current.hideEnemyMoves
    const help = find(content, '#enemy-movement-help')
    const message = enemyMovementMessage(current)
    if (shownHelp.get(help) !== message) {
      shownHelp.set(help, message)
      help.textContent = message
    }
    selects.update()
    setText(content, '.map-settings-health', mapSettingsMessage(current))
  }

  return {
    observe: (state) => movement.observe(state.mapSettings),
    refreshSelects: () => selects.update(),
    render(state) {
      if (content.dataset['view'] !== 'settings') {
        content.dataset['view'] = 'settings'
        renderMarkup(content, settingsMarkup())
        content.scrollTop = 0
      }
      showChoices(content)
      showLossTexts(content)
      showMovement()
      showSound(content, sound, state)
      showAlerts(content, alerts)
    },
    change(field) {
      if (field instanceof HTMLSelectElement) {
        if (field.matches('[data-language]')) setLanguage(field.value)
        else if (field.matches('[data-map-speed]'))
          return movement.change({ moveTime: Number(field.value) })
        return null
      }
      return field instanceof HTMLInputElement &&
        field.matches('[data-hide-enemy]')
        ? movement.change({ hideEnemyMoves: field.checked })
        : null
    },
  }
}
