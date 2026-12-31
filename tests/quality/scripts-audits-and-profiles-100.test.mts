import { required } from '../../src/browser/required-value.mts'
import nodeFs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

import type {
  AuditPatch,
  AuditFileSystem,
  OutputFiles,
  ProfileResult,
} from './scripts-audits-and-profiles-100.test.types.mts'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const originalArgv = process.argv

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('../../docs/ui-audit/component-needs.mjs')
  vi.doUnmock('../../src/utils/game-component-registry.mts')
  vi.doUnmock('../../scripts/era-bridge/resources.mjs')
  vi.restoreAllMocks()
})

it('covers audit-ui-components happy path and all validation failure guards', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

  const runAudit = async (patch: AuditPatch = {}) => {
    const writes: OutputFiles = []

    vi.resetModules()
    vi.doMock('../../docs/ui-audit/component-needs.mjs', () => ({
      components: patch.components || [
        ['comp-a', 'Comp A', 'Comp A EN', 'compose', 'Spec A'],
        ['comp-b', 'Comp B', 'Comp B EN', 'mui', 'Spec B'],
        ['comp-c', 'Comp C', 'Comp C EN', 'mui', 'Spec C'],
      ],
      screenNeeds: patch.screenNeeds || {
        scr1: ['cat', ['comp-a', 'comp-b']],
      },
      variantLabelsEn: patch.variantLabelsEn || { scr1: ['Main'] },
      specificationsEn: patch.specificationsEn || { 'comp-b': 'Spec B EN' },
      additionalScreens: [],
    }))
    vi.doMock('../../src/utils/game-component-registry.mts', () => ({
      gameComponentRegistry: patch.registry || {
        'comp-a': ['CompA', 'src/ui/game/comp-a.jsx'],
      },
    }))
    vi.doMock('node:fs', async (importOriginal) => ({
      ...(await importOriginal<typeof import('node:fs')>()),
      default: {
        readFileSync: (file: string | URL) => {
          const text = String(file)

          if (text === 'docs/ui-audit/inventory.json') {
            return JSON.stringify({
              screens: [
                {
                  id: 'scr1',
                  source: 'web/scr1.mjs',
                  kind: 'screen',
                  variants: ['Base'],
                },
              ],
            })
          }

          if (text === 'src/ui/game/comp-a.jsx') {
            return (
              patch.compSource ?? 'export function CompA() { return <Box /> }'
            )
          }

          if (text.startsWith('src/')) return 'export const ok = 1'

          return 'export function render() {\nconst node = document.createElement("div")\nreturn "<button>Go</button>"\n}\n'
        },
        writeFileSync: (target, body) => writes.push([String(target), body]),
      } satisfies AuditFileSystem,
    }))
    await import('../../scripts/audit-ui-components.mjs')

    return writes
  }

  expect(await runAudit()).toHaveLength(2)
  expect(logSpy).toHaveBeenCalled()

  await expect(
    runAudit({ registry: { unknown: ['X', 'src/ui/game/comp-a.jsx'] } }),
  ).rejects.toThrow(/Unknown implementation/)
  await expect(
    runAudit({ compSource: 'export const nope = 1' }),
  ).rejects.toThrow(/Missing implementation/)
  await expect(
    runAudit({ compSource: 'export function CompA() { return <button /> }' }),
  ).rejects.toThrow(/Use MUI components/)
  await expect(runAudit({ screenNeeds: {} })).rejects.toThrow(
    /Missing composition review/,
  )
  await expect(runAudit({ variantLabelsEn: { scr1: [] } })).rejects.toThrow(
    /Missing variant translations/,
  )
  await expect(
    runAudit({ screenNeeds: { scr1: ['cat', ['missing-id']] } }),
  ).rejects.toThrow(/Unknown component/)
  await expect(
    runAudit({
      screenNeeds: { scr1: ['cat', ['comp-a']], stale: ['cat', ['comp-a']] },
    }),
  ).rejects.toThrow(/Stale screen/)
})

it('covers audit/ui-languages AST scanning, FR/EN findings, and CLI exit code', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const scriptPath = path.resolve(repoRoot, 'scripts/audit/ui-languages.mjs')

  const runLangAudit = async (sampleSource: string, asCli = false) => {
    process.exitCode = undefined

    const realRead = nodeFs.readFileSync.bind(nodeFs)

    vi.resetModules()
    vi.doMock('node:fs', () => ({
      default: {
        readdirSync: (dir: string | URL) => {
          const text = String(dir)

          if (text.endsWith('/web')) {
            return [
              { name: 'sub', isDirectory: () => true },
              { name: 'sample.jsx', isDirectory: () => false },
              { name: 'skip-data.mjs', isDirectory: () => false },
            ]
          }

          if (text.endsWith('/sub')) {
            return [{ name: 'nested.mjs', isDirectory: () => false }]
          }

          return []
        },
        readFileSync: (file: string | URL, encoding: BufferEncoding) => {
          const text = String(file)

          if (text.endsWith('i18n-dictionary.json')) return '{}'

          if (text.endsWith('i18n-aliases.json')) return '{}'

          if (text.endsWith('sample.jsx')) return sampleSource

          if (text.endsWith('nested.mjs')) return 'export const ok = "ok"\n'

          return realRead(file, encoding)
        },
      },
    }))
    process.argv = [
      required(originalArgv[0], 'runtime path'),
      asCli ? scriptPath : 'other.mjs',
    ]

    return import('../../scripts/audit/ui-languages.mjs')
  }

  const richSource = [
    'const short = "ab"',
    'const cssClass = ".mobile-nav"',
    'const kebab = "hero-card-item"',
    'const dup1 = "Choisis une créature"',
    'const dup2 = "Choisis une créature"',
    'const enText = "Choose your hero"',
    'const tpl = `Bonjour ${dup1}`',
    'export const view = <div>Votre armée</div>',
  ].join('\n')

  const mod = await runLangAudit(richSource, false)
  const report: { findings: { language: string }[] } = mod.auditUILanguages()

  expect(report.findings.some((item) => item.language === 'en')).toBe(true)
  expect(report.findings.some((item) => item.language === 'fr')).toBe(true)

  await runLangAudit(richSource, true)

  expect(process.exitCode).toBe(1)

  await runLangAudit('export const empty = `ok`\n', true)

  expect(process.exitCode).toBeUndefined()
  expect(logSpy).toHaveBeenCalled()
})

