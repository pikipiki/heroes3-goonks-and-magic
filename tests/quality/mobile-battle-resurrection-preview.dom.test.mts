import { within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer, mobileShell } from './battle-player-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mts'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv> | undefined

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('previews the base health of a fallen ally before sending resurrection to its native hex', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')

  const root = mobileShell()
  const player = battlePlayer()
  const battle = buildRichBattleState()
  const [active] = battle.battleUnits
  const fallen = {
    stackId: 12,
    id: 2,
    name: 'Pikeman',
    count: 0,
    x: 420,
    y: 260,
    attack: 4,
    defense: 5,
    health: 10,
    currentHealth: 0,
    maximumHealth: 10,
    spellCorpse: true,
  }
  const targetCell = { hex: 25, x: fallen.x, y: fallen.y, spellTarget: true }
  const targeting = {
    ...battle,
    spellTargeting: true,
    selectedSpell: 'Resurrection',
    battleUnits: [active, fallen],
    battleCells: [
      { hex: 12, x: active.x, y: active.y, spellTarget: false },
      targetCell,
    ],
  }

  openBattleSurface(environment, root, 'landscape', targeting)

  const command = environment.runtime._vcmiMobileCommand

  await player.pressMore('Targets')

  expect(player.targetConfirmation().textContent).toContain('Pikeman')

  await player.press('Back')

  const panel = within(root)

  expect(panel.getByRole('heading', { name: 'Pikeman' })).toBeTruthy()
  expect(panel.getByText('10 HP')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  await player.pressMore('Targets')
  await player.user.click(player.targetConfirmation())

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, 25, 0, 0, 0)

  sendState(
    {
      ...targeting,
      spellTargeting: false,
      battleUnits: [active, { ...fallen, count: 2, currentHealth: 7 }],
    },
    environment,
  )

  expect(root.dataset.targetPicker).toBeUndefined()
  expect(command).toHaveBeenCalledTimes(1)
})
