import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  exceptionsPath,
  inspectConcealments,
  reviewConcealments,
} from './concealment-review.mts'

const hint = {
  file: 'web/panel.css',
  scope: '.hint',
  declaration: 'opacity: 0',
}
const allowed = { ...hint, reason: 'Read aloud only.' }
const finding = { ...hint, line: 3 }
let root: string

const git: (...args: string[]) => string = (...args) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Quality',
      '-c',
      'user.email=quality@example.invalid',
    ].concat(args),
    { cwd: root, encoding: 'utf8' },
  ).trim()

function save(path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
  git('add', path)
}

function commit(): string {
  git('commit', '-q', '--no-verify', '-m', 'state')

  return git('rev-parse', 'HEAD')
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'goonk-concealment-'))
  git('init', '-q')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
  vi.doUnmock('./concealment-review.mts')
  vi.restoreAllMocks()
  process.exitCode = undefined
})

it('accepts a justified exception and reports a new or repeated concealment', () => {
  expect(reviewConcealments([finding], [allowed], [allowed])).toEqual([])

  const message =
    'web/panel.css:3 .hint conceals UI with opacity: 0. Remove it at its source.'

  expect(reviewConcealments([finding], [], null)).toEqual([message])
  expect(reviewConcealments([finding, finding], [allowed], null)).toEqual([
    message,
  ])
})

it('requires a reason, removes unused exceptions and refuses additions', () => {
  const label = 'web/panel.css .hint opacity: 0'

  for (const reason of [undefined, ' '])
    expect(reviewConcealments([finding], [{ ...hint, reason }], null)).toEqual([
      `${label}: explain this exception.`,
    ])

  expect(reviewConcealments([], [allowed], null)).toEqual([
    `${label}: remove this unused exception.`,
  ])
  expect(reviewConcealments([finding], [allowed], [])).toEqual([
    `${label}: the exception list may only shrink.`,
  ])
})

it('compares the tracked stylesheets with the exceptions of the base commit', () => {
  save('web/panel.css', '.hint { color: red }')
  save('docs/sample.css', '.sample { opacity: 0 }')

  const withoutList = commit()

  save('web/panel.css', '.hint { opacity: 0 }')
  save(exceptionsPath, JSON.stringify([allowed]))

  expect(inspectConcealments(root, withoutList)).toEqual([])

  const withList = commit()

  for (const base of [undefined, '0'.repeat(40), withList])
    expect(inspectConcealments(root, base)).toEqual([])

  save('src/card.css', '.card { opacity: 0 }')

  const card = {
    file: 'src/card.css',
    scope: '.card',
    declaration: 'opacity: 0',
    reason: 'Convenient.',
  }

  save(exceptionsPath, JSON.stringify([allowed, card]))

  expect(inspectConcealments(root, withList)).toEqual([
    'src/card.css .card opacity: 0: the exception list may only shrink.',
  ])
  expect((): unknown => inspectConcealments(root, 'main')).toThrow(
    'QUALITY_BASE requires a full commit hash.',
  )
})

it('follows variables between scripts and stylesheets', () => {
  save('web/panel.css', '.hint { opacity: var(--fade); left: var(--away) }')
  save('web/panel.mjs', "panel.style.setProperty('--fade', '0')")
  save('src/theme.jsx', "export const theme = { opacity: '0' }")
  save('src/tokens.css', ':root { --away: -100vw }')
  save('scripts/build.mjs', "export const theme = { opacity: '0' }")
  save(exceptionsPath, '[]')
  commit()

  const advice = 'Remove it at its source.'

  expect(inspectConcealments(root)).toEqual([
    `src/theme.jsx:1 theme conceals UI with opacity: 0. ${advice}`,
    `web/panel.css:1 .hint conceals UI with opacity: var(--fade). ${advice}`,
    `web/panel.css:1 .hint conceals UI with left: var(--away). ${advice}`,
  ])
})

it('registers script exceptions once, when the base could not read scripts', () => {
  const theme = {
    file: 'src/theme.jsx',
    scope: 'theme',
    declaration: 'opacity: 0',
    reason: 'Native field under its drawing.',
  }

  save(exceptionsPath, '[]')

  const withoutScanner = commit()

  save('src/theme.jsx', "export const theme = { opacity: '0' }")
  save(exceptionsPath, JSON.stringify([theme]))

  expect(inspectConcealments(root, withoutScanner)).toEqual([])

  save('tests/quality/script-concealment.mjs', '')
  save(exceptionsPath, '[]')

  const withScanner = commit()

  save(exceptionsPath, JSON.stringify([theme]))

  expect(inspectConcealments(root, withScanner)).toEqual([
    'src/theme.jsx theme opacity: 0: the exception list may only shrink.',
  ])
})

it.each([
  [[], undefined],
  [['web/panel.css: problem'], 1],
])('turns %j into exit code %s', async (problems, exitCode) => {
  vi.resetModules()

  const inspect = vi.fn(() => problems)

  vi.doMock('./concealment-review.mts', () => ({
    inspectConcealments: inspect,
  }))

  const written = vi
    .spyOn(process.stderr, 'write')
    .mockImplementation(() => true)

  await import('./check-concealment.mts')

  expect(inspect).toHaveBeenCalledOnce()
  expect(written.mock.calls).toEqual(
    problems.map((problem) => [`${problem}\n`]),
  )
  expect(process.exitCode).toBe(exitCode)
})

it('keeps blocking new script exceptions after the scanner migration', () => {
  save('tests/quality/script-concealment.mts', '')
  save(exceptionsPath, '[]')

  const baseline = commit()
  const theme = {
    file: 'src/theme.jsx',
    scope: 'theme',
    declaration: 'opacity: 0',
    reason: 'Existing script scanner.',
  }

  save(theme.file, "export const theme = { opacity: '0' }")
  save(exceptionsPath, JSON.stringify([theme]))

  expect(inspectConcealments(root, baseline)).toEqual([
    'src/theme.jsx theme opacity: 0: the exception list may only shrink.',
  ])
})
