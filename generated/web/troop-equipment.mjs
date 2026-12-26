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
} from './troop-equipment-page.mjs'
import { renderMarkup } from './ui/material-components.mjs'
const answerLimit = 5000
const untouched = { picked: null, removing: false }
const pageMarkup =
  '<header><h2 id="troop-equipment-title"></h2></header><div class="progression-scroll"><label class="progression-family"><span data-troop-label></span><select data-troop-select></select></label><section class="troop-current"></section><h3 data-inventory-title></h3><div class="troop-inventory"></div><p id="troop-equipment-status" class="progression-summary" aria-live="polite"></p></div><footer><button class="primary" data-troop-confirm aria-describedby="troop-equipment-status"></button><button data-troop-back></button></footer>'
const troopAt = (data, slot) => data?.troops?.find((unit) => unit.slot === slot)
function isAnswered(data, { slot, expected }) {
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
function createEquipmentPage(root, handlers) {
  const opener = createDialogOpener()
  let panel = null
  return {
    get panel() {
      return panel
    },
    mount(trigger) {
      opener.remember(trigger)
      const mounted = createPanel()
      panel = mounted
      root.append(mounted)
      renderMarkup(mounted, pageMarkup)
      mounted.addEventListener('change', (event) => {
        const selector = closestTarget(event, '[data-troop-select]')
        if (panel === mounted && selector)
          handlers.changeTroop(Number(selector.value))
      })
      mounted.addEventListener('click', (event) => {
        const button = closestTarget(event, 'button')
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
    paint(view) {
      root.setAttribute('data-troop-equipment', '')
      paintPage(required(panel, 'equipment panel'), view)
    },
  }
}
function viewOf(data, slot, choice, pending) {
  const troop = troopAt(data, slot)
  return data && troop ? { ...choice, data, troop, pending } : null
}
function choiceFrom(button) {
  const { troopItem } = button.dataset
  if (troopItem !== undefined)
    return { picked: Number(troopItem), removing: false }
  return button.hasAttribute('data-troop-remove')
    ? { picked: null, removing: true }
    : null
}
export function createTroopEquipment({ root, command }) {
  const page = createEquipmentPage(root, { changeTroop, press })
  const answer = createTimer(answerLimit, () => {
    pending = null
    patch()
  })
  let data
  let slot = 0
  let choice = untouched
  let pending = null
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
  function choose(next) {
    choice = next
    patch()
  }
  function changeTroop(selected) {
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
  function press(button) {
    const next = choiceFrom(button)
    if (next) choose(next)
    else if (button.hasAttribute('data-troop-back')) close()
    else if (button.hasAttribute('data-troop-confirm')) confirm()
  }
  return {
    show(selectedSlot, trigger) {
      const [first] = data?.troops || []
      if (!data || !first) return
      if (!page.panel) page.mount(trigger)
      const selected = data.troops.find((unit) => unit.slot === selectedSlot)
      changeTroop((selected || first).slot)
    },
    update(next) {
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
