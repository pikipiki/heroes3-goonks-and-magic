import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  canSendMapPackets,
  startMapPackets,
  stopMapPackets,
  takeMapPackets,
} from '../../generated/web/engine/engine-map.mjs'
import { createMapRelief } from '../../generated/web/map-relief.mjs'
import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'
import { createMapReadings } from '../../generated/web/map-relief-reading.mjs'
import { paintScene } from '../../generated/web/scene-overview.mjs'
import { mapRelief } from '../../generated/web/shown-map-relief.mjs'

import type {
  MapView,
  ReliefMapOptions,
} from '../../src/browser/relief/contracts/map.types.mts'
import type { ReliefChoice } from '../../src/browser/relief-preferences.types.mts'

const openShippedMap = vi.hoisted(() => vi.fn())

vi.mock('../../generated/web/relief/map/relief-map.mjs', () => ({
  openReliefMap: openShippedMap,
}))

const REGION = { x: 0, y: 0, w: 400, h: 600 }
const LAYOUT = {
  x: 0,
  y: 0,
  width: 400,
  height: 600,
  dx: 0,
  dy: 0,
  scale: 2,
}
const STATE = { mode: 'map', day: 9, mapOverview: { view: REGION } }
const CENTRE = { x: 1000, y: 1000 }
const MIDDLE = { x: 200, y: 300 }

function choose(choice: ReliefChoice): void {
  saveReliefPreferences({ ...reliefPreferences(), choice })
}

const engine = {
  _vcmiMapRelief: vi.fn(),
  _vcmiMapReliefAck: vi.fn(),
}

beforeEach(() => {
  choose('high')
  Object.assign(window, { Module: engine })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  localStorage.clear()
  document.body.replaceChildren()
  Reflect.deleteProperty(window, 'Module')
  Reflect.deleteProperty(window, 'goonkMapRelief')
})

function openRelief(failure?: Error) {
  const area = document.createElement('div')
  const scene = document.createElement('canvas')
  const opened: ReliefMapOptions[] = []
  const rest = vi.fn()
  const close = vi.fn()
  const wake = vi.fn()
  const view = vi.fn((): MapView => 'relief')
  const centre = vi.fn((): typeof CENTRE | undefined => CENTRE)
  const pick = vi.fn((): typeof CENTRE | undefined => CENTRE)
  const ground = vi.fn((point: typeof CENTRE): typeof CENTRE | undefined => ({
    x: point.x * 3,
    y: point.y * 5,
  }))

  function isReady(): boolean {
    return true
  }

  function openReliefMap(options: ReliefMapOptions) {
    opened.push(options)

    return { view, centre, pick, ground, isReady, wake, rest, close }
  }

  const load = vi.fn(() =>
    failure ? Promise.reject(failure) : Promise.resolve({ openReliefMap }),
  )

  area.append(scene)
  document.body.append(area)

  const relief = createMapRelief(load)

  relief.learn(STATE)

  async function ready(): Promise<ReliefMapOptions> {
    return vi.waitFor(() => {
      const [options] = opened

      if (!options) {
        throw new Error('The 3D map is not open yet')
      }

      return options
    })
  }

  async function show(): Promise<ReliefMapOptions> {
    relief.follow(scene, LAYOUT)

    const options = await ready()

    options.onShown(true)
    relief.follow(scene, LAYOUT)

    return options
  }

  const receiver = { onTap: vi.fn(), onDrag: vi.fn() }

  return {
    area,
    scene,
    relief,
    load,
    view,
    centre,
    pick,
    ground,
    rest,
    close,
    ready,
    show,
    receiver,
  }
}

it('loads nothing while the display is off', () => {
  choose('off')

  const { area, scene, relief, load } = openRelief()

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(relief.zoomFor(3, 2)).toBe(1.5)
  expect(load).not.toHaveBeenCalled()
  expect(engine._vcmiMapRelief).not.toHaveBeenCalledWith(1)
  expect(area.children).toHaveLength(1)
})

it('opens the 3D map before the game starts', async () => {
  const { scene, relief, load, ready } = openRelief()

  expect(relief.openEarly()).toBe(false)

  const { onShown, host } = await ready()

  await vi.waitFor(() => {
    expect(relief.openEarly()).toBe(true)
  })
  relief.follow(scene, LAYOUT)
  onShown(true)

  expect(load).toHaveBeenCalledOnce()
  expect(host).not.toHaveClass('map-relief--late')
})

it('has nothing to open early without the display or the engine', () => {
  const { relief, load } = openRelief()

  choose('off')

  expect(relief.openEarly()).toBe(true)

  choose('high')
  Reflect.deleteProperty(window, 'Module')

  expect(relief.openEarly()).toBe(true)
  expect(load).not.toHaveBeenCalled()
})

it('keeps the usual map with an engine that cannot send the map', () => {
  Reflect.deleteProperty(window, 'Module')

  const { scene, relief, load } = openRelief()

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(startMapPackets()).toBe(false)
  expect(canSendMapPackets()).toBe(false)

  stopMapPackets()

  expect(load).not.toHaveBeenCalled()
})

it('keeps the usual view of a town and of the whole world', () => {
  const { scene, relief, load } = openRelief()

  relief.learn({ ...STATE, mode: 'town' })

  expect(relief.follow(scene, LAYOUT)).toBe('flat')

  relief.learn({ ...STATE, worldView: true })

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(load).not.toHaveBeenCalled()
})

