import { describe, expect, it } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  caseModuleSuites,
  classifyTooling,
  toolingIndex,
} from './visual/tooling-graph.mjs'

function write(root, rel, text) {
  const file = join(root, rel)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, text)
}

async function fixture(run) {
  const root = mkdtempSync(join(tmpdir(), 'mx-tooling-'))
  try {
    // roots imported by the runner
    write(
      root,
      'work/browser-tests/material-screen-matrix-e2e.mjs',
      `
      import { alphaCases } from './alpha-screen-cases.mjs'
      import { shared } from './shared.mjs'
      const reload = () => import('./dynamic-only.mjs')
      const missing = () => import('./missing-import.mjs')
      const ignored = () => import('./node_modules/private.mjs')
      export const cases = [alphaCases, shared, reload]
    `,
    )
    write(
      root,
      'work/browser-tests/alpha-screen-cases.mjs',
      `
      import './only-alpha.mjs'
      import { shared } from './shared.mjs'
      export const alphaCases = ['alpha-case']
      export const notCases = 'x'
    `,
    )
    write(
      root,
      'work/browser-tests/material-screen-cases.mjs',
      `
      import { shared } from './shared.mjs'
      export const materialCases = ['material-case']
      import './material-only.mjs'
    `,
    )
    write(
      root,
      'work/browser-tests/beta-screen-cases.mjs',
      `
      import './beta-cycle-a.mjs'
      import './shared.mjs'
      export const betaCases = ['beta-case']
    `,
    )
    write(
      root,
      'work/browser-tests/beta-cycle-a.mjs',
      `
      import './beta-cycle-b.mjs'
      export const a = 1
    `,
    )
    write(
      root,
      'work/browser-tests/beta-cycle-b.mjs',
      `
      import './beta-cycle-a.mjs'
      export const b = 1
    `,
    )
    write(
      root,
      'work/browser-tests/gamma-screen-cases.mjs',
      `
      export const gammaCases = ['gamma-case']
    `,
    )
    write(
      root,
      'work/browser-tests/nested.mjs',
      `
      export const irrelevant = 1
    `,
    )
    write(root, 'work/browser-tests/shared.mjs', `export const shared = 1\n`)
    write(
      root,
      'work/browser-tests/only-alpha.mjs',
      `export const onlyAlpha = 1\n`,
    )
    write(
      root,
      'work/browser-tests/dynamic-only.mjs',
      `export const reload = 1\n`,
    )
    write(
      root,
      'work/browser-tests/material-only.mjs',
      `export const materialOnly = 1\n`,
    )
    write(
      root,
      'work/browser-tests/node_modules/private.mjs',
      `export const privateValue = 1\n`,
    )
    write(
      root,
      'tests/quality/compare-screen-matrix.mjs',
      `import '../../work/browser-tests/material-screen-cases.mjs'`,
    )
    write(
      root,
      'tests/quality/visual/matrix-plan.mjs',
      `import '../../../work/browser-tests/beta-screen-cases.mjs'`,
    )
    return await run(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

const suites = {
  material: ['material-case'],
  alpha: ['alpha-case'],
  beta: ['beta-case'],
  gamma: ['gamma-case'],
}

describe('tooling-graph characterization', () => {
  it('discovers case modules, ignores nonmatching names and non-array exports', () =>
    fixture(async (root) => {
      const found = await caseModuleSuites(root, suites)
      expect(Object.fromEntries(found)).toEqual({
        'work/browser-tests/alpha-screen-cases.mjs': ['alpha'],
        'work/browser-tests/material-screen-cases.mjs': ['material'],
        'work/browser-tests/beta-screen-cases.mjs': ['beta'],
        'work/browser-tests/gamma-screen-cases.mjs': ['gamma'],
      })
      expect(found.has('work/browser-tests/nested.mjs')).toBe(false)
      expect(found.has('work/browser-tests/shared.mjs')).toBe(false)

      // owners with no matching export yield no entry
      const none = await caseModuleSuites(root, {
        missing: ['not-a-case'],
        gamma: ['gamma-case'],
      })
      expect(Object.fromEntries(none)).toEqual({
        'work/browser-tests/gamma-screen-cases.mjs': ['gamma'],
      })
    }))

  it('classifies full roots, scoped graphs with shared deps and cycles', () =>
    fixture(async (root) => {
      const caseSuites = await caseModuleSuites(root, suites)
      const index = toolingIndex(root, caseSuites)

      // full: runner roots + direct imports of runner + material + nested closure
      for (const path of [
        'work/browser-tests/material-screen-matrix-e2e.mjs',
        'tests/quality/compare-screen-matrix.mjs',
        'tests/quality/visual/matrix-plan.mjs',
        'work/browser-tests/alpha-screen-cases.mjs',
        'work/browser-tests/dynamic-only.mjs',
        'work/browser-tests/material-screen-cases.mjs',
        'work/browser-tests/shared.mjs',
        'work/browser-tests/material-only.mjs',
      ]) {
        expect(index.full.has(path), path).toBe(true)
        expect(classifyTooling(path, index), path).toBe('full')
      }

      // beta is scoped; cycle and missing import stay out of full
      expect(index.full.has('work/browser-tests/beta-screen-cases.mjs')).toBe(
        false,
      )
      expect(
        classifyTooling('work/browser-tests/beta-screen-cases.mjs', index),
      ).toEqual(['beta'])
      expect(
        classifyTooling('work/browser-tests/beta-cycle-a.mjs', index),
      ).toEqual(['beta'])
      expect(
        classifyTooling('work/browser-tests/beta-cycle-b.mjs', index),
      ).toEqual(['beta'])
      expect(index.full.has('work/browser-tests/missing-import.mjs')).toBe(
        false,
      )
      expect(
        index.suitesByFile.has('work/browser-tests/missing-import.mjs'),
      ).toBe(false)
      expect(
        index.full.has('work/browser-tests/node_modules/private.mjs'),
      ).toBe(false)
      expect(
        index.suitesByFile.has('work/browser-tests/node_modules/private.mjs'),
      ).toBe(false)
      expect(index.suitesByFile.has('work/browser-tests/shared.mjs')).toBe(
        false,
      )

      // unscoped gamma module is reachable, but not full
      expect(
        classifyTooling('work/browser-tests/gamma-screen-cases.mjs', index),
      ).toEqual(['gamma'])
      // an unrelated module keeps the neutral fallback
      expect(classifyTooling('work/browser-tests/nested.mjs', index)).toBe(
        'neutral',
      )
    }))

  it('shared scoped dependency maps to every suite that reaches it')
  fixture(async (root) => {
    const suiteMap = {
      left: ['left-case'],
      right: ['right-case'],
      beta: ['beta-case'],
    }
    write(
      root,
      'work/browser-tests/left-screen-cases.mjs',
      `
        import './scoped-shared.mjs'
        export const leftCases = ['left-case']
      `,
    )
    write(
      root,
      'work/browser-tests/right-screen-cases.mjs',
      `
        import './scoped-shared.mjs'
        export const rightCases = ['right-case']
      `,
    )
    write(root, 'work/browser-tests/scoped-shared.mjs', `export const s = 1\n`)
    const caseSuites = await caseModuleSuites(root, suiteMap)
    const index = toolingIndex(root, caseSuites)
    expect(
      [
        ...classifyTooling('work/browser-tests/scoped-shared.mjs', index),
      ].sort(),
    ).toEqual(['left', 'right'])
    expect(
      classifyTooling('work/browser-tests/left-screen-cases.mjs', index),
    ).toEqual(['left'])
    expect(
      classifyTooling('work/browser-tests/right-screen-cases.mjs', index),
    ).toEqual(['right'])
  })
})
