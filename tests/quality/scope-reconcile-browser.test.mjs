import { describe, expect, it } from 'vitest'
import { reconcileScope } from './scope-reconcile.mjs'

const active = {
  role: 'active_source',
  control: 'vitest',
  owner: 'ui',
  evidence: 'tests/quality/contract.test.mjs',
}

describe('typed browser sources', () => {
  const source = 'src/browser/new.mts'
  const served = {
    role: 'generated_reproducible',
    owner: 'ui',
    evidence: source,
  }
  const typed = {
    root: '/checkout',
    historical: { 'web/old.mjs': { role: 'active_source', control: 'vitest' } },
    tracked: ['web/old.mjs', 'web/new.mjs', source, 'src/browser/data.d.mts'],
    selected: ['web/old.mjs', 'web/new.mjs'],
    current: {
      [source]: { ...active, control: 'emitted' },
      'web/new.mjs': served,
    },
  }

  it('accepts a source whose served module is generated and measured', () => {
    const result = reconcileScope(typed)

    expect(result.ok).toBe(true)
    expect(result.supplementalSelection).toEqual(['web/new.mjs'])
    expect(result.otherProof).toEqual([{ path: source, control: 'emitted' }])
  })

  it('requires coverage at the tracked generated path once it moves', () => {
    const generated = 'generated/web/new.mjs'
    const relocated = {
      ...typed,
      tracked: ['web/old.mjs', generated, source],
      selected: ['web/old.mjs', generated],
      current: { [source]: typed.current[source], [generated]: served },
    }

    expect(reconcileScope(relocated).ok).toBe(true)
    expect(
      reconcileScope({ ...relocated, selected: typed.selected })
        .unservedSources,
    ).toEqual([source])
  })

  it('requires each source in the registry and only there as emitted', () => {
    expect(
      reconcileScope({ ...typed, current: { 'web/new.mjs': served } })
        .absentRegistry,
    ).toEqual([
      { path: source, hint: 'possible_active_source', selected: false },
    ])

    for (const current of [
      { ...typed.current, [source]: active },
      { [source]: typed.current[source], 'web/new.mjs': typed.current[source] },
    ])
      expect(reconcileScope({ ...typed, current }).invalidCurrent).toHaveLength(
        1,
      )
  })

  it('refuses a served module that is absent, hand written or unmeasured', () => {
    for (const change of [
      { selected: ['web/old.mjs'] },
      { current: { ...typed.current, 'web/new.mjs': active } },
      {
        tracked: ['web/old.mjs', source],
        selected: ['web/old.mjs'],
        current: { [source]: typed.current[source] },
      },
    ])
      expect(reconcileScope({ ...typed, ...change })).toMatchObject({
        ok: false,
        unservedSources: [source],
      })
  })
})
