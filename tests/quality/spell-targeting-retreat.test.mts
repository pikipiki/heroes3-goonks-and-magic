import { expect, it, vi } from 'vitest'
import { createSpellTargetingRecovery } from '../../web/spell-targeting.mjs'

const retreat = 38
const targeting = {
  mode: 'battle',
  round: 1,
  spellTargeting: true,
  canAct: false,
  activeStack: 7,
}
const restored = {
  ...targeting,
  spellTargeting: false,
  canAct: true,
  canRetreat: true,
}

it('waits for the hero to be allowed to retreat after cancelling a spell', () => {
  const command = vi.fn()
  const recovery = createSpellTargetingRecovery({ command })

  recovery.request(targeting, retreat)
  recovery.update({ ...restored, canAct: false })
  recovery.update({ ...restored, canRetreat: false })

  expect(command.mock.calls).toEqual([[14, 2]])

  recovery.update({ ...restored, activeStack: 8 })
  recovery.update(restored)

  expect(command.mock.calls).toEqual([
    [14, 2],
    [retreat, 0],
  ])
})
