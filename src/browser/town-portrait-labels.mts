import { plainGameText } from './game-text.mjs'
import { getLanguage, translate } from './i18n.mjs'
import { required } from './required-value.mjs'
import { denseTownBuildings } from './town-building-layout.mjs'
import { localizedTownBuildingName } from './town-building-names.mjs'
import { factionPortraitBuildings, localKey } from './town-portrait-layout.mjs'
import type { TownBuilding, TownState } from './town-portrait-layout.mjs'

export function eighthTownRecruitment(state: TownState) {
  if (state.mode !== 'town') return null

  const buildings = state.buildings || []
  const base = buildings.find(
    (item) => item.id === 150 && localKey(item) === 'dwellingLvl8',
  )
  const upgrade = buildings.find(
    (item) => item.id === 151 && localKey(item) === 'dwellingUpLvl8',
  )
  if (!base || !upgrade) return null

  const [recruited] = (state.recruits || [])
    .filter((creature) => creature.level === 7)
    .sort((first, second) => (second.variant || 0) - (first.variant || 0))
  const unit = recruited || base.unlocksCreature || upgrade.unlocksCreature
  if (!unit || !Number.isInteger(unit.id)) return null

  return {
    base,
    upgrade,
    unit,
    built: !!(base.built || upgrade.built),
    level: 7,
  }
}

export function createLayout() {
  const measure = required(
    document.createElement('canvas').getContext('2d'),
    'town caption canvas',
  )
  measure.font = '10px Georgia'

  function labelled(
    source: readonly TownBuilding[],
    width: number,
    height: number,
    faction: string,
    language: string,
    minimumRowHeight: number,
  ) {
    const placed = factionPortraitBuildings(width, height, source, faction, {
      minimumRowHeight,
    }).map((building) => {
      const named = { ...building, name: plainGameText(building.name) }

      const nameIn = (locale: string) =>
        localizedTownBuildingName(named, faction, locale, translate)

      return {
        ...building,
        label: nameIn(language),
        layoutLabels: ['en', 'fr'].map(nameIn),
      }
    })

    return denseTownBuildings(
      width,
      height,
      placed,
      faction,
      language,
      (text) => measure.measureText(text).width,
    )
  }

  let source: TownState['buildings']
  let view = ''
  let signature = ''
  let buildings: ReturnType<typeof labelled> = []

  return (state: TownState, width: number, height: number, faction: string) => {
    const language = getLanguage()
    const next = state.buildings || []
    const nextView = [width, height, faction, language].join(':')
    if (next === source && nextView === view) return buildings

    source = next
    view = nextView
    const key = JSON.stringify([
      view,
      next.map((item) => [
        item.id,
        item.key,
        item.name,
        item.built,
        item.baseId,
        item.upgradeId,
      ]),
    ])
    if (key === signature) return buildings

    signature = key
    const rowHeight = eighthTownRecruitment(state) ? 44 : 0
    buildings = labelled(next, width, height, faction, language, rowHeight)

    return buildings
  }
}
