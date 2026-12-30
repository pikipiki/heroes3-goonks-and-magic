import { describe, expect, it } from 'vitest'
import {
  baselineEntries,
  javascriptScope,
  reconcileScope,
} from './scope-reconcile.mjs'

import type { ScopeCoverageRow } from './scope-reconcile.mjs'

it('derives migration candidates from tracked roles and excludes immutable evidence', () => {
  const paths = [
    'scripts/archive.mjs',
    'scripts/current.mjs',
    'tests/new.test.mts',
    'tests/legacy.test.mjs',
  ]
  const opening = {
    'scripts/archive.mjs': { role: 'historical_evidence' },
    'scripts/current.mjs': { role: 'active_source', control: 'vitest' },
    'tests/legacy.test.mjs': { role: 'active_test' },
  }
  const scope = javascriptScope(paths, opening, {})

  expect(scope.active_source).toEqual(['scripts/current.mjs'])
  expect(scope.active_test).toEqual(['tests/legacy.test.mjs'])
  expect(scope.historical_evidence).toEqual(['scripts/archive.mjs'])
  expect(() =>
    javascriptScope([...paths, 'tests/unclassified.mjs'], opening, {}),
  ).toThrow('tests/unclassified.mjs')
  expect(() =>
    javascriptScope(paths, opening, {
      'scripts/archive.mjs': {
        role: 'removed',
        owner: 'migration',
        evidence: 'unverified removal',
      },
    }),
  ).toThrow('invalid inventory')
})

const root = '/checkout'
const active = {
  role: 'active_source',
  control: 'vitest',
  owner: 'ui',
  evidence: 'tests/quality/contract.test.mjs',
}
const complete = Object.fromEntries(
  ['lines', 'statements', 'functions', 'branches'].map((metric) => [
    metric,
    { total: 1, covered: 1, pct: 100 },
  ]),
)
const baseline =
  'path,extension,area,sha256,bytes,disposition\nweb/old.mjs,.mjs,web,123,1,active_source\n'
const historical = baselineEntries(baseline)
const base = {
  root,
  tracked: ['web/old.mjs', 'web/new.mjs'],
  historical,
  current: { 'web/new.mjs': active },
  selected: ['web/old.mjs'],
  report: {
    '/checkout/web/old.mjs': complete,
    '/checkout/web/new.mjs': complete,
  },
}

describe('G0 reconciliation', () => {
  it('rejects omission even when the new module already has full measurement', () => {
    const result = reconcileScope(base)

    expect(result.ok).toBe(false)
    expect(result.missingSelection).toEqual(['web/new.mjs'])
    expect(reconcileScope({ ...base, selected: [...base.tracked] }).ok).toBe(
      true,
    )
    expect(historical).toEqual(baselineEntries(baseline))
  })
  it('reports unexplained additions without categorizing by pathname', () => {
    const result = reconcileScope({
      ...base,
      current: {},
      tracked: [...base.tracked, 'tests/new.test.mjs', 'scripts/tool.mjs'],
    })

    expect(result.absentRegistry).toEqual([
      { path: 'scripts/tool.mjs', hint: 'tool_or_evidence', selected: false },
      { path: 'tests/new.test.mjs', hint: 'test_or_fixture', selected: false },
      { path: 'web/new.mjs', hint: 'possible_active_source', selected: false },
    ])
  })
  it('requires explicit removal/rename and accepts documented generated output', () => {
    const renamed = {
      ...base,
      tracked: ['web/new.mjs', 'web/generated.mjs'],
      selected: ['web/new.mjs'],
    }

    expect(reconcileScope(renamed).staleRegistry).toEqual(['web/old.mjs'])
    expect(
      reconcileScope({
        ...renamed,
        current: {
          ...base.current,
          'web/old.mjs': {
            role: 'removed',
            owner: 'ui',
            evidence: 'renamed to web/new.mjs',
          },
          'web/generated.mjs': {
            role: 'generated_reproducible',
            owner: 'ui',
            evidence: 'scripts/generate.mjs',
          },
        },
      }).ok,
    ).toBe(true)
  })
  it('fails missing or partial coverage and isolates native proof without weakening Vitest', () => {
    const configured = { ...base, selected: [...base.tracked] }

    expect(
      reconcileScope({ ...configured, report: {} }).missingMeasurement,
    ).toEqual(base.tracked.slice().sort())

    const broken = { ...complete, branches: { total: 2, covered: 1, pct: 50 } }

    expect(
      reconcileScope({
        ...configured,
        report: { ...base.report, '/checkout/web/new.mjs': broken },
      }).incompleteMeasurement,
    ).toEqual([{ path: 'web/new.mjs', metric: 'branches' }])

    const native = reconcileScope({
      ...base,
      current: { 'web/new.mjs': { ...active, control: 'native' } },
    })

    expect(native.otherProof).toEqual([
      { path: 'web/new.mjs', control: 'native' },
    ])
  })
})

