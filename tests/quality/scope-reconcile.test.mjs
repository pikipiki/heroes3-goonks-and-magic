import { describe, expect, it } from 'vitest'
import { baselineEntries, reconcileScope } from './scope-reconcile.mjs'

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
