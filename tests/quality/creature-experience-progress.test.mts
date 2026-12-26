import { expect, it } from 'vitest'
import { creatureExperienceProgress } from '../../src/browser/creature-experience-progress.mts'

const CURRENT_RANK = 3
const EXPERIENCE = 1500
const START = 1000
const GOAL = 2000
const MAXIMUM_RANK = 10
const ABOVE_RANK = 11
const EXPECTED_VALUE = EXPERIENCE - START
const EXPECTED_MAX = GOAL - START
const LOW_EXPERIENCE = 500
const CLAMP_START = 2000
const CLAMP_GOAL = 2000

it('reports the maximum at or above the maximum rank even with a goal', () => {
  const atMaximum = creatureExperienceProgress(
    MAXIMUM_RANK,
    EXPERIENCE,
    START,
    GOAL,
    MAXIMUM_RANK,
  )
  const aboveMaximum = creatureExperienceProgress(
    ABOVE_RANK,
    EXPERIENCE,
    START,
    GOAL,
    MAXIMUM_RANK,
  )

  expect(atMaximum).toEqual({ kind: 'maximum' })
  expect(aboveMaximum).toEqual({ kind: 'maximum' })
})

it('reports experience alone without a goal', () => {
  const result = creatureExperienceProgress(
    CURRENT_RANK,
    EXPERIENCE,
    START,
    undefined,
    MAXIMUM_RANK,
  )

  expect(result).toEqual({ kind: 'experience', experience: EXPERIENCE })
})

it('reports progress within the current rank range', () => {
  const result = creatureExperienceProgress(
    CURRENT_RANK,
    EXPERIENCE,
    START,
    GOAL,
    MAXIMUM_RANK,
  )

  expect(result).toEqual({
    kind: 'progress',
    experience: EXPERIENCE,
    goal: GOAL,
    value: EXPECTED_VALUE,
    max: EXPECTED_MAX,
  })
})

it('clamps progress and maximum at both edges', () => {
  const result = creatureExperienceProgress(
    CURRENT_RANK,
    LOW_EXPERIENCE,
    CLAMP_START,
    CLAMP_GOAL,
    MAXIMUM_RANK,
  )

  expect(result).toEqual({
    kind: 'progress',
    experience: LOW_EXPERIENCE,
    goal: CLAMP_GOAL,
    value: 0,
    max: 1,
  })
})
