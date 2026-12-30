import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const checkout = vi.hoisted<{ repository: string; files: string[] }>(() => ({
  repository: '',
  files: [],
}))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: ([, , , folder]: readonly [string, string, string, string]): string =>
    checkout.files.filter((file) => file.startsWith(folder)).join('\0'),
}))

const { reportWritingRules, writingBaseline, writingProblems } =
  await import('./writing-rules.mjs')

const source = 'src/browser/scene.mts'
const tidySource = 'src/browser/tidy.mts'
const component = 'src/components/Scene.tsx'
const hook = 'src/hooks/useScene.ts'

const rulesOf: (code: string, file?: string) => (string | null)[] = (
  code,
  file = source,
) => writingProblems(code, file).map(({ ruleId }) => ruleId)

const writeReference: (counts: Readonly<Record<string, number>>) => void = (
  counts,
) =>
  writeFileSync(checkout.repository + writingBaseline, JSON.stringify(counts))

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'writing-rules-')) + '/'
  checkout.files = [source, 'src/browser/scene.d.mts', 'src/Scene.test.tsx']
  mkdirSync(checkout.repository + 'tests/quality', { recursive: true })
  mkdirSync(checkout.repository + 'src/browser', { recursive: true })

  for (const file of checkout.files)
    writeFileSync(checkout.repository + file, 'if (open) close()\n')

  checkout.files.push(tidySource)
  writeFileSync(checkout.repository + tidySource, 'close()\n')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it.each([
  ["const text = () => 'Choisis une troupe'"],
  ["const text = () => 'déjà prêt'"],
  ['const text = (name: string) => `Attaque de ${name}`'],
  ["const text = () => '<b>waiting</b>'"],
  ["const text = () => translate('Fermer')"],
  ["const text = () => translator()('Fermer')"],
  ["const styles = () => ({ fontFamily: 'Choisis une troupe' })"],
  ["const mark = () => { props['data-ui-tooltip'] = 'Choisis une troupe' }"],
])('asks for a message instead of the words in %s', (code) => {
  expect(rulesOf(code)).toContain('goonk/writtenWords')
})

it.each([
  ["const close = (key: string): boolean => key === 'Escape'"],
  ["const kind = (): string => 'campaign.title'"],
  ["const fail = (): never => { throw new Error('Scene is missing') }"],
  ["const warn = (): void => console.warn('Scene is missing')"],
  ["import { scene } from './Scene of the day.mjs'"],
  ["type Side = 'Left' | 'Right'"],
  ["const ranks = (): object => ({ 'Spell effect': 8 })"],
  ["const font = (): object => ({ fontFamily: 'Georgia,serif' })"],
  ["const mark = (): void => { props['data-mui-component'] = 'IconButton' }"],
])('accepts the technical text in %s', (code) => {
  expect(rulesOf(code)).toEqual([])
})

it.each([
  ['const Scene = (): Node => <p>waiting</p>', 1],
  ['const Scene = (): Node => <p title="next turn" />', 1],
  ['const Scene = (): Node => <p className="Scene shown">{text}</p>', 0],
  ['const Scene = (): Node => <p>✕ {text}</p>', 0],
])('reads the words of the component %s', (code, count) => {
  expect(rulesOf(code, component)).toHaveLength(count)
})

it.each([
  ['const LARGEST_SCENE = 12', source, []],
  ['export const largestScene = 12', source, ['goonk/constantNames']],
  ['const sceneNames = [`one`, -2, A + 1]', source, ['goonk/constantNames']],
  ["const names = new Set(['one'])", source, ['goonk/constantNames']],
  ['const sizes = Object.freeze({ hall: 1 })', source, ['goonk/constantNames']],
  [
    'const sizes = { hall: 1 } satisfies Sizes',
    source,
    ['goonk/constantNames'],
  ],
  ['const listeners = new Set()', source, []],
  ['const scene = createScene(1)', source, []],
  ['let largestScene = 12', source, []],
  ['const { size } = scene', source, []],
  ['const run = (): void => { const size = 3 }', source, []],
  ['function actionScene(): void {}', source, []],
  ['function ActionScene(): void {}', source, ['goonk/functionNames']],
  ['const action_scene = (): void => {}', source, ['goonk/functionNames']],
  ['function SceneEditor(): Node { return null }', component, []],
  ['export function useScene(): void {}', hook, []],
  ['export function readScene(): void {}', hook, ['goonk/hookNames']],
  ['export function readScene(): void {}', source, []],
])('checks the names in %s', (code, file, expected) => {
  expect(rulesOf(code, file)).toEqual(expected)
})

it.each([
  ['class sceneManager {}', '@typescript-eslint/naming-convention'],
  ['interface sceneAction {}', '@typescript-eslint/naming-convention'],
  ['type sceneAction = string', '@typescript-eslint/naming-convention'],
  ['if (open) close()', 'curly'],
  [
    'export const read = () => scene',
    '@typescript-eslint/explicit-function-return-type',
  ],
  [
    "import { Scene } from './scene.mjs'\nexport const read = (scene: Scene): void => {}",
    '@typescript-eslint/consistent-type-imports',
  ],
])('refuses %s', (code, rule) => {
  expect(rulesOf(code)).toEqual([rule])
})

it('keeps every import type together after the others', () => {
  const values = "import { load } from './load.mjs'\n"
  const types = "import type { Scene } from './scene.mjs'\n"

  expect(rulesOf(values + types + types.replace('Scene', 'Hero'))).toEqual([])
  expect(rulesOf(types + values)).toEqual(['goonk/groupedTypeImports'])
  expect(rulesOf("import { load, type Scene } from './scene.mjs'")).toEqual([
    'goonk/groupedTypeImports',
  ])
})

it('refuses a source it cannot read', () => {
  expect(() => writingProblems('const =', source)).toThrow(source)
})

it('blocks a new problem in typed sources and lowers the reference', () => {
  writeReference({})

  expect(reportWritingRules([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `${source} curly: 1 writing rule problems, 0 allowed`,
  )

  writeReference({ [`${source} curly`]: 2 })

  expect(reportWritingRules(['--prune-suppressions'], undefined)).toBe(0)
  expect(
    JSON.parse(readFileSync(checkout.repository + writingBaseline, 'utf8')),
  ).toEqual({ [`${source} curly`]: 1 })
})

it('checks the tools of tests/quality without their technical messages', () => {
  const tool = 'tests/quality/scene.mts'

  expect(rulesOf("throw new Missing('Choisis une troupe')", tool)).toEqual([])
  expect(rulesOf('if (open) close()', tool)).toEqual(['curly'])
})
