import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import osDirectory from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { expect, test, vi } from 'vitest'
import { reportMatrixComparison } from './visual/matrix-report.mjs'

const filename = 'matrix-after-chromium-mithril-prices-open-en-430.png'

function screenshot(color) {
  const snapshot = new PNG({ width: 20, height: 20 })

  snapshot.data.fill(color)

  for (let index = 3; index < snapshot.data.length; index += 4)
    snapshot.data[index] = 255

  return PNG.sync.write(snapshot)
}

test.each([
  { cached: true, freshMatches: true, expectedExit: 0 },
  { cached: true, freshMatches: false, expectedExit: 1 },
  { cached: false, freshMatches: false, expectedExit: 1 },
])(
  'compares stable candidates against the deployed capture when necessary',
  async ({ cached, freshMatches, expectedExit }) => {
    const output = await mkdtemp(
      join(osDirectory.tmpdir(), 'goonk-visual-report-'),
    )

    vi.stubEnv('GOONK_VISUAL_CHANGES', '')

    try {
      const expected = join(output, 'expected')
      const actual = join(output, 'actual')

      await mkdir(expected)
      await mkdir(actual)
      await writeFile(join(expected, filename), screenshot(0))
      await writeFile(join(actual, filename), screenshot(255))

      if (cached) await writeFile(join(expected, '.reused'), 'cached captures')

      const recaptureCandidate = async (directory) => {
        await mkdir(directory)
        await copyFile(join(actual, filename), join(directory, filename))
      }

      const recaptureReference = vi.fn(async (directory) => {
        await mkdir(directory)
        await writeFile(
          join(directory, filename),
          screenshot(freshMatches ? 255 : 0),
        )
      })

      expect(
        await reportMatrixComparison({
          output,
          suite: 'mithril-prices',
          images: [filename],
          recaptureCandidate,
          recaptureReference,
        }),
      ).toBe(expectedExit)
      expect(recaptureReference).toHaveBeenCalledTimes(cached ? 1 : 0)
      expect(await readFile(join(expected, filename))).toEqual(screenshot(0))

      const result = JSON.parse(
        await readFile(join(output, 'comparison.json'), 'utf8'),
      )

      expect(result.failures).toHaveLength(expectedExit)

      if (cached) expect(result.results[0].cachedChangedPixels).toBe(400)
    } finally {
      vi.unstubAllEnvs()
      await rm(output, { recursive: true, force: true })
    }
  },
)
