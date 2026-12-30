import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'
import { createTownRelief } from '../../generated/web/town-relief.mjs'

import type { CastleTownOptions } from '../../src/browser/relief/contracts/town.types.mts'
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
  const opened: CastleTownOptions[] = []
  const close = vi.fn()
  const place = vi.fn(() => [HALL])

  function openCastleTown(options: CastleTownOptions) {
    opened.push(options)

    return { place, close }
  }

  const load = vi.fn(() =>
    failure ? Promise.reject(failure) : Promise.resolve({ openCastleTown }),
  )

  area.className = 'mobile-play'
  root.append(area)
  document.body.append(root)

  const relief = createTownRelief({ root, load, measure })

  async function ready(): Promise<CastleTownOptions> {
    return vi.waitFor(() => {
      const [options] = opened

      if (!options) {
        throw new Error('The 3D town is not open yet')
      }

      return options
    })
  }

  return { root, area, relief, load, close, place, ready }
}

it('loads nothing while the display is off or for another town', () => {
  choose('off')

  const { relief, load } = openRelief()

  expect(relief.follow(VIEW)).toBeUndefined()

  choose('light')

  expect(relief.follow({ ...VIEW, faction: 'tower' })).toBeUndefined()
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

it('does not open a town left before the end of its loading', async () => {
  const { area, relief, load, close } = openRelief()

  relief.follow(VIEW)
  relief.release()
  await load.mock.results[0]?.value

  expect(area).toBeEmptyDOMElement()
  expect(close).not.toHaveBeenCalled()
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
