import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { workflowJob } from './player-journeys-fixtures.mts'
import { browserDriverRefusals } from './qualification/reuse-rules.mjs'

function readWorkflow(name: string): string {
  const file = new URL(`../../.github/workflows/${name}.yml`, import.meta.url)

  return readFileSync(file, 'utf8')
}

const PAGES = readWorkflow('pages')
const QUALIFICATION = readWorkflow('qualify-lot')

it('authenticates the donor against the deployed SHA and binds the candidate package separately', () => {
  const plan = workflowJob(QUALIFICATION, 'browser-plan')
  const sourceProof = workflowJob(QUALIFICATION, 'source127')

  expect(plan).toContain('relevant = changes(sha, deployed)')
  expect(plan).toContain(
    "browserDriverRefusals(changes(deployed, 'HEAD'), referencesDriver)",
  )
  expect(plan).toContain('sha256sum --check')
  expect(plan).toContain('.archive == $archive and .data == $data')
  expect(plan).toContain('packaged-fingerprint.txt')
  expect(plan).toContain('public-fingerprint.txt')
  expect(plan).toContain('process.versions.node')
  expect(plan).toContain('.runner == $image')
  expect(sourceProof).toContain(
    'node --import ./scripts/register-browser-modules.mts --test tests/era-rogue-ambush-native.test.mts',
  )
})

it('keeps new unit tests outside the browser evidence and refuses changed drivers', () => {
  const changes = [
    'tests/quality/army-transfer.test.mts',
    'scripts/check-comments.mjs',
    'scripts/browser-module-resolution.mts',
    'work/browser-tests/army-management-native-e2e.mjs',
    'tests/era-rogue-ambush-native.test.mjs',
    'tests/era-rogue-ambush-native.test.mts',
    'src/pages/Town/Town.stories.tsx',
  ]

  function references(path: string): boolean {
    return path === 'scripts/browser-module-resolution.mts'
  }

  expect(browserDriverRefusals(changes, references)).toEqual(
    changes
      .slice(2)
      .map((path) => `${path} changed a browser qualification input`),
  )
})

it('reuses Safari only with an authenticated fingerprint and the same driver', () => {
  const simulator = readWorkflow('iphone-simulator')
  const safari = workflowJob(simulator, 'safari')

  expect(PAGES).toContain('stage-package.sh --fingerprint dist')
  expect(PAGES).toContain('name: pages-full-fingerprint')
  expect(safari).toContain('shasum -a 256 -c >&2 || exit 1')
  expect(safari).toContain(
    '.run == $run and .fingerprint == $fingerprint and .driver == $driver',
  )
  expect(safari).toContain("steps.live-safari.outcome == 'success'")
  expect(safari).toContain('name: safari-package-proof')
})
