import { readHillFort } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import {
  choiceAfter,
  EMPTY_CHOICE,
  selectionMask,
  toggleAllTroops,
  toggleTroop,
} from './hill-fort-choice.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import { resourcePrices } from './resource-prices.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showHillFort } from './ui/mui-runtime.mjs'
const UPGRADE_ACTION = 1
const CLOSE_ACTION = 2
const NOTHING = 0
const TITLE_ID = 'hill-fort-title'
const MODAL = {
  name: 'hill-fort',
  modal: true,
  close: '.ui-screen-header .ui-icon-button',
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'hill-fort'
  panel.setAttribute('aria-labelledby', TITLE_ID)
  return panel
}
function createActions(state, command) {
  function change(next) {
    state.publish({ ...state.read(), outcome: null, ...next })
  }
  function chooseTroop(slot) {
    change({ selected: toggleTroop(state.read(), slot) })
  }
  function toggleAll() {
    change({ selected: toggleAllTroops(state.read()) })
  }
  function cancel() {
    change({ confirming: false })
  }
  function upgrade() {
    const { fort, selected, confirming } = state.read()
    const { hash } = fort.hillFort
    if (!confirming) {
      change({ confirming: true })
      return
    }
    change({ pending: hash })
    command(UPGRADE_ACTION, selectionMask(selected), hash, fort.windowToken)
  }
  function close() {
    command(CLOSE_ACTION, NOTHING, NOTHING, state.read().fort.windowToken)
  }
  return { toggleTroop: chooseTroop, toggleAll, upgrade, cancel, close }
}
function describeFrame({
  windowToken,
  turn,
  resources,
  hillFort,
  hillFortOperation,
}) {
  return JSON.stringify({
    windowToken,
    turn,
    resources,
    hillFort,
    hillFortOperation,
  })
}
export function createHillFort({ root, command }) {
  const panel = createPanel()
  let state = null
  let resourceTypes
  let signature = ''
  function pricesOf(cost) {
    return resourcePrices({ values: cost, resourceTypes })
  }
  function open(fort) {
    state = createStateStore({ ...EMPTY_CHOICE, fort })
    root.dataset['hillFort'] = 'true'
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showHillFort(panel, {
      state,
      actions: createActions(state, command),
      pricesOf,
    })
    useModalBoundary(panel, MODAL)
  }
  function close() {
    signature = ''
    if (!state) {
      return
    }
    state = null
    delete root.dataset['hillFort']
    required(useModalBoundary(panel, MODAL), 'hill fort').setOpen(false)
    disposeMaterialRoot(panel, false)
    panel.remove()
  }
  function receive(fort) {
    if (state) {
      state.publish({ ...choiceAfter(state.read(), fort), fort })
    } else {
      open(fort)
    }
  }
  function update(frame) {
    if (!frame.hillFort) {
      close()
      return
    }
    const next = describeFrame(frame)
    if (next === signature) {
      return
    }
    const fort = readHillFort(JSON.parse(next))
    signature = next
    resourceTypes = frame.resourceTypes
    if (fort) {
      receive(fort)
    }
  }
  function paint(source) {
    if (!state) {
      return false
    }
    for (const { slot, rect } of state.read().fort.hillFort.units) {
      const canvas = panel.querySelector(`[data-hill-fort-art="${slot}"]`)
      if (canvas && rect) {
        drawNativeArea(canvas, source, rect)
      }
    }
    return true
  }
  return { update, paint }
}
