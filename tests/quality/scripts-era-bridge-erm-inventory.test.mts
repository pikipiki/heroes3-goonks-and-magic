import { expect, it } from 'vitest'
import {
  bindEvents,
  inventoryErm,
  sha256,
} from '../../scripts/era-bridge/compatibility/erm-inventory.mjs'

it('inventories ERM bytes, BOM, caret strings, triggers, post-triggers and diagnostics', () => {
  const source = [
    '  !#DC(X) = 1;',
    'comment text',
    '!?FU(Alpha);',
    '!!VRy1:S1;',
    '!!VRy2:S^multi\n;fake!!FU(Ignored);^;',
    '!!FU(Beta):P;',
    '!!UN:C100/4/1;',
    '!!1:S0;',
    '!$FU(After);',
    '!!SN:E1/2/3;',
    '!!VRy3:S9',
  ].join('\n')
  const withBom = Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    Buffer.from(source, 'utf8'),
  ])

  const result = inventoryErm(withBom, 'sample.erm')

  expect(result.sha256).toBe(sha256(withBom))
  expect(result.triggerCount).toBe(1)
  expect(result.postTriggerCount).toBe(1)
  expect(result.events).toHaveLength(3)

  if (result.events[0] === undefined) {
    throw new Error('Missing result.events[0]')
  }

  expect(result.events[0].kind).toBe('initialization')

  if (result.events[1] === undefined) {
    throw new Error('Missing result.events[1]')
  }

  expect(result.events[1].kind).toBe('trigger')
  expect(result.events[1].receivers).toEqual({ VR: 2, FU: 1, UN: 1, '?': 1 })
  expect(result.events[1].calls).toEqual(['Beta'])
  expect(result.events[1].platformDependencies).toEqual(['windows-memory'])

  if (result.events[2] === undefined) {
    throw new Error('Missing result.events[2]')
  }

  expect(result.events[2].kind).toBe('post-trigger')
  expect(result.events[2].platformDependencies).toEqual([
    'native-call-or-memory-copy',
  ])
  expect(result.diagnostics).toEqual([
    { file: 'sample.erm', line: 12, code: 'unterminated-command' },
  ])

  const noInit = inventoryErm('!?FU(Only);\n!!VRy1:S1;\n', 'only.erm')

  expect(noInit.events).toHaveLength(1)

  if (noInit.events[0] === undefined) {
    throw new Error('Missing noInit.events[0]')
  }

  expect(noInit.events[0].kind).toBe('trigger')

  const emptyTriggers = inventoryErm('plain comment line', 'empty.erm')

  expect(emptyTriggers.events).toHaveLength(1)

  if (emptyTriggers.events[0] === undefined) {
    throw new Error('Missing emptyTriggers.events[0]')
  }

  expect(emptyTriggers.events[0].kind).toBe('initialization')
})

it('binds verified event evidence and rejects stale or incomplete bindings', () => {
  const inv = inventoryErm('!?FU(Test);\n!!VRy1:S1;\n', 'test.erm')
  const target = inv.events[0]

  if (target === undefined) {
    throw new Error('Missing ERM event')
  }

  const resolveFile = (file: string) => ({ file, sha: 'ok' })

  const bound = bindEvents(
    inv.events,
    [
      {
        id: 'b1',
        file: 'test.erm',
        line: target.source.line,
        codeSha256: target.source.codeSha256,
        status: 'partial',
        scope: 'first slice',
        implementation: ['impl.cpp'],
      },
      {
        id: 'b2',
        file: 'test.erm',
        line: target.source.line,
        codeSha256: target.source.codeSha256,
        status: 'partial',
        scope: 'second slice',
        implementation: ['impl2.cpp'],
        evidence: ['ev.json'],
      },
      {
        id: 'b3',
        file: 'test.erm',
        line: target.source.line,
        codeSha256: target.source.codeSha256,
        status: 'validated',
        scope: 'full event',
        implementation: ['impl.cpp'],
        evidence: ['proof.json'],
        wholeEventReviewed: true,
      },
    ],
    resolveFile,
  )

  if (bound[0] === undefined) {
    throw new Error('Missing bound[0]')
  }

  expect(bound[0].status).toBe('validated')
  expect(bound[0].bindings).toHaveLength(3)
})

it('rejects stale, invalid or incomplete event bindings', () => {
  const inv = inventoryErm('!?FU(Test);\n!!VRy1:S1;\n', 'test.erm')
  const target = inv.events[0]

  if (target === undefined) {
    throw new Error('Missing ERM event')
  }

  const resolveFile = (file: string) => ({ file, sha: 'ok' })

  const base = {
    id: 'bad',
    file: 'test.erm',
    line: target.source.line,
    codeSha256: target.source.codeSha256,
    status: 'partial',
    scope: 'scope',
    implementation: ['impl.cpp'],
  }

  expect(() =>
    bindEvents(inv.events, [{ ...base, line: 99 }], resolveFile),
  ).toThrow(/Stale source binding/)
  expect(() =>
    bindEvents(inv.events, [{ ...base, codeSha256: 'wrong' }], resolveFile),
  ).toThrow(/Stale source binding/)
  expect(() =>
    bindEvents(inv.events, [{ ...base, status: 'unknown' }], resolveFile),
  ).toThrow(/Invalid coverage status/)
  expect(() =>
    bindEvents(inv.events, [{ ...base, scope: '' }], resolveFile),
  ).toThrow(/Missing implementation scope/)
  expect(() =>
    bindEvents(inv.events, [{ ...base, implementation: [] }], resolveFile),
  ).toThrow(/Missing implementation scope/)
  expect(() =>
    bindEvents(
      inv.events,
      [
        {
          ...base,
          status: 'validated',
          evidence: [],
          wholeEventReviewed: true,
        },
      ],
      resolveFile,
    ),
  ).toThrow(/Whole-event validation missing/)
  expect(() =>
    bindEvents(
      inv.events,
      [
        {
          ...base,
          status: 'validated',
          evidence: ['proof.json'],
          wholeEventReviewed: false,
        },
      ],
      resolveFile,
    ),
  ).toThrow(/Whole-event validation missing/)
})
