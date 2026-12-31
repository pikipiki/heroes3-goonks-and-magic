import { takeMapPackets } from './engine/engine-map.mjs'
import { gameDate } from './game-calendar.mjs'
import { mapViewPreferences } from './map-view-preferences.mjs'
import type { EngineState } from './engine/engine-state.mjs'
import type { MapReadings } from './map-relief-reading.types.mjs'
import type { LayoutRegion } from './mobile-layout.mjs'
import type { PixelSize } from './relief/contracts/graphics.types.mjs'
import type { MapReading } from './relief/contracts/map.types.mjs'

const MIDWEEK = 3
const FORGOTTEN_AFTER = 20

function regionOf(state: EngineState): LayoutRegion | undefined {
  const isMap = state?.mode === 'map' && !state.worldView

  return isMap ? state.mapOverview?.view : undefined
}

export function createMapReadings(onForgotten: () => void): MapReadings {
  let shownRegion: LayoutRegion | undefined
  let weekday = MIDWEEK
  let scene: HTMLCanvasElement | undefined
  let scale = 1
  let unseen = 0

  function learn(state: EngineState): void {
    shownRegion = regionOf(state)
    weekday = gameDate(state?.day)?.weekday ?? MIDWEEK
  }

  function region(): LayoutRegion | undefined {
    return shownRegion
  }

  function size(): PixelSize {
    const width = scene?.clientWidth ?? 0
    const height = scene?.clientHeight ?? 0

    return { width, height }
  }

  function showIn(next: HTMLCanvasElement): void {
    scene = next
    unseen = 0
  }

  function scaleTo(next: number): void {
    scale = next
  }

  function attach(host: HTMLElement): void {
    scene?.before(host)
  }

  function read(): MapReading | undefined {
    unseen += 1

    if (unseen > FORGOTTEN_AFTER) {
      queueMicrotask(onForgotten)

      return undefined
    }

    const { width, height } = size()
    const packets = takeMapPackets()
    const span = width / scale
    const isWide = width > height
    const { mist, tilt } = mapViewPreferences()

    return { packets, span, isWide, weekday, mist, tilt }
  }

  return { learn, region, size, showIn, scaleTo, attach, read }
}
