import { required } from '../../src/browser/required-value.mts'
import { runInNewContext } from 'node:vm'
import { afterEach, expect, it, vi } from 'vitest'
import { createMenuLaunch } from '../../web/menu-launch.mjs'
import { fixtureMarkup } from '../../work/browser-tests/material-matrix-routes.mjs'
import { sendState } from './mobile-fixtures.mts'
import { finishLaunch } from '../../work/browser-tests/menu-launch-screen-cases.mts'

const connecting = (
  launchAction: 20 | 23 | 47,
): { mode: 'connecting'; launchAction: 20 | 23 | 47 } => ({
  mode: 'connecting',
  launchAction,
})

it.each<[20 | 23 | 47, 'load' | 'campaign' | 'map']>([
  [20, 'load'],
  [23, 'campaign'],
  [47, 'map'],
])(
  'ends launch %i as the engine does before showing %s',
  (launchAction, mode): void => {
    const launch = createMenuLaunch()
    const previous = connecting(launchAction)

    launch.observe(previous)

    const arrivals = finishLaunch(previous, { mode })

    expect(arrivals).toHaveLength(1)

    for (const state of arrivals) launch.observe(state)

    expect(launch.pending).toBeNull()
  },
)

afterEach(() => vi.unstubAllGlobals())

it('adds nothing when the next screen must end the launch itself', () => {
  expect(finishLaunch(connecting(20), { mode: 'lobby' })).toEqual([])
  expect(finishLaunch({ mode: 'menu' }, { mode: 'load' })).toEqual([])
  expect(finishLaunch(undefined, { mode: 'load' })).toEqual([])
})

it('refuses a connection whose destination the engine never publishes', () => {
  expect(() => finishLaunch({ mode: 'connecting' }, { mode: 'load' })).toThrow(
    'The engine always names the screen it is opening',
  )
})

it('lets the matrix page publish the missing screen before the requested one', () => {
  vi.stubGlobal('window', new EventTarget())

  const shown: Array<string | undefined> = []
  const match = /<script>(.*?)<\/script>/su.exec(fixtureMarkup(false))

  if (match === null) {
    throw new Error('Missing script markup')
  }

  const [, script] = match

  runInNewContext(required(script, 'fixture script'), { window, CustomEvent })
  window.addEventListener('goonk-state', ({ detail }): number => {
    if (detail === null) {
      throw new Error('Missing event detail')
    }

    return shown.push(detail.mode)
  })

  for (const detail of [connecting(20), { mode: 'load' }, { mode: 'campaign' }])
    sendState(detail)

  expect(shown).toEqual(['connecting', 'lobby', 'load', 'campaign'])
})
