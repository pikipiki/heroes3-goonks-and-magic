import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createBattleRelief } from '../../generated/web/battle-relief.mjs'
import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'
import { createPixels } from './relief/battle-fixtures.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { BattlePoint } from '../../src/browser/battle-state.mts'
import type { BattleReliefView } from '../../src/browser/battle-relief.types.mts'
import type {
  BattleArea,
  ReliefBattleOptions,
} from '../../src/browser/relief/contracts/battle.types.mts'
import type { ReliefChoice } from '../../src/browser/relief-preferences.types.mts'

const openShippedBattle = vi.hoisted(() => vi.fn())

vi.mock('../../generated/web/relief/battle/relief-battle.mjs', () => ({
  openReliefBattle: openShippedBattle,
}))

interface ShownPlacement {
  readonly scale: number
  readonly left: number
  readonly top: number
  readonly areas: readonly BattleArea[]
  readonly project: (point: BattlePoint) => BattlePoint
}

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

function keepPoint(point: BattlePoint): BattlePoint {
  return point
}

const PLACEMENT: ShownPlacement = {
  scale: 0.7,
  left: 0,
  top: 0,
  areas: [],
  project: keepPoint,
}
const STATE = {
  day: 9,
  activeStack: 4,
  battleCells: [
    { hex: 5, x: 102, y: 280, reachable: true },
    { hex: 6, x: 146, y: 280 },
  ],
  battleUnits: [{ stackId: 4, x: 102, y: 280, occupied: [5] }],
}

function choose(choice: ReliefChoice): void {
  saveReliefPreferences({ ...reliefPreferences(), choice })
}

function createCanvas(pixels?: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  return pixels ? Object.assign(canvas, { goonkPixels: pixels }) : canvas
}

function paintNothing(): readonly number[] {
  return [0, 0, 0, 0]
}

function readDensity(): object {
  return { a: 2, d: 2 }
}

beforeEach(() => {
  const { context } = createFakeContext({
    canvas: { ownerDocument: document },
    getTransform: readDensity,
  })

  choose('high')
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.replaceChildren()
})

function openRelief(failure?: Error) {
  const area = document.createElement('div')
  const scene = createCanvas()
  const opened: ReliefBattleOptions[] = []
  const wake = vi.fn()
  const rest = vi.fn()
  const close = vi.fn()
  const place = vi.fn(() => PLACEMENT)

  function isReady(): boolean {
    return true
  }

  function openReliefBattle(options: ReliefBattleOptions) {
    opened.push(options)

    return { place, wake, rest, close, isReady }
  }

  const load = vi.fn(() =>
    failure ? Promise.reject(failure) : Promise.resolve({ openReliefBattle }),
  )

  area.append(scene)
  document.body.append(area)

  const view: BattleReliefView = {
    scene,
    width: 390,
    height: 656,
    state: STATE,
    selected: null,
    planes: {
      background: createCanvas(),
      ground: createCanvas(),
      effects: createCanvas(createPixels(4, 3, paintNothing)),
      version: 7,
    },
    atlas: createCanvas(),
    atlasVersion: 1,
    sprites: [
      {
        bounds: {
          stackId: 4,
          x: 90,
          y: 210,
          w: 40,
          h: 76,
          renderX: 102,
          renderY: 280,
        },
        place: { x: 104, y: 280 },
        index: 9,
      },
    ],
    isActing: false,
    isWide: false,
    isClose: false,
    fighting: [4, undefined],
  }
  const relief = createBattleRelief(load)

  async function ready(): Promise<ReliefBattleOptions> {
    return vi.waitFor(() => {
      const [options] = opened

      if (!options) {
        throw new Error('The 3D battle is not open yet')
      }

      return options
    })
  }

  return { area, scene, view, relief, load, place, rest, close, ready }
}

it('loads nothing while the display is off', () => {
  choose('off')

  const { area, scene, view, relief, load } = openRelief()

  relief.warm()

  expect(relief.follow(view)).toEqual({ view: 'flat' })
  expect(relief.isWanted()).toBe(false)
  expect(load).not.toHaveBeenCalled()
  expect(area.children).toHaveLength(1)
  expect(area).toContainElement(scene)
})

it('waits for the 3D field, then gives its places', async () => {
  const { scene, view, relief, ready } = openRelief()

  relief.warm()

  expect(relief.follow(view)).toEqual({ view: 'loading' })

  const { read, onShown, host } = await ready()

  onShown(true)

  expect(relief.follow(view)).toEqual({ view: 'relief', placement: PLACEMENT })
  expect(host.nextElementSibling).toBe(scene)

  const reading = read()
  const [troop] = reading?.troops ?? []

  expect(troop).toEqual({
    name: '4',
    foot: { x: 104, y: 280 },
    area: { x: -12, y: -70, w: 40, h: 76 },
    tile: { x: 128, y: 128 },
  })
  expect(reading?.weekday).toBe(2)
  expect(reading?.kept).toContain('4')
  expect(reading?.effectPixels?.width).toBe(4)
  expect(reading?.obstacles.version).toBe(7)
})

