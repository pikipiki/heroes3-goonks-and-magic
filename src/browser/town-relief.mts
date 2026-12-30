import { gameDate } from './game-calendar.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createTownReliefHost } from './town-relief-host.mjs'
import type {
  NamedBuilding,
  TownReading,
} from './relief/contracts/town.types.mjs'
import type {
  PlacedBuildings,
  TownRelief,
  TownReliefModule,
  TownReliefOptions,
  TownReliefView,
} from './town-relief.types.mjs'

const RELIEF_FACTION = 'castle'
const MIDWEEK = 3

function loadCastle(): Promise<TownReliefModule> {
  return import('./relief/town/castle-town.mjs')
}

function readingOf({
  buildings,
  day: gameDay,
  hovered,
}: TownReliefView<NamedBuilding>): TownReading {
  const weekday = gameDate(gameDay)?.weekday ?? MIDWEEK

  return { buildings, weekday, hovered }
}

function isSamePlace(
  first: TownReliefView<NamedBuilding>,
  second: TownReliefView<NamedBuilding>,
): boolean {
  const { width, height, buildings } = first
  const isSameSize = width === second.width && height === second.height

  return isSameSize && buildings === second.buildings
}

export function createTownRelief<Building extends NamedBuilding>({
  root,
  measure,
  load = loadCastle,
}: TownReliefOptions): TownRelief<Building> {
  let quality = reliefQualityIn(reliefPreferences(), 'town')
  let hasFailed = false
  let placedFor: TownReliefView<Building> | undefined
  let placed: PlacedBuildings<Building> | undefined

  function onFailure(): void {
    hasFailed = true
  }

  const host = createTownReliefHost({
    root,
    load,
    onFailure,
  })

  function changePreference(): void {
    quality = reliefQualityIn(reliefPreferences(), 'town')
    hasFailed = false
    host.close()
  }

  function place(
    view: TownReliefView<Building>,
  ): PlacedBuildings<Building> | undefined {
    const { width, height, buildings } = view
    const town = host.shownTown()

    const isPlaced = placedFor !== undefined && isSamePlace(placedFor, view)

    if (town && !isPlaced) {
      placedFor = view
      placed = town.place(buildings, { width, height, measure })
    }

    return town ? placed : undefined
  }

  let reading: TownReading = {
    buildings: [],
    weekday: MIDWEEK,
    hovered: undefined,
  }

  globalThis.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)

  function follow(
    view: TownReliefView<Building>,
  ): PlacedBuildings<Building> | undefined {
    const isPossible = !hasFailed && view.faction === RELIEF_FACTION

    if (!quality || !isPossible) {
      host.close()

      return undefined
    }

    reading = readingOf(view)
    host.resize(view.width, view.height)

    if (!host.isOpen()) {
      void host.open(quality, () => reading)
    }

    return place(view)
  }

  return {
    release: host.close,
    follow,
  }
}
