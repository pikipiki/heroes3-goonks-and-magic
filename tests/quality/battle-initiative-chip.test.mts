import { expect, it } from 'vitest'

import { battleInitiativeChip } from '../../generated/web/battle-initiative-chip.mjs'

it('preserves battle-initiative-chip on legacy inputs', () => {
  expect(battleInitiativeChip(true)).toEqual('filled')
  expect(battleInitiativeChip(false)).toEqual('outlined')
})
