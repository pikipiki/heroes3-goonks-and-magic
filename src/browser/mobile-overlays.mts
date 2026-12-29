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

  const getMode: Parameters<typeof connectMobileSheet>[0]['getMode'] = () =>
    model.engine.mode

  const cancelConstruction: Parameters<
    typeof connectMobileSheet
  >[0]['cancelConstruction'] = () => townBuildings.cancel()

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

  const pictureOf: Parameters<typeof createRecruitmentBatch>[0]['pictureOf'] = (
    unit,
  ) => artwork.portraitSource(unit) ?? ''

  const recruitmentBatch = createRecruitmentBatch({
    root,
    body,
    getState: current,
    openSheet,
    closeSheet,
    command,
    pictureOf,
  })

  const canInspect: Parameters<typeof createArmySheet>[0]['canInspect'] = () =>
    !heroTransition.pending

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
