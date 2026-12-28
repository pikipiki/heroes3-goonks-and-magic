import { expect, it } from 'vitest'
import { troopActionCapabilities } from '../../generated/web/troop-actions.mjs'

it('loads without browser images and keeps the last stack', (): void => {
  expect(globalThis.Image).toBeUndefined()

  const state = {
    turn: true,
    armies: [
      {
        id: 8,
        needsLastStack: true,
        slots: [{ id: 1, name: 'Pike', count: 4 }],
      },
    ],
  }

  expect(troopActionCapabilities(state, 8, 0)).toMatchObject({
    dismiss: false,
    leave: false,
  })
})
