import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'
import {
  createTownRelief,
  townOpeningWait,
} from '../../generated/web/town-relief.mjs'

import type { ReliefTownOptions } from '../../src/browser/relief/contracts/town.types.mts'
import type { ReliefChoice } from '../../src/browser/relief-preferences.types.mts'

const HALL = {
  id: 13,
  site: 'villageHall',
  artKey: 'capitol',
  label: 'Capitol',
}
const VIEW = {
  faction: 'castle',
  width: 390,
  height: 700,
  buildings: [HALL],
  day: 9,
  hovered: 13,
}

function measure(): number {
  return 40
}

function choose(choice: ReliefChoice): void {
  saveReliefPreferences({ ...reliefPreferences(), choice })
}

beforeEach(() => {
  choose('high')
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.body.replaceChildren()
})

function openRelief(failure?: Error) {
  const root = document.createElement('main')
  const area = document.createElement('div')
  const opened: ReliefTownOptions[] = []
  const close = vi.fn()
  const wake = vi.fn()
  const rest = vi.fn()
  const isReady = vi.fn(() => false)
  const place = vi.fn(() => [HALL])

  function openReliefTown(options: ReliefTownOptions) {
    opened.push(options)

    return { place, close, wake, rest, isReady }
  }

  const load = vi.fn(() =>
    failure ? Promise.reject(failure) : Promise.resolve({ openReliefTown }),
  )

  area.className = 'mobile-play'
  root.append(area)
  document.body.append(root)

  const relief = createTownRelief({ root, load, measure })

  async function ready(): Promise<ReliefTownOptions> {
    return vi.waitFor(() => {
      const [options] = opened

      if (!options) {
        throw new Error('The 3D town is not open yet')
      }

      return options
    })
  }

  return {
    root,
    area,
    relief,
    load,
    close,
    place,
    ready,
    wake,
    rest,
    isReady,
  }
}

it('loads nothing while the display is off or for another town', () => {
  choose('off')

  const { relief, load } = openRelief()

  expect(relief.follow(VIEW)).toBeUndefined()

  choose('light')

  expect(relief.follow({ ...VIEW, faction: 'unknown' })).toBeUndefined()
  expect(load).not.toHaveBeenCalled()
})

it('replaces the usual town once the 3D picture is shown', async () => {
  const { root, area, relief, place, ready } = openRelief()

  expect(relief.follow(VIEW)).toBeUndefined()

  const { onShown, quality, read } = await ready()

  expect(quality).toBe('high')
  expect(read()).toEqual({ buildings: [HALL], weekday: 2, hovered: 13 })

  onShown(true)

  expect(relief.follow(VIEW)).toEqual([HALL])
  expect(relief.follow({ ...VIEW, day: 'unknown' })).toEqual([HALL])
  expect(read().weekday).toBe(3)
  expect(place).toHaveBeenCalledOnce()
  expect(root).toHaveAttribute('data-town-view', 'relief')
  expect(area).not.toBeEmptyDOMElement()

  relief.follow({ ...VIEW, width: 700, height: 390 })

  expect(place).toHaveBeenCalledTimes(2)

  onShown(false)

  expect(root).toHaveAttribute('data-town-view', 'flat')
  expect(relief.follow(VIEW)).toBeUndefined()
})

it('returns to the usual town when the player turns the display off', async () => {
  const { root, area, relief, close, ready } = openRelief()

  relief.follow(VIEW)

  const { onShown } = await ready()

  onShown(true)
  choose('off')

  expect(close).toHaveBeenCalledOnce()
  expect(area).toBeEmptyDOMElement()
  expect(root).not.toHaveAttribute('data-town-view')
  expect(relief.follow(VIEW)).toBeUndefined()
})

it('loads the last town from the map and keeps it between two visits', async () => {
  localStorage.setItem('heroes-goonk.relief-last-town', 'castle')

  const { root, area, relief, load, ready, close, ...town } = openRelief()

  relief.warm()
  relief.warm()

  const { faction, onShown } = await ready()

  expect(faction).toBe('castle')
  expect(relief.prepare(VIEW)).toBe('loading')
  expect(area).toBeEmptyDOMElement()

  town.isReady.mockReturnValue(true)
  onShown(false)

  expect(root).not.toHaveAttribute('data-town-view')
  expect(relief.prepare(VIEW)).toBe('ready')

  relief.follow(VIEW)
  relief.release()
  relief.follow(VIEW)

  expect(load).toHaveBeenCalledOnce()
  expect(town.wake).toHaveBeenCalledTimes(2)
  expect(town.rest).toHaveBeenCalledOnce()
  expect(close).not.toHaveBeenCalled()
})

it('waits for nothing when the town has no 3D view', () => {
  localStorage.setItem('heroes-goonk.relief-last-town', 'unknown')

  const { relief, load } = openRelief()

  relief.warm()

  expect(relief.prepare({ ...VIEW, faction: 'unknown' })).toBe('flat')
  expect(load).not.toHaveBeenCalled()
})

it('gives the 3D town more time to appear at once', () => {
  expect(townOpeningWait({ mode: 'town' })).toBe(1500)
  expect(townOpeningWait({ mode: 'hero' })).toBe(350)

  choose('off')

  expect(townOpeningWait({ mode: 'town' })).toBe(350)
})

it('does not open a town refused before the end of its loading', async () => {
  const { area, relief, load, wake } = openRelief()

  relief.follow(VIEW)
  choose('off')
  await load.mock.results[0]?.value

  expect(area).toBeEmptyDOMElement()
  expect(wake).not.toHaveBeenCalled()
})

it('keeps the usual town after a failure, until the next choice', async () => {
  const report = vi.spyOn(console, 'error').mockReturnValue(undefined)
  const { relief, load } = openRelief(new Error('no network'))

  relief.follow(VIEW)
  await vi.waitFor(() => {
    expect(report).toHaveBeenCalledOnce()
  })
  relief.follow(VIEW)

  expect(load).toHaveBeenCalledOnce()

  choose('light')
  relief.follow(VIEW)

  expect(load).toHaveBeenCalledTimes(2)
})
