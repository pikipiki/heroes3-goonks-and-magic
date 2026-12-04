import { expect, it } from 'vitest'
import {
  AmethystCompilationError,
  compileAmethystCreature,
  parseAmethystCreature,
} from '../../scripts/era-bridge/amethyst.mjs'

it('parses Amethyst cfg files with comments, BOM, ranges and diagnostics', () => {
  expect(() => parseAmethystCreature(123)).toThrow(TypeError)
  expect(() => parseAmethystCreature('', { source: '' })).toThrow(TypeError)

  const parsed = parseAmethystCreature(
    [
      '\uFEFF; comment',
      '# hash',
      '// slash',
      '',
      'malformed',
      '=missingKey',
      'missingVal=',
      '1BadKey=5',
      'Level=2',
      'Level=3',
      'Town=abc',
      'Hate0005=2000',
      'CustomKey=ok',
    ].join('\r\n'),
    { source: 'unit.cfg' },
  )
  const codes = parsed.diagnostics.map((item) => item.code)
  expect(codes).toEqual([
    'MALFORMED_PROPERTY',
    'MALFORMED_PROPERTY',
    'MALFORMED_PROPERTY',
    'INVALID_PROPERTY_NAME',
    'DUPLICATE_PROPERTY',
    'INVALID_INTEGER',
    'OUT_OF_RANGE',
  ])
  expect(new AmethystCompilationError(parsed.diagnostics).name).toBe(
    'AmethystCompilationError',
  )
})

it('compiles built-in properties', () => {
  const compiled = compileAmethystCreature(
    [
      'Level=3',
      'Town=0',
      'Hate0007=25',
      'StrikeAndReturn=1',
      'RegenerationHitPoints=40',
      'RegenerationChance=100',
    ].join('\n'),
    {
      resolveTown: () => 'core:castle',
      resolveCreature: () => 'core:archer',
    },
  )
  expect(compiled.definition.level).toBe(4)
  expect(compiled.definition.faction).toBe('core:castle')
  expect(compiled.definition.abilities.amethyst_Hate0007.val).toBe(25)
  expect(compiled.definition.abilities.amethystRegeneration.val).toBe(40)
})

it('handles invalid inputs, resolver failures and regeneration errors', () => {
  expect(() => compileAmethystCreature(null)).toThrow(TypeError)
  expect(() =>
    compileAmethystCreature({ entries: [{}], diagnostics: [] }),
  ).toThrow(TypeError)
  expect(() =>
    compileAmethystCreature(parseAmethystCreature('Level=1\nLevel=2\n')),
  ).toThrow(AmethystCompilationError)
  expect(() =>
    compileAmethystCreature({
      source: 'fallback.cfg',
      entries: [{ key: 'Town', rawValue: '0', source: '', line: 1 }],
      diagnostics: [],
    }),
  ).toThrow(AmethystCompilationError)
  expect(() =>
    compileAmethystCreature({
      entries: [
        { key: 'Level', rawValue: '1', source: 'a.cfg', line: 1 },
        { key: 'Level', rawValue: '99', source: 'a.cfg', line: 2 },
      ],
      diagnostics: [{ source: 'a.cfg', line: 9, code: 'OTHER', message: 'm' }],
    }),
  ).toThrow(AmethystCompilationError)
  expect(() =>
    compileAmethystCreature(
      {
        entries: [{ key: 'Town', rawValue: '0', source: '', line: 1 }],
        diagnostics: [],
      },
      { contracts: [null] },
    ),
  ).toThrow(AmethystCompilationError)
  expect(() => compileAmethystCreature('Hate0007=10')).toThrow(
    /MISSING_RESOLVER/,
  )

  expect(() => compileAmethystCreature('Town=0')).toThrow(/MISSING_RESOLVER/)
  expect(() =>
    compileAmethystCreature('Town=0', { resolveTown: () => '' }),
  ).toThrow(/UNRESOLVED_IDENTIFIER/)
  expect(() =>
    compileAmethystCreature('Town=0', {
      resolveTown: () => {
        throw new Error('boom')
      },
    }),
  ).toThrow(/RESOLVER_FAILED/)
  expect(() => compileAmethystCreature('StrikeAndReturn=0')).toThrow(
    /UNSUPPORTED_SEMANTICS/,
  )
  expect(() => compileAmethystCreature('RegenerationHitPoints=10')).toThrow(
    /INCOMPLETE_REGENERATION/,
  )
  expect(() => compileAmethystCreature('RegenerationChance=100')).toThrow(
    /INCOMPLETE_REGENERATION/,
  )
  expect(() =>
    compileAmethystCreature('RegenerationHitPoints=10\nRegenerationChance=50'),
  ).toThrow(/UNSUPPORTED_SEMANTICS/)
  expect(() =>
    compileAmethystCreature('Level=1', { contracts: 'bad' }),
  ).toThrow(TypeError)
})

