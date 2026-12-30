import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { failImage } from './browser-signal-fixtures.mts'
import { sendState } from './mobile-fixtures.mts'
import {
  closeGame,
  openGame,
  receiveGameState,
} from './mobile-game-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

import type { GameEnvironment } from './mobile-game-fixtures.types.mts'
import type { PortraitFallbacks } from './mobile-portrait-assets.dom.test.types.mts'

let environment: GameEnvironment

afterEach(() => closeGame(environment))

async function verifyPhotoFallbacks({
  game,
  hero,
  unit,
  openTab,
  portrait,
  silhouettes,
  highResolution,
}: PortraitFallbacks): Promise<void> {
  async function showHeroSilhouette(): Promise<HTMLElement> {
    await openTab(/^(?:Équipement|Equipment)/u)

    const [image] = silhouettes()

    if (image === undefined) {
      throw new Error('Missing hero silhouette')
    }

    return image
  }

  async function showGarrisonPortrait(): Promise<HTMLElement> {
    receiveGameState(environment, {
      mode: 'town',
      turn: true,
      armyTownId: 7,
      armies: [{ id: 0, name: 'Garnison', slots: [unit] }],
    })
    await game.player.choose(game.navigation, 'Armées')

    const garrison = screen.getByRole('region', { name: 'Garnison' })

    return within(garrison).getByAltText('Guard')
  }

  async function verifySilhouetteAndHenchman(
    image: HTMLElement,
  ): Promise<void> {
    expect(silhouettes()).toEqual([image])

    sendState(
      {
        mode: 'hero',
        turn: true,
        heroWindow: {
          ...hero,
          henchman: { enabled: true, alive: true, level: 1, unit },
        },
        armies: [{ id: hero.id, slots: [unit] }],
      },
      environment,
    )
    await openTab(/^(?:Compagnon|Henchman)$/u)

    expect(portrait().getAttribute('src')).toBe(highResolution.url)
  }

  function verifyGarrisonCanvas(): void {
    const garrison = screen.getByRole('region', { name: 'Garnison' })

    expect(within(garrison).getByLabelText('Guard')).toBeInstanceOf(
      HTMLCanvasElement,
    )
  }

  const cases = [
    { show: showHeroSilhouette, verify: verifySilhouetteAndHenchman },
    { show: showGarrisonPortrait, verify: verifyGarrisonCanvas },
  ]

  for (const { show, verify } of cases) {
    const image = await show()

    failImage(image)

    await verify(image)
  }
}

it('refreshes army portraits after the asset registry becomes available', async () => {
  const game = await openGame()

  environment = game.env
  vi.stubGlobal('goonkAssetURLs', undefined)

  const hero = { id: 7, name: 'Catherine', owned: true }
  const unit = { id: 1, name: 'Guard', count: 8, icon: 'Guard.pcx' }

  sendState(
    {
      mode: 'hero',
      turn: true,
      heroWindow: hero,
      armies: [{ id: hero.id, slots: [unit] }],
    },
    environment,
  )

  const sheet = screen.getByRole('region', { name: 'Hero equipment' })
  const { user } = playerControls(sheet)

  const openTab = (name: RegExp) =>
    user.click(within(sheet).getByRole('button', { name }))

  const portrait = () =>
    within(sheet).queryByAltText('Guard') ??
    within(sheet).getByLabelText('Guard')

  const reopenArmy = async () => {
    await openTab(/^(?:Équipement|Equipment)/u)
    await openTab(/^(?:Armée|Army)/u)
  }

  const silhouettes = () =>
    within(sheet)
      .getAllByRole<HTMLElement & { src?: string }>('presentation')
      .filter((image) => image.src?.endsWith('/hero-silhouette.svg'))

  await openTab(/^(?:Armée|Army)/u)

  expect(portrait()).toBeInstanceOf(HTMLCanvasElement)

  const standard = {
    path: '/sprites/guard.pcx',
    url: '/assets/guard-standard.png',
  }

  window.goonkAssetURLs = [standard]
  await reopenArmy()

  expect(portrait().getAttribute('src')).toBe(standard.url)

  const highResolution = {
    path: '/sprites2x/GUARD.PCX',
    url: '/assets/guard-hd.png',
  }

  window.goonkAssetURLs = [standard, highResolution]
  await reopenArmy()

  expect(portrait().getAttribute('src')).toBe(highResolution.url)

  await verifyPhotoFallbacks({
    game,
    hero,
    unit,
    openTab,
    portrait,
    silhouettes,
    highResolution,
  })
})
