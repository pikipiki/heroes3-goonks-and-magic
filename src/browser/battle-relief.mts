import { landKindOf } from './battle-land-kinds.mjs'
import { battlePicturesOf, troopOf } from './battle-relief-reading.mjs'
import { createBattleScenery } from './battle-scenery.mjs'
import { aimedTroops } from './battle-aim-troops.mjs'
import { createSiegeReading } from './battle-siege-reading.mjs'
import { createBattleSpells } from './battle-spells.mjs'
import { createBattleWatch } from './battle-relief-watch.mjs'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
} from './relief-preferences.mjs'
import { createReliefHost } from './relief-host.mjs'
import type {
  BattleRelief,
  BattleReliefFrame,
  BattleReliefModule,
  BattleReliefPictures,
  BattleReliefRequest,
  BattleReliefView,
  ShownAim,
  LiveReading,
  OpeningWait,
} from './battle-relief.types.mjs'
import type { ShownMagic } from './battle-spells.types.mjs'
import type { BattleScenery } from './battle-scenery.types.mjs'
import type { ReliefHostPlace, ShownReliefView } from './relief-host.types.mjs'
import type {
  BattleReading,
  ReliefBattle,
  SceneryReading,
} from './relief/contracts/battle.types.mjs'

const LONGEST_WAIT = 1500
const QUIET_MAP_TIME = 1500
const FORGOTTEN_AFTER = 20
const HOST_NAME = 'battle'

function loadBattles(): Promise<BattleReliefModule> {
  return import('./relief/battle/relief-battle.mjs')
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

function createLiveReading(onForgotten: () => void): LiveReading {
  let reading: BattleReading | undefined
  let unseen = 0

  function read(): BattleReading | undefined {
    unseen += 1

    if (unseen > FORGOTTEN_AFTER) {
      queueMicrotask(onForgotten)

      return undefined
    }

    return reading
  }

  function show(next: BattleReading | undefined): void {
    reading = next
    unseen = 0
  }

  return { read, show }
}

function createQuietMap(): () => boolean {
  let since: number | undefined

  return () => {
    const moment = performance.now()

    since ??= moment

    return moment - since > QUIET_MAP_TIME
  }
}

function readingOf(
  { sprites, fighting, isActing, width, height }: BattleReliefView,
  pictures: BattleReliefPictures,
  { marks, sight, duel, isFacingRight = true }: ShownAim,
  scenery: SceneryReading | undefined,
  magic: ShownMagic,
): BattleReading {
  const troops = sprites.map(troopOf)
  const kept = fighting.map(String)
  const shown = duel
    ? aimedTroops(troops, duel, isFacingRight)
    : { troops, kept }

  const isFilmed = isActing || duel !== undefined
  const land = landKindOf(scenery?.field)
  const { innerWidth: windowWidth, innerHeight: windowHeight } = globalThis
  const screen = { width, height, windowWidth, windowHeight }

  return {
    ...pictures,
    ...shown,
    ...magic,
    isFilmed,
    marks,
    sight,
    screen,
    scenery,
    land,
  }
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
  const watch = createBattleWatch()
  let scene: HTMLCanvasElement | undefined
  const scenery = createBattleScenery()
  const wait = createOpeningWait(scenery)
  const fort = createSiegeReading()
  const magic = createBattleSpells()
  const isMapQuiet = createQuietMap()

  function rest(): void {
    host.rest()
  }

  function onFailure(): void {
    quality = undefined
  }

  function attach(element: HTMLElement): void {
    scene?.before(element)
  }

  function onView(view: ShownReliefView): void {
    if (view === 'none') {
      live.show(undefined)
      watch.rest()
    }
  }

  const live = createLiveReading(rest)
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
    magic.forget()
    scenery.close()
    watch.forget()

    if (quality) {
      host.prepare(HOST_NAME, { quality, read: live.read })
    }
  }

  function openEarly(): void {
    if (quality && isMapQuiet()) {
      host.prepare(HOST_NAME, { quality, read: live.read })
    }
  }

  function follow(view: BattleReliefView): BattleReliefFrame {
    const pictures = battlePicturesOf(view, fort.read(view.state))

    if (!quality || !pictures) {
      host.rest()
      scenery.close()
      watch.rest()

      return { view: 'flat' }
    }

    scene = view.scene

    const aimed = watch.follow(view, pictures.siege)
    const cast = magic.follow(view)

    const reading = readingOf(view, pictures, aimed, scenery.read(), cast)

    live.show(reading)
    host.prepare(HOST_NAME, { quality, read: live.read })
    host.show(view.width, view.height)
    const placement = host.shownView()?.place(reading, view)

    if (!placement) {
      return wait.next()
    }

    wait.forget()
    watch.observe(placement)

    return { view: 'relief', placement }
  }

  function isWanted(): boolean {
    return quality !== undefined
  }

  return { warm, openEarly, isWanted, follow }
}
