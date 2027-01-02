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

it('restores the shared visual reference without contacting GitHub', () => {
  const script = readFileSync(
    new URL('./visual-reference.sh', import.meta.url),
    'utf8',
  )
  const restore = script
    .split('if [ "${1:-}" = --restore ]; then')[1]
    ?.split('\n  exit\nfi')[0]

  expect(restore).toContain('git index-pack --stdin')
  expect(restore).toContain('reference.gitpack')
  expect(restore).toContain(`printf 'Visual reference: %s\\n' "$reference_sha"`)
  expect(restore).toContain(
    `printf 'Declared visual changes: %s\\n' "\${visual_changes:-none}"`,
  )
  expect(restore).not.toContain('git fetch')
  expect(script).toContain('cat-file --batch-all-objects')
})
