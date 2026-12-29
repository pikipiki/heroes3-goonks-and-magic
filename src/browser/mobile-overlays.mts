import { createArmySheet } from './army-sheet.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { connectMobileSheet } from './mobile-sheet.mjs'
import { createRecruitmentBatch } from './recruitment-batch.mjs'

import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type {
  MobileOverlayOptions,
  MobileOverlays,
} from './mobile-overlays.types.mjs'

export function mountMobileOverlays(
  options: MobileOverlayOptions,
): MobileOverlays {
  const {
    mounted,
    model,
    engine,
    views,
    menus,
    combatPanel,
    session,
    artwork,
    resetGestures,
    notify,
  } = options
  const { root, sheet, body, sheetMount } = mounted.shell
  const { updateCalendar } = mounted
  const { command } = engine
  const { townBuildings, heroTransition } = session
  const mobileSheet = connectMobileSheet({
    root,
    sheet,
    body,
    mount: sheetMount,
    getMode: () => model.engine.mode,
    cancelConstruction: () => townBuildings.cancel(),
    forgetArmy,
    resetGestures,
    closeWeeklyRecruits,
    focusHallUnit,
  })
  const { open: openSheet, close: closeSheet } = mobileSheet
  const recruitmentBatch = createRecruitmentBatch({
    root,
    body,
    getState: current,
    openSheet,
    closeSheet,
    command,
    pictureOf: (unit) => artwork.portraitSource(unit) ?? '',
  })
  const armySheet = createArmySheet({
    sheet,
    body,
    getState: current,
    openSheet,
    canInspect: () => !heroTransition.pending,
    send: command,
    notify,
    portrait: artwork.portrait,
    onUpgradeAll: views.armyUpgrades.show,
    onManage: views.troopActions.show,
  })
  menus.recruitment.bindInputs()
  combatPanel.bind()

  function current(): MobileEngineState {
    return model.engine
  }

  function forgetArmy(): void {
    armySheet.forget()
  }

  function closeWeeklyRecruits(): void {
    command(orderCodes.showWeeklyRecruits, 0)
    updateCalendar(model.engine)
  }

  function focusHallUnit(unitId: number | undefined): void {
    views.creatureView.focusHallUnit(Number(unitId))
  }

  return { sheet: mobileSheet, recruitmentBatch, armySheet }
}
