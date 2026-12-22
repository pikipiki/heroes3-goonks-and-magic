import { existsSync, readFileSync } from 'node:fs'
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

function importedHelpers(script, found = new Set()) {
  const source = read(`work/browser-tests/${script}`)
  for (const [, helper] of source.matchAll(
    /(?:from|import) '\.\/([\w./-]+)'/gu,
  )) {
    if (found.has(helper)) continue
    found.add(helper)
    importedHelpers(helper, found)
  }
  return found
}

it('ties each witness proof to every helper it imports', () => {
  for (const { name, script, sources = [] } of registry.witnesses)
    for (const helper of importedHelpers(`${script}.mjs`))
      expect(sources, name).toContain(`work/browser-tests/${helper}`)
})