it('shows the usual field when the 3D takes too long', async () => {
  const share = vi.fn()

  vi.stubGlobal('Module', { _vcmiShareObstacles: share })

  const { view, relief, ready } = openRelief()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)

  expect(relief.follow(view)).toEqual({ view: 'loading' })
  expect(share).toHaveBeenLastCalledWith(1)

  clock.mockReturnValue(1700)

  expect(relief.follow(view)).toEqual({ view: 'flat' })
  expect(share).toHaveBeenLastCalledWith(0)

  const { onShown } = await ready()

  onShown(true)
  relief.follow(view)
  relief.follow(view)

  expect(share).toHaveBeenLastCalledWith(1)
})

it('keeps missing walls and pictures in the usual view', () => {
  const { view, relief, load } = openRelief()
  const wall = { hex: 5, x: 102, y: 280, siegeWall: true }
  const siege = { ...STATE, battleCells: [wall] }
  const { ground } = view.planes

  expect(relief.follow({ ...view, state: siege })).toEqual({ view: 'flat' })
  expect(relief.follow({ ...view, planes: { ground } })).toEqual({
    view: 'flat',
  })
  expect(load).not.toHaveBeenCalled()
})

it('paints the cells again only after a change', async () => {
  const { view, relief, ready } = openRelief()

  relief.follow(view)

  const { read } = await ready()
  const before = read()?.marks.version

  relief.follow({ ...view, state: { ...STATE } })

  expect(read()?.marks.version).toBe(before)

  relief.follow({ ...view, selected: { x: 146, y: 280 } })

  expect(read()?.marks.version).not.toBe(before)

  const { effects, ...planes } = view.planes

  relief.follow({ ...view, planes, state: { ...STATE, day: undefined } })

  expect(effects).toBeDefined()
  expect(read()?.effects).toBeUndefined()
  expect(read()?.weekday).toBe(3)

  relief.follow({ ...view, state: {} })

  expect(read()?.marks.version).not.toBe(before)
})

it('rests when the battle is no longer painted', async () => {
  const { area, view, relief, rest, ready } = openRelief()

  relief.follow(view)

  const { read, onShown } = await ready()

  onShown(true)

  for (let picture = 0; picture < 21; picture += 1) {
    read()
  }

  await vi.waitFor(() => {
    expect(rest).toHaveBeenCalledOnce()
  })

  expect(area.children).toHaveLength(1)
})

it('closes the 3D field when the choice changes', async () => {
  const { view, relief, close, ready } = openRelief()

  relief.follow(view)
  await ready()
  await vi.waitFor(() => {
    choose('off')

    expect(close).toHaveBeenCalled()
  })

  expect(relief.follow(view)).toEqual({ view: 'flat' })
})

it('keeps the usual field after a failure', async () => {
  const report = vi.spyOn(console, 'error').mockReturnValue(undefined)
  const { view, relief, load } = openRelief(new Error('no network'))

  relief.follow(view)
  await vi.waitFor(() => {
    expect(report).toHaveBeenCalledOnce()
  })

  expect(relief.follow(view)).toEqual({ view: 'flat' })
  expect(load).toHaveBeenCalledOnce()
})

it('shows the whole field again when a fighter is out of sight', async () => {
  const { view, relief, place, ready } = openRelief()
  const seen = { name: '4', left: 10, right: 50, top: 10, bottom: 80 }

  relief.follow(view)

  const { onShown } = await ready()

  onShown(true)
  place.mockReturnValue({ ...PLACEMENT, areas: [{ ...seen, right: 900 }] })

  const acting = { ...view, isActing: true }

  expect(relief.follow(acting).view).toBe('relief')

  place.mockReturnValue({ ...PLACEMENT, areas: [seen] })

  expect(relief.follow(acting).view).toBe('relief')
})

it('comes closer to the active troop, then shows the whole field', async () => {
  const { view, relief, ready } = openRelief()

  relief.follow(view)

  const { read, onShown } = await ready()

  onShown(true)

  function scaleAfter(changes: Partial<BattleReliefView>): number {
    relief.follow({ ...view, ...changes })
    relief.follow({ ...view, ...changes })

    return read()?.zoom.scale ?? 0
  }

  const near = scaleAfter({ isClose: true })
  const lost = { ...STATE, activeStack: 77 }

  expect(near).toBeGreaterThan(1)
  expect(scaleAfter({ isClose: true })).toBeGreaterThan(near)
  expect(scaleAfter({ isClose: true, state: lost })).toBeLessThan(1.4)

  for (let picture = 0; picture < 40; picture += 1) {
    relief.follow(view)
  }

  expect(read()?.zoom.scale).toBe(1)
})

it('forgets a 3D field asked for before the choice changed', async () => {
  const { view, relief, load } = openRelief()

  relief.follow(view)
  choose('off')
  await load.mock.results[0]?.value

  expect(relief.follow(view)).toEqual({ view: 'flat' })
  expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalled()
})

it('loads the shipped 3D battle by itself', async () => {
  const relief = createBattleRelief()

  relief.warm()

  await vi.waitFor(() => {
    expect(openShippedBattle).toHaveBeenCalledOnce()
  })
})
