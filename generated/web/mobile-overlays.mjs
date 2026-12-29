import { createArmySheet } from './army-sheet.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { connectMobileSheet } from './mobile-sheet.mjs'
import { createRecruitmentBatch } from './recruitment-batch.mjs'
export function mountMobileOverlays(options) {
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
  const getMode = () => model.engine.mode
  const cancelConstruction = () => townBuildings.cancel()
  const mobileSheet = connectMobileSheet({
    root,
    sheet,
    body,
    mount: sheetMount,
    getMode,
    cancelConstruction,
    forgetArmy,
    resetGestures,
    closeWeeklyRecruits,
    focusHallUnit,
  })
  const { open: openSheet, close: closeSheet } = mobileSheet
  const pictureOf = (unit) => artwork.portraitSource(unit) ?? ''
  const recruitmentBatch = createRecruitmentBatch({
    root,
    body,
    getState: current,
    openSheet,
    closeSheet,
    command,
    pictureOf,
  })
  const canInspect = () => !heroTransition.pending
  const armySheet = createArmySheet({
    sheet,
    body,
    getState: current,
    openSheet,
    canInspect,
    send: command,
    notify,
    portrait: artwork.portrait,
    onUpgradeAll: views.armyUpgrades.show,
    onManage: views.troopActions.show,
  })
  menus.recruitment.bindInputs()
  combatPanel.bind()
  function current() {
    return model.engine
  }
  function forgetArmy() {
    armySheet.forget()
  }
  function closeWeeklyRecruits() {
    command(orderCodes.showWeeklyRecruits, 0)
    updateCalendar(model.engine)
  }
  function focusHallUnit(unitId) {
    views.creatureView.focusHallUnit(Number(unitId))
  }
  return { sheet: mobileSheet, recruitmentBatch, armySheet }
}
