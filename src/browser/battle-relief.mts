import { createBattleReliefMarks } from './battle-relief-marks.mjs'
import { battlePicturesOf, troopOf } from './battle-relief-reading.mjs'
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
  BattleReliefRequest,
  BattleReliefView,
  OpeningWait,
} from './battle-relief.types.mjs'
import type { ReliefHostPlace, ShownReliefView } from './relief-host.types.mjs'
import type {
  BattlePlacement,
  BattleReading,
  ReliefBattle,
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

function createOpeningWait(): OpeningWait {
  let since: number | undefined

  function forget(): void {
    since = undefined
  }

  function next(): BattleReliefFrame {
    const moment = performance.now()

    since ??= moment

    const view = moment - since < LONGEST_WAIT ? 'loading' : 'flat'

    return { view }
  }

  return { forget, next }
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
  const wait = createOpeningWait()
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
    zoom.reset()

    if (quality) {
      host.prepare(HOST_NAME, { quality, read })
    }
  }

  function follow(view: BattleReliefView): BattleReliefFrame {
    const pictures = battlePicturesOf(view, fort.read(view.state))

    if (!quality || !pictures) {
      host.rest()

      return { view: 'flat' }
    }

    const troops = view.sprites.map(troopOf)

    marks ??= createBattleReliefMarks()
    scene = view.scene
    zoom.follow(scene)

    reading = {
      ...pictures,
      troops,
      kept: view.fighting.map(String),
      marks: marks(view.state, view.selected),
      zoom: zoom.next(),
    }
    unseen = 0
    host.prepare(HOST_NAME, { quality, read })
    host.show(view.width, view.height)
    const placement = host.shownView()?.place(troops, view)

    if (!placement) {
      return wait.next()
    }

    wait.forget()

    if (view.isActing && !showsFighters(view, placement)) {
      zoom.showWhole()
    }

    return { view: 'relief', placement }
  }

  return { warm, follow }
}
