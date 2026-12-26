import { getLanguage } from './locale-state.mjs'
import {
  categories,
  category,
  constructionReason,
  displayName,
  turnReason,
} from './town-building-model.mjs'
import { buildingFunctionSummary } from './town-building-summary.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  TownBuildingListCard,
  TownBuildingListGroup,
  TownBuildingListProps,
} from '../components/town/TownBuildingList/TownBuildingList.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  BuildingCard,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

function emptyMessage({ filter, tab: currentTab }: ConstructionView): string {
  const language = getLanguage()
  if (filter) {
    return readMessage('buildingList.emptyCategory', language)
  }

  const message =
    currentTab === 'built'
      ? 'buildingList.emptyBuilt'
      : 'buildingList.emptyUnbuilt'

  return readMessage(message, language)
}

function captionFor(building: BuildingCard): string {
  if (building.built) {
    const variants = building.variants?.length ?? 0
    const label = readMessage('buildingList.variants', getLanguage())

    return variants > 1 ? `${variants} ${label}` : ''
  }

  return building.allowed ? '' : constructionReason(building)
}

function cardFor(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: BuildingCard,
): TownBuildingListCard {
  const { id: buildingId } = building
  const name = displayName(building)
  const summary = buildingFunctionSummary(
    building,
    state.townFaction,
    getLanguage(),
  )
  const artworkUrl = artwork.pictureURL(state, building)
  const caption = captionFor(building)
  const isAffordable = !building.built && building.allowed
  const cost = isAffordable ? artwork.costRows(state, building) : []

  return { buildingId, name, summary, artworkUrl, caption, cost }
}

function groupFor(
  label: string,
  cards: readonly BuildingCard[],
  artwork: BuildingArtwork,
  state: ConstructionState,
): TownBuildingListGroup {
  const buildings = cards.map((building) => cardFor(artwork, state, building))

  return { label, buildings }
}

export function buildingListContent(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  buildings: readonly BuildingCard[],
  onLockChange: TownBuildingListProps['onLockChange'],
): TownBuildingListProps {
  const { tab: currentTab, filter, lockedOpen } = view
  const language = getLanguage()
  const isBuiltTab = currentTab === 'built'
  const visible = buildings.filter((building) => {
    const isInActiveTab = Boolean(building.built) === isBuiltTab
    const isInCategory = !filter || category(building) === filter

    return isInActiveTab && isInCategory
  })
  const canConstruct = !isBuiltTab && Boolean(state.turn)
  const availableCards = canConstruct
    ? visible.filter(({ allowed }) => allowed === true)
    : []
  const otherCards = canConstruct
    ? visible.filter(({ allowed }) => !allowed)
    : visible
  const otherGroups = categories.map((label) => {
    const matching = otherCards.filter(
      (building) => category(building) === label,
    )

    return groupFor(label, matching, artwork, state)
  })
  const groups = otherGroups.filter(({ buildings }) => buildings.length > 0)
  const label = readMessage('buildingList.available', language)
  const available =
    availableCards.length > 0
      ? groupFor(label, availableCards, artwork, state)
      : undefined
  const hasBothGroups = available !== undefined && otherCards.length > 0
  const shouldLock = hasBothGroups && filter === ''
  const lockedLabel = readMessage('buildingList.locked', language)
  const lock = shouldLock
    ? { label: lockedLabel, amount: otherCards.length, open: lockedOpen }
    : undefined
  const showTurnNotice = !isBuiltTab && !state.turn
  const turnNotice = showTurnNotice ? turnReason() : ''
  const emptyNotice = visible.length === 0 ? emptyMessage(view) : ''

  return { turnNotice, emptyNotice, available, groups, lock, onLockChange }
}
