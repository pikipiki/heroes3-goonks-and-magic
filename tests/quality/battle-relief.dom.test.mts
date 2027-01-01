import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { createBattleRelief } from '../../generated/web/battle-relief.mjs'
import {
  choose,
  clearBattle,
  openRelief,
  PLACEMENT,
  prepareBattle,
  STATE,
} from './relief/battle-relief-fixtures.mts'

import type { BattleReliefView } from '../../src/browser/battle-relief.types.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

const openShippedBattle = vi.hoisted(() => vi.fn())

vi.mock('../../generated/web/relief/battle/relief-battle.mjs', () => ({
  openReliefBattle: openShippedBattle,
}))

beforeEach(prepareBattle)
afterEach(clearBattle)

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

it('opens the 3D field early, after a quiet moment on the map', () => {
  const { relief, load } = openRelief()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)

  relief.openEarly()
  clock.mockReturnValue(1500)
  relief.openEarly()

  expect(load).not.toHaveBeenCalled()

  clock.mockReturnValue(1700)
  relief.openEarly()
  relief.openEarly()
  relief.warm()

  expect(load).toHaveBeenCalledOnce()
})

it('opens the 3D field before the game starts', async () => {
  const { relief, load, ready } = openRelief()

  expect(relief.openBeforePlay()).toBe(false)

  await ready()
  relief.openBeforePlay()

  expect(load).toHaveBeenCalledOnce()

  choose('off')

  expect(relief.openBeforePlay()).toBe(true)
})

it('opens nothing early while the display is off', () => {
  choose('off')

  const { relief, load } = openRelief()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)

  relief.openEarly()
  clock.mockReturnValue(9000)
  relief.openEarly()

  expect(load).not.toHaveBeenCalled()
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
  const { ground = null } = view.planes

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

it('comes closer to the active troop, then shows the whole field', async () => {
  let moment = 1000

  vi.spyOn(performance, 'now').mockImplementation(() => moment)

  const { view, relief, ready } = openRelief()
  const state = { ...STATE, canAct: true }

  relief.follow({ ...view, state })

  const { read, onShown } = await ready()

  onShown(true)

  function widthAfter(changes: Partial<BattleReliefView>): number {
    moment += 60_000
    relief.follow({ ...view, state, ...changes })

    return read()?.sight.width ?? 0
  }

  const lost = { ...state, activeStack: 77 }

  expect(widthAfter({})).toBeCloseTo(520)
  expect(widthAfter({ isClose: true })).toBeCloseTo(312)
  expect(widthAfter({ isClose: true, state: lost })).toBeCloseTo(321)
  expect(widthAfter({ isClose: true })).toBeCloseTo(312)
  expect(widthAfter({ isClose: true, state: STATE })).toBeCloseTo(535)
  expect(widthAfter({})).toBeCloseTo(520)
})

it('films the action from the side of the fighters', async () => {
  let moment = 1000

  vi.spyOn(performance, 'now').mockImplementation(() => moment)

  const { view, relief, ready } = openRelief()
  const action = {
    kind: 'attack',
    actor: { stackId: 4, x: 0, y: 0 },
    targets: [{ stackId: 7, x: 148, y: 280 }],
  }
  const acting = { ...view, isActing: true, action }

  relief.follow(acting)

  const { read, onShown } = await ready()

  onShown(true)
  relief.follow(acting)

  expect(read()?.sight).toMatchObject({ x: 126, y: 280, width: 300, pitch: 13 })

  moment += 60_000
  relief.follow({ ...acting, isActing: false })

  expect(read()?.sight.pitch).toBeCloseTo(25)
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

it('opens the 3D field again when a lost picture does not return', async () => {
  const { view, relief, close, load, ready } = openRelief()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100_000)

  relief.follow(view)

  const { onShown } = await ready()

  onShown(true)
  relief.follow(view)
  onShown(false)
  clock.mockReturnValue(101_500)

  expect(relief.follow(view)).toEqual({ view: 'loading' })
  expect(close).toHaveBeenCalledOnce()
  expect(load).toHaveBeenCalledOnce()

  clock.mockReturnValue(102_600)
  relief.follow(view)

  expect(load).toHaveBeenCalledTimes(2)
})
