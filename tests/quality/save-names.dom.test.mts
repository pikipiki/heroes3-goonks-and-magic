import { screen } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

it('keeps a save name as the player wrote it', async () => {
  vi.useFakeTimers()

  const environment = installMobileEnv({ language: 'fr' })

  await import('../../web/i18n.mjs')
  await import('../../web/mobile.mjs')

  const load: (
    save: { name: string; scenario?: string },
    title: string,
  ) => Promise<HTMLElement[]> = async (save, title) => {
    sendState(
      {
        mode: 'load',
        lobbyReady: true,
        maps: [{ index: 0, ...save }],
        selectedIndex: 0,
        selectedMap: save.name,
      },
      environment,
    )
    await vi.advanceTimersByTimeAsync(0)

    return screen.getAllByText(title, { ignore: 'option' })
  }

  const saves: [{ name: string; scenario?: string }, string][] = [
    [{ name: 'Castle' }, 'Castle'],
    [{ name: 'Castle', scenario: 'Dragon Pass' }, 'Dragon Pass · Castle'],
  ]

  for (const [save, title] of saves) {
    const names = await load(save, title)

    expect(
      names.map((node) => [node.localName, node.getAttribute('translate')]),
    ).toEqual(names.map(() => ['bdi', 'no']))

    expect(screen.queryByText(/Château/u)).toBeNull()
  }

  vi.clearAllTimers()
  vi.useRealTimers()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})
