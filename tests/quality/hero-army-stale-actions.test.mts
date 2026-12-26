import { expect, it, vi } from 'vitest'
import { createArmyActions } from '../../generated/web/hero-army-actions.mjs'
import { createHeroSession } from '../../src/browser/hero-sheet-data.mjs'

const HERO_ID = 7
const PIKEMAN = { id: 1, name: 'Pikeman', count: 1 }

it('ignores a split step and inspection after the native army loses the selection', () => {
  const session = createHeroSession()
  const command = vi.fn()
  const render = vi.fn()
  const actions = createArmyActions({
    session,
    command,
    render,
    notify: vi.fn(),
    forgetSignature: vi.fn(),
  })

  session.state = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: HERO_ID, slots: [], backpack: [] },
    armies: [{ id: HERO_ID, slots: [PIKEMAN] }],
  }
  session.armySlot = 0

  actions.changeSplit(1)

  expect(session.splitAmount).toBe(1)
  expect(render).not.toHaveBeenCalled()

  session.armySlot = null
  actions.showDetails()
  actions.toggleSplit(false)

  expect(session.splitAmount).toBe(1)
  expect(command).not.toHaveBeenCalled()
})
