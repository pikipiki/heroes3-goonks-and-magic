import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const QUALIFICATION = new URL(
  '../../.github/workflows/qualify-lot.yml',
  import.meta.url,
)
const STEP_START = /^ {6}- /mu
const QUOTE_COMPARISON = 'compare-army-upgrade-quotes.mjs'
const QUOTE_SLICE = "if: matrix.part == '1' && matrix.slice == '3'"
const PAGES_REFERENCE = '"$GOONK_VISUAL_REFERENCE"'

it('compares army quotes once against the last successful Pages build', () => {
  const workflow = readFileSync(QUALIFICATION, 'utf8')
  const steps = workflow.split(STEP_START)
  const quoteSteps = steps.filter((step) => step.includes(QUOTE_COMPARISON))

  expect(quoteSteps).toHaveLength(1)
  expect(quoteSteps[0]).toContain(QUOTE_SLICE)
  expect(quoteSteps[0]).toContain(PAGES_REFERENCE)
})
