import {
  canInspectBattle,
  describeBattleInspection,
  inspectionUnits,
} from './battle-inspection.mjs'
import {
  battleOneClick,
  BATTLE_LOSS_PREFERENCE_KEY,
} from './battle-preferences.mjs'
import { paintCreaturePortrait } from './creature-portraits.mjs'
import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './i18n.mjs'
import { readMessage, showBattleInspectionSheet } from './ui/mui-runtime.mjs'

import type { BattlePoint } from './battle-state.mjs'
import type { BattleTab } from './battle-target-picker.mjs'
import type {
  MobileBattleInspectionOptions,
  MobileCombatPanel,
  MobileCombatPanelOptions,
} from './mobile-combat-panel.types.mjs'

const TARGET_SELECT = '[data-target-select]'

function bindPanel(
  options: MobileCombatPanelOptions,
  previewTarget: (target: BattlePoint) => void,
  render: () => void,
): void {
  function choose(event: Event): void {
    const select = closestTarget<HTMLSelectElement>(event, TARGET_SELECT)
    if (!select?.value) {
      return
    }

    const [column, rows] = select.value.split(',')
    previewTarget({ x: Number(column), y: Number(rows) })
    options.refreshControls()
  }

  function refreshLosses(): void {
    if (options.current().mode === 'battle') {
      render()
    }
  }

  function updateOthers(event: StorageEvent): void {
    if (event.key === BATTLE_LOSS_PREFERENCE_KEY) {
      refreshLosses()
    }
  }

  options.navigation.addEventListener('change', choose)
  window.addEventListener('goonk-battle-loss-preference', refreshLosses)
  window.addEventListener('storage', updateOthers)
}

function syncPanelSelection(options: MobileCombatPanelOptions): void {
  const { panel, selection } = options
  if (options.landscape()) {
    if (!selection.isConnected) {
      panel.append(selection)
    }
  } else if (selection.isConnected) {
    selection.remove()
  }
}

export function createMobileCombatPanel(
  options: MobileCombatPanelOptions,
): MobileCombatPanel {
  const { root, navigation, panelMount, panelView } = options
  let picker = false
  let battleTab: BattleTab = 'enemies'

  const syncSelection: MobileCombatPanel['syncSelection'] = () =>
    syncPanelSelection(options)

  function render(): void {
    const french = getLanguage() === 'fr'
    const inBattle = options.current().mode === 'battle'
    const visible = inBattle && !picker
    panelMount.toggle(visible)
    if (visible) {
      syncSelection()
    }

    if (!inBattle) {
      panelView.leave(french)

      return
    }

    panelView.render({
      state: options.current(),
      effective: options.effective(),
      selected: options.selected(),
      moving: options.moving(),
      oneClick: battleOneClick(),
      french,
      pendingAuto: options.pendingAuto(),
      pendingSpell: options.pendingSpell(),
    })
  }

  function previewTarget(target: BattlePoint): void {
    const { x: across, y: down } = target
    const point = { x: across, y: down }
    options.select(point)
    options.focus({ ...point })
    options.clearMovement()
    options.pointer(point, 0)
  }

  function clearPicker(): void {
    picker = false
    delete root.dataset.targetPicker
  }

  function show(side: BattleTab): void {
    battleTab = options.current().tacticsMode ? 'allies' : side
    options.clearMovement()
    options.select(null)
    picker = true
    root.dataset.targetPicker = 'true'
    render()
    options.refreshControls()
  }

  function close(): void {
    clearPicker()
    render()
    options.refreshControls()
  }

  const active: MobileCombatPanel['active'] = () => picker

  const targetTab: MobileCombatPanel['targetTab'] = () => battleTab

  const bind: MobileCombatPanel['bind'] = () =>
    bindPanel(options, previewTarget, render)

  function getChoice(): string | undefined {
    return navigation.querySelector<HTMLSelectElement>(TARGET_SELECT)?.value
  }

  return {
    render,
    syncSelection,
    active,
    targetTab,
    previewTarget,
    show,
    close,
    clearPicker,
    bind,
    getChoice,
  }
}

export function createMobileBattleInspection(
  options: MobileBattleInspectionOptions,
): (refresh?: boolean) => void {
  let signature: string | undefined

  function show(refresh = false): void {
    if (!refresh) {
      const title = readMessage('battleInspection.title', getLanguage())
      options.openSheet('battle-inspection', title)
    }

    const state = options.current()
    const nextSignature = JSON.stringify([
      getLanguage(),
      canInspectBattle(state),
      inspectionUnits(state),
    ])
    if (signature !== nextSignature || !refresh) {
      signature = nextSignature
      const view = describeBattleInspection(
        options.current(),
        options.portraitSource,
      )
      showBattleInspectionSheet(options.body, view, paintCreaturePortrait)
    }
  }

  return show
}
