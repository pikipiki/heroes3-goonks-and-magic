import { gameDate } from './game-calendar.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createTownReliefHost } from './town-relief-host.mjs'
import type {
  NamedBuilding,
  ReliefTown,
  TownReading,
} from './relief/contracts/town.types.mjs'
import type {
  OpenedWindow,
  PlacedBuildings,
  TownOpening,
  TownRelief,
  TownReliefModule,
  TownReliefOptions,
  TownReliefView,
} from './town-relief.types.mjs'

const RELIEF_FACTIONS: ReadonlySet<string> = new Set([
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
])
const LAST_TOWN = 'heroes-goonk.relief-last-town'
const FIRST_TOWN = 'castle'
const MIDWEEK = 3
const FLAT_WAIT = 350
const RELIEF_WAIT = 1500

function loadTowns(): Promise<TownReliefModule> {
  return import('./relief/town/relief-town.mjs')
}

export function townOpeningWait({ mode }: OpenedWindow): number {
  const quality = reliefQualityIn(reliefPreferences(), 'town')

  const isReliefTown = mode === 'town' && quality !== undefined

  return isReliefTown ? RELIEF_WAIT : FLAT_WAIT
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

function createPlacement<Building extends NamedBuilding>(
  measure: TownReliefOptions['measure'],
): (
  town: ReliefTown,
  view: TownReliefView<Building>,
) => PlacedBuildings<Building> {
  let placedFor: TownReliefView<Building> | undefined
  let placed: PlacedBuildings<Building> = []

  return (town, view) => {
    const { width, height, buildings } = view

    if (!placedFor || !isSamePlace(placedFor, view)) {
      placedFor = view
      placed = town.place(buildings, { width, height, measure })
    }

    return placed
  }
}

export function createTownRelief<Building extends NamedBuilding>({
  root,
  measure,
  load = loadTowns,
}: TownReliefOptions): TownRelief<Building> {
  const place = createPlacement<Building>(measure)
  let quality = reliefQualityIn(reliefPreferences(), 'town')
  let isWarm = false
  let shownFaction: string | undefined
  let reading: TownReading = {
    buildings: [],
    weekday: MIDWEEK,
    hovered: undefined,
  }

  function read(): TownReading {
    return reading
  }

  function onFailure(): void {
    quality = undefined
  }

  const host = createTownReliefHost({
    root,
    load,
    onFailure,
  })

  function changePreference(): void {
    quality = reliefQualityIn(reliefPreferences(), 'town')
    isWarm = false
    host.close()
  }

  globalThis.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)

  function open(faction: string): TownOpening {
    if (!quality || !RELIEF_FACTIONS.has(faction)) {
      return 'flat'
    }

    isWarm = true
    const isReady = host.prepare({ faction, quality, read })

    return isReady ? 'ready' : 'loading'
  }

  function warm(): void {
    if (!isWarm) {
      open(localStorage.getItem(LAST_TOWN) ?? FIRST_TOWN)
    }
  }

  function prepare(view: TownReliefView<Building>): TownOpening {
    reading = readingOf(view)

    return open(view.faction)
  }

  function follow(
    view: TownReliefView<Building>,
  ): PlacedBuildings<Building> | undefined {
    const { faction, width, height } = view

    if (prepare(view) === 'flat') {
      host.rest()

      return undefined
    }

    if (shownFaction !== faction) {
      shownFaction = faction
      localStorage.setItem(LAST_TOWN, faction)
    }

    host.show(width, height)
    const town = host.shownTown()

    return town && place(town, view)
  }

  return {
    warm,
    prepare,
    release: host.rest,
    follow,
  }
}
