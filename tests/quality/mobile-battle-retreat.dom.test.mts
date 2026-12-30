import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mts'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv>

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('waits for spell cancellation and permission before retreating', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')

  const root = mobileShell()
  const battle = buildRichBattleState({
    spellTargeting: true,
    selectedSpell: 'Fire Wall',
    canRetreat: true,
  })

  openBattleSurface(environment, root, 'landscape', battle)

  const command = environment.runtime._vcmiMobileCommand
  const player = playerControls(
    screen.getByRole('group', { name: 'Commandes de l’équipe' }),
  )

  const retreat: () => Promise<HTMLButtonElement> = async () => {
    await player.press('More actions')

    return screen.getByRole<HTMLButtonElement>('menuitem', {
      name: /^(?:Retreat|Retraite)$/u,
    })
  }

  const available = await retreat()

  expect(available.disabled).toBe(false)

  await player.user.click(available)

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)

  sendState(battle, environment)

  const blocked = await retreat()

  expect(blocked.disabled).toBe(true)

  await player.user.click(blocked)
  await player.user.keyboard('{Escape}')

  const cancelled = { ...battle, spellTargeting: false }

  sendState({ ...cancelled, canRetreat: false }, environment)

  expect(command).toHaveBeenCalledTimes(1)

  sendState(cancelled, environment)

  expect(command.mock.calls).toEqual([
    [14, 2, 0, 0, 0, 0],
    [38, 0, 0, 0, 0, 0],
  ])

  sendState({ mode: 'map', turn: false }, environment)

  expect(command).toHaveBeenCalledTimes(2)
})