describe('inventory inputs and role evidence', () => {
  it('rejects malformed or duplicate historical records', () => {
    const header = baseline.split('\n')[0]
    const row = baseline.split('\n')[1]

    if (row === undefined) {
      throw new Error('Expected the historical inventory row')
    }

    expect(() => baselineEntries('invalid-header')).toThrow(
      /historical inventory/,
    )

    for (const index of [0, 1, 2, 3, 4, 5]) {
      const fields = row.split(',')

      fields[index] = ''

      expect(() => baselineEntries(`${header}\n${fields.join(',')}`)).toThrow(
        /inventory row/,
      )
    }

    expect(() => baselineEntries(`${header}\n${row},extra`)).toThrow(
      /inventory row/,
    )
    expect(() => baselineEntries(`${header}\n${row}\n${row}`)).toThrow(
      /inventory row/,
    )
    expect(
      baselineEntries(
        `${header}\nfixtures/sample.mjs,.mjs,fixtures,123,1,active_test`,
      ),
    ).toEqual({
      'fixtures/sample.mjs': { role: 'active_test', control: undefined },
    })
  })

  it('distinguishes candidate roles and ignores paths outside inventory extensions', () => {
    const result = reconcileScope({
      ...base,
      tracked: [
        'misc/item.spec.cjs',
        'misc/sample.config.mjs',
        'src/main.jsx',
        'misc/plain.js',
        'README.md',
      ],
      historical: {},
      current: {},
      selected: ['misc/plain.js'],
      report: undefined,
    })

    expect(result.absentRegistry).toEqual([
      { path: 'misc/item.spec.cjs', hint: 'test_or_fixture', selected: false },
      { path: 'misc/plain.js', hint: 'review', selected: true },
      {
        path: 'misc/sample.config.mjs',
        hint: 'tool_or_evidence',
        selected: false,
      },
      { path: 'src/main.jsx', hint: 'possible_active_source', selected: false },
    ])
    expect(result.coverageReportChecked).toBe(false)
  })
})

describe('registered roles and selection', () => {
  it('rejects invalid current records without changing the historical registry', () => {
    const invalid = {
      'outside.txt': active,
      'misc/null.mjs': null,
      'misc/role.mjs': { ...active, role: 'not_registered' },
      'misc/owner.mjs': { ...active, owner: '' },
      'misc/evidence.mjs': { ...active, evidence: '' },
      'misc/control.mjs': { ...active, control: 'unknown' },
      'misc/inactive.mjs': { ...active, role: 'active_test' },
      'web/old.mjs': {
        role: 'removed',
        owner: 'ui',
        evidence: 'still tracked',
      },
      'misc/removed.mjs': {
        role: 'removed',
        owner: 'ui',
        evidence: 'not historical',
      },
      'misc/untracked.mjs': active,
    }
    const tracked = [...base.tracked, ...Object.keys(invalid).slice(1, 7)]
    const result = reconcileScope({ ...base, tracked, current: invalid })

    expect(result.invalidCurrent).toEqual(Object.keys(invalid).sort())
    expect(result.staleRegistry).toEqual([])
    expect(historical).toEqual(baselineEntries(baseline))
  })

  it('distinguishes removed, generated, inactive and separately validated modules', () => {
    const inactive = {
      role: 'active_test',
      owner: 'quality',
      evidence: 'fixture',
    }
    const result = reconcileScope({
      root,
      tracked: [
        'tool.mjs',
        'generated.mjs',
        'fixture.mjs',
        'facade.mjs',
        'unknown.mjs',
      ],
      historical: {},
      current: {
        'tool.mjs': { ...active, role: 'active_tool' },
        'generated.mjs': { ...inactive, role: 'generated_reproducible' },
        'fixture.mjs': inactive,
        'facade.mjs': { ...active, control: 'facade' },
      },
      selected: [
        'tool.mjs',
        'generated.mjs',
        'fixture.mjs',
        'unknown.mjs',
        'gone.mjs',
      ],
      report: undefined,
    })

    expect(result.staleSelection).toEqual(['gone.mjs'])
    expect(result.selectedForReview).toEqual(['fixture.mjs'])
    expect(result.supplementalSelection).toEqual(['generated.mjs'])
    expect(result.otherProof).toEqual([
      { path: 'facade.mjs', control: 'facade' },
    ])
    expect(result.missingSelection).toEqual([])
  })
})

describe('coverage summary validation', () => {
  const invalidStats = [
    undefined,
    { total: 1.5, covered: 1, pct: 100 },
    { total: 1, covered: 0.5, pct: 100 },
    { total: -1, covered: -1, pct: 100 },
    { total: 2, covered: 1, pct: 100 },
    { total: 1, covered: 1, pct: 99 },
    { total: 0, covered: 0, pct: 100 },
  ]

  it.each(invalidStats)('rejects invalid line measurement %j', (lines) => {
    const result = reconcileScope({
      ...base,
      selected: [...base.tracked],
      report: {
        total: complete,
        ...base.report,
        '/checkout/web/new.mjs': { ...complete, lines },
      },
    })

    expect(result.incompleteMeasurement).toEqual([
      { path: 'web/new.mjs', metric: 'lines' },
    ])
    expect(result.ok).toBe(false)
  })

  it('accepts empty branch and function counts but not empty statement counts', () => {
    const empty = { total: 0, covered: 0, pct: 100 }
    const report: Record<string, ScopeCoverageRow> = {
      ...base.report,
      'web/new.mjs': { ...complete, functions: empty, branches: empty },
    }

    delete report['/checkout/web/new.mjs']

    const configured = { ...base, selected: [...base.tracked], report }

    expect(reconcileScope(configured).ok).toBe(true)

    report['web/new.mjs'] = { ...report['web/new.mjs'], statements: empty }

    expect(reconcileScope(configured).incompleteMeasurement).toEqual([
      { path: 'web/new.mjs', metric: 'statements' },
    ])
  })
})
