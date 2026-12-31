import { expect, it } from 'vitest'

import { battleObstacles } from '../../generated/web/engine/engine-battle-obstacles.mjs'

it('has no obstacle where no page exists', () => {
  expect(globalThis).not.toHaveProperty('window')
  expect(battleObstacles()).toBeUndefined()
})
