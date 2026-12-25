import { expect, it } from 'vitest'
import { EMPTY_CHOICE } from '../browser/hill-fort-choice.mjs'
import { readMessage } from '../i18n/messages'
import { hillFortView } from './hillFortView'
import type {
  FortOperation,
  FortTroop,
} from '../browser/engine/hill-fort-schema.mjs'
import type { FortSession } from '../browser/hill-fort-choice.types.mjs'
import type { MessageKey } from '../i18n/messages'
import type { HillFortView } from './hillFortView.types'

const PIKEMAN: FortTroop = {
  slot: 0,
  name: 'Pikeman',
  count: 12,
  available: true,
  limited: false,
  targetName: 'Halberdier',
  cost: [2, 0, 0, 0, 0, 0, 500],
}

const ARCHER: FortTroop = {
  slot: 1,
  name: 'Archer',
  count: 7,
  available: true,
  limited: false,
  cost: [],
}

const ANGEL: FortTroop = {
  slot: 2,
  name: 'Angel',
  count: 1,
  available: false,
  limited: false,
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function describe(
  units: FortTroop[],
  change: Partial<FortSession> = {},
): HillFortView {
  return hillFortView(
    {
      ...EMPTY_CHOICE,
      fort: {
        windowToken: 7,
        turn: true,
        resources: [2, 0, 0, 0, 0, 0, 500],
        hillFort: { hash: 41, armyId: 5, title: 'Hill Fort', units },
      },
      ...change,
    },
    translate,
  )
}

it('describes the army and the price of the chosen troops', () => {
  const view = describe([PIKEMAN, ARCHER, ANGEL], { selected: [0, 1] })

  expect(view).toEqual({
    title: 'Hill Fort',
    help: 'Check the stacks you want to upgrade.',
    troops: [
      {
        slot: 0,
        name: 'Pikeman',
        label: 'Pikeman × 12',
        details: 'Halberdier',
        cost: PIKEMAN.cost,
        checked: true,
        disabled: false,
      },
      {
        slot: 1,
        name: 'Archer',
        label: 'Archer × 7',
        details: '',
        cost: [],
        checked: true,
        disabled: false,
      },
      {
        slot: 2,
        name: 'Angel',
        label: 'Angel × 1',
        details: 'Fully upgraded',
        cost: null,
        checked: false,
        disabled: true,
      },
    ],
    heading: 'Stacks selected: 2',
    total: PIKEMAN.cost,
    status: '',
    secondary: { label: 'Uncheck all', disabled: false },
    primary: { label: 'Upgrade', disabled: false },
    closeDisabled: false,
  })
})

it('has nothing to sell to an army that is fully upgraded', () => {
  expect(describe([ANGEL])).toMatchObject({
    help: 'No upgrades are available here.',
    total: null,
    secondary: { label: 'Check all', disabled: true },
    primary: { label: 'Upgrade', disabled: true },
  })
})

it('refuses a price that the resources do not cover', () => {
  const costly = { ...PIKEMAN, cost: [2, 1] }

  expect(describe([costly], { selected: [0] })).toMatchObject({
    status: 'Not enough resources',
    primary: { disabled: true },
  })
})

it('refuses every price while the resources are unknown', () => {
  const fort = {
    windowToken: 7,
    turn: true,
    hillFort: { hash: 41, armyId: 5, title: 'Hill Fort', units: [PIKEMAN] },
  }

  expect(describe([], { fort, selected: [0] })).toMatchObject({
    status: 'Not enough resources',
  })
})

it('locks the choice during the confirmation and the order', () => {
  expect(describe([ARCHER], { selected: [1], confirming: true })).toMatchObject(
    {
      heading: 'Confirm upgrades',
      troops: [{ disabled: true }],
      secondary: { label: 'Cancel', disabled: false },
      primary: { label: 'Confirm', disabled: false },
      closeDisabled: false,
    },
  )
  expect(
    describe([ARCHER], { selected: [1], confirming: true, pending: 41 }),
  ).toMatchObject({
    status: 'Upgrading…',
    secondary: { disabled: true },
    primary: { disabled: true },
    closeDisabled: true,
  })
})

it.each<readonly [string, FortOperation, string]>([
  [
    'a new quote',
    { hash: 41, armyId: 5, status: 'changed' },
    'The quote changed. Review the current selection.',
  ],
  [
    'an upgrade',
    { hash: 41, armyId: 5, status: 'done', completedSteps: 2 },
    'Stacks upgraded: 2',
  ],
  [
    'an interruption',
    { hash: 41, armyId: 5, status: 'failed' },
    'Upgrade interrupted. Stacks upgraded: 0',
  ],
])('announces %s', (_description, outcome, status) => {
  expect(describe([PIKEMAN], { outcome })).toMatchObject({ status })
})

it('names the troops that this fort does not upgrade', () => {
  expect(describe([{ ...ANGEL, limited: true }])).toMatchObject({
    troops: [{ details: 'Unavailable at this fort' }],
  })
})