function readProfileFixture(file: string | URL): string | Buffer {
  const text = String(file)

  if (text.endsWith('castle.json')) {
    return JSON.stringify({
      pikeman: {
        abilities: {
          a1: {
            type: 'FLYING',
            val: 1,
            subtype: 'air',
            addInfo: 2,
            effectRange: 'ALL',
            valueType: 'BASE',
            limiters: ['L'],
            propagator: 'P',
          },
          a2: null,
        },
      },
      'core:archer': { abilities: { a3: { type: 'SHOOTER' } } },
    })
  }

  if (text.endsWith('mod.json')) {
    return JSON.stringify(
      text.endsWith('mod/goonk/mod.json')
        ? { creatures: ['creatures/unit', 'creatures/unit.json'] }
        : {},
    )
  }

  if (text.endsWith('unit.json')) {
    return JSON.stringify({
      'core:pikeman': { abilities: { a1: { val: 2 } } },
      extra: {},
    })
  }

  if (text.endsWith('off.json')) {
    return JSON.stringify({
      bolt: {
        index: 0,
        flags: { damage: true },
        levels: { base: { battleEffects: { d: { type: 'core:damage' } } } },
      },
      spark: { index: 0, flags: { damage: true }, levels: {} },
      bless: { index: 0, flags: {} },
    })
  }

  if (text.endsWith('gameConfig.json')) {
    return JSON.stringify({
      settings: {
        combat: {
          attackPointDamageFactor: 0.05,
          attackPointDamageFactorCap: 3,
          defensePointDamageFactor: 0.025,
          defensePointDamageFactorCap: 0.7,
          goodMoraleChance: [1, 2],
          badMoraleChance: [1, 2],
          moraleDiceSize: 24,
        },
      },
    })
  }

  return Buffer.from('lod')
}

async function runProfilesBuilder({
  missingResource = false,
  asCli = false,
} = {}): Promise<ProfileResult> {
  const scriptPath = path.resolve(
    repoRoot,
    'scripts/build-creature-combat-profiles.mjs',
  )
  const writes: OutputFiles = []

  vi.resetModules()
  vi.doMock('../../scripts/era-bridge/resources.mjs', () => ({
    readEraArchive: () => ({
      extract: () => {
        const cols = Array.from({ length: 35 }, () => '0')

        cols[2] = '5'
        cols[11] = '10'
        cols[12] = '20'
        cols[13] = '30'
        cols[14] = '40'
        cols[15] = '50'

        return Buffer.from(`header\n${cols.join('\t')}\n`, 'latin1')
      },
    }),
  }))
  vi.doMock('node:fs', () => ({
    default: {
      readdirSync: (dir: string | URL) => {
        const text = String(dir)

        if (text.endsWith('config/creatures'))
          return ['castle.json', 'readme.txt']

        if (text.endsWith('config/spells')) return ['off.json', 'skip.txt']

        if (text.endsWith('content'))
          return missingResource ? [] : ['Creatures']

        if (text.endsWith('Creatures')) return ['unit.json']

        return ['content']
      },
      readFileSync: readProfileFixture,
      writeFileSync: (target: string | URL, body: string) =>
        writes.push([String(target), body]),
    },
  }))
  process.argv = [
    required(originalArgv[0], 'runtime path'),
    asCli ? scriptPath : 'other.mjs',
  ]

  const mod = await import('../../scripts/build-creature-combat-profiles.mjs')

  return { mod, writes }
}

it('covers build-creature-combat-profiles merging, abilities, spells, missing resource, and CLI', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const { mod, writes } = await runProfilesBuilder()
  const stats = mod.buildCreatureCombatProfiles()

  expect(stats).toEqual({ creatures: 3, damageSpells: 1 })

  if (writes[0] === undefined) {
    throw new Error('Missing profile file')
  }

  expect(writes[0][1]).toContain('creatureCombatProfiles')

  await runProfilesBuilder({ asCli: true })

  expect(logSpy).toHaveBeenCalled()

  const failing = await runProfilesBuilder({ missingResource: true })

  expect(() => failing.mod.buildCreatureCombatProfiles()).toThrow(
    /Missing resource/,
  )
})
