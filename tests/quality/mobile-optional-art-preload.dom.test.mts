import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { sendState } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'

import type { MockInstance } from 'vitest'
import type { GameFixture } from './mobile-game-fixtures.mts'

let environment: GameFixture['env']

afterEach(() => closeGame(environment))

it('keeps the mobile menu and hero sheet usable when their optional art cannot be decoded', async () => {
  const failedPaths: string[] = []
  const magicIcon = new URL(
    '../../web/h3-theme/commander/magic.svg',
    import.meta.url,
  ).href
  const silhouette = new URL(
    '../../web/h3-theme/hero-silhouette.svg',
    import.meta.url,
  ).href

  const failOptionalArt: () => MockInstance<HTMLImageElement['decode']> = () =>
    vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(function (
      this: HTMLImageElement,
    ): Promise<void> {
      if ([magicIcon, silhouette].includes(this.src)) {
        failedPaths.push(this.src)

        return Promise.reject(new Error('Optional art unavailable'))
      }

      return Promise.resolve()
    })

  const { env, root, player } = await openGame({
    prepare() {
      localeSession.language = 'en'
      failOptionalArt()
    },
  })

  environment = env
  await vi.advanceTimersByTimeAsync(250)

  expect(failedPaths.sort()).toEqual([magicIcon, silhouette].sort())
  expect(environment.runtime._vcmiMobileEnable).toHaveBeenCalledWith(1)

  sendState(
    { mode: 'hero', turn: true, heroWindow: { id: 7, name: 'Catherine' } },
    environment,
  )

  expect(screen.getByRole('heading', { name: 'Catherine' })).not.toBeNull()

  sendState({ mode: 'menu' }, environment)

  expect(root.dataset.mode).toBe('menu')
  expect(
    screen.getByRole('heading', { level: 1, name: /Goonk/u }),
  ).not.toBeNull()

  await player.press('New adventure')

  expect(
    environment.runtime._vcmiMobileCommand,
  ).toHaveBeenCalledExactlyOnceWith(20, 0, 0, 0, 0, 0)
})
