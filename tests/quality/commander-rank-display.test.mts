import { expect, it } from 'vitest'
import { commanderRankDisplay } from '../../src/browser/commander-rank-display.mts'

const MAXIMUM_RANK = 5
const PRESENT_RANK = 3
const EXCESSIVE_RANK = 9
const NEGATIVE_RANK = -2

it('turns a missing rank into zero before clamping', () => {
  const displayedRank = commanderRankDisplay(undefined, MAXIMUM_RANK)

  expect(displayedRank).toBe(0)
})

it('keeps a present rank below its maximum', () => {
  const displayedRank = commanderRankDisplay(PRESENT_RANK, MAXIMUM_RANK)

  expect(displayedRank).toBe(PRESENT_RANK)
})

it('clamps a present rank above its maximum', () => {
  const displayedRank = commanderRankDisplay(EXCESSIVE_RANK, MAXIMUM_RANK)

  expect(displayedRank).toBe(MAXIMUM_RANK)
})

it('leaves a negative present rank unchanged', () => {
  const displayedRank = commanderRankDisplay(NEGATIVE_RANK, MAXIMUM_RANK)

  expect(displayedRank).toBe(NEGATIVE_RANK)
})
