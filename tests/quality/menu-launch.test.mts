import { required } from '../../src/browser/required-value.mts'
import { describe, expect, test, vi } from 'vitest'
import { createMenuLaunch, restartLaunchURL } from '../../web/menu-launch.mjs'

describe('opening a game from the menu', () => {
  test('tracks one pending destination and signals the exact timeout once', () => {
    let timestamp = 100
    const onChange = vi.fn()
    const launch = createMenuLaunch({
      clock: () => timestamp,
      onChange,
      timeout: 500,
    })

    expect(launch.begin(20, 'menu')).toBe(true)
    expect(launch.begin(23, 'menu')).toBe(false)
    expect(launch.pending).toEqual({ action: 20, at: 100, failed: false })

    timestamp = 599
    launch.tick()

    expect(onChange).toHaveBeenCalledTimes(1)

    timestamp = 600
    launch.tick()
    launch.tick()

    expect(onChange.mock.calls).toEqual([
      [{ action: 20, at: 100, failed: false }],
      [{ action: 20, at: 100, failed: true }],
    ])

    launch.observe({ mode: 'lobby', lobbyReady: false })

    const pendingLobby = required(launch.pending, 'pending launch')

    expect(pendingLobby.failed).toBe(true)

    launch.observe({ mode: 'lobby', lobbyReady: true })

    expect(launch.pending).toBeNull()
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  test('leaves other commands and commands outside the menu untracked', () => {
    const launch = createMenuLaunch()

    expect(launch.begin(999, 'menu')).toBe(true)
    expect(launch.begin(20, 'town')).toBe(true)

    launch.observe({ mode: 'menu' })
    launch.tick()

    expect(launch.pending).toBeNull()
  })

  test('uses the default timestamp and destination when a native connection resumes', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(200)

    try {
      const launch = createMenuLaunch()

      launch.observe({ mode: 'connecting', launchAction: 999 })

      expect(launch.pending).toEqual({ action: 20, at: 200, failed: false })

      clock.mockReturnValue(25_200)
      launch.tick()

      const pendingConnection = required(launch.pending, 'pending launch')

      expect(pendingConnection.failed).toBe(true)

      launch.clear()

      expect(launch.pending).toBeNull()
    } finally {
      clock.mockRestore()
    }
  })

  test.each(['campaign-scenario', 'campaign-intro', 'campaign-loading'])(
    'clears campaign launch after entering %s',
    (mode) => {
      const launch = createMenuLaunch()

      launch.observe({ mode: 'connecting', launchAction: 47 })
      launch.observe({ mode: 'connecting', launchAction: 23 })

      const pendingCampaign = required(launch.pending, 'pending launch')

      expect(pendingCampaign.action).toBe(47)

      launch.observe({ mode })

      expect(launch.pending).toBeNull()
    },
  )

  test.each(['map', 'town', 'battle', 'dialog'])(
    'clears a pending load when %s opens',
    (mode) => {
      const launch = createMenuLaunch()

      launch.begin(23, 'menu')
      launch.observe({ mode })

      expect(launch.pending).toBeNull()
    },
  )
})

test.each([
  [20, 'new-game'],
  [23, 'choose-save'],
  [47, 'new-campaign'],
])(
  'restarts action %i with %s and keeps user preferences',
  (action, launchParameter) => {
    const original =
      'https://example.test/game/?mobile=1&custom-game=1&choose-save=1&new-game=1&new-campaign=1#main'
    const restarted = new URL(restartLaunchURL(original, action))

    expect(restarted.pathname).toBe('/game/')
    expect(restarted.hash).toBe('#main')
    expect([...restarted.searchParams]).toEqual([
      ['mobile', '1'],
      [launchParameter, '1'],
    ])
  },
)
