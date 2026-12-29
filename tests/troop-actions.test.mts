import test from 'node:test'
import assert from 'node:assert/strict'
import { troopActionCapabilities } from '../web/troop-actions.mjs'

type Troop = {
  readonly id: number
  readonly name?: string
  readonly count: number
  readonly canDismiss?: boolean | null
}

type Army = {
  readonly id: number
  readonly name?: string
  readonly needsLastStack?: boolean
  readonly slots?: readonly (Troop | null | undefined)[]
}

type TroopDeployment = {
  readonly heroId: number
  readonly troops: readonly {
    readonly slot: number
    readonly maximum: number
  }[]
  readonly targets: readonly { readonly available?: boolean }[]
}

type TroopActionState = {
  readonly mode?: string
  readonly turn?: boolean
  readonly heroWindow?: { readonly owned?: boolean } | null
  readonly armies?: readonly Army[]
  readonly troopDeployment?: TroopDeployment | null
}

type TestState = {
  readonly mode: string
  readonly turn: boolean
  readonly heroWindow: { readonly owned: boolean }
  readonly armies: readonly [Army]
}

const unit: Troop = { id: 1, name: 'Pikemen', count: 4 }
const state: TestState = {
  mode: 'hero',
  turn: true,
  heroWindow: { owned: true },
  armies: [
    {
      id: 8,
      needsLastStack: true,
      slots: [unit, null, null, null, null, null, null],
    },
  ],
}
test('The only stack cannot be dismissed; another stack or a garrison allows dismissal', (): void => {
  assert.equal(troopActionCapabilities(state, 8, 0).dismiss, false)
  assert.equal(
    troopActionCapabilities(
      {
        ...state,
        armies: [{ ...state.armies[0], slots: [unit, { ...unit, id: 2 }] }],
      },
      8,
      0,
    ).dismiss,
    true,
  )
  assert.equal(
    troopActionCapabilities(
      { ...state, armies: [{ ...state.armies[0], needsLastStack: false }] },
      8,
      0,
    ).dismiss,
    true,
  )
})
test('Native creature restrictions, ownership and turn restrictions remain authoritative', (): void => {
  for (const next of [
    { ...state, turn: false },
    { ...state, heroWindow: { owned: false } },
    {
      ...state,
      armies: [
        {
          id: 8,
          slots: [{ ...unit, canDismiss: false }],
          needsLastStack: false,
        },
      ],
    },
  ])
    assert.equal(troopActionCapabilities(next, 8, 0).dismiss, false)
  assert.equal(troopActionCapabilities(state, 8, 6).dismiss, false)
})
test('Leaving requires a valid quantity and a free adjacent tile for the selected hero', (): void => {
  const deploy: TroopDeployment = {
    heroId: 8,
    troops: [{ slot: 0, maximum: 3 }],
    targets: [{ available: true }],
  }
  assert.equal(
    troopActionCapabilities({ ...state, troopDeployment: deploy }, 8, 0).leave,
    true,
  )
  for (const patch of [
    { heroId: 9 },
    { troops: [{ slot: 0, maximum: 0 }] },
    { targets: [{ available: false }] },
  ])
    assert.equal(
      troopActionCapabilities(
        { ...state, troopDeployment: { ...deploy, ...patch } },
        8,
        0,
      ).leave,
      false,
    )
})
