import { heroOrders } from './engine/hero-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { createDialogOpener } from './dialog-opener.mjs'
import { paintProgressionArtifacts } from './progression-choices.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import {
  disposeEquipmentPage,
  paintPage,
  plannedChange,
  type Choice,
  type EquipmentData,
  type EquipmentView,
} from './troop-equipment-page.mjs'
import { renderMarkup } from './ui/material-components.mjs'

interface HeroState {
  readonly mode?: string
  readonly troopEquipment?: EquipmentData | null
}

interface EquipmentOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}

interface PendingChange {
  readonly slot: number
  readonly expected: number | null
}

interface PageHandlers {
  readonly changeTroop: (slot: number) => void
  readonly press: (button: HTMLButtonElement) => void
}

const answerLimit = 5000
const untouched: Choice = { picked: null, removing: false }
const pageMarkup =
  '<header><h2 id="troop-equipment-title"></h2></header><div class="progression-scroll"><label class="progression-family"><span data-troop-label></span><select data-troop-select></select></label><section class="troop-current"></section><h3 data-inventory-title></h3><div class="troop-inventory"></div><p id="troop-equipment-status" class="progression-summary" aria-live="polite"></p></div><footer><button class="primary" data-troop-confirm aria-describedby="troop-equipment-status"></button><button data-troop-back></button></footer>'

const troopAt = (data: EquipmentData | null | undefined, slot: number) =>
  data?.troops?.find((unit) => unit.slot === slot)

function isAnswered(data: EquipmentData, { slot, expected }: PendingChange) {
  const troop = data.troops.find((unit) => unit.slot === slot)

  return !troop || (troop.equipped?.id ?? null) === expected
}

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'progression-page troop-equipment-page'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'troop-equipment-title')

  return panel
}

function createEquipmentPage(root: HTMLElement, handlers: PageHandlers) {
  const opener = createDialogOpener()
  let panel: HTMLElement | null = null

  return {
    get panel() {
      return panel
    },
    mount(trigger: HTMLElement | null | undefined) {
      opener.remember(trigger)
      const mounted = createPanel()
      panel = mounted
      root.append(mounted)
      renderMarkup(mounted, pageMarkup)
      mounted.addEventListener('change', (event) => {
        const selector = closestTarget<HTMLSelectElement>(
          event,
          '[data-troop-select]',
        )
        if (panel === mounted && selector)
          handlers.changeTroop(Number(selector.value))
      })
      mounted.addEventListener('click', (event) => {
        const button = closestTarget<HTMLButtonElement>(event, 'button')
        if (panel === mounted && button && !button.disabled)
          handlers.press(button)
      })
    },
    unmount() {
      root.removeAttribute('data-troop-equipment')
      const mounted = required(panel, 'equipment panel')
      disposeEquipmentPage(mounted)
      mounted.remove()
      panel = null
      opener.restore()
    },
    paint(view: EquipmentView) {
      root.setAttribute('data-troop-equipment', '')
      paintPage(required(panel, 'equipment panel'), view)
    },
  }
}

function viewOf(
  data: EquipmentData | null | undefined,
  slot: number,
  choice: Choice,
  pending: boolean,
): EquipmentView | null {
  const troop = troopAt(data, slot)

  return data && troop ? { ...choice, data, troop, pending } : null
}

function choiceFrom(button: HTMLButtonElement): Choice | null {
  const { troopItem } = button.dataset
  if (troopItem !== undefined)
    return { picked: Number(troopItem), removing: false }

  return button.hasAttribute('data-troop-remove')
    ? { picked: null, removing: true }
    : null
}

export function createTroopEquipment({ root, command }: EquipmentOptions) {
  const page = createEquipmentPage(root, { changeTroop, press })
  const answer = createTimer(answerLimit, () => {
    pending = null
    patch()
  })
  let data: EquipmentData | null | undefined
  let slot = 0
  let choice = untouched
  let pending: PendingChange | null = null

  function close() {
    answer.stop()
    pending = null
    page.unmount()
  }

  const currentView = () => viewOf(data, slot, choice, pending !== null)

  function patch() {
    const view = currentView()
    if (view) page.paint(view)
    else close()
  }

  function choose(next: Choice) {
    choice = next
    patch()
  }

  function changeTroop(selected: number) {
    slot = selected
    choose(untouched)
  }

  function confirm() {
    const view = currentView()
    const change = view?.data.canAct && !pending ? plannedChange(view) : null
    if (!view || !change) return

    const { panel } = page
    const { backpackSlot, itemId, expected } = change
    const equipped = view.troop.equipped?.id ?? -1
    const { heroId } = view.data
    pending = { slot, expected }
    answer.stop()
    answer.start()
    const order = { slot, backpackSlot, itemId, equipped }
    heroOrders.equipTroop(command, heroId, order)
    if (page.panel === panel) patch()
  }

  function press(button: HTMLButtonElement) {
    const next = choiceFrom(button)
    if (next) choose(next)
    else if (button.hasAttribute('data-troop-back')) close()
    else if (button.hasAttribute('data-troop-confirm')) confirm()
  }

  return {
    show(selectedSlot: number | null, trigger?: HTMLElement | null) {
      const [first] = data?.troops || []
      if (!data || !first) return

      if (!page.panel) page.mount(trigger)

      const selected = data.troops.find((unit) => unit.slot === selectedSlot)
      changeTroop((selected || first).slot)
    },
    update(next: HeroState) {
      const { panel } = page
      const heroId = data?.heroId
      data = next.mode === 'hero' ? next.troopEquipment : null
      if (!panel) return

      if (!data || data.heroId !== heroId) {
        close()

        return
      }

      if (pending && isAnswered(data, pending)) {
        pending = null
        choice = untouched
        answer.stop()
      }

      patch()
    },
    paint() {
      if (page.panel) paintProgressionArtifacts(page.panel)

      return page.panel !== null
    },
  }
}

export type TroopEquipment = ReturnType<typeof createTroopEquipment>
