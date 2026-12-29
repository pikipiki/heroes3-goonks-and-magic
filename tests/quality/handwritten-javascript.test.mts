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
      'tests/fixtures/era-gameplay/henchmen-math/wasm-model.js',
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

it('accepts a browser output in generated', () => {
  report.mockClear()
  listedFiles.mockReturnValue('generated/web/engine/orders.mjs\0')

  const status = reportHandwrittenJavascript([], undefined)

  expect(status).toBe(0)
  expect(report).toHaveBeenCalledExactlyOnceWith(
    {
      baseline: JAVASCRIPT_BASELINE,
      label: 'hand-written JavaScript files',
      current: {},
    },
    [],
    undefined,
  )
})

it('accepts a reproducible catalog only at its generated path', () => {
  const catalog = 'generated/web/campaign-media-data.mjs'
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

  try {
    listSources.mockReturnValueOnce([]).mockReturnValueOnce([])
    listedFiles.mockReturnValueOnce(catalog)
    listedFiles.mockReturnValueOnce(
      [catalog, 'web/campaign-media-data.mjs'].join('\0'),
    )

    expect(reportHandwrittenJavascript([], undefined)).toBe(0)
    expect(reportHandwrittenJavascript([], undefined)).toBe(1)
    expect(error).toHaveBeenCalledWith(
      `Store the browser output only at ${catalog}.`,
    )
  } finally {
    error.mockRestore()
  }
})

it('rejects unknown files, missing outputs and copies outside generated', () => {
  const sources = [
    'src/browser/engine/orders.mts',
    'src/browser/engine/state.mts',
  ]
  const files = [
    'generated/web/engine/orders.mjs',
    'web/engine/orders.mjs',
    'generated/readme.md',
  ]
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

  listSources.mockReturnValueOnce(sources)
  listedFiles.mockReturnValue(files.join('\0'))

  try {
    expect(reportHandwrittenJavascript([], undefined)).toBe(1)
    expect(error).toHaveBeenCalledWith(
      'generated/readme.md has no browser TypeScript source.',
    )
    expect(error).toHaveBeenCalledWith(
      'Store the browser output only at generated/web/engine/orders.mjs.',
    )
    expect(error).toHaveBeenCalledWith(
      'Store the browser output only at generated/web/engine/state.mjs.',
    )
  } finally {
    error.mockRestore()
  }
})
