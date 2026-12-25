import { beforeEach, expect, it, vi } from 'vitest'

const listedFiles = vi.hoisted(() => vi.fn<() => string>())
const listSources = vi.hoisted(() =>
  vi.fn(() => ['src/browser/engine/orders.mts']),
)
const report = vi.hoisted(() => vi.fn(() => 0))

vi.mock('./git-quality.mjs', () => ({ git: listedFiles }))
vi.mock('./browser-signals.mjs', () => ({ reportCounts: report }))
vi.mock('./browser-modules.mjs', () => ({
  browserSources: listSources,
}))

const { countByFolder, JAVASCRIPT_BASELINE, reportHandwrittenJavascript } =
  await import('./handwritten-javascript.mts')

beforeEach(() => {
  listedFiles.mockReturnValue(
    [
      'prettier.config.mjs',
      'src/browser/engine/orders.mts',
      'src/ui/theme.mjs',
      'web/engine/orders.mjs',
      'web/opfs-worker.js',
      'web/ui/theme.json',
      '',
    ].join('\0'),
  )
})

it('counts the files of each folder', () => {
  expect(
    countByFolder(['web/a.js', 'web/b.js', 'web/ui/c.js', 'd.js']),
  ).toEqual({ web: 2, 'web/ui': 1, '.': 1 })
})

it('leaves aside the modules written by TypeScript', () => {
  expect(reportHandwrittenJavascript(['--staged'], 'main')).toBe(0)
  expect(report).toHaveBeenCalledExactlyOnceWith(
    {
      baseline: JAVASCRIPT_BASELINE,
      label: 'hand-written JavaScript files',
      current: { '.': 1, 'src/ui': 1, web: 1 },
    },
    ['--staged'],
    'main',
  )
})
