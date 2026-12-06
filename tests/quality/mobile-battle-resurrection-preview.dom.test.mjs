import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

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
  const root = document.querySelector('#mobile-app')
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

  root.querySelector('[data-ui="targets"]').click()
  const picker = root.querySelector('[data-ui="target-picker-confirm"]')
  expect(picker.textContent).toContain('Pikeman')
  root.querySelector('[data-ui="target-picker-back"]').click()
  expect(root.querySelector('.battle-turn').textContent).toBe('Pikeman')
  expect(root.querySelector('.battle-unit-sub').textContent).toBe('10 HP')
  expect(command).not.toHaveBeenCalled()

  root.querySelector('[data-ui="targets"]').click()
  root.querySelector('[data-ui="target-picker-confirm"]').click()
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