it('shows the 3D map and reads what the engine sends', async () => {
  const { area, scene, relief, ready } = openRelief()

  expect(relief.follow(scene, LAYOUT)).toBe('relief')

  const { host, read, start, onShown } = await ready()

  start()
  onShown(true)
  window.goonkMapRelief?.push(new ArrayBuffer(8))

  expect(relief.follow(scene, LAYOUT)).toBe('relief')
  expect(relief.zoomFor(3, 2)).toBe(1)
  expect(area.firstElementChild).toBe(host)

  const reading = read()

  expect(reading?.packets).toHaveLength(1)
  expect(reading).toMatchObject({ weekday: 2, mist: 'clouds', tilt: 'low' })
  expect(engine._vcmiMapReliefAck).toHaveBeenCalledOnce()
  expect(takeMapPackets()).toHaveLength(0)

  relief.learn({ ...STATE, day: undefined })

  expect(read()?.weekday).toBe(3)
})

it('has no size before the first picture', () => {
  const { size } = createMapReadings(vi.fn())

  expect(size()).toEqual({ width: 0, height: 0 })
})

it('shows the usual map when the 3D takes too long', () => {
  const { scene, relief } = openRelief()
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)

  expect(relief.follow(scene, LAYOUT)).toBe('relief')

  clock.mockReturnValue(1700)

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
})

it('shows the usual map while the engine draws another view', async () => {
  const { scene, relief, view, show } = openRelief()

  await show()
  view.mockReturnValue('flat')

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
})

it('gives the engine a touch at the usual place', async () => {
  const { relief, receiver, pick, show } = openRelief()

  relief.tapAt(MIDDLE, false, receiver)

  expect(receiver.onTap).toHaveBeenLastCalledWith(MIDDLE, false)

  await show()
  relief.tapAt(MIDDLE, true, receiver)

  expect(receiver.onTap).toHaveBeenLastCalledWith({ x: 400, y: 600 }, true)

  pick.mockReturnValue(undefined)
  relief.tapAt(MIDDLE, true, receiver)

  expect(receiver.onTap).toHaveBeenCalledTimes(2)
})

it('brings a faraway place closer before the touch', async () => {
  const { scene, relief, receiver, pick, centre, show } = openRelief()

  await show()
  pick.mockReturnValue({ x: 1300, y: 600 })
  relief.tapAt(MIDDLE, false, receiver)

  expect(receiver.onDrag).toHaveBeenCalledWith(-288, 288)
  expect(receiver.onTap).not.toHaveBeenCalled()

  relief.follow(scene, LAYOUT)

  expect(receiver.onTap).not.toHaveBeenCalled()

  centre.mockReturnValue({ x: 1250, y: 650 })
  relief.follow(scene, LAYOUT)
  relief.follow(scene, LAYOUT)

  expect(receiver.onTap).toHaveBeenCalledOnce()
})

it('forgets a touch when the view does not come closer', async () => {
  const { scene, relief, receiver, pick, centre, show } = openRelief()

  await show()

  const clock = vi.spyOn(performance, 'now').mockReturnValue(100)

  pick.mockReturnValue({ x: 1300, y: 1000 })
  relief.tapAt(MIDDLE, false, receiver)
  clock.mockReturnValue(5000)
  relief.follow(scene, LAYOUT)
  centre.mockReturnValue({ x: 1300, y: 1000 })
  relief.follow(scene, LAYOUT)

  expect(receiver.onTap).not.toHaveBeenCalled()
})

it('moves the map with the finger, on the ground seen in 3D', async () => {
  const { relief, centre, ground, show } = openRelief()
  const start = { x: 10, y: 10 }
  const finish = { x: 14, y: 11 }

  expect(relief.drag(start, finish)).toEqual({ x: 4, y: 1 })

  await show()

  expect(relief.drag(start, finish)).toEqual({ x: 24, y: 10 })

  ground.mockReturnValue(undefined)

  expect(relief.drag(start, finish)).toEqual({ x: 4, y: 1 })

  centre.mockReturnValue(undefined)

  expect(relief.drag(start, finish)).toEqual({ x: 4, y: 1 })
})

it('rests when the map is no longer painted', async () => {
  const { area, rest, show } = openRelief()
  const { read } = await show()

  for (let picture = 0; picture < 21; picture += 1) {
    read()
  }

  await vi.waitFor(() => {
    expect(rest).toHaveBeenCalledOnce()
  })

  expect(area.children).toHaveLength(1)
})

it('closes the 3D map when the choice changes', async () => {
  const { scene, relief, close, show } = openRelief()

  await show()
  choose('off')

  expect(close).toHaveBeenCalledOnce()
  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(engine._vcmiMapRelief).toHaveBeenLastCalledWith(0)
})

it('forgets a 3D map asked for before the choice changed', async () => {
  const { scene, relief, load, view } = openRelief()

  relief.follow(scene, LAYOUT)
  choose('off')
  await load.mock.results[0]?.value

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(view).not.toHaveBeenCalled()
})

it('keeps the usual map after a failure', async () => {
  const report = vi.spyOn(console, 'error').mockReturnValue(undefined)
  const { scene, relief, load } = openRelief(new Error('no network'))

  relief.follow(scene, LAYOUT)
  await vi.waitFor(() => {
    expect(report).toHaveBeenCalledOnce()
  })

  expect(relief.follow(scene, LAYOUT)).toBe('flat')
  expect(load).toHaveBeenCalledOnce()
})

it('leaves the usual picture alone while the 3D map is shown', async () => {
  const { scene } = openRelief()
  const drawImage = vi.fn()
  const context = { canvas: scene, drawImage }

  mapRelief.learn(STATE)
  Reflect.apply(paintScene, undefined, [context, scene, LAYOUT])

  expect(drawImage).not.toHaveBeenCalled()

  await vi.waitFor(() => {
    expect(openShippedMap).toHaveBeenCalledOnce()
  })
})
