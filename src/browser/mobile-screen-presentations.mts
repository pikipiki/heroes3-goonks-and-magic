import { getLanguage } from './i18n.mjs'
import { mapTwoClicks } from './map-click-preferences.mjs'
import { required } from './required-value.mjs'
import { sceneHint, turnCountdown } from './scene-texts.mjs'
import { finishedBuilding } from './screen-orders.mjs'
import { supportsTownPortrait } from './town-portrait.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  MobileFinishUpdateOptions,
  MobileViewUpdateOptions,
} from './mobile-screen-presentations.types.mjs'

const MODES_WITH_OVERVIEW = new Set(['map', 'town'])

export function createMobileViewUpdate(
  options: MobileViewUpdateOptions,
): () => void {
  function update(): void {
    for (const panel of options.beforeInspection) {
      panel.update(options.current())
    }

    if (
      options.currentSheet() === 'battle-inspection' &&
      options.current().mode === 'battle'
    ) {
      options.showInspection(true)
    }

    for (const panel of options.afterInspection) {
      panel.update(options.current())
    }

    if (
      options.shouldRestoreArmy() &&
      MODES_WITH_OVERVIEW.has(options.current().mode)
    ) {
      options.restoreArmy()
    }
  }

  return update
}

function settleConstruction(options: MobileFinishUpdateOptions): void {
  const constructed = options.construction.settle(options.current())
  if (constructed?.outcome !== 'observed') {
    return
  }

  const state = options.current()
  const built = required(
    finishedBuilding(state, constructed.order),
    'completed town building',
  )
  options.newBuilding.show(state.armyTownId, built)
  options.showConstructedTown()
  if (options.currentSheet() === 'build') {
    options.closeSheet()
  }

  const notice = readMessage('mobileShell.buildingFinished', getLanguage())
  options.notify(notice.replace('{name}', () => built.name))
}

export function createMobileFinishUpdate(
  options: MobileFinishUpdateOptions,
): (changedTurn: boolean, refresh: boolean) => void {
  const {
    root,
    sceneHint: hint,
    overviewMount,
    townZoomMount,
    sceneLabels,
    current,
    newBuilding,
  } = options

  function finish(changedTurn: boolean, refresh: boolean): void {
    if (current().mode === 'recruit') {
      options.updateRecruitAmount()
    }

    root.dataset.battleView = 'native'
    options.syncBattleView()
    overviewMount.toggle(MODES_WITH_OVERVIEW.has(current().mode))
    sceneLabels.update(current())
    options.renderBattlePanel()
    const landscapeTown = current().mode === 'town' && options.landscape()
    const portraitAvailable = landscapeTown && supportsTownPortrait(current())
    const paintedTown = portraitAvailable && options.townPortraitEnabled()
    townZoomMount.toggle(landscapeTown && !paintedTown)
    sceneLabels.labelTownZoom(options.townWhole())
    options.refreshRecruitmentBatch()
    const countdown = turnCountdown(current())
    const guidance = sceneHint(current(), {
      language: getLanguage(),
      twoClicks: mapTwoClicks(),
    })
    hint.textContent = countdown + guidance
    options.refreshControls()
    if (options.currentSheet() === 'army') {
      options.followArmy(changedTurn)
    }

    if (options.currentSheet() === 'build') {
      options.updateTownBuildings()
    }

    if (options.currentSheet() === 'weekly-recruits') {
      options.updateWeeklyRecruits()
    }

    if (current().mode === 'town') {
      newBuilding.enterTown(current().armyTownId)
    }

    settleConstruction(options)
    const canOpenHall = !refresh && !newBuilding.shown
    const wantsHall = current().mode === 'town' && current().openTownHall
    if (canOpenHall && wantsHall) {
      options.openBuildingMenu()
    }
  }

  return finish
}
