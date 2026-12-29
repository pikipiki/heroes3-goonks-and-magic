import { existsSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { expect, it } from 'vitest'
import { supplementalScreenSuites } from '../../work/browser-tests/material-screen-cases.mjs'
import { resolveControl } from './g2-coverage.mjs'

const root = new URL('../../', import.meta.url)

const read = (path) => readFileSync(new URL(path, root), 'utf8')

const registry = JSON.parse(read('docs/typescript-migration/g2-proofs.json'))
const catalogue = JSON.parse(read('docs/ui-audit/component-needs.json'))
const proofs = registry.variants.flatMap(({ proofs: declared }) => declared)

it('declares at least one control for each catalogue variant, and nothing else', () => {
  const names = registry.variants.map(
    ({ entry, variant }) => `${entry} / ${variant}`,
  )

  expect(new Set(names).size).toBe(names.length)
  expect(names.sort()).toEqual(
    catalogue.screens
      .flatMap(({ id: entry, variants }) =>
        variants.map((variant) => `${entry} / ${variant}`),
      )
      .sort(),
  )

  for (const { proofs: declared } of registry.variants)
    expect(declared.length).toBeGreaterThan(0)
})

it('only names controls and witnesses that exist', () => {
  const workflow = read('.github/workflows/pages.yml')

  for (const { job, step } of Object.values(registry.pages)) {
    const suite = job.replace('Verify ', '')
    const body = workflow.split(`      - name: ${step}\n`)[1]

    expect(body?.split('\n      - ')[0], step).toContain(
      `matrix.suite == '${suite}'`,
    )
  }

  for (const { script } of registry.witnesses)
    expect(
      existsSync(new URL(`work/browser-tests/${script}.mjs`, root)),
      script,
    ).toBe(true)

  for (const proof of proofs)
    expect(resolveControl(registry, proof).name).toBeTruthy()

  const replayed = new Set(proofs.map(({ replay }) => replay))

  for (const { name } of registry.witnesses)
    expect(replayed.has(name), name).toBe(true)
})

it('only names screens captured by the declared suite', () => {
  const comparator = read('tests/quality/compare-screen-matrix.mjs')
  const gameplay = comparator
    .split('const mobileScreens = [')[1]
    .split(']')[0]
    .match(/[a-z][a-z-]+/gu)
  const suites = { gameplay }

  for (const [suite, cases] of Object.entries(supplementalScreenSuites))
    suites[suite] = cases.map(([screen]) => screen)

  const matrixProofs = proofs.filter(({ pages }) => suites[pages])

  expect(matrixProofs.length).toBeGreaterThan(0)

  for (const { pages, cases } of matrixProofs)
    for (const screen of cases) expect(suites[pages], screen).toContain(screen)
})

function importedFiles(path, found = new Set()) {
  if (found.has(path)) return found

  found.add(path)

  if (!path.endsWith('.mjs') && !path.endsWith('.mts')) return found

  for (const [, target] of read(path).matchAll(
    /(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/gu,
  )) {
    const helper = posix.join(posix.dirname(path), target)

    if (!/(?:^|\/)node_modules\/|^(?:web|src)\//u.test(helper))
      importedFiles(helper, found)
  }

  return found
}

it('ties each witness proof to every file it imports, in any folder', () => {
  for (const { name, script, sources = [] } of registry.witnesses) {
    const own = `work/browser-tests/${script}.mjs`
    const helpers = [...importedFiles(own)].filter((path) => path !== own)

    expect(sources, name).toEqual(expect.arrayContaining(helpers))
  }

  const { sources } = registry.witnesses.find(({ name }) => name === 'lists')

  expect(sources).toContain('tests/quality/storybook-pixels.mjs')
  expect(sources).toContain('tests/quality/visual/pixel-tolerance.mjs')
})

it('ties each Pages comparison to its comparator and its declared suite', () => {
  const workflow = read('.github/workflows/pages.yml')

  for (const [name, control] of Object.entries(registry.pages)) {
    if (name === 'packaged-game') continue

    const { step, suite, comparator } = control
    const command = workflow
      .split(`      - name: ${step}\n`)[1]
      .split('\n      - ')[0]
    const shared = /tests\/quality\/packaged-checks\.sh/u.exec(command)
    const body = shared ? command + read(shared[0]) : command
    const path = `tests/quality/${comparator}.mjs`

    expect(body, name).toContain(path)

    const matrix = comparator === 'compare-screen-matrix'

    if (matrix && suite !== 'gameplay')
      expect(body, name).toMatch(
        new RegExp(`${path} .* ${suite}(?:\\s|$)`, 'u'),
      )

    if (!matrix) expect(read(path)).toContain(`visualExitCode('${suite}'`)

    const files = importedFiles(path)

    if (matrix)
      importedFiles('work/browser-tests/material-screen-matrix-e2e.mjs', files)

    expect(registry.comparators[comparator]).toEqual([...files].sort())
  }
})

it('only keeps complete reviews of declared visual changes', () => {
  const suites = Object.values(registry.pages).map(({ suite }) => suite)

  for (const { suite, revision, images, decision } of registry.reviews) {
    expect(suites).toContain(suite)
    expect(revision).toMatch(/^[a-f0-9]{40}$/u)
    expect(images.length).toBeGreaterThan(0)
    expect(['accepted', 'rejected']).toContain(decision)
  }
})
