import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { workflowJob } from './player-journeys-fixtures.mjs'

const workflowRoot = new URL('../../.github/workflows/', import.meta.url)
const pages = readFileSync(new URL('pages.yml', workflowRoot), 'utf8')
const qualification = readFileSync(
  new URL('qualify-lot.yml', workflowRoot),
  'utf8',
)
const shared = readFileSync(
  new URL('visual-reference.yml', workflowRoot),
  'utf8',
)

it('builds one Pages reference for the visual consumers in each workflow', () => {
  expect(
    shared.match(/run: bash tests\/quality\/visual-reference\.sh$/gmu),
  ).toHaveLength(1)
  expect(shared).toContain("steps.checkout_reference_tool.outcome == 'failure'")
  expect(shared.match(/timeout-minutes: 3$/gmu)).toHaveLength(2)
  expect(workflowJob(pages, 'build')).toContain('needs: visual-reference')

  for (const jobName of ['compare', 'packaged', 'journeys']) {
    const definition = workflowJob(qualification, jobName)

    expect(definition).toContain('browser-plan, visual-reference]')
    expect(definition).toContain('name: shared-pages-visual-reference')
    expect(definition).toContain('visual-reference.sh --restore')
  }
})
