import '@testing-library/jest-dom/vitest'
import { within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  choose,
  clearBattle,
  openRelief,
  prepareBattle,
  STATE,
} from './relief/battle-relief-fixtures.mts'

import type { BattleReliefView } from '../../src/browser/battle-relief.types.mts'

beforeEach(prepareBattle)
afterEach(clearBattle)

const ENEMY = { stackId: 7, x: 190, y: 280, occupied: [7], enemy: true }
const DUEL = {
  ...STATE,
  battleCells: [
    ...STATE.battleCells.map((cell) => ({ ...cell, reachable: true })),
    { hex: 7, x: 190, y: 280, actionLabel: 'Attack' },
  ],
  battleUnits: [...STATE.battleUnits, ENEMY],
}

it('marks the enemy alone when the troop shoots', async () => {
  const { view, relief, ready } = openRelief()
  const battleCells = DUEL.battleCells.map((cell) => {
    return cell.hex === 7 ? { ...cell, actionLabel: 'Shoot' } : cell
  })
  const state = { ...DUEL, battleCells }
  const selected = { x: 190, y: 280 }

  relief.follow({ ...view, state })

  const { read, onShown } = await ready()

  onShown(true)
  relief.follow({ ...view, state })

  const before = read()?.marks.version

  relief.follow({ ...view, state, selected })

  expect(read()?.marks.version).not.toBe(before)
  expect(read()?.troops.map(({ name }) => name)).not.toContain('aimed')
})

it.each([{ isWide: false }, { isWide: true }])(
  'comes close to the aimed enemy, then steps back, wide $isWide',
  async ({ isWide }) => {
    let moment = 1000

    vi.spyOn(performance, 'now').mockImplementation(() => moment)

    const { area, scene, view, relief, ready } = openRelief()
    const commands = document.createElement('div')
    const shell = document.createElement('div')

    commands.className = 'battle-panel'
    shell.id = 'mobile-app'
    document.body.append(shell)
    shell.append(area, commands)

    const calm = { ...view, state: DUEL, isWide }

    relief.follow(calm)

    const { read, onShown } = await ready()

    onShown(true)
    relief.follow(calm)

    function settle(changes: Partial<BattleReliefView>): void {
      moment += 60_000
      relief.follow({ ...calm, ...changes })
    }

    settle({ selected: { x: 190, y: 280 } })

    const reading = read()
    const host = isWide ? commands : shell

    expect(reading?.sight.width).toBeCloseTo(285)
    expect(reading?.sight.x).toBeCloseTo(182)
    expect(reading?.kept).toEqual(['aimed', '7'])
    expect(reading?.troops.map(({ name }) => name)).toContain('aimed')
    expect(within(host).getByRole('group')).toBeInTheDocument()

    settle({ selected: null })

    expect(read()?.sight.width).toBeCloseTo(535)
    expect(read()?.kept).not.toContain('aimed')
    expect(within(document.body).queryByRole('group')).toBeNull()

    settle({ selected: { x: 190, y: 280 } })
    choose('off')

    expect(relief.follow(calm)).toEqual({ view: 'flat' })
    expect(within(document.body).queryByRole('group')).toBeNull()
    expect(scene).toBeInTheDocument()
  },
)
