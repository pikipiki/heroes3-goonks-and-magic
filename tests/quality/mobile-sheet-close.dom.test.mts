import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer, mobileShell } from './battle-player-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mts'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('removes closed town selection content and restores focus on repeated opens', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')

  const root = mobileShell()

  sendState(sampleMapState, environment)

  const actions = battlePlayer()
  const player = playerControls(root)
  const command = environment.runtime._vcmiMobileCommand

  command.mockClear()

  for (const towns of [
    sampleMapState.towns,
    [...sampleMapState.towns].reverse(),
  ]) {
    sendState({ ...sampleMapState, towns }, environment)
    await actions.pressMore(/^(?:Villes|Towns)$/u)

    expect(root.dataset.sheet).toBe('towns')

    const names = new RegExp(towns.map(({ name }) => name).join('|'), 'u')
    const rows = screen.getAllByRole('button', { name: names })

    expect(rows.map((row) => row.textContent)).toEqual(
      towns.map(({ name }) => name),
    )

    await player.press(/^(?:Fermer|Close)/u)

    expect(root.dataset.sheet).toBeUndefined()
    expect(rows.every((row) => !row.isConnected)).toBe(true)
    expect(screen.queryAllByRole('button', { name: names })).toEqual([])
    expect(document.activeElement).toBe(
      actions.button(/^(?:Autres actions|More actions)$/u),
    )
  }

  expect(command).not.toHaveBeenCalled()
})
