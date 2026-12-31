import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { battlePicturesOf, troopOf } from './battle-relief-reading.mjs'
import { createBattleScenery } from './battle-scenery.mjs'
import { createSiegeReading } from './battle-siege-reading.mjs'
import { createBattleZoom } from './battle-relief-zoom.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createReliefHost } from './relief-host.mjs'
import type {
  BattleRelief,
  BattleReliefFrame,
  BattleReliefMarks,
  BattleReliefModule,
  BattleReliefPictures,
  BattleReliefRequest,
  BattleReliefView,
  BattleZoomView,
  CloserView,
  OpeningWait,
} from './battle-relief.types.mjs'
import type { BattleScenery } from './battle-scenery.types.mjs'
import type { ReliefHostPlace, ShownReliefView } from './relief-host.types.mjs'
import type {
  BattlePlacement,
  BattleReading,
  BattleZoom,
  ReliefBattle,
  SceneryReading,
} from './relief/contracts/battle.types.mjs'

const LONGEST_WAIT = 1500
const FORGOTTEN_AFTER = 20
const HOST_NAME = 'battle'

function loadBattles(): Promise<BattleReliefModule> {
  return import('./relief/battle/relief-battle.mjs')
}

function showsFighters(
  { width, height, fighting }: BattleReliefView,
  { areas }: BattlePlacement,
): boolean {
  const names = new Set(fighting.map(String))
  const fighters = areas.filter(({ name }) => names.has(name))

  return fighters.every(({ left, right, top: upper, bottom }) => {
    const isAcross = left >= 0 && right <= width
    const isUpright = upper >= 0 && bottom <= height

    return isAcross && isUpright
  })
}

function createOpeningWait({ giveUp, resume }: BattleScenery): OpeningWait {
  let since: number | undefined

  function forget(): void {
    since = undefined
    resume()
  }

  function next(): BattleReliefFrame {
    const moment = performance.now()

    since ??= moment

    const view = moment - since < LONGEST_WAIT ? 'loading' : 'flat'

    if (view === 'flat') {
      giveUp()
    }

    return { view }
  }

  return { forget, next }
}

function readingOf(
  { sprites, fighting, state, selected, isWide }: BattleReliefView,
  pictures: BattleReliefPictures,
  marksOf: BattleReliefMarks,
  zoom: BattleZoom,
  scenery: SceneryReading | undefined,
): BattleReading {
  const troops = sprites.map(troopOf)
  const kept = fighting.map(String)
  const marks = marksOf(state, selected)

  return { ...pictures, troops, kept, marks, zoom, isWide, scenery }
}

function createCloserView(zoom: BattleZoomView): CloserView {
  let closeStack: number | undefined

  function forget(): void {
    closeStack = undefined
  }

  function follow(view: BattleReliefView, placement: BattlePlacement): void {
    const { width, height, state, isClose } = view

    if (view.isActing && !showsFighters(view, placement)) {
      zoom.showWhole()
    }

    const wanted = isClose ? state.activeStack : undefined

    if (wanted === closeStack) {
      return
    }

    closeStack = wanted
    const active = state.battleUnits?.find(({ stackId }) => stackId === wanted)

    if (isClose && active) {
      const place = placement.project(active)
      const across = (place.x / width) * 2 - 1
      const upward = 1 - (place.y / height) * 2

      zoom.approach({ x: across, y: upward })
    } else {
      zoom.showWhole()
    }
  }

  return { forget, follow }
}

function createOpening(
  load: () => Promise<BattleReliefModule>,
): (
  request: BattleReliefRequest,
  place: ReliefHostPlace,
) => Promise<ReliefBattle | undefined> {
  return async (request, { isWanted, ...place }) => {
    const { openReliefBattle } = await load()

    return isWanted() ? openReliefBattle({ ...request, ...place }) : undefined
  }
}

export function createBattleRelief(load = loadBattles): BattleRelief {
  let quality = reliefQualityIn(reliefPreferences(), 'battle')
  const zoom = createBattleZoom()
  let marks: BattleReliefMarks | undefined
  let scene: HTMLCanvasElement | undefined
  let reading: BattleReading | undefined
  let unseen = 0
  const closer = createCloserView(zoom)
  const scenery = createBattleScenery()
  const wait = createOpeningWait(scenery)
  const fort = createSiegeReading()

  function read(): BattleReading | undefined {
    unseen += 1

    if (unseen > FORGOTTEN_AFTER) {
      queueMicrotask(host.rest)

      return undefined
    }

    return reading
  }

  function onFailure(): void {
    quality = undefined
  }

  function attach(element: HTMLElement): void {
    scene?.before(element)
  }

  function onView(view: ShownReliefView): void {
    if (view === 'none') {
      reading = undefined
    }
  }

  const host = createReliefHost({
    className: 'battle-relief',
    attach,
    open: createOpening(load),
    onView,
    onFailure,
  })

  function changePreference(): void {
    quality = reliefQualityIn(reliefPreferences(), 'battle')
    host.close()
  }

  globalThis.window?.addEventListener(RELIEF_PREFERENCE_EVENT, changePreference)

  function warm(): void {
    wait.forget()
    fort.forget()
    scenery.close()
    zoom.reset()
    closer.forget()

    if (quality) {
      host.prepare(HOST_NAME, { quality, read })
    }
  }

  function follow(view: BattleReliefView): BattleReliefFrame {
    const pictures = battlePicturesOf(view, fort.read(view.state, view.isWide))

    if (!quality || !pictures) {
      host.rest()
      scenery.close()

      return { view: 'flat' }
    }

    marks ??= createBattleReliefMarks()
    scene = view.scene
    zoom.follow(scene)

    const objects = scenery.read(view.isWide)

    reading = readingOf(view, pictures, marks, zoom.next(), objects)
    unseen = 0
    host.prepare(HOST_NAME, { quality, read })
    host.show(view.width, view.height)
    const placement = host.shownView()?.place(reading.troops, view)

    if (!placement) {
      return wait.next()
    }

    wait.forget()
    closer.follow(view, placement)

    return { view: 'relief', placement }
  }

  function isWanted(): boolean {
    return quality !== undefined
  }

  return { warm, isWanted, follow }
}
