import { openReliefScreen } from '../graphics/relief-screen.mjs'
import { followDrag } from './drag-view.mjs'
import { createTownPainter } from './town-painter.mjs'
import { TOWN_MODELS } from './town-models.mjs'
import { placeTargets } from './town-places.mjs'
import type {
  NamedBuilding,
  PlacedTargets,
  ReliefTown,
  ReliefTownOptions,
  TownModel,
  TownPlacedTarget,
} from '../contracts/town.types.mjs'
import type {
  ReliefGraphics,
  ReliefLeave,
  ReliefPainter,
} from '../contracts/graphics.types.mjs'
import type { TownFiles } from './town-pictures.types.mjs'

const CALM_SCREEN = '(prefers-reduced-motion: reduce)'

function filesOf(faction: string): TownFiles {
  function sceneryFile(name: string): string {
    return new URL(`../${faction}/${name}`, import.meta.url).href
  }

  const buildings = sceneryFile('buildings.webp')
  const relief = sceneryFile('relief.webp')
  const windows = sceneryFile('windows.png')
  const shape = sceneryFile('shape.png')

  return { buildings, relief, windows, shape }
}

export function openReliefTown({
  host,
  faction,
  quality,
  read,
  onShown,
  onLeave,
}: ReliefTownOptions): ReliefTown | undefined {
  const known = TOWN_MODELS[faction]

  if (!known) {
    onLeave('failed')

    return undefined
  }

  const model: TownModel = known
  const { scenery, sheet } = model
  const files = filesOf(faction)
  const listeners = new AbortController()
  const isCalm = globalThis.matchMedia(CALM_SCREEN).matches

  function prepare(graphics: ReliefGraphics): Promise<ReliefPainter> {
    return createTownPainter(graphics, {
      files,
      model,
      read,
      isCalm,
      quality,
    })
  }

  function leave(reason: ReliefLeave): void {
    listeners.abort()
    onLeave(reason)
  }

  const session = openReliefScreen({
    host,
    quality,
    onShown,
    onLeave: leave,
    prepare,
  })

  if (!session) {
    return undefined
  }

  followDrag(host, session.push, listeners.signal)

  const { close: closeSession, isReady, wake, rest } = session

  function close(): void {
    listeners.abort()
    closeSession()
  }

  function place<Building extends NamedBuilding>(
    buildings: readonly Building[],
    size: PlacedTargets,
  ): readonly (Building & TownPlacedTarget)[] {
    return placeTargets(buildings, size, scenery, sheet.areas)
  }

  return { place, isReady, wake, rest, close }
}