it('executes valid evidence contracts and merges nested JSON patches', () => {
  const result = compileAmethystCreature('Alpha=10\nBeta=20\n', {
    contracts: [
      {
        name: 'unused-contract',
        evidence: ['ref1'],
        keys: ['Gamma'],
        compile() {},
      },
      {
        name: 'alpha-beta',
        evidence: ['ref2'],
        keys: ['Alpha', 'Beta'],
        compile(ctx) {
          const val = ctx.integer('Alpha', { min: 0, max: 100 })
          ctx.emit({
            keys: ['Alpha'],
            operation: 'emit alpha',
            definition: {
              nested: {
                count: val,
                flag: true,
                empty: null,
                list: ['a', 1],
              },
            },
          })
          ctx.emit({
            keys: ['Beta'],
            operation: 'emit beta',
            definition: { nested: { extra: ctx.integer('Beta') } },
          })
        },
      },
    ],
  })
  expect(result.definition.nested).toEqual({
    count: 10,
    flag: true,
    empty: null,
    list: ['a', 1],
    extra: 20,
  })
})

it('rejects invalid, overlapping, async, malformed and conflicting evidence contracts', () => {
  let leakedCtx = null
  const badContracts = [
    null,
    {
      name: 'dup',
      evidence: ['e1'],
      keys: ['Level'],
      compile() {},
    },
    {
      name: 'dup',
      evidence: ['e1'],
      keys: ['Extra'],
      compile() {},
    },
    {
      name: 'overlap',
      evidence: ['e1'],
      keys: ['Level'],
      compile() {},
    },
    {
      name: 'async-adapter',
      evidence: ['e1'],
      keys: ['AsyncKey'],
      compile(ctx) {
        leakedCtx = ctx
        return Promise.reject(new Error('late'))
      },
    },
    {
      name: 'reject-adapter',
      evidence: ['e1'],
      keys: ['RejectKey'],
      compile(ctx) {
        ctx.reject('RejectKey', 'unsupported reason')
      },
    },
    {
      name: 'bad-bounds',
      evidence: ['e1'],
      keys: ['BoundsKey'],
      compile(ctx) {
        ctx.integer('BoundsKey', { min: 5, max: 1 })
      },
    },
    {
      name: 'bad-reject',
      evidence: ['e1'],
      keys: ['EmptyReject'],
      compile(ctx) {
        ctx.reject('EmptyReject', '  ')
      },
    },
  ]

  let caught = null
  try {
    compileAmethystCreature(
      [
        'Level=1',
        'AsyncKey=1',
        'RejectKey=1',
        'BoundsKey=1',
        'EmptyReject=1',
        'UnclaimedKey=1',
      ].join('\n'),
      { contracts: badContracts },
    )
  } catch (err) {
    caught = err
  }
  expect(caught).toBeInstanceOf(AmethystCompilationError)
  expect(() => leakedCtx.integer('AsyncKey')).toThrow(/synchronously/)
})

it('rejects invalid emit calls, non-JSON patches and conflicting merge outputs', () => {
  const cases = [
    (ctx) => ctx.emit({ keys: [], operation: 'op', definition: { one: 1 } }),
    (ctx) =>
      ctx.emit({ keys: ['Other'], operation: 'op', definition: { one: 1 } }),
    (ctx) =>
      ctx.emit({ keys: ['One'], operation: ' ', definition: { one: 1 } }),
    (ctx) => ctx.emit({ keys: ['One'], operation: 'op', definition: {} }),
    (ctx) =>
      ctx.emit({
        keys: ['One'],
        operation: 'op',
        definition: { bad: new Date() },
      }),
    (ctx) =>
      ctx.emit({
        keys: ['One'],
        operation: 'op',
        definition: { constructor: 1 },
      }),
    (ctx) => {
      ctx.emit({ keys: ['One'], operation: 'op', definition: { clash: 1 } })
      ctx.emit({ keys: ['One'], operation: 'op2', definition: { other: 2 } })
    },
    (ctx) => {
      ctx.emit({ keys: ['One'], operation: 'op', definition: { clash: 1 } })
      ctx.emit({ keys: ['Two'], operation: 'op2', definition: { clash: 2 } })
    },
    (ctx) => {
      ctx.emit({ keys: ['One'], operation: 'op', definition: { clash: 1 } })
      ctx.emit({
        keys: ['Two'],
        operation: 'op2',
        definition: { clash: { nested: 2 } },
      })
    },
  ]

  for (const runner of cases) {
    expect(() =>
      compileAmethystCreature('One=1\nTwo=2\n', {
        contracts: [
          {
            name: 'test-emit',
            evidence: ['e1'],
            keys: ['One', 'Two'],
            compile: runner,
          },
        ],
      }),
    ).toThrow(AmethystCompilationError)
  }
})
