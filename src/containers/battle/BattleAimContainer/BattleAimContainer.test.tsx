import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { localeSession } from '../../../browser/locale-state.mjs'
import { BattleAimContainer } from './BattleAimContainer'
import type {
  AttackSide,
  BattleAim,
} from '../../../browser/battle-aim.types.mjs'

const PLACE = { x: 100, y: 280 }
const SIDE: AttackSide = { targetHex: 7, cells: [], place: PLACE, hover: PLACE }
const DUEL: BattleAim = {
  kind: 'strike',
  actor: { ...PLACE, stackId: 1, name: 'Archer' },
  target: {
    ...PLACE,
    stackId: 7,
    name: 'Ogre',
    enemy: true,
    attackLosses: { actor: 1, min: 2, max: 3 },
  },
  targetHex: 7,
  sides: [SIDE, SIDE],
  rank: 1,
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('describes the attack that is being prepared', async () => {
  const user = userEvent.setup()
  const source = createStateStore<BattleAim | undefined>(DUEL)
  const step = vi.fn()

  render(<BattleAimContainer source={source} step={step} />)

  expect(
    screen.getByRole('group', { name: 'Archer attacks Ogre' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Expected enemy losses: −2–3')).toBeInTheDocument()
  expect(screen.getByText('Side 2 of 2')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Next side' }))

  expect(step).toHaveBeenCalledExactlyOnceWith(1)

  act(() => {
    source.publish(undefined)
  })

  expect(screen.queryByRole('group')).not.toBeInTheDocument()
})

it('describes a shot without any side', () => {
  const actor = { ...PLACE, stackId: 1 }
  const target = { ...PLACE, stackId: 7 }
  const shot: BattleAim = { ...DUEL, kind: 'shot', actor, target, sides: [] }
  const source = createStateStore<BattleAim | undefined>(shot)

  render(<BattleAimContainer source={source} step={vi.fn()} />)

  expect(screen.getByRole('group', { name: 'shoots' })).toBeInTheDocument()
  expect(screen.getAllByRole('button')).toHaveLength(2)
})
